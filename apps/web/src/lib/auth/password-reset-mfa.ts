import type { Factor, SupabaseClient } from "@supabase/supabase-js";

type Mfa = Pick<SupabaseClient["auth"]["mfa"], "getAuthenticatorAssuranceLevel" | "listFactors">;

export async function passwordResetFactors(mfa: Mfa, force = false): Promise<Factor[] | null> {
  if (!force) {
    const assurance = await mfa.getAuthenticatorAssuranceLevel();
    if (assurance.error) throw assurance.error;
    if (!assurance.data.currentLevel) throw new Error("recovery_session_missing");
    if (assurance.data.currentLevel === "aal2" || assurance.data.nextLevel !== "aal2") return null;
  }

  const { data, error } = await mfa.listFactors();
  if (error) throw error;
  return [...data.totp, ...data.phone];
}

export function needsPasswordResetMfa(error: { code?: string; message: string }) {
  return error.code === "insufficient_aal" || /\bAAL2\b.*\brequired\b/i.test(error.message);
}
