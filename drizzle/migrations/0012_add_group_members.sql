CREATE FUNCTION public.add_conversation_members(_conversation uuid, _member_ids uuid[])
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _me uuid := auth.uid();
  _ids uuid[];
  _current integer;
BEGIN
  IF _me IS NULL OR NOT public.is_active_member(_me) OR NOT public.is_living_member(_me) THEN
    RAISE EXCEPTION 'Only active members can add people' USING ERRCODE = '42501';
  END IF;
  -- Locks the group so two people adding at once cannot pass the member limit together.
  PERFORM 1 FROM public.conversations c
    JOIN public.conversation_members m ON m.conversation_id = c.id AND m.user_id = _me
    WHERE c.id = _conversation AND c.is_group FOR UPDATE OF c;
  IF NOT FOUND THEN RAISE EXCEPTION 'Group not found' USING ERRCODE = '42501'; END IF;
  SELECT COALESCE(array_agg(DISTINCT x), '{}') INTO _ids FROM unnest(_member_ids) x
    WHERE x IS NOT NULL AND x <> _me
      AND NOT EXISTS (SELECT 1 FROM public.conversation_members m WHERE m.conversation_id = _conversation AND m.user_id = x);
  IF cardinality(_ids) = 0 THEN RAISE EXCEPTION 'Choose at least one new member' USING ERRCODE = '22023'; END IF;
  SELECT count(*) INTO _current FROM public.conversation_members WHERE conversation_id = _conversation;
  IF _current + cardinality(_ids) > 50 THEN RAISE EXCEPTION 'A group can have up to 50 members' USING ERRCODE = '22023'; END IF;
  IF EXISTS (SELECT 1 FROM unnest(_ids) x WHERE NOT public.can_message_member(_me, x)) THEN
    RAISE EXCEPTION 'One of these members cannot be added' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.conversation_members (conversation_id, user_id) SELECT _conversation, x FROM unnest(_ids) x;
  RETURN cardinality(_ids);
END; $$;
REVOKE EXECUTE ON FUNCTION public.add_conversation_members(uuid, uuid[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.add_conversation_members(uuid, uuid[]) TO authenticated;

-- People added later read a group only from the moment they joined.
ALTER POLICY "Members read messages in their conversations" ON public.messages
  USING (EXISTS (SELECT 1 FROM public.conversation_members me
    WHERE me.conversation_id = messages.conversation_id AND me.user_id = (SELECT auth.uid())
      AND messages.created_at >= me.joined_at));

CREATE OR REPLACE FUNCTION public.conversation_messages(_conversation uuid, _before timestamptz DEFAULT NULL, _limit integer DEFAULT 50)
RETURNS TABLE(id uuid, sender_id uuid, sender_name text, sender_avatar text, body text, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT m.id, m.sender_id, COALESCE(p.full_name, p.display_name), p.avatar_url, m.body, m.created_at
  FROM public.messages m LEFT JOIN public.profiles p ON p.id = m.sender_id
  WHERE m.conversation_id = _conversation
    AND EXISTS (SELECT 1 FROM public.conversation_members me WHERE me.conversation_id = _conversation
      AND me.user_id = auth.uid() AND m.created_at >= me.joined_at)
    AND NOT EXISTS (SELECT 1 FROM public.member_blocks b WHERE b.blocker_id = auth.uid() AND b.blocked_id = m.sender_id)
    AND (_before IS NULL OR m.created_at < _before)
  ORDER BY m.created_at DESC, m.id DESC
  LIMIT LEAST(GREATEST(_limit, 1), 100)
$$;

CREATE OR REPLACE FUNCTION public.conversation_list()
RETURNS TABLE(id uuid, is_group boolean, title text, last_message_at timestamptz, last_body text, last_sender_id uuid,
  last_sender_name text, unread_count bigint, member_count bigint, other_id uuid, other_name text, other_avatar text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id, c.is_group, c.title, c.last_message_at, lm.body, lm.sender_id, COALESCE(lp.full_name, lp.display_name),
    (SELECT count(*) FROM public.messages m WHERE m.conversation_id = c.id AND m.created_at > me.last_read_at
       AND m.created_at >= me.joined_at AND m.sender_id <> auth.uid()
       AND NOT EXISTS (SELECT 1 FROM public.member_blocks b WHERE b.blocker_id = auth.uid() AND b.blocked_id = m.sender_id)),
    (SELECT count(*) FROM public.conversation_members x WHERE x.conversation_id = c.id),
    o.user_id, COALESCE(op.full_name, op.display_name), op.avatar_url
  FROM public.conversation_members me
  JOIN public.conversations c ON c.id = me.conversation_id
  LEFT JOIN LATERAL (SELECT m.body, m.sender_id FROM public.messages m WHERE m.conversation_id = c.id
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
$$;