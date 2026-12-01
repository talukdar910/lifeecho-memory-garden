CREATE OR REPLACE FUNCTION public.is_living_community_profile(_status text, _death date, _archived timestamptz)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = public AS $$
 SELECT COALESCE(_status IN ('active', 'inactive'), false) AND _death IS NULL AND _archived IS NULL
$$;
REVOKE ALL ON FUNCTION public.is_living_community_profile(text,date,timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_living_community_profile(text,date,timestamptz) TO authenticated, service_role;
CREATE OR REPLACE FUNCTION public.community_feed(_limit integer DEFAULT 30, _before timestamptz DEFAULT NULL)
RETURNS TABLE(id uuid, owner_id uuid, kind text, title text, body text, media_path text, memory_date date, emotion text, created_at timestamptz, author_name text, author_avatar text, author_country text, like_count bigint, comment_count bigint, liked_by_me boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT m.id,m.owner_id,m.kind,m.title,m.body,m.media_path,m.memory_date,m.emotion,m.created_at,
 COALESCE(p.full_name,p.display_name),p.avatar_url,p.country,
 (SELECT count(*) FROM public.memory_likes l WHERE l.memory_id=m.id),
 (SELECT count(*) FROM public.memory_comments c WHERE c.memory_id=m.id),
 EXISTS(SELECT 1 FROM public.memory_likes l WHERE l.memory_id=m.id AND l.user_id=auth.uid())
 FROM public.life_memories m JOIN public.profiles p ON p.id=m.owner_id
 WHERE auth.uid() IS NOT NULL AND m.privacy='public' AND m.hidden=false
 AND public.is_living_community_profile(p.status,p.date_of_death,p.archived_at)
 AND NOT EXISTS(SELECT 1 FROM public.archive_entries a WHERE a.person_id=p.id)
 AND (_before IS NULL OR m.created_at<_before)
 ORDER BY m.created_at DESC LIMIT LEAST(GREATEST(_limit,1),50)
$$;
REVOKE EXECUTE ON FUNCTION public.community_feed(integer,timestamptz) FROM anon,PUBLIC;
GRANT EXECUTE ON FUNCTION public.community_feed(integer,timestamptz) TO authenticated;
CREATE OR REPLACE FUNCTION public.living_lives(_limit integer DEFAULT 60)
RETURNS TABLE(id uuid,full_name text,avatar_path text,country text,member_since timestamptz,public_count bigint,first_year integer,last_year integer,last_shared timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT p.id,COALESCE(p.full_name,p.display_name),p.avatar_url,p.country,p.created_at,
 count(m.id),min(extract(year FROM m.memory_date))::int,max(extract(year FROM m.memory_date))::int,max(m.created_at)
 FROM public.profiles p JOIN public.life_memories m ON m.owner_id=p.id
 WHERE auth.uid() IS NOT NULL AND m.privacy='public' AND m.hidden=false
 AND public.is_living_community_profile(p.status,p.date_of_death,p.archived_at)
 AND NOT EXISTS(SELECT 1 FROM public.archive_entries a WHERE a.person_id=p.id)
 GROUP BY p.id ORDER BY max(m.created_at) DESC LIMIT LEAST(GREATEST(_limit,1),100)
$$;
REVOKE EXECUTE ON FUNCTION public.living_lives(integer) FROM anon,PUBLIC;
GRANT EXECUTE ON FUNCTION public.living_lives(integer) TO authenticated;