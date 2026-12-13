import assert from "node:assert/strict";
import test from "node:test";
import type { Factor } from "@supabase/supabase-js";
import { needsPasswordResetMfa, passwordResetFactors } from "./password-reset-mfa";

type Level = "aal1" | "aal2" | null;
const totp: Factor = { id: "app", factor_type: "totp", status: "verified", created_at: "", updated_at: "" };
const phone: Factor = { ...totp, id: "phone", factor_type: "phone" };

function provider(currentLevel: Level, nextLevel: Level) {
  let lists = 0;
  return {
    async getAuthenticatorAssuranceLevel() {
      return { data: { currentLevel, nextLevel, currentAuthenticationMethods: [] }, error: null };
    },
    async listFactors() {
      lists++;
      return {
        data: { all: [totp, phone, { ...totp, id: "pending", status: "unverified" as const }], totp: [totp], phone: [phone] },
        error: null,
      };
    },
    get lists() { return lists; },
  };
}

test("recovery sessions with MFA get only verified factors", async () => {
  const mfa = provider("aal1", "aal2");
  assert.deepEqual(await passwordResetFactors(mfa), [totp, phone]);
  assert.equal(mfa.lists, 1);
});

test("non-MFA and already verified sessions can continue without another challenge", async () => {
  for (const level of ["aal1", "aal2"] as const) {
    const mfa = provider(level, level);
    assert.equal(await passwordResetFactors(mfa), null);
    assert.equal(mfa.lists, 0);
  }
});

test("missing reset sessions cannot continue to password entry", async () => {
  await assert.rejects(passwordResetFactors(provider(null, null)), /recovery_session_missing/);
});

test("an MFA-required update response can recover from stale assurance metadata", async () => {
  assert.ok(needsPasswordResetMfa({ message: "AAL2 session is required to update email or password when MFA is enabled." }));
  assert.ok(needsPasswordResetMfa({ code: "insufficient_aal", message: "Step-up required" }));
  assert.equal(needsPasswordResetMfa({ message: "Password too short" }), false);
  assert.deepEqual(await passwordResetFactors(provider("aal1", "aal1"), true), [totp, phone]);
});
