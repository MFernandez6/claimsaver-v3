import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizeEmail } from "./email";

type EmailLinkAuth = Pick<SupabaseClient["auth"], "signInWithOtp">;

/** Request a link for an existing account; never provision a user from sign-in. */
export async function requestEmailSignIn(auth: EmailLinkAuth, email: string, origin: string) {
  const { error } = await auth.signInWithOtp({
    email: normalizeEmail(email),
    options: {
      shouldCreateUser: false,
      emailRedirectTo: new URL("/auth/callback", origin).href,
    },
  });
  // Supabase may use these responses for an unknown email. Keep that case
  // indistinguishable from success in the UI.
  if (error && error.code !== "otp_disabled" && error.code !== "user_not_found") throw error;
}
