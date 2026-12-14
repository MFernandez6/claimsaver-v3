import assert from "node:assert/strict";
import test from "node:test";
import { AuthApiError, type SupabaseClient } from "@supabase/supabase-js";
import { requestEmailSignIn } from "./email-sign-in";

type Credentials = Parameters<SupabaseClient["auth"]["signInWithOtp"]>[0];

function provider(error: AuthApiError | null = null) {
  const requests: Credentials[] = [];
  return {
    requests,
    async signInWithOtp(credentials: Credentials) {
      requests.push(credentials);
      return { data: { user: null, session: null }, error };
    },
  };
}

test("email sign-in requests a link to the auth callback without creating a user", async () => {
  const auth = provider();
  await requestEmailSignIn(auth, "  Staff@Example.com  ", "https://www.claimsaverplus.com");
  assert.deepEqual(auth.requests, [{
    email: "staff@example.com",
    options: {
      shouldCreateUser: false,
      emailRedirectTo: "https://www.claimsaverplus.com/auth/callback?flow=sign-in",
    },
  }]);
});

test("the callback URL preserves the requested in-app destination", async () => {
  const auth = provider();
  const next = "/admin/hq?office=website#staff";
  await requestEmailSignIn(auth, "staff@example.com", "https://www.claimsaverplus.com", next);
  const callback = new URL(auth.requests[0].options!.emailRedirectTo!);
  assert.equal(callback.pathname, "/auth/callback");
  assert.equal(callback.searchParams.get("flow"), "sign-in");
  assert.equal(callback.searchParams.get("next"), next);
});

test("an off-site destination is not passed through to the email provider", async () => {
  const auth = provider();
  await requestEmailSignIn(auth, "staff@example.com", "https://www.claimsaverplus.com", "https://example.net/");
  assert.equal(new URL(auth.requests[0].options!.emailRedirectTo!).searchParams.has("next"), false);
});

test("a missing account gets the same response as a successful request", async () => {
  for (const code of ["otp_disabled", "user_not_found"]) {
    const auth = provider(new AuthApiError("No account", 400, code));
    await assert.doesNotReject(requestEmailSignIn(auth, "unknown@example.com", "http://localhost:3000"));
  }
});

test("other authentication errors still allow the UI to report failure", async () => {
  const error = new AuthApiError("Too many requests", 429, "over_email_send_rate_limit");
  await assert.rejects(requestEmailSignIn(provider(error), "staff@example.com", "http://localhost:3000"), error);
});
