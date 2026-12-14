import assert from "node:assert/strict";
import test from "node:test";
import { analyzeLiveBrief, hasDeskMetrics, loadLiveBrief, metricsForDesk } from "./live-brief-data";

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
    [overviewPath]: { actor: { role: "OWNER" }, counts: { leads14daysWeek: 3, openTickets: 2, usersNewWeek: 4, pendingDeletions: 1 } },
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
    [3, "/admin/leads"], [4, "/admin"], [2, "/admin/support"], [1, "/admin/privacy"], [1, "/admin/pilots"], [2, "/admin/pilots"],
  ]);
  assert.deepEqual(analyzeLiveBrief(metrics).followUps.map(({ title, href }) => [title, href]), [
    ["1 unfinished deletion request", "/admin/privacy"],
    ["1 pilot without a signed BAA", "/admin/pilots"],
    ["2 unclosed support tickets", "/admin/support"],
    ["2 pilots in the conversion window", "/admin/pilots"],
  ]);
  assert.deepEqual(metricsForDesk("support", metrics).map(({ id, count }) => [id, count]), [["tickets", 2]]);
  assert.deepEqual(metricsForDesk("ops", metrics).map(({ id, count }) => [id, count]), [["pilot-agreements", 1], ["pilot-conversions", 2]]);
  assert.equal(metricsForDesk("admin-console", metrics), metrics);
  assert.deepEqual(metricsForDesk("engineering", metrics), []);
  assert.deepEqual(analyzeLiveBrief(metricsForDesk("support", metrics)).followUps.map(({ id }) => id), ["tickets"]);
});

test("support briefing never requests or links to the owner-only pilot tracker", async () => {
  const { get, calls } = sources({
    [overviewPath]: { actor: { role: "SUPPORT" }, counts: { leads14daysWeek: 0, openTickets: 0, usersNewWeek: 0, pendingDeletions: 0 } },
  });
  const metrics = await loadLiveBrief(get);
  assert.deepEqual(calls, [overviewPath]);
  assert.deepEqual(metrics.map(({ count, href }) => [count, href]), [[0, "/admin/leads"], [0, "/admin"], [0, "/admin/support"], [0, "/admin/privacy"]]);
  assert.deepEqual(analyzeLiveBrief(metrics), { followUps: [], unavailable: [] });
  assert.deepEqual(metricsForDesk("ops", metrics), []);
  assert.deepEqual(metricsForDesk("support", metrics).map(({ count }) => count), [0]);
});

test("dashboard availability can be shown before loading counts without assuming access", () => {
  assert.equal(hasDeskMetrics("admin-console"), true);
  assert.equal(hasDeskMetrics("support"), true);
  assert.equal(hasDeskMetrics("ops"), true);
  assert.equal(hasDeskMetrics("engineering"), false);
  assert.deepEqual(metricsForDesk("ops", []), []);
});

test("unavailable sources stay distinct from real zeros while successful metrics still appear", async () => {
  const { get } = sources({
    [overviewPath]: {
      actor: { role: "OWNER" },
      counts: { leads14daysWeek: 0, openTickets: 1, usersNewWeek: 0, pendingDeletions: 0 },
      unavailableCounts: { leads14daysWeek: true, openTickets: false },
    },
  });
  const metrics = await loadLiveBrief(get);
  assert.deepEqual(metrics.map(({ count }) => count), [null, 0, 1, 0, null, null]);
  const analysis = analyzeLiveBrief(metrics);
  assert.deepEqual(analysis.followUps.map(({ title }) => title), ["1 unclosed support ticket"]);
  assert.deepEqual(analysis.unavailable.map(({ id }) => id), ["leads", "pilot-agreements", "pilot-conversions"]);
  assert.deepEqual(metricsForDesk("growth", metrics).map(({ count }) => count), [null]);
});

test("a failed overview request stops the live briefing", async () => {
  const { get, calls } = sources({});
  await assert.rejects(loadLiveBrief(get), /Source unavailable/);
  assert.deepEqual(calls, [overviewPath]);
});
