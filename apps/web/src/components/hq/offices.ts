import { WEBSITE_DEPARTMENTS } from "./website-offices";
import { normalizeWebsiteQuery, pageMatchesQuery, WEBSITE_ROUTES, type WebsitePage } from "./website-routes";

export type WebsiteOfficeId = "outreach-desk" | "clinic-demo" | "ad-campaign" | "admin-console" | "pricing" | "education" | "contact";
export type OfficeId = "chair" | "ceo" | "finance" | "ops" | "legal" | "strategy" |
  "engineering" | "it" | "security" | "product" | "growth" | "revenue" | "people" | "support" | WebsiteOfficeId;
export type FloorId = "executive" | "technology" | "customer" | "website";
export type OfficeStatus = "On track" | "Needs attention";
export type Furniture = "workbench" | "meeting" | "support" | "clinic" | "archive" | "servers";
export type DepartmentId = Exclude<OfficeId, "chair" | "ceo">;
type StaffLevel = "director" | "supervisor" | "employee";
export type PersonId = OfficeId | `${DepartmentId}-${StaffLevel}`;
export type PersonLevel = "Chairman" | "CEO" | "Executive" | "Director" | "Supervisor" | "Employee";
type Assignment = [name: string, title: string, work: string];

export type Office = {
  id: OfficeId;
  floor: FloorId;
  room: string;
  mapLabel: string;
  status: OfficeStatus;
  color: string;
  fixture: Furniture;
  metric: { value: string; label: string };
  briefing: string;
  priority: string;
  blocker: string;
  next: OfficeId;
  handoff: string;
  pages?: readonly WebsitePage[];
};

export type Department = Office & { id: DepartmentId; cast: [Assignment, Assignment, Assignment, Assignment] };

export const FLOORS = [
  { id: "website", number: "1", label: "Website Operations", description: "Meet the teams behind ClaimSaver+’s website pages and staff tools" },
  { id: "customer", number: "2", label: "Customers & People", description: "Marketing, Revenue, HR, and Customer Care" },
  { id: "technology", number: "3", label: "Technology", description: "Engineering, IT, Security, and Product" },
  { id: "executive", number: "4", label: "Executive", description: "The boardroom, CEO’s office, and corporate teams" },
] as const;

export const DEPARTMENTS: readonly Department[] = [
  {
    id: "finance", floor: "executive", room: "Finance", mapLabel: "CFO", status: "On track", color: "#80deae", fixture: "archive",
    metric: { value: "2", label: "finance checks ready for review" },
    briefing: "We’re on schedule to close the books. We’re matching software purchases to receipts and keeping optional services separate.",
    priority: "Reconcile checkout receipts against software access for the weekly close.",
    blocker: "Nothing is holding up the close. Engineering is double-checking that the last test purchase unlocked the workspace.",
    next: "engineering", handoff: "Engineering is checking that the test purchase unlocked the workspace.",
    cast: [
      ["David Wallace", "Chief Financial Officer", "Review the close and report material variances to Michael."],
      ["Oscar Martinez", "Director of Finance", "Match receipt totals against the workspace access report."],
      ["Angela Martin", "Accounting Supervisor", "Check which receipt entries need a second review."],
      ["Kevin Malone", "Accounting Associate", "Match up the receipts and tell Angela if anything is missing."],
    ],
  },
  {
    id: "ops", floor: "executive", room: "Operations", mapLabel: "COO", status: "Needs attention", color: "#fd9da7", fixture: "clinic",
    metric: { value: "1", label: "pilot awaiting agreement review" },
    briefing: "One clinic is ready to train its staff. We can do the training now, but enrollment has to wait for the signed agreement.",
    priority: "Rehearse the clinic staff handoff and validate the self-enrollment checklist.",
    blocker: "Legal still has the pilot agreement. The clinic can’t open enrollment until it’s signed.",
    next: "legal", handoff: "Confirm the clinic agreement with Legal before opening enrollment.",
    cast: [
      ["Dwight Schrute", "Chief Operating Officer", "Own pilot launch readiness and bring the agreement dependency to Michael."],
      ["Darryl Philbin", "Director of Operations", "Coordinate clinic training and agreement readiness across teams."],
      ["Roy Anderson", "Operations Supervisor", "Run through pilot staffing and the training checklist."],
      ["Madge Madsen", "Operations Coordinator", "Go through the clinic checklist and tell Roy what’s missing."],
    ],
  },
  {
    id: "legal", floor: "executive", room: "Legal & Compliance", mapLabel: "CLO", status: "Needs attention", color: "#f4cc77", fixture: "archive",
    metric: { value: "1", label: "clinic agreement in review" },
    briefing: "We’re reviewing the pilot agreement with the clinic. We’re also checking that staff can see a checklist’s progress without seeing what’s in the file.",
    priority: "Finish the agreement review and confirm the progress-only policy with Security.",
    blocker: "We’re still reviewing the agreement. Operations is waiting for the signature before it opens enrollment.",
    next: "security", handoff: "Have Security verify the clinic visibility checks against the progress-only policy.",
    cast: [
      ["Jan Levinson", "Chief Legal Officer & General Counsel", "Summarize agreement readiness and policy risks for Michael."],
      ["Gabe Lewis", "Director of Compliance", "Review the draft pilot agreement against the internal launch checklist."],
      ["Kendall", "Compliance Supervisor", "Track outstanding sign-offs and verify document ownership."],
      ["Hannah Smoterich-Barr", "Compliance Coordinator", "Put together the agreement checklist and tell Kendall what’s missing."],
    ],
  },
  {
    id: "strategy", floor: "executive", room: "Strategy", mapLabel: "CSO", status: "On track", color: "#22d3ee", fixture: "meeting",
    metric: { value: "3", label: "company priorities" },
    briefing: "We’re weighing three priorities: a simpler workspace, a clinic pilot, and a clearer path from the guide to signup.",
    priority: "Check whether the pilot and product milestones are still realistic.",
    blocker: "Nothing is blocked on our side. We’ll revisit the order of work if the pilot slips.",
    next: "ops", handoff: "Confirm whether pilot readiness changes the order of the next milestones.",
    cast: [
      ["Robert California", "Chief Strategy Officer", "Frame the tradeoffs between pilot timing and workspace improvements for Michael."],
      ["Jo Bennett", "Director of Corporate Strategy", "Check which proposed investments support the current milestones."],
      ["Charles Miner", "Strategy Supervisor", "Collect dependency dates and identify conflicting priorities."],
      ["Deangelo Vickers", "Strategy Analyst", "Update the initiative tracker and flag unresolved dependencies to Charles."],
    ],
  },
  {
    id: "engineering", floor: "technology", room: "Engineering", mapLabel: "CTO", status: "On track", color: "#7cbfff", fixture: "servers",
    metric: { value: "3 of 3", label: "release checks passed" },
    briefing: "Sign-in, uploads, and checkout all passed our test run. We’ll run the same checks before release.",
    priority: "Run the release smoke test and verify checkout-to-access latency.",
    blocker: "Nothing is blocking the release. We still owe it one final test run.",
    next: "product", handoff: "Confirm release checks with Product before rolling out workspace changes.",
    cast: [
      ["Ryan Howard", "Chief Technology Officer", "Give Michael a release-readiness decision based on the test results."],
      ["Nick", "Director of Engineering", "Review release checks and investigate any platform regression."],
      ["Clark Green", "Engineering Supervisor", "Coordinate the release smoke test and follow up on failures."],
      ["Nate Nickerson", "Engineering Associate", "Rerun the sign-in, upload, and checkout tests and send Clark the results."],
    ],
  },
  {
    id: "it", floor: "technology", room: "Information Systems", mapLabel: "CIO", status: "On track", color: "#76d9d4", fixture: "workbench",
    metric: { value: "4", label: "staff tool checks complete" },
    briefing: "The staff tools are ready. Next, we’ll practice setting up a new staff account and removing its access.",
    priority: "Walk through the staff access checklist and verify the tool inventory.",
    blocker: "Nothing is blocked. Security will take a look once we finish the account drill.",
    next: "security", handoff: "Review role-based internal tool access with Security.",
    cast: [
      ["Karen Filippelli", "Chief Information Officer", "Brief Michael on internal systems availability and staff access readiness."],
      ["Josh Porter", "Director of Information Systems", "Own the staff tooling inventory and reconcile access owners."],
      ["Devon White", "IT Supervisor", "Run a practice round of adding and removing staff accounts."],
      ["Jordan Garfield", "IT Support Associate", "Test the staff access checklist and tell Devon what needs fixing."],
    ],
  },
  {
    id: "security", floor: "technology", room: "Information Security", mapLabel: "CISO", status: "On track", color: "#60a5fa", fixture: "servers",
    metric: { value: "2", label: "access checks reviewed" },
    briefing: "We’re testing what staff and clinic users can see. We’re using test accounts, not claimant files.",
    priority: "Make sure the test clinic can see checklist progress without seeing claim contents.",
    blocker: "The tests are on track. We’re checking the clinic permissions with Legal before we sign off.",
    next: "legal", handoff: "We’re sending Legal the results of the clinic access checks.",
    cast: [
      ["Creed Bratton", "Chief Information Security Officer", "Escalate access findings and readiness to Michael."],
      ["Hank Tate", "Director of Information Security", "Review the clinic and internal staff access scenarios."],
      ["Hunter Raymond", "Security Operations Supervisor", "Coordinate the access review against the test checklist."],
      ["Rolf Ahl", "Security Analyst", "Check what the clinic can see and send the results to Hunter."],
    ],
  },
  {
    id: "product", floor: "technology", room: "Product Studio", mapLabel: "CPO", status: "On track", color: "#34d399", fixture: "workbench",
    metric: { value: "2", label: "workspace improvements in QA" },
    briefing: "We’re testing changes to the worksheet and document checklist. On phones, we’re paying extra attention to whether people can find the upload button.",
    priority: "Check that people can pick up where they left off on the worksheet, and make uploads easier to find.",
    blocker: "Nothing is blocking the release. We still need one more test on a small screen.",
    next: "support", handoff: "Walk Customer Care through worksheet and document changes before release.",
    cast: [
      ["Pam Beesly", "Chief Product Officer", "Own the workspace priorities and brief Michael on the next release."],
      ["Erin Hannon", "Director of Product", "Review what the new guidance does for the self-serve worksheet."],
      ["Pete Miller", "Product Supervisor", "Organize mobile QA and gather findings from Customer Care."],
      ["Cathy Simms", "Product Associate", "Try uploading a file on a phone and show Pete where it gets confusing."],
    ],
  },
  {
    id: "growth", floor: "customer", room: "Marketing & Education", mapLabel: "CMO", status: "On track", color: "#f6b971", fixture: "meeting",
    metric: { value: "24", label: "guide signups this week" },
    briefing: "Interest in the 14-day guide is steady. We’re making it clearer where to go after reading it.",
    priority: "Review guide-to-workspace links in English, Spanish, and French.",
    blocker: "Nothing is blocked. We still need to test the links in all three languages.",
    next: "product", handoff: "Share guide-to-workspace findings with Product so the team can tune onboarding.",
    cast: [
      ["Kelly Kapoor", "Chief Marketing Officer", "Tell Michael how many people read the guide and went on to sign up."],
      ["Andy Bernard", "Director of Marketing", "Review the next guide campaign and its handoff into onboarding."],
      ["Bob Vance", "Marketing Supervisor", "Check campaign links and the localized rollout checklist."],
      ["Meredith Palmer", "Marketing Associate", "Test the localized links and flag broken or confusing ones to Bob."],
    ],
  },
  {
    id: "revenue", floor: "customer", room: "Revenue & Partnerships", mapLabel: "CRO", status: "On track", color: "#78d7b4", fixture: "clinic",
    metric: { value: "3", label: "clinic prospects" },
    briefing: "We’re talking with three clinics. Our job is to show them the software; Operations decides when a clinic is ready to enroll.",
    priority: "Confirm which clinics are ready for a software walkthrough.",
    blocker: "The walkthroughs can go ahead. We’ll check with Operations before promising an enrollment date.",
    next: "ops", handoff: "Send Operations the walkthrough status and confirm who owns pilot follow-up.",
    cast: [
      ["Jim Halpert", "Chief Revenue Officer", "Report pilot pipeline progress and next actions to Michael."],
      ["Danny Cordray", "Director of Partnerships", "Check which clinics are ready to book a walkthrough."],
      ["Stanley Hudson", "Partnerships Supervisor", "Check walkthrough follow-ups and route readiness questions to Operations."],
      ["Todd Packer", "Partnerships Associate", "Update the simulated follow-up list and report gaps to Stanley."],
    ],
  },
  {
    id: "people", floor: "customer", room: "People & Culture", mapLabel: "CHRO", status: "On track", color: "#f7b3d3", fixture: "meeting",
    metric: { value: "2", label: "staff training modules ready" },
    briefing: "Our next training covers helping people with their accounts and what staff should leave out of internal notes.",
    priority: "Rehearse software-support boundaries with the new staff cohort.",
    blocker: "The training is ready. We’re finding a time that works for Customer Care.",
    next: "support", handoff: "Ask Customer Care for examples of software questions to use in training.",
    cast: [
      ["Holly Flax", "Chief Human Resources Officer", "Brief Michael on training readiness and staff onboarding."],
      ["Toby Flenderson", "Director of People Operations", "Review training for software-support and privacy boundaries."],
      ["Nellie Bertram", "People Operations Supervisor", "Share the training checklist and ask the team what’s unclear."],
      ["Val", "People Operations Coordinator", "Prepare the orientation materials and route updates to Nellie."],
    ],
  },
  {
    id: "support", floor: "customer", room: "Customer Care", mapLabel: "CCO", status: "Needs attention", color: "#fd9da7", fixture: "support",
    metric: { value: "5", label: "open support tickets" },
    briefing: "Most tickets are about signing in or finding the upload button. We’re collecting repeat questions so Product can see the pattern.",
    priority: "Triage account-access tickets and summarize repeat navigation questions.",
    blocker: "People are still missing the upload button on phones. We’ve asked Product to take a look.",
    next: "product", handoff: "Share recurring software issues with Product without including claimant details.",
    cast: [
      ["Phyllis Vance", "Chief Customer Officer", "Escalate customer experience blockers and staffing needs to Michael."],
      ["A.J.", "Director of Customer Care", "Review recurring software support questions and highlight product feedback."],
      ["Lonny Collins", "Customer Care Supervisor", "Sort the support queue and send repeat issues to the teams that can fix them."],
      ["Isabel Poreba", "Customer Care Associate", "Summarize where customers get stuck without sharing their details."],
    ],
  },
  ...WEBSITE_DEPARTMENTS.map((office) => {
    const pages = WEBSITE_ROUTES[office.id];
    return { ...office, pages, metric: { value: String(pages.length), label: "URLs at this desk" } };
  }),
];

const governance: Office[] = [
  {
    id: "chair", floor: "executive", room: "Chairman’s Office", mapLabel: "Chairman", status: "On track", color: "#ffdb86", fixture: "meeting",
    metric: { value: "1", label: "direct report to the Chairman" },
    briefing: "This is your office. Michael brings you updates from every department and flags the decisions that need your attention.",
    priority: "Review the CEO’s briefing and set direction for the company.",
    blocker: "The CEO owns operational escalations and brings board-level decisions here.",
    next: "ceo", handoff: "Give Michael direction and let him carry it through the reporting chain.",
  },
  {
    id: "ceo", floor: "executive", room: "CEO’s Office", mapLabel: "CEO", status: "Needs attention", color: "#0d9488", fixture: "meeting",
    metric: { value: String(DEPARTMENTS.length), label: "executives reporting to the CEO" },
    briefing: "Morning, Chairman. I checked in with all the chiefs. The clinic pilot is waiting on a signature, and people are having trouble finding uploads on their phones. I’ve got the details in your brief.",
    priority: "Get the clinic agreement signed and make the upload button easier to find on phones.",
    blocker: "The clinic can’t open enrollment until the agreement is signed. Product is looking into the upload issue Customer Care flagged.",
    next: "ops", handoff: "Start with Dwight for pilot readiness, then follow his handoff to Legal.",
  },
];

export const OFFICES = [...governance, ...DEPARTMENTS];
export const OFFICE_BY_ID = Object.fromEntries(OFFICES.map((office) => [office.id, office])) as Record<OfficeId, Office>;

export type Person = {
  id: PersonId;
  name: string;
  title: string;
  level: PersonLevel;
  officeId: OfficeId;
  reportsTo: PersonId | null;
  work: string;
  variant: number;
  skin: string;
  hair: string;
};

const SKINS = ["#e6ae88", "#b67759", "#d39770", "#f0bf9d", "#8e5944", "#d69e78"];
const HAIR = ["#35263b", "#30283b", "#664239", "#c5a270", "#49384c", "#523f40"];
const LEVELS = ["Executive", "Director", "Supervisor", "Employee"] as const;
const SUFFIXES = ["", "-director", "-supervisor", "-employee"] as const;

function person(id: PersonId, officeId: OfficeId, level: PersonLevel, reportsTo: PersonId | null, [name, title, work]: Assignment, index: number): Person {
  const variant = index % SKINS.length;
  return { id, officeId, level, reportsTo, name, title, work, variant, skin: SKINS[variant], hair: HAIR[variant] };
}

export const PEOPLE: readonly Person[] = [
  person("chair", "chair", "Chairman", null, ["Miguel A. Fernandez", "Chairman of the Board", "Set direction and review the CEO’s company brief."], 1),
  person("ceo", "ceo", "CEO", "chair", ["Michael Scott", "Chief Executive Officer", "Turn the chiefs’ updates into one clear operating brief for the Chairman."], 5),
  ...DEPARTMENTS.flatMap((department, start) => department.cast.map((assignment, index) => {
    const id = `${department.id}${SUFFIXES[index]}` as PersonId;
    const manager = index === 0 ? "ceo" : `${department.id}${SUFFIXES[index - 1]}` as PersonId;
    return person(id, department.id, LEVELS[index], manager, assignment, start + index + 2);
  })),
];
export const PERSON_BY_ID = Object.fromEntries(PEOPLE.map((entry) => [entry.id, entry])) as Record<PersonId, Person>;

export function directReports(manager: PersonId) {
  return PEOPLE.filter((entry) => entry.reportsTo === manager);
}

export function findPeople(query: string) {
  const normalized = normalizeWebsiteQuery(query);
  const terms = normalized.split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const exactPath = normalized.startsWith("/") && OFFICES.some((office) => office.pages?.some((page) => page.path === normalized));
  return PEOPLE.filter((person) => {
    const office = OFFICE_BY_ID[person.officeId];
    if (exactPath) return office.pages?.some((page) => page.path === normalized);
    const searchable = `${person.name} ${person.title} ${office.room} ${office.mapLabel}`.toLowerCase();
    return terms.every((term) => searchable.includes(term)) ||
      office.pages?.some((page) => pageMatchesQuery(page, normalized, office.room));
  });
}

export function personalFocus(entry: Person) {
  return `My job today is to ${entry.work[0].toLowerCase()}${entry.work.slice(1)}`;
}

/** Returns the reporting chain from the board down to this person, inclusive. */
export function reportingChain(id: PersonId): PersonId[] {
  const manager = PERSON_BY_ID[id].reportsTo;
  return manager ? [...reportingChain(manager), id] : [id];
}

export const PROMPTS = [
  { label: "What’s new?", topic: "update" },
  { label: "What’s next?", topic: "priority" },
  { label: "What’s blocked?", topic: "blockers" },
  { label: "Who’s involved?", topic: "handoff" },
] as const;
export const WEBSITE_PROMPT = { label: "Which pages do you cover?", topic: "pages" } as const;
export type BriefingTopic = (typeof PROMPTS)[number]["topic"] | typeof WEBSITE_PROMPT.topic;

export type HQRequest = {
  id: string;
  text: string;
  route: PersonId[];
  step: number;
  phase: "delegating" | "reporting" | "briefed";
  outcome?: string;
};

export function createRequest(id: string, text: string, assignee: Exclude<PersonId, "chair">): HQRequest {
  return { id, text, route: reportingChain(assignee).slice(1), step: 0, phase: "delegating" };
}

export function advanceRequest(task: HQRequest, outcome?: string): HQRequest {
  if (task.phase === "briefed") return { ...task, step: 0, phase: "delegating", outcome: undefined };
  if (task.phase === "reporting") {
    return task.step > 0 ? { ...task, step: task.step - 1 } : { ...task, phase: "briefed" };
  }
  if (task.step < task.route.length - 1) return { ...task, step: task.step + 1 };
  return {
    ...task,
    step: Math.max(0, task.step - 1),
    phase: task.step === 0 ? "briefed" : "reporting",
    outcome: requestText(outcome ?? "") || undefined,
  };
}

export function requestAction(task: HQRequest) {
  if (task.phase === "briefed") return "Reopen task";
  if (task.phase === "reporting") return task.step > 0
    ? `Report to ${PERSON_BY_ID[task.route[task.step - 1]].name}` : "Add to CEO brief";
  if (task.step < task.route.length - 1) return `Pass to ${PERSON_BY_ID[task.route[task.step + 1]].name}`;
  return task.step === 0 ? "Complete and add to brief" : `Complete and report to ${PERSON_BY_ID[task.route[task.step - 1]].name}`;
}

export function chairmanSnapshot(requests: readonly HQRequest[]) {
  return {
    attention: DEPARTMENTS.filter((department) => department.status === "Needs attention"),
    inFlight: requests.filter((request) => request.phase !== "briefed"),
    briefed: requests.filter((request) => request.phase === "briefed"),
  };
}

export function inferTopic(text: string): BriefingTopic | null {
  const prompt = text.toLowerCase();
  if (/\b(block(?:er|ers|ed|ing)?|risks?|stuck|waiting|issues?)\b/.test(prompt)) return "blockers";
  if (/\b(handoffs?|dependenc(?:y|ies)|partners?|involved|coordinate|handover|reports? to|work with)\b/.test(prompt)) return "handoff";
  if (/\b(priorit(?:y|ies)|next|focus|first)\b/.test(prompt)) return "priority";
  if (/\b(?:which|what) (?:website |web )?(?:pages?|links?|urls?)\b|\b(?:what(?:['’]s| is)|where(?:['’]s| is)) (?:the |your )?(?:url|link)\b/.test(prompt)) return "pages";
  if (/\b(update|status|brief(?:ing)?|progress|metrics?|standing|new)\b/.test(prompt) || /\bhow (?:are|is)\b/.test(prompt)) return "update";
  return null;
}

export function officeReply(personId: PersonId, topic: BriefingTopic | null, requests: readonly HQRequest[] = []): string {
  const speaker = PERSON_BY_ID[personId];
  const office = OFFICE_BY_ID[speaker.officeId];
  if (topic === "pages" && office.pages?.length) {
    const examples = office.pages.slice(0, 3).map(({ path, label }) => `${label} (${path})`).join(", ");
    const extra = office.pages.length > 3 ? ` Our desk lists all ${office.pages.length} URLs.` : "";
    return `Our desk covers ${examples}.${extra} Check Website pages for links and access notes.`;
  }
  if (topic === "priority") return personId === office.id ? office.priority : personalFocus(speaker);
  if (topic === "blockers") return speaker.reportsTo && personId !== office.id
    ? `${office.blocker} I’ll keep ${PERSON_BY_ID[speaker.reportsTo].name.split(" ")[0]} posted.` : office.blocker;
  if (topic === "handoff") return speaker.reportsTo && personId !== office.id
    ? `I report to ${PERSON_BY_ID[speaker.reportsTo].name}. Our team is working with ${OFFICE_BY_ID[office.next].room} on the next step.`
    : `${office.handoff} You can follow up with ${OFFICE_BY_ID[office.next].room}.`;
  if (topic === "update") {
    if (personId === "ceo") {
      const { attention, inFlight, briefed } = chairmanSnapshot(requests);
      return `I heard from all ${DEPARTMENTS.length} chiefs. I’d check in with ${attention.map((entry) => entry.room).join(", ")}. You have ${inFlight.length} open ${inFlight.length === 1 ? "task" : "tasks"} and ${briefed.length} ${briefed.length === 1 ? "result" : "results"} in your brief.`;
    }
    return personId === office.id
      ? office.briefing
      : `${personalFocus(speaker)} ${office.briefing}`;
  }
  return "I can give you an update, tell you what’s next, or point you to the right person. If you want me to take on a task, choose Assign a task.";
}

export const REQUEST_LIMIT = 400;

export function requestText(value: string) {
  return value.trim().slice(0, REQUEST_LIMIT);
}
