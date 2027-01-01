ALTER TABLE public.messages ADD COLUMN attachment_path text, ADD COLUMN attachment_kind text;
ALTER TABLE public.messages DROP CONSTRAINT messages_body_length;
ALTER TABLE public.messages ADD CONSTRAINT messages_body_length
  CHECK (char_length(body) <= 2000 AND (char_length(body) >= 1 OR attachment_path IS NOT NULL));
ALTER TABLE public.messages ADD CONSTRAINT messages_attachment_check
  CHECK ((attachment_path IS NULL AND attachment_kind IS NULL)
      OR (attachment_path IS NOT NULL AND attachment_kind IN ('image', 'audio')));
CREATE UNIQUE INDEX messages_attachment_path_idx ON public.messages (attachment_path) WHERE attachment_path IS NOT NULL;

CREATE FUNCTION public.message_preview(_body text, _kind text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE WHEN COALESCE(_body, '') <> '' THEN _body
              WHEN _kind = 'image' THEN 'Photo'
              WHEN _kind = 'audio' THEN 'Voice message'
              ELSE _body END
$$;
REVOKE EXECUTE ON FUNCTION public.message_preview(text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.message_preview(text, text) TO authenticated, service_role;

DROP FUNCTION public.send_message(uuid, text);
CREATE FUNCTION public.send_message(_conversation uuid, _body text, _attachment_path text DEFAULT NULL, _attachment_kind text DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _me uuid := auth.uid();
  _clean text := btrim(COALESCE(_body, ''));
  _path text := NULLIF(btrim(COALESCE(_attachment_path, '')), '');
  _prefix text;
  _group boolean;
  _other uuid;
  _message uuid;
BEGIN
  IF _me IS NULL OR NOT public.is_active_member(_me) OR NOT public.is_living_member(_me) THEN
    RAISE EXCEPTION 'Only active members can send messages' USING ERRCODE = '42501';
  END IF;
  SELECT c.is_group INTO _group FROM public.conversations c
    JOIN public.conversation_members m ON m.conversation_id = c.id AND m.user_id = _me
    WHERE c.id = _conversation;
  IF _group IS NULL THEN RAISE EXCEPTION 'Conversation not found' USING ERRCODE = '42501'; END IF;
  IF char_length(_clean) > 2000 OR (_path IS NULL AND char_length(_clean) < 1) THEN
    RAISE EXCEPTION 'Messages can be 1 to 2000 characters' USING ERRCODE = '22023';
  END IF;
  IF _path IS NULL THEN
    IF _attachment_kind IS NOT NULL THEN RAISE EXCEPTION 'Attachment missing' USING ERRCODE = '22023'; END IF;
  ELSE
    IF _attachment_kind IS NULL OR _attachment_kind NOT IN ('image', 'audio') THEN
      RAISE EXCEPTION 'Attachments are photos or voice messages' USING ERRCODE = '22023';
    END IF;
    _prefix := _me::text || '/messages/' || _conversation::text || '/';
    IF left(_path, char_length(_prefix)) <> _prefix OR position('/' IN substr(_path, char_length(_prefix) + 1)) > 0
       OR char_length(_path) <= char_length(_prefix) THEN
      RAISE EXCEPTION 'Attachment not found' USING ERRCODE = '22023';
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'memories' AND o.name = _path
        AND COALESCE((o.metadata->>'size')::bigint, 0) BETWEEN 1 AND 10485760
        AND COALESCE(o.metadata->>'mimetype', '') LIKE (CASE _attachment_kind WHEN 'image' THEN 'image/%' ELSE 'audio/%' END)
    ) THEN
      RAISE EXCEPTION 'Attachments are photos or voice messages up to 10 MB' USING ERRCODE = '22023';
    END IF;
  END IF;
  IF NOT _group THEN
    SELECT user_id INTO _other FROM public.conversation_members WHERE conversation_id = _conversation AND user_id <> _me LIMIT 1;
    IF _other IS NULL OR NOT public.is_living_member(_other) OR public.members_blocked(_me, _other) THEN
      RAISE EXCEPTION 'This member can no longer receive messages' USING ERRCODE = '42501';
    END IF;
  END IF;
  INSERT INTO public.messages (conversation_id, sender_id, body, attachment_path, attachment_kind)
    VALUES (_conversation, _me, _clean, _path, CASE WHEN _path IS NULL THEN NULL ELSE _attachment_kind END)
    RETURNING id INTO _message;
  UPDATE public.conversations SET last_message_at = now() WHERE id = _conversation;
  UPDATE public.conversation_members SET last_read_at = now() WHERE conversation_id = _conversation AND user_id = _me;
  RETURN _message;
END; $$;
REVOKE EXECUTE ON FUNCTION public.send_message(uuid, text, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.send_message(uuid, text, text, text) TO authenticated, service_role;

DROP FUNCTION public.conversation_messages(uuid, timestamptz, integer);
CREATE FUNCTION public.conversation_messages(_conversation uuid, _before timestamptz DEFAULT NULL, _limit integer DEFAULT 50)
RETURNS TABLE(id uuid, sender_id uuid, sender_name text, sender_avatar text, body text, created_at timestamptz, attachment_path text, attachment_kind text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT m.id, m.sender_id, COALESCE(p.full_name, p.display_name), p.avatar_url, m.body, m.created_at, m.attachment_path, m.attachment_kind
  FROM public.messages m LEFT JOIN public.profiles p ON p.id = m.sender_id
  WHERE m.conversation_id = _conversation
    AND EXISTS (SELECT 1 FROM public.conversation_members me WHERE me.conversation_id = _conversation
      AND me.user_id = auth.uid() AND m.created_at >= me.joined_at)
    AND NOT EXISTS (SELECT 1 FROM public.member_blocks b WHERE b.blocker_id = auth.uid() AND b.blocked_id = m.sender_id)
    AND (_before IS NULL OR m.created_at < _before)
  ORDER BY m.created_at DESC, m.id DESC
  LIMIT LEAST(GREATEST(_limit, 1), 100)
$$;
REVOKE EXECUTE ON FUNCTION public.conversation_messages(uuid, timestamptz, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.conversation_messages(uuid, timestamptz, integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.conversation_list()
 RETURNS TABLE(id uuid, is_group boolean, title text, last_message_at timestamp with time zone, last_body text, last_sender_id uuid, last_sender_name text, unread_count bigint, member_count bigint, other_id uuid, other_name text, other_avatar text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT c.id, c.is_group, c.title, c.last_message_at, public.message_preview(lm.body, lm.attachment_kind), lm.sender_id, COALESCE(lp.full_name, lp.display_name),
    (SELECT count(*) FROM public.messages m WHERE m.conversation_id = c.id AND m.created_at > me.last_read_at
       AND m.created_at >= me.joined_at AND m.sender_id <> auth.uid()
       AND NOT EXISTS (SELECT 1 FROM public.member_blocks b WHERE b.blocker_id = auth.uid() AND b.blocked_id = m.sender_id)),
    (SELECT count(*) FROM public.conversation_members x WHERE x.conversation_id = c.id),
    o.user_id, COALESCE(op.full_name, op.display_name), op.avatar_url
  FROM public.conversation_members me
  JOIN public.conversations c ON c.id = me.conversation_id
  LEFT JOIN LATERAL (SELECT m.body, m.sender_id, m.attachment_kind FROM public.messages m WHERE m.conversation_id = c.id
      AND m.created_at >= me.joined_at
      AND NOT EXISTS (SELECT 1 FROM public.member_blocks b WHERE b.blocker_id = auth.uid() AND b.blocked_id = m.sender_id)
      ORDER BY m.created_at DESC, m.id DESC LIMIT 1) lm ON true
  LEFT JOIN public.profiles lp ON lp.id = lm.sender_id
  LEFT JOIN LATERAL (SELECT x.user_id FROM public.conversation_members x
      WHERE NOT c.is_group AND x.conversation_id = c.id AND x.user_id <> auth.uid() LIMIT 1) o ON true
  LEFT JOIN public.profiles op ON op.id = o.user_id
  WHERE me.user_id = auth.uid()
    AND (c.is_group OR o.user_id IS NULL OR NOT public.members_blocked(auth.uid(), o.user_id))
  ORDER BY c.last_message_at DESC, c.id
  LIMIT 200
$function$;

CREATE OR REPLACE FUNCTION public.claim_message_push(_message uuid, _sender uuid)
 RETURNS TABLE(token text, conversation_id uuid, is_group boolean, group_title text, sender_id uuid, sender_name text, body text)
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  _claimed integer;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.messages m WHERE m.id = _message AND m.sender_id = _sender
      AND m.created_at > now() - interval '10 minutes') THEN
    RETURN;
  END IF;
  INSERT INTO public.message_pushes (message_id) VALUES (_message) ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS _claimed = ROW_COUNT;
  IF _claimed = 0 THEN RETURN; END IF;
  RETURN QUERY
    SELECT d.token, c.id, c.is_group, c.title, m.sender_id, COALESCE(p.full_name, p.display_name, 'A member'),
      public.message_preview(m.body, m.attachment_kind)
    FROM public.messages m
    JOIN public.conversations c ON c.id = m.conversation_id
    JOIN public.conversation_members cm ON cm.conversation_id = c.id AND cm.user_id <> m.sender_id
    JOIN public.push_devices d ON d.user_id = cm.user_id
    LEFT JOIN public.profiles p ON p.id = m.sender_id
    WHERE m.id = _message AND NOT public.members_blocked(m.sender_id, cm.user_id);
END; $function$;

DROP FUNCTION public.admin_message_reports();
CREATE FUNCTION public.admin_message_reports()
 RETURNS TABLE(id uuid, status text, reason text, created_at timestamp with time zone, reporter_name text, message_id uuid, message_body text, sender_name text, attachment_path text, attachment_kind text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT r.id, r.status, r.reason, r.created_at, COALESCE(rp.full_name, rp.display_name, rp.email),
    m.id, m.body, COALESCE(sp.full_name, sp.display_name, sp.email), m.attachment_path, m.attachment_kind
  FROM public.message_reports r
  JOIN public.messages m ON m.id = r.message_id
  LEFT JOIN public.profiles rp ON rp.id = r.reporter_id
  LEFT JOIN public.profiles sp ON sp.id = m.sender_id
  WHERE public.has_role(auth.uid(), 'admin'::public.app_role)
  ORDER BY r.created_at DESC LIMIT 200
$function$;
REVOKE EXECUTE ON FUNCTION public.admin_message_reports() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_message_reports() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.can_view_media(_path text)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.life_memories m WHERE m.media_path = _path AND NOT m.hidden
    AND (m.privacy = 'public' OR (m.privacy = 'legacy' AND public.is_verified_archived(m.owner_id) AND public.is_legacy_contact(m.owner_id)))
  )
  OR (auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM public.archive_entries a WHERE a.avatar_path = _path AND a.published))
  OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.avatar_url = _path AND public.has_public_memories(p.id))
  OR (auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.archive_memories m JOIN public.archive_entries a ON a.id = m.archive_entry_id
    WHERE m.media_path = _path AND (m.owner_id = auth.uid() OR (m.privacy = 'public' AND a.published))
  ))
  OR (auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.messages m
    JOIN public.conversation_members me ON me.conversation_id = m.conversation_id AND me.user_id = auth.uid()
      AND m.created_at >= me.joined_at
    WHERE m.attachment_path = _path
      AND NOT EXISTS (SELECT 1 FROM public.member_blocks b WHERE b.blocker_id = auth.uid() AND b.blocked_id = m.sender_id)
  ));
$function$;