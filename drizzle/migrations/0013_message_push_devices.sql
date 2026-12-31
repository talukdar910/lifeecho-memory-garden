CREATE TABLE public.push_devices (
  token text PRIMARY KEY,
  user_id uuid NOT NULL,
  platform text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT push_devices_token_length CHECK (char_length(token) BETWEEN 20 AND 4096),
  CONSTRAINT push_devices_platform CHECK (platform IN ('android'))
);
CREATE INDEX push_devices_user_idx ON public.push_devices (user_id, updated_at DESC);
ALTER TABLE public.push_devices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_devices FROM public, anon, authenticated;
GRANT ALL ON public.push_devices TO service_role;

CREATE TABLE public.message_pushes (
  message_id uuid PRIMARY KEY REFERENCES public.messages(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.message_pushes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.message_pushes FROM public, anon, authenticated;
GRANT ALL ON public.message_pushes TO service_role;

-- A phone belongs to whoever last signed in on it.
CREATE FUNCTION public.register_push_device(_token text, _platform text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _me uuid := auth.uid();
BEGIN
  IF _me IS NULL THEN RAISE EXCEPTION 'Sign in first' USING ERRCODE = '42501'; END IF;
  IF _platform <> 'android' OR char_length(COALESCE(_token, '')) NOT BETWEEN 20 AND 4096 THEN
    RAISE EXCEPTION 'Invalid device' USING ERRCODE = '22023';
  END IF;
  INSERT INTO public.push_devices (token, user_id, platform) VALUES (_token, _me, _platform)
    ON CONFLICT (token) DO UPDATE SET user_id = _me, platform = EXCLUDED.platform, updated_at = now();
  DELETE FROM public.push_devices d WHERE d.user_id = _me AND d.token NOT IN (
    SELECT k.token FROM public.push_devices k WHERE k.user_id = _me ORDER BY k.updated_at DESC, k.token LIMIT 10);
END; $$;
REVOKE EXECUTE ON FUNCTION public.register_push_device(text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.register_push_device(text, text) TO authenticated;

CREATE FUNCTION public.remove_push_device(_token text) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  DELETE FROM public.push_devices WHERE token = _token AND user_id = auth.uid()
$$;
REVOKE EXECUTE ON FUNCTION public.remove_push_device(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.remove_push_device(text) TO authenticated;

-- Server only: claims a fresh message's notification once and returns the phones to notify.
CREATE FUNCTION public.claim_message_push(_message uuid, _sender uuid)
RETURNS TABLE(token text, conversation_id uuid, is_group boolean, group_title text, sender_id uuid, sender_name text, body text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
    SELECT d.token, c.id, c.is_group, c.title, m.sender_id, COALESCE(p.full_name, p.display_name, 'A member'), m.body
    FROM public.messages m
    JOIN public.conversations c ON c.id = m.conversation_id
    JOIN public.conversation_members cm ON cm.conversation_id = c.id AND cm.user_id <> m.sender_id
    JOIN public.push_devices d ON d.user_id = cm.user_id
    LEFT JOIN public.profiles p ON p.id = m.sender_id
    WHERE m.id = _message AND NOT public.members_blocked(m.sender_id, cm.user_id);
END; $$;
REVOKE EXECUTE ON FUNCTION public.claim_message_push(uuid, uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_message_push(uuid, uuid) TO service_role;