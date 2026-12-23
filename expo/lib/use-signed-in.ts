import { useSession } from "./supabase-auth";

/** Whether someone is signed in; "loading" while the saved session is read. */
export function useSignedIn(): "loading" | "yes" | "no" {
  const { session, loading } = useSession();
  if (loading) return "loading";
  return session ? "yes" : "no";
}
