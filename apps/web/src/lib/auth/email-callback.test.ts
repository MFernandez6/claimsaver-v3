import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  defaultSignInMethod,
  emailCallbackContext,
  emailCallbackFailurePath,
  emailCallbackSuccessPath,
} from "./email-callback";
import { requestEmailSignIn } from "./email-sign-in";
import { resolvePostLoginPath } from "./signed-in-home";

const origin = "https://www.claimsaverplus.com";

function context(params: Record<string, string>, fragment?: Record<string, string>) {
  return emailCallbackContext(new URLSearchParams(params), new URLSearchParams(fragment), origin);
}

test("staff entry and failed email links start with email; ordinary sign-in starts with password", () => {
  assert.equal(defaultSignInMethod("/admin", null), "email");
  assert.equal(defaultSignInMethod("/admin/hq?office=website", null), "email");
  assert.equal(defaultSignInMethod("/dashboard", "link"), "email");
  assert.equal(defaultSignInMethod("/dashboard", null), "password");
  assert.equal(defaultSignInMethod("/pricing?checkout=1", "confirm"), "password");
});

test("a branded email preserves a staff destination including query and fragment", async () => {
  const next = "/admin/hq?office=website#staff";
  let redirectTo = "";
  await requestEmailSignIn({
    async signInWithOtp(credentials) {
      if ("email" in credentials) redirectTo = credentials.options?.emailRedirectTo ?? "";
      return { data: { user: null, session: null }, error: null };
    },
  }, "staff@example.com", origin, next);

  const html = readFileSync(new URL("../../../../../supabase/templates/magic_link.html", import.meta.url), "utf8");
  const linkTemplate = html.match(/href="([^"]*\{\{ \.TokenHash \}\}[^"]*)"/)?.[1];
  assert.ok(linkTemplate);
  const rendered = linkTemplate.replaceAll("&amp;", "&")
    .replace("{{ .TokenHash }}", "mock-token")
    .replace("{{ .RedirectTo | urlquery }}", encodeURIComponent(redirectTo));
  const callback = new URL(rendered);
  const { kind, type, next: dest } = emailCallbackContext(callback.searchParams, new URLSearchParams(), origin);
  assert.equal(callback.pathname, "/auth/callback");
  assert.equal(type, "magiclink");
  assert.equal(kind, "sign-in");
  assert.equal(emailCallbackSuccessPath(kind, dest), next);
  assert.equal(emailCallbackFailurePath(kind, dest), `/login?error=link&next=${encodeURIComponent(next)}`);
});

test("new fallback links, legacy links, and signup or reset links retain their respective flows", () => {
  assert.deepEqual(context({ flow: "sign-in", next: "/clinic" }), {
    kind: "sign-in", type: null, next: "/clinic",
  });
  const legacy = context({ type: "magiclink", next: "/dashboard" });
  assert.equal(resolvePostLoginPath(emailCallbackSuccessPath(legacy.kind, legacy.next), "SUPPORT"), "/admin");

  const signup = context({ type: "signup", next: "/pricing?checkout=1" });
  assert.equal(emailCallbackSuccessPath(signup.kind, signup.next), "/pricing?checkout=1&email_confirmed=1");
  assert.equal(emailCallbackFailurePath(signup.kind, signup.next), "/login?error=confirm&next=%2Fpricing%3Fcheckout%3D1");

  const recovery = context({}, { type: "recovery" });
  assert.equal(emailCallbackSuccessPath(recovery.kind, recovery.next), "/update-password");
  assert.equal(emailCallbackFailurePath(recovery.kind, recovery.next), "/forgot-password?error=link");
});

test("callback ignores an off-site continuation and supports older absolute site destinations", () => {
  assert.equal(context({ redirect_to: "https://example.net/auth/callback?next=/admin/hq" }).next, "/dashboard");
  assert.equal(context({ redirect_to: `${origin}/auth/callback?next=https%3A%2F%2Fexample.net` }).next, "/dashboard");
  assert.equal(context({ next: `${origin}/pricing?checkout=1` }).next, "/pricing?checkout=1");
});
