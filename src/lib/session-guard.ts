import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

/** The session kept in this browser. Reading it needs no network unless the token has to be renewed. */
export async function localSession(): Promise<Session | null> {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

let checked: { token: string; ok: Promise<boolean> } | null = null;

/**
 * Confirms with the backend that the stored session is still valid, once per token.
 * Member pages start this before loading their data and wait for it alongside that data,
 * so the check no longer delays the first screen by a round trip.
 */
export function confirmSession(token: string): Promise<boolean> {
  if (checked?.token === token) return checked.ok;
  const ok = supabase.auth.getUser().then(
    ({ data, error }) => !error && !!data.user,
    () => false,
  );
  checked = { token, ok };
  // A failed check (offline, expired) is asked again next time instead of being remembered.
  void ok.then((valid) => {
    if (!valid && checked?.token === token) checked = null;
  });
  return ok;
}
