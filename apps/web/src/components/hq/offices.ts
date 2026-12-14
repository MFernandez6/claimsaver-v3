import { WEBSITE_DEPARTMENTS } from "./website-offices";
import { normalizeWebsiteQuery, pageMatchesQuery, WEBSITE_ROUTES, type WebsitePage } from "./website-routes";

export type WebsiteOfficeId = "outreach-desk" | "clinic-demo" | "ad-campaign" | "admin-console" | "pricing" | "education" | "contact";
export type OfficeId = "chair" | "ceo" | "finance" | "ops" | "legal" | "strategy" |
  "engineering" | "it" | "security" | "product" | "growth" | "revenue" | "people" | "support" | WebsiteOfficeId;
export type FloorId = "executive" | "technology" | "customer" | "website";
export type Furniture = "workbench" | "meeting" | "support" | "clinic" | "archive" | "servers";
export type DepartmentId = Exclude<OfficeId, "chair" | "ceo">;
type StaffLevel = "director" | "supervisor" | "employee";
export type PersonId = OfficeId | `${DepartmentId}-${StaffLevel}`;
export type PersonLevel = "Chairman" | "CEO" | "Executive" | "Director" | "Supervisor" | "Employee";
type StaffProfile = [name: string, title: string];

export type Office = {
  id: OfficeId;
  floor: FloorId;
  room: string;
  mapLabel: string;
  color: string;
  fixture: Furniture;
  pages?: readonly WebsitePage[];
};

export type Department = Office & { id: DepartmentId; cast: [StaffProfile, StaffProfile, StaffProfile, StaffProfile] };

export const FLOORS = [
  { id: "website", number: "1", label: "Website Operations", description: "Meet the teams behind ClaimSaver+’s website pages and staff tools" },
  { id: "customer", number: "2", label: "Customers & People", description: "Marketing, Revenue, HR, and Customer Care" },
  { id: "technology", number: "3", label: "Technology", description: "Engineering, IT, Security, and Product" },
  { id: "executive", number: "4", label: "Executive", description: "The boardroom, CEO’s office, and corporate teams" },
] as const;

export const DEPARTMENTS: readonly Department[] = [
  {
    id: "finance", floor: "executive", room: "Finance", mapLabel: "CFO", color: "#80deae", fixture: "archive",
    cast: [
      ["David Wallace", "Chief Financial Officer"],
      ["Oscar Martinez", "Director of Finance"],
      ["Angela Martin", "Accounting Supervisor"],
      ["Kevin Malone", "Accounting Associate"],
    ],
  },
  {
    id: "ops", floor: "executive", room: "Operations", mapLabel: "COO", color: "#fd9da7", fixture: "clinic",
    cast: [
      ["Dwight Schrute", "Chief Operating Officer"],
      ["Darryl Philbin", "Director of Operations"],
      ["Roy Anderson", "Operations Supervisor"],
      ["Madge Madsen", "Operations Coordinator"],
    ],
  },
  {
    id: "legal", floor: "executive", room: "Legal & Compliance", mapLabel: "CLO", color: "#f4cc77", fixture: "archive",
    cast: [
      ["Jan Levinson", "Chief Legal Officer & General Counsel"],
      ["Gabe Lewis", "Director of Compliance"],
      ["Kendall", "Compliance Supervisor"],
      ["Hannah Smoterich-Barr", "Compliance Coordinator"],
    ],
  },
  {
    id: "strategy", floor: "executive", room: "Strategy", mapLabel: "CSO", color: "#22d3ee", fixture: "meeting",
    cast: [
      ["Robert California", "Chief Strategy Officer"],
      ["Jo Bennett", "Director of Corporate Strategy"],
      ["Charles Miner", "Strategy Supervisor"],
      ["Deangelo Vickers", "Strategy Analyst"],
    ],
  },
  {
    id: "engineering", floor: "technology", room: "Engineering", mapLabel: "CTO", color: "#7cbfff", fixture: "servers",
    cast: [
      ["Ryan Howard", "Chief Technology Officer"],
      ["Nick", "Director of Engineering"],
      ["Clark Green", "Engineering Supervisor"],
      ["Nate Nickerson", "Engineering Associate"],
    ],
  },
  {
    id: "it", floor: "technology", room: "Information Systems", mapLabel: "CIO", color: "#76d9d4", fixture: "workbench",
    cast: [
      ["Karen Filippelli", "Chief Information Officer"],
      ["Josh Porter", "Director of Information Systems"],
      ["Devon White", "IT Supervisor"],
      ["Jordan Garfield", "IT Support Associate"],
    ],
  },
  {
    id: "security", floor: "technology", room: "Information Security", mapLabel: "CISO", color: "#60a5fa", fixture: "servers",
    cast: [
      ["Creed Bratton", "Chief Information Security Officer"],
      ["Hank Tate", "Director of Information Security"],
      ["Hunter Raymond", "Security Operations Supervisor"],
      ["Rolf Ahl", "Security Analyst"],
    ],
  },
  {
    id: "product", floor: "technology", room: "Product Studio", mapLabel: "CPO", color: "#34d399", fixture: "workbench",
    cast: [
      ["Pam Beesly", "Chief Product Officer"],
      ["Erin Hannon", "Director of Product"],
      ["Pete Miller", "Product Supervisor"],
      ["Cathy Simms", "Product Associate"],
    ],
  },
  {
    id: "growth", floor: "customer", room: "Marketing & Education", mapLabel: "CMO", color: "#f6b971", fixture: "meeting",
    cast: [
      ["Kelly Kapoor", "Chief Marketing Officer"],
      ["Andy Bernard", "Director of Marketing"],
      ["Bob Vance", "Marketing Supervisor"],
      ["Meredith Palmer", "Marketing Associate"],
    ],
  },
  {
    id: "revenue", floor: "customer", room: "Revenue & Partnerships", mapLabel: "CRO", color: "#78d7b4", fixture: "clinic",
    cast: [
      ["Jim Halpert", "Chief Revenue Officer"],
      ["Danny Cordray", "Director of Partnerships"],
      ["Stanley Hudson", "Partnerships Supervisor"],
      ["Todd Packer", "Partnerships Associate"],
    ],
  },
  {
    id: "people", floor: "customer", room: "People & Culture", mapLabel: "CHRO", color: "#f7b3d3", fixture: "meeting",
    cast: [
      ["Holly Flax", "Chief Human Resources Officer"],
      ["Toby Flenderson", "Director of People Operations"],
      ["Nellie Bertram", "People Operations Supervisor"],
      ["Val", "People Operations Coordinator"],
    ],
  },
  {
    id: "support", floor: "customer", room: "Customer Care", mapLabel: "CCO", color: "#fd9da7", fixture: "support",
    cast: [
      ["Phyllis Vance", "Chief Customer Officer"],
      ["A.J.", "Director of Customer Care"],
      ["Lonny Collins", "Customer Care Supervisor"],
      ["Isabel Poreba", "Customer Care Associate"],
    ],
  },
  ...WEBSITE_DEPARTMENTS.map((office) => ({ ...office, pages: WEBSITE_ROUTES[office.id] })),
];

const governance: Office[] = [
  {
    id: "chair", floor: "executive", room: "Chairman’s Office", mapLabel: "Chairman", color: "#ffdb86", fixture: "meeting",
  },
  {
    id: "ceo", floor: "executive", room: "CEO’s Office", mapLabel: "CEO", color: "#0d9488", fixture: "meeting",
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
  variant: number;
  skin: string;
  hair: string;
};

const SKINS = ["#e6ae88", "#b67759", "#d39770", "#f0bf9d", "#8e5944", "#d69e78"];
const HAIR = ["#35263b", "#30283b", "#664239", "#c5a270", "#49384c", "#523f40"];
const LEVELS = ["Executive", "Director", "Supervisor", "Employee"] as const;
const SUFFIXES = ["", "-director", "-supervisor", "-employee"] as const;

function person(id: PersonId, officeId: OfficeId, level: PersonLevel, reportsTo: PersonId | null, [name, title]: StaffProfile, index: number): Person {
  const variant = index % SKINS.length;
  return { id, officeId, level, reportsTo, name, title, variant, skin: SKINS[variant], hair: HAIR[variant] };
}

export const PEOPLE: readonly Person[] = [
  person("chair", "chair", "Chairman", null, ["Miguel A. Fernandez", "Chairman of the Board"], 1),
  person("ceo", "ceo", "CEO", "chair", ["Michael Scott", "Chief Executive Officer"], 5),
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

/** Returns the reporting chain from the board down to this person, inclusive. */
export function reportingChain(id: PersonId): PersonId[] {
  const manager = PERSON_BY_ID[id].reportsTo;
  return manager ? [...reportingChain(manager), id] : [id];
}

export const PROMPTS = [
  { label: "Where are the live updates?", topic: "update" },
  { label: "Who do you report to?", topic: "handoff" },
] as const;
export const WEBSITE_PROMPT = { label: "Which pages do you cover?", topic: "pages" } as const;
export type BriefingTopic = (typeof PROMPTS)[number]["topic"] | typeof WEBSITE_PROMPT.topic | "blockers" | "priority";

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
  if (/\b(updates?|status|brief(?:ing)?|progress|metrics?|standing|new)\b/.test(prompt) || /\bhow (?:are|is)\b/.test(prompt)) return "update";
  return null;
}

export function officeReply(personId: PersonId, topic: BriefingTopic | null, preview = false): string {
  const speaker = PERSON_BY_ID[personId];
  const office = OFFICE_BY_ID[speaker.officeId];
  if (topic === "pages" && office.pages?.length) {
    const examples = office.pages.slice(0, 3).map(({ path, label }) => `${label} (${path})`).join(", ");
    const extra = office.pages.length > 3 ? ` Our desk lists all ${office.pages.length} URLs.` : "";
    return `Our desk covers ${examples}.${extra} Check Website pages for links and access notes.`;
  }
  if (topic === "handoff") {
    return speaker.reportsTo ? `I report to ${PERSON_BY_ID[speaker.reportsTo].name} in the HQ org chart.` : "The Chairman is at the top of the HQ org chart.";
  }
  if (topic === "pages") return "This office doesn’t have a URL list. Open Website Operations on floor 1 to browse the site directory.";
  if (topic === "update" || topic === "priority" || topic === "blockers") {
    return preview
      ? "The preview doesn’t load operational data. Open staff HQ and use Live analysis."
      : "Open Live analysis or the CEO brief for the latest dashboard counts and follow-ups. This desk chat doesn’t generate operational reports.";
  }
  return "This desk can help you navigate the HQ reporting lines and website directory. For operational updates, open Live analysis.";
}

export const REQUEST_LIMIT = 400;

export function requestText(value: string) {
  return value.trim().slice(0, REQUEST_LIMIT);
}
