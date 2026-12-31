import { supabase } from "@/integrations/supabase/client";

import { getAppLinks } from "./api.gen";
import type { SignupInput } from "./signup-rules";

/** Creates the account with the registration details; "confirm" when the member must confirm their email first. */
export async function register(input: SignupInput): Promise<"signed-in" | "confirm"> {
  const name = input.fullName.trim();
  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim().toLowerCase(),
    password: input.password,
    options: { data: { full_name: name, display_name: name, date_of_birth: input.dateOfBirth, country: input.country } },
  });
  if (error) throw error;
  return data.session ? "signed-in" : "confirm";
}

/** Emails a link that opens the website's password page. */
export async function sendPasswordReset(email: string): Promise<void> {
  const { resetPasswordUrl } = await getAppLinks();
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: resetPasswordUrl });
  if (error) throw error;
}
