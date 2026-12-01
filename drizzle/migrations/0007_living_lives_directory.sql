CREATE OR REPLACE FUNCTION public.living_lives(_limit INT DEFAULT 60)
RETURNS TABLE (id UUID, full_name TEXT, avatar_path TEXT, country TEXT, member_since TIMESTAMPTZ, public_count BIGINT, first_year INT, last_year INT, last_shared TIMESTAMPTZ)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, COALESCE(p.full_name, p.display_name), p.avatar_url, p.country, p.created_at,
    count(m.id), min(extract(year FROM m.memory_date))::int, max(extract(year FROM m.memory_date))::int, max(m.created_at)
  FROM public.profiles p JOIN public.life_memories m ON m.owner_id = p.id
  WHERE auth.uid() IS NOT NULL AND m.privacy = 'public' AND m.hidden = false
    AND NOT EXISTS (SELECT 1 FROM public.archive_entries a WHERE a.person_id = p.id)
  GROUP BY p.id
  ORDER BY max(m.created_at) DESC
  LIMIT LEAST(GREATEST(_limit, 1), 100)
$$;
REVOKE EXECUTE ON FUNCTION public.living_lives(INT) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.living_lives(INT) TO authenticated;