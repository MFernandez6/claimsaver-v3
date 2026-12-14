import assert from "node:assert/strict";
import test from "node:test";
import { createApiClient } from "./api-client";

test("GET can request a fresh, cancellable response without dropping session credentials", async (t) => {
  const controller = new AbortController();
  const fetch = t.mock.method(globalThis, "fetch", async (_input: RequestInfo | URL, _init?: RequestInit) =>
    Response.json({ data: { count: 2 } }));
  const api = createApiClient({ baseUrl: "https://example.test/" });

  assert.deepEqual(await api.get("/overview", { cache: "no-store", signal: controller.signal }), { count: 2 });
  const [url, init] = fetch.mock.calls[0].arguments;
  assert.equal(url, "https://example.test/overview");
  assert.equal(init?.cache, "no-store");
  assert.equal(init?.signal, controller.signal);
  assert.equal(init?.credentials, "include");
  assert.equal(init?.method, undefined);
});
