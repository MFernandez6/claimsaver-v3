import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceRequest, chairmanSnapshot, createRequest, DEPARTMENTS, directReports, findPeople, FLOORS, inferTopic, OFFICE_BY_ID, OFFICES,
  officeReply, PEOPLE, PERSON_BY_ID, PROMPTS, reportingChain, requestAction, requestText, REQUEST_LIMIT, WEBSITE_PROMPT,
} from "./offices";

test("elevator floors are listed in ascending order, starting with Website Operations", () => {
  assert.deepEqual(FLOORS.map(({ number, id }) => `${number}:${id}`), ["1:website", "2:customer", "3:technology", "4:executive"]);
});

test("the fictional cast and offices remain distinct, without seeded work or status", () => {
  assert.equal(new Set(OFFICES.map((office) => office.id)).size, OFFICES.length);
  assert.equal(new Set(PEOPLE.map((person) => person.name)).size, PEOPLE.length);
  assert.equal(new Set(PEOPLE.map((person) => person.id)).size, PEOPLE.length);
  assert.equal(OFFICES.length, 21);
  for (const floor of FLOORS) assert.ok(OFFICES.some((office) => office.floor === floor.id));
  for (const office of OFFICES) {
    for (const field of ["status", "metric", "briefing", "priority", "blocker", "handoff"]) {
      assert.equal(field in office, false);
    }
  }
  assert.ok(PEOPLE.every((person) => !("work" in person)));
  assert.deepEqual(chairmanSnapshot([]), { inFlight: [], briefed: [] });
});

test("the chairman has one CEO and every department has an intact reporting chain", () => {
  assert.equal(PERSON_BY_ID.chair.name, "Miguel A. Fernandez");
  assert.equal(PERSON_BY_ID.chair.reportsTo, null);
  assert.deepEqual(directReports("chair").map((person) => person.name), ["Michael Scott"]);
  assert.deepEqual(directReports("ceo").map((person) => person.id), DEPARTMENTS.map((office) => office.id));
  assert.equal(directReports("ceo").length, 19);
  for (const office of DEPARTMENTS) {
    const chain = reportingChain(`${office.id}-employee`);
    assert.deepEqual(chain.map((id) => PERSON_BY_ID[id].level), ["Chairman", "CEO", "Executive", "Director", "Supervisor", "Employee"]);
    assert.ok(chain.slice(2).every((id) => PERSON_BY_ID[id].officeId === office.id));
  }
  assert.match(officeReply("finance-employee", "handoff"), /I report to Angela Martin/);
});

test("Website Operations has staffed offices for real routes and participates in the task chain", () => {
  const offices = DEPARTMENTS.filter((office) => office.floor === "website");
  assert.deepEqual(offices.map((office) => office.pages?.[0]?.path), [
    "/claims-clinic-outreach", "/clinic-demo", "/14days", "/admin", "/pricing", "/learning-center", "/contact",
  ]);
  assert.equal(OFFICE_BY_ID["outreach-desk"].pages?.[0].access, "Staff");
  assert.equal(OFFICE_BY_ID["admin-console"].pages?.[0].access, "Staff");
  assert.equal(OFFICE_BY_ID["clinic-demo"].pages?.find((page) => page.path === "/demo")?.access, "Public");
  for (const office of offices) {
    const pages = office.pages ?? [];
    for (const { path } of pages) {
      assert.equal(findPeople(path)[0]?.officeId, office.id);
    }
    const reply = officeReply(`${office.id}-employee`, "pages");
    for (const { path } of pages.slice(0, 3)) {
      assert.ok(reply.includes(`(${path})`));
    }
    if (pages.length > 3) assert.ok(reply.includes(`all ${pages.length} URLs`));
  }
  assert.equal(findPeople(" /CLINIC-DEMO ")[0]?.id, "clinic-demo");
  assert.equal(findPeople("https://www.claimsaverplus.com/demo/?utm_campaign=clinic")[0]?.id, "clinic-demo");
  assert.equal(findPeople("/clinic")[0]?.id, "clinic-demo");
  assert.equal(findPeople("/")[0]?.id, "contact");
  assert.equal(findPeople("Pam")[0]?.id, "product");
  assert.deepEqual(findPeople("  "), []);
  const task = createRequest("web-1", "Check public booking links", "clinic-demo-employee");
  assert.deepEqual(task.route, ["ceo", "clinic-demo", "clinic-demo-director", "clinic-demo-supervisor", "clinic-demo-employee"]);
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
  assert.equal(inferTopic(WEBSITE_PROMPT.label), WEBSITE_PROMPT.topic);
  assert.equal(inferTopic("What’s the URL?"), "pages");
  assert.equal(inferTopic("What issues are blocking the pilot?"), "blockers");
  assert.equal(inferTopic("Where are the partner dependencies?"), "handoff");
  assert.equal(inferTopic("How is it going with the pilot?"), "update");
  assert.equal(inferTopic("Change someone’s worksheet"), null);
  assert.match(officeReply("product", null), /navigate the HQ reporting lines and website directory/);
});

test("operational questions point to the live snapshot instead of making up department reports", () => {
  for (const person of ["ceo", "support", "support-employee", "legal", "admin-console"] as const) {
    for (const topic of ["update", "priority", "blockers"] as const) {
      assert.equal(officeReply(person, topic), "Open Live analysis or the CEO brief for the latest dashboard counts and follow-ups. This desk chat doesn’t generate operational reports.");
      assert.match(officeReply(person, topic, true), /preview doesn’t load operational data/);
    }
  }
});

test("request copy is trimmed and capped even if submitted outside the input", () => {
  assert.equal(requestText("   "), "");
  assert.equal(requestText("  Review the mobile upload flow. \n"), "Review the mobile upload flow.");
  assert.equal(requestText("x".repeat(REQUEST_LIMIT + 1)).length, REQUEST_LIMIT);
});
