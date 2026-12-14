import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizeEmail } from "./email";

type PasswordResetAuth = Pick<SupabaseClient["auth"], "resetPasswordForEmail">;

export async function requestPasswordReset(auth: PasswordResetAuth, email: string, origin: string) {
  const { error } = await auth.resetPasswordForEmail(normalizeEmail(email), {
    redirectTo: new URL("/update-password", origin).href,
  });
  if (error && error.code !== "user_not_found") throw error;
}
