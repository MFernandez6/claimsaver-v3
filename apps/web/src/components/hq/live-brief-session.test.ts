import assert from "node:assert/strict";
import test from "node:test";
import type { BriefMetric } from "./live-brief-data";
import { createLiveBriefSession, type LiveBriefSnapshot } from "./live-brief-session";

const ticketCount = (count: number): BriefMetric[] => [
  { id: "tickets", label: "Unclosed support tickets", count, href: "/admin/support", source: "Support dashboard" },
];

test("the first view loads once and the CEO brief reuses the same in-flight and completed snapshot", async () => {
  let calls = 0;
  let finish!: (metrics: BriefMetric[]) => void;
  const checkedAt = new Date("2026-12-14T00:00:00Z");
  const session = createLiveBriefSession(() => {
    calls++;
    return new Promise((resolve) => { finish = resolve; });
  }, () => checkedAt);

  const analysis: LiveBriefSnapshot[] = [];
  const ceoBrief: LiveBriefSnapshot[] = [];
  const unsubscribe = session.subscribe(() => analysis.push(session.getSnapshot()));
  const refresh = session.refresh();
  await session.refresh("if-idle"); // Open the CEO brief while analysis is loading.
  session.subscribe(() => ceoBrief.push(session.getSnapshot()));

  assert.equal(calls, 1);
  assert.equal(session.getSnapshot().status, "loading");
  finish(ticketCount(2));
  await refresh;
  await session.refresh("if-idle"); // Reopen the CEO brief with the completed snapshot.
  assert.equal(calls, 1);
  assert.equal(analysis.at(-1), ceoBrief.at(-1));
  assert.deepEqual(session.getSnapshot(), { status: "ready", metrics: ticketCount(2), checkedAt });

  unsubscribe();
  const second = session.refresh();
  finish(ticketCount(5));
  await second;
  assert.equal(calls, 2);
  assert.deepEqual(ceoBrief.at(-1), { status: "ready", metrics: ticketCount(5), checkedAt });
  assert.deepEqual(analysis.at(-1), { status: "ready", metrics: ticketCount(2), checkedAt });
});

test("a failed refresh clears old counts until an explicit retry succeeds", async () => {
  let fail = false;
  const session = createLiveBriefSession(async () => {
    if (fail) throw new Error("Session expired");
    return ticketCount(1);
  });
  await session.refresh("if-idle"); // CEO brief is opened before analysis.
  assert.equal(session.getSnapshot().status, "ready");
  fail = true;
  await session.refresh();
  assert.deepEqual(session.getSnapshot(), { status: "error" });
  fail = false;
  await session.refresh("if-idle");
  assert.equal(session.getSnapshot().status, "error");
  await session.refresh();
  assert.equal(session.getSnapshot().status, "ready");
});

test("leaving HQ cancels the pending check and discards late results", async () => {
  let signal!: AbortSignal;
  let finish!: (metrics: BriefMetric[]) => void;
  const session = createLiveBriefSession((activeSignal) => {
    signal = activeSignal;
    return new Promise((resolve) => { finish = resolve; });
  });
  const refresh = session.refresh();
  session.cancel();
  assert.ok(signal.aborted);
  finish(ticketCount(2));
  await refresh;
  assert.deepEqual(session.getSnapshot(), { status: "idle" });
});
