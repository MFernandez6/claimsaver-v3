import assert from "node:assert/strict";
import test from "node:test";
import {
  ADMIN_ABSOLUTE_MS,
  ADMIN_IDLE_MS,
  adminSessionState,
  mfaPath,
  remainingMs,
} from "./admin-session";
import { adminNextPath } from "./next-path";

test("admin session is ok inside idle and absolute windows", () => {
  const now = 1_000_000_000;
  assert.equal(adminSessionState(now, now, now), "ok");
  assert.equal(adminSessionState(now - ADMIN_IDLE_MS + 1, now, now), "ok");
});

test("idle and absolute expiry are distinct", () => {
  const now = 1_000_000_000;
  assert.equal(adminSessionState(now - ADMIN_IDLE_MS - 1, now, now), "idle");
  assert.equal(adminSessionState(now, now - ADMIN_ABSOLUTE_MS - 1, now), "absolute");
  assert.equal(adminSessionState(0, now, now), "missing");
});

test("remainingMs floors at zero", () => {
  assert.equal(remainingMs(100, 50, 200), 0);
  assert.equal(remainingMs(100, 150, 200), 50);
});

test("admin verification keeps the requested console page and timeout reason", () => {
  const next = "/admin/hq?office=website";
  const path = new URL(mfaPath("idle", next), "https://www.claimsaverplus.com");
  assert.equal(path.pathname, "/admin/mfa");
  assert.equal(path.searchParams.get("reason"), "idle");
  assert.equal(adminNextPath(path.searchParams.get("next")), next);
  assert.equal(mfaPath("missing", "/admin"), "/admin/mfa");
});

test("admin verification only continues to a console page, not another site or MFA again", () => {
  for (const next of ["/dashboard", "/admin/mfa", "/admin/mfa/", "https://example.net/admin"]) {
    assert.equal(adminNextPath(next), "/admin");
    assert.equal(mfaPath("missing", next), "/admin/mfa");
  }
});
