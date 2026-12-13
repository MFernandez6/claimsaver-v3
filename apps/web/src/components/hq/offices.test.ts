import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceRequest, chairmanSnapshot, createRequest, DEPARTMENTS, directReports, FLOORS, inferTopic, OFFICE_BY_ID, OFFICES,
  officeReply, PEOPLE, PERSON_BY_ID, PROMPTS, reportingChain, requestAction, requestText, REQUEST_LIMIT,
} from "./offices";

test("each office is distinct and has a briefing and a reachable handoff", () => {
  assert.equal(new Set(OFFICES.map((office) => office.id)).size, OFFICES.length);
  assert.equal(new Set(PEOPLE.map((person) => person.name)).size, PEOPLE.length);
  assert.equal(new Set(PEOPLE.map((person) => person.id)).size, PEOPLE.length);
  assert.equal(OFFICES.length, 14);
  for (const floor of FLOORS) assert.ok(OFFICES.some((office) => office.floor === floor.id));
  for (const office of OFFICES) {
    assert.notEqual(office.id, office.next);
    assert.ok(OFFICE_BY_ID[office.next]);
    assert.ok(officeReply(office.id, "handoff").includes(OFFICE_BY_ID[office.next].room));
    if (office.id !== "ceo") assert.equal(officeReply(office.id, "update"), office.briefing);
    assert.ok(officeReply(office.id, "priority").includes(office.priority));
    assert.ok(officeReply(office.id, "blockers").includes(office.blocker));
  }
});

test("the chairman has one CEO and every department has an intact reporting chain", () => {
  assert.equal(PERSON_BY_ID.chair.name, "Miguel A. Fernandez");
  assert.equal(PERSON_BY_ID.chair.reportsTo, null);
  assert.deepEqual(directReports("chair").map((person) => person.name), ["Michael Scott"]);
  assert.deepEqual(directReports("ceo").map((person) => person.id), DEPARTMENTS.map((office) => office.id));
  assert.equal(directReports("ceo").length, 12);
  for (const office of DEPARTMENTS) {
    const chain = reportingChain(`${office.id}-employee`);
    assert.deepEqual(chain.map((id) => PERSON_BY_ID[id].level), ["Chairman", "CEO", "Executive", "Director", "Supervisor", "Employee"]);
    assert.ok(chain.slice(2).every((id) => PERSON_BY_ID[id].officeId === office.id));
  }
  assert.match(officeReply("finance-employee", "priority"), /match up the receipts.*Angela/);
  assert.match(officeReply("finance-employee", "handoff"), /I report to Angela Martin/);
});

test("employee instructions delegate down, report back in reverse, and land in the CEO brief", () => {
  let task = createRequest("1", "Verify demo receipts", "finance-employee");
  assert.deepEqual(task.route, ["ceo", "finance", "finance-director", "finance-supervisor", "finance-employee"]);
  assert.equal(requestAction(task), "Pass to David Wallace");
  for (let step = 1; step <= 4; step += 1) {
    task = advanceRequest(task);
    assert.equal(task.step, step);
    assert.equal(task.phase, "delegating");
  }
  assert.equal(requestAction(task), "Complete and report to Angela Martin");
  task = advanceRequest(task, "  All demo receipts matched. ");
  for (let step = 3; step >= 0; step -= 1) {
    assert.equal(task.phase, "reporting");
    assert.equal(task.step, step);
    assert.equal(chairmanSnapshot([task]).briefed.length, 0);
    task = advanceRequest(task);
  }
  assert.equal(task.phase, "briefed");
  assert.equal(chairmanSnapshot([task]).briefed[0]?.outcome, "All demo receipts matched.");
  assert.match(officeReply("ceo", "update", [task]), /0 open tasks and 1 result in your brief/);
  task = advanceRequest(task);
  assert.equal(task.step, 0);
  assert.equal(task.phase, "delegating");
  assert.equal(task.outcome, undefined);
});

test("a CEO-only instruction can be completed without phony delegates", () => {
  const task = createRequest("2", "Set the board agenda", "ceo");
  assert.deepEqual(task.route, ["ceo"]);
  assert.equal(requestAction(task), "Complete and add to brief");
  assert.equal(advanceRequest(task).phase, "briefed");
});

test("typed questions match the advertised topics without pretending to answer unrelated requests", () => {
  for (const prompt of PROMPTS) assert.equal(inferTopic(prompt.label), prompt.topic);
  assert.equal(inferTopic("What issues are blocking the pilot?"), "blockers");
  assert.equal(inferTopic("Where are the partner dependencies?"), "handoff");
  assert.equal(inferTopic("How is it going with the pilot?"), "update");
  assert.equal(inferTopic("Change someone’s worksheet"), null);
  assert.match(officeReply("product", null), /give you an update.*choose Assign a task/);
});

test("request copy is trimmed and capped even if submitted outside the input", () => {
  assert.equal(requestText("   "), "");
  assert.equal(requestText("  Review the mobile upload flow. \n"), "Review the mobile upload flow.");
  assert.equal(requestText("x".repeat(REQUEST_LIMIT + 1)).length, REQUEST_LIMIT);
});
