import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { MessageNotifier } from "@/components/lifeecho/message-notifier";
import { supabase } from "@/integrations/supabase/client";
import { confirmSession, localSession } from "@/lib/session-guard";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const session = await localSession();
    if (!session) {
      throw redirect({ to: "/auth", search: { redirect: location.href } });
    }
    // Started here, awaited in the loader: it runs while the page's own data loads.
    return { user: session.user, sessionCheck: confirmSession(session.access_token) };
  },
  loader: async ({ context, location }) => {
    if (await context.sessionCheck) return;
    // A stale stored token: clear it so /auth does not bounce straight back here.
    await supabase.auth.signOut({ scope: "local" });
    throw redirect({ to: "/auth", search: { redirect: location.href } });
  },
  component: () => (
    <>
      <MessageNotifier />
      <Outlet />
    </>
  ),
});
