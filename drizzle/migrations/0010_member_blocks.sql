CREATE TABLE public.member_blocks (
  blocker_id uuid NOT NULL DEFAULT auth.uid(),
  blocked_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CONSTRAINT member_blocks_not_self CHECK (blocker_id <> blocked_id)
);
CREATE INDEX member_blocks_blocked_id_idx ON public.member_blocks (blocked_id);
GRANT SELECT, INSERT, DELETE ON public.member_blocks TO authenticated;
GRANT ALL ON public.member_blocks TO service_role;
ALTER TABLE public.member_blocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read their own blocks" ON public.member_blocks FOR SELECT TO authenticated USING ((select auth.uid()) = blocker_id);
CREATE POLICY "Members add their own blocks" ON public.member_blocks FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = blocker_id);
CREATE POLICY "Members remove their own blocks" ON public.member_blocks FOR DELETE TO authenticated USING ((select auth.uid()) = blocker_id);