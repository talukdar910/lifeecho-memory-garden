import { useSampleData } from "./sample-data";
import { useSession } from "./supabase-auth";

/** Whether someone is signed in; "loading" while the saved session is read. */
export function useSignedIn(): "loading" | "yes" | "no" {
  const { session, loading } = useSession();
  // Store screenshots show a made-up member without an account.
  if (useSampleData()) return "yes";
  if (loading) return "loading";
  return session ? "yes" : "no";
}
