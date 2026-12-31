CREATE TABLE public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  is_group boolean NOT NULL DEFAULT false,
  title text,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  last_message_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT conversations_title_length CHECK (title IS NULL OR char_length(title) BETWEEN 1 AND 80)
);
CREATE TABLE public.conversation_members (
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  joined_at timestamptz NOT NULL DEFAULT now(),
  last_read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (conversation_id, user_id)
);
CREATE INDEX conversation_members_user_idx ON public.conversation_members (user_id, conversation_id);
CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL DEFAULT auth.uid(),
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT messages_body_length CHECK (char_length(body) BETWEEN 1 AND 2000)
);
CREATE INDEX messages_conversation_idx ON public.messages (conversation_id, created_at DESC, id);
CREATE INDEX messages_sender_idx ON public.messages (sender_id);
CREATE TABLE public.message_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL DEFAULT auth.uid(),
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'open',
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (message_id, reporter_id)
);
CREATE INDEX message_reports_reporter_idx ON public.message_reports (reporter_id);

GRANT SELECT ON public.conversations, public.conversation_members, public.messages, public.message_reports TO authenticated;
GRANT ALL ON public.conversations, public.conversation_members, public.messages, public.message_reports TO service_role;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_reports ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.user_conversation_ids() RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT conversation_id FROM public.conversation_members WHERE user_id = auth.uid()
$$;
REVOKE EXECUTE ON FUNCTION public.user_conversation_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.user_conversation_ids() TO authenticated, service_role;

CREATE POLICY "Members read their conversations" ON public.conversations FOR SELECT TO authenticated
  USING (id IN (SELECT public.user_conversation_ids()));
CREATE POLICY "Members read who is in their conversations" ON public.conversation_members FOR SELECT TO authenticated
  USING (conversation_id IN (SELECT public.user_conversation_ids()));
CREATE POLICY "Members read messages in their conversations" ON public.messages FOR SELECT TO authenticated
  USING (conversation_id IN (SELECT public.user_conversation_ids()));
CREATE POLICY "Admins read message reports" ON public.message_reports FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

CREATE FUNCTION public.members_blocked(_a uuid, _b uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.member_blocks b
    WHERE (b.blocker_id = _a AND b.blocked_id = _b) OR (b.blocker_id = _b AND b.blocked_id = _a))
$$;
REVOKE EXECUTE ON FUNCTION public.members_blocked(uuid, uuid) FROM public, anon, authenticated;

CREATE FUNCTION public.is_living_member(_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = _id
    AND public.is_living_community_profile(p.status, p.date_of_death, p.archived_at)
    AND NOT EXISTS (SELECT 1 FROM public.archive_entries a WHERE a.person_id = p.id))
$$;
REVOKE EXECUTE ON FUNCTION public.is_living_member(uuid) FROM public, anon, authenticated;

-- Who a member may start a chat with: living members who appear in Community, never across a block.
CREATE FUNCTION public.can_message_member(_me uuid, _other uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _me <> _other AND public.is_living_member(_other) AND public.has_public_memories(_other)
    AND NOT public.members_blocked(_me, _other)
$$;
REVOKE EXECUTE ON FUNCTION public.can_message_member(uuid, uuid) FROM public, anon, authenticated;

CREATE FUNCTION public.messageable_members(_search text DEFAULT NULL, _limit integer DEFAULT 30)
RETURNS TABLE(id uuid, full_name text, avatar_path text, country text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, COALESCE(p.full_name, p.display_name), p.avatar_url, p.country
  FROM public.profiles p
  WHERE auth.uid() IS NOT NULL AND public.can_message_member(auth.uid(), p.id)
    AND COALESCE(p.full_name, p.display_name) IS NOT NULL
    AND (NULLIF(btrim(COALESCE(_search, '')), '') IS NULL
      OR position(lower(btrim(_search)) IN lower(COALESCE(p.full_name, p.display_name))) > 0)
  ORDER BY lower(COALESCE(p.full_name, p.display_name)), p.id
  LIMIT LEAST(GREATEST(_limit, 1), 50)
$$;
REVOKE EXECUTE ON FUNCTION public.messageable_members(text, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.messageable_members(text, integer) TO authenticated;

CREATE FUNCTION public.start_conversation(_member_ids uuid[], _title text DEFAULT NULL, _is_group boolean DEFAULT false)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _me uuid := auth.uid();
  _ids uuid[];
  _conv uuid;
  _clean text := NULLIF(btrim(COALESCE(_title, '')), '');
BEGIN
  IF _me IS NULL OR NOT public.is_active_member(_me) OR NOT public.is_living_member(_me) THEN
    RAISE EXCEPTION 'Only active members can send messages' USING ERRCODE = '42501';
  END IF;
  SELECT COALESCE(array_agg(DISTINCT x), '{}') INTO _ids FROM unnest(_member_ids) x WHERE x IS NOT NULL AND x <> _me;
  IF cardinality(_ids) = 0 THEN RAISE EXCEPTION 'Choose at least one member' USING ERRCODE = '22023'; END IF;
  IF cardinality(_ids) > 49 THEN RAISE EXCEPTION 'A group can have up to 50 members' USING ERRCODE = '22023'; END IF;
  IF EXISTS (SELECT 1 FROM unnest(_ids) x WHERE NOT public.can_message_member(_me, x)) THEN
    RAISE EXCEPTION 'One of these members cannot be messaged' USING ERRCODE = '42501';
  END IF;
  IF NOT _is_group THEN
    IF cardinality(_ids) <> 1 THEN RAISE EXCEPTION 'A private chat has one other member' USING ERRCODE = '22023'; END IF;
    PERFORM pg_advisory_xact_lock(hashtext(LEAST(_me, _ids[1])::text || GREATEST(_me, _ids[1])::text));
    SELECT c.id INTO _conv FROM public.conversations c
      JOIN public.conversation_members a ON a.conversation_id = c.id AND a.user_id = _me
      JOIN public.conversation_members b ON b.conversation_id = c.id AND b.user_id = _ids[1]
      WHERE NOT c.is_group LIMIT 1;
    IF _conv IS NOT NULL THEN RETURN _conv; END IF;
    INSERT INTO public.conversations (is_group, created_by) VALUES (false, _me) RETURNING id INTO _conv;
  ELSE
    IF _clean IS NULL OR char_length(_clean) > 80 THEN
      RAISE EXCEPTION 'Give the group a name of up to 80 characters' USING ERRCODE = '22023';
    END IF;
    INSERT INTO public.conversations (is_group, title, created_by) VALUES (true, _clean, _me) RETURNING id INTO _conv;
  END IF;
  INSERT INTO public.conversation_members (conversation_id, user_id) SELECT _conv, x FROM unnest(_ids || _me) x;
  RETURN _conv;
END; $$;
REVOKE EXECUTE ON FUNCTION public.start_conversation(uuid[], text, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.start_conversation(uuid[], text, boolean) TO authenticated;

CREATE FUNCTION public.send_message(_conversation uuid, _body text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _me uuid := auth.uid();
  _clean text := btrim(COALESCE(_body, ''));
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
  IF char_length(_clean) < 1 OR char_length(_clean) > 2000 THEN
    RAISE EXCEPTION 'Messages can be 1 to 2000 characters' USING ERRCODE = '22023';
  END IF;
  IF NOT _group THEN
    SELECT user_id INTO _other FROM public.conversation_members WHERE conversation_id = _conversation AND user_id <> _me LIMIT 1;
    IF _other IS NULL OR NOT public.is_living_member(_other) OR public.members_blocked(_me, _other) THEN
      RAISE EXCEPTION 'This member can no longer receive messages' USING ERRCODE = '42501';
    END IF;
  END IF;
  INSERT INTO public.messages (conversation_id, sender_id, body) VALUES (_conversation, _me, _clean) RETURNING id INTO _message;
  UPDATE public.conversations SET last_message_at = now() WHERE id = _conversation;
  UPDATE public.conversation_members SET last_read_at = now() WHERE conversation_id = _conversation AND user_id = _me;
  RETURN _message;
END; $$;
REVOKE EXECUTE ON FUNCTION public.send_message(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.send_message(uuid, text) TO authenticated;

CREATE FUNCTION public.mark_conversation_read(_conversation uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.conversation_members SET last_read_at = now() WHERE conversation_id = _conversation AND user_id = auth.uid()
$$;
REVOKE EXECUTE ON FUNCTION public.mark_conversation_read(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.mark_conversation_read(uuid) TO authenticated;

CREATE FUNCTION public.leave_conversation(_conversation uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.conversations c JOIN public.conversation_members m ON m.conversation_id = c.id
      WHERE c.id = _conversation AND c.is_group AND m.user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Group not found' USING ERRCODE = '42501';
  END IF;
  DELETE FROM public.conversation_members WHERE conversation_id = _conversation AND user_id = auth.uid();
  DELETE FROM public.conversations c WHERE c.id = _conversation
    AND NOT EXISTS (SELECT 1 FROM public.conversation_members m WHERE m.conversation_id = c.id);
END; $$;
REVOKE EXECUTE ON FUNCTION public.leave_conversation(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.leave_conversation(uuid) TO authenticated;

CREATE FUNCTION public.conversation_list()
RETURNS TABLE(id uuid, is_group boolean, title text, last_message_at timestamptz, last_body text, last_sender_id uuid,
  last_sender_name text, unread_count bigint, member_count bigint, other_id uuid, other_name text, other_avatar text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id, c.is_group, c.title, c.last_message_at, lm.body, lm.sender_id, COALESCE(lp.full_name, lp.display_name),
    (SELECT count(*) FROM public.messages m WHERE m.conversation_id = c.id AND m.created_at > me.last_read_at
       AND m.sender_id <> auth.uid()
       AND NOT EXISTS (SELECT 1 FROM public.member_blocks b WHERE b.blocker_id = auth.uid() AND b.blocked_id = m.sender_id)),
    (SELECT count(*) FROM public.conversation_members x WHERE x.conversation_id = c.id),
    o.user_id, COALESCE(op.full_name, op.display_name), op.avatar_url
  FROM public.conversation_members me
  JOIN public.conversations c ON c.id = me.conversation_id
  LEFT JOIN LATERAL (SELECT m.body, m.sender_id FROM public.messages m WHERE m.conversation_id = c.id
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
$$;
REVOKE EXECUTE ON FUNCTION public.conversation_list() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.conversation_list() TO authenticated;

CREATE FUNCTION public.conversation_member_list(_conversation uuid)
RETURNS TABLE(user_id uuid, full_name text, avatar_path text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT m.user_id, COALESCE(p.full_name, p.display_name), p.avatar_url
  FROM public.conversation_members m LEFT JOIN public.profiles p ON p.id = m.user_id
  WHERE m.conversation_id = _conversation
    AND EXISTS (SELECT 1 FROM public.conversation_members me WHERE me.conversation_id = _conversation AND me.user_id = auth.uid())
  ORDER BY lower(COALESCE(p.full_name, p.display_name)), m.user_id
$$;
REVOKE EXECUTE ON FUNCTION public.conversation_member_list(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.conversation_member_list(uuid) TO authenticated;

CREATE FUNCTION public.conversation_messages(_conversation uuid, _before timestamptz DEFAULT NULL, _limit integer DEFAULT 50)
RETURNS TABLE(id uuid, sender_id uuid, sender_name text, sender_avatar text, body text, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT m.id, m.sender_id, COALESCE(p.full_name, p.display_name), p.avatar_url, m.body, m.created_at
  FROM public.messages m LEFT JOIN public.profiles p ON p.id = m.sender_id
  WHERE m.conversation_id = _conversation
    AND EXISTS (SELECT 1 FROM public.conversation_members me WHERE me.conversation_id = _conversation AND me.user_id = auth.uid())
    AND NOT EXISTS (SELECT 1 FROM public.member_blocks b WHERE b.blocker_id = auth.uid() AND b.blocked_id = m.sender_id)
    AND (_before IS NULL OR m.created_at < _before)
  ORDER BY m.created_at DESC, m.id DESC
  LIMIT LEAST(GREATEST(_limit, 1), 100)
$$;
REVOKE EXECUTE ON FUNCTION public.conversation_messages(uuid, timestamptz, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.conversation_messages(uuid, timestamptz, integer) TO authenticated;

CREATE FUNCTION public.report_message(_message_id uuid, _reason text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _clean text := btrim(COALESCE(_reason, ''));
BEGIN
  IF char_length(_clean) < 3 OR char_length(_clean) > 500 THEN
    RAISE EXCEPTION 'Describe the problem in 3 to 500 characters' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.messages m JOIN public.conversation_members me
      ON me.conversation_id = m.conversation_id AND me.user_id = auth.uid()
      WHERE m.id = _message_id AND m.sender_id <> auth.uid()) THEN
    RAISE EXCEPTION 'Message not found' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.message_reports (message_id, reporter_id, reason) VALUES (_message_id, auth.uid(), _clean)
  ON CONFLICT (message_id, reporter_id) DO NOTHING;
END; $$;
REVOKE EXECUTE ON FUNCTION public.report_message(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.report_message(uuid, text) TO authenticated;

CREATE FUNCTION public.admin_message_reports()
RETURNS TABLE(id uuid, status text, reason text, created_at timestamptz, reporter_name text, message_id uuid, message_body text, sender_name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT r.id, r.status, r.reason, r.created_at, COALESCE(rp.full_name, rp.display_name, rp.email),
    m.id, m.body, COALESCE(sp.full_name, sp.display_name, sp.email)
  FROM public.message_reports r
  JOIN public.messages m ON m.id = r.message_id
  LEFT JOIN public.profiles rp ON rp.id = r.reporter_id
  LEFT JOIN public.profiles sp ON sp.id = m.sender_id
  WHERE public.has_role(auth.uid(), 'admin'::public.app_role)
  ORDER BY r.created_at DESC LIMIT 200
$$;
REVOKE EXECUTE ON FUNCTION public.admin_message_reports() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_message_reports() TO authenticated;

CREATE FUNCTION public.resolve_message_report(_report_id uuid, _remove_message boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _message uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN RAISE EXCEPTION 'Admins only' USING ERRCODE = '42501'; END IF;
  SELECT message_id INTO _message FROM public.message_reports WHERE id = _report_id;
  IF _message IS NULL THEN RAISE EXCEPTION 'Report not found'; END IF;
  INSERT INTO public.audit_log (actor_id, action, target)
    VALUES (auth.uid(), CASE WHEN _remove_message THEN 'message.removed' ELSE 'message.report_dismissed' END, _message::text);
  IF _remove_message THEN
    DELETE FROM public.messages WHERE id = _message;
  ELSE
    UPDATE public.message_reports SET status = 'dismissed', reviewed_by = auth.uid(), reviewed_at = now() WHERE id = _report_id;
  END IF;
END; $$;
REVOKE EXECUTE ON FUNCTION public.resolve_message_report(uuid, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.resolve_message_report(uuid, boolean) TO authenticated;

ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;