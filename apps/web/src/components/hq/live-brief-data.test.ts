import assert from "node:assert/strict";
import test from "node:test";
import { loadLiveBrief } from "./live-brief-data";

const overviewPath = "/api/v1/admin/overview";
const pilotsPath = "/api/v1/admin/pilots";

function sources(responses: Record<string, unknown>) {
  const calls: string[] = [];
  return {
    calls,
    async get<T>(path: string): Promise<T> {
      calls.push(path);
      if (!(path in responses)) throw new Error("Source unavailable");
      return responses[path] as T;
    },
  };
}

test("owner brief shows dashboard counts and flags pilots using tracker status", async () => {
  const { get, calls } = sources({
    [overviewPath]: { actor: { role: "OWNER" }, counts: { leads14daysWeek: 3, openTickets: 2 } },
    [pilotsPath]: {
      pilots: [
        { baaStatus: "SIGNED", conversionAsk: false },
        { baaStatus: "PENDING", conversionAsk: true },
        { baaStatus: "SIGNED", conversionAsk: true },
      ],
    },
  });
  const metrics = await loadLiveBrief(get);
  assert.deepEqual(calls, [overviewPath, pilotsPath]);
  assert.deepEqual(metrics.map(({ count, href }) => [count, href]), [
    [3, "/admin/leads"], [2, "/admin/support"], [1, "/admin/pilots"], [2, "/admin/pilots"],
  ]);
});

test("support briefing never requests or links to the owner-only pilot tracker", async () => {
  const { get, calls } = sources({
    [overviewPath]: { actor: { role: "SUPPORT" }, counts: { leads14daysWeek: 0, openTickets: 0 } },
  });
  const metrics = await loadLiveBrief(get);
  assert.deepEqual(calls, [overviewPath]);
  assert.deepEqual(metrics.map(({ count, href }) => [count, href]), [[0, "/admin/leads"], [0, "/admin/support"]]);
});

test("unavailable sources stay distinct from real zeros while successful metrics still appear", async () => {
  const { get } = sources({
    [overviewPath]: {
      actor: { role: "OWNER" },
      counts: { leads14daysWeek: 0, openTickets: 0 },
      unavailableCounts: { leads14daysWeek: true, openTickets: false },
    },
  });
  const metrics = await loadLiveBrief(get);
  assert.deepEqual(metrics.map(({ count }) => count), [null, 0, null, null]);
});

test("a failed overview request stops the live briefing", async () => {
  const { get, calls } = sources({});
  await assert.rejects(loadLiveBrief(get), /Source unavailable/);
  assert.deepEqual(calls, [overviewPath]);
});
