import assert from "node:assert/strict";
import test from "node:test";
import { AuthApiError } from "@supabase/supabase-js";
import { requestPasswordReset } from "./password-reset-request";

test("password reset normalizes email and retains the update-password redirect", async () => {
  const calls: unknown[] = [];
  await requestPasswordReset({
    async resetPasswordForEmail(...args) {
      calls.push(args);
      return { data: {}, error: null };
    },
  }, "  Person@Example.com  ", "https://www.claimsaverplus.com");
  assert.deepEqual(calls, [["person@example.com", {
    redirectTo: "https://www.claimsaverplus.com/update-password",
  }]]);
});

test("a missing reset account doesn't reveal whether the email is registered", async () => {
  await assert.doesNotReject(requestPasswordReset({
    async resetPasswordForEmail() {
      return { data: null, error: new AuthApiError("No account", 404, "user_not_found") };
    },
  }, "unknown@example.com", "http://localhost:3000"));
});

test("password reset propagates provider errors instead of showing the sent state", async () => {
  const error = new AuthApiError("Too many requests", 429, "over_email_send_rate_limit");
  await assert.rejects(requestPasswordReset({
    async resetPasswordForEmail() {
      return { data: null, error };
    },
  }, "person@example.com", "http://localhost:3000"), error);
});
