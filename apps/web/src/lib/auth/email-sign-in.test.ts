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
      emailRedirectTo: "https://www.claimsaverplus.com/auth/callback",
    },
  }]);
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
