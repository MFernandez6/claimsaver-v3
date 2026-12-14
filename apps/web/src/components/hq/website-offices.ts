import type { Department, WebsiteOfficeId } from "./offices";

type WebsiteDepartment = Omit<Department, "id" | "floor" | "pages"> & {
  id: WebsiteOfficeId;
  floor: "website";
};

/** Fictional staff for real site routes. The destination pages control their own access. */
export const WEBSITE_DEPARTMENTS: readonly WebsiteDepartment[] = [
  {
    id: "outreach-desk", floor: "website", room: "Claim Outreach Desk", mapLabel: "Outreach", color: "#5eead4", fixture: "support",
    cast: [
      ["Nina Reyes", "Chief of Outreach Desk Operations"],
      ["Mateo Cruz", "Outreach Desk Director"],
      ["Simone Price", "Outreach Desk Supervisor"],
      ["Leo Park", "Outreach Coordinator"],
    ],
  },
  {
    id: "clinic-demo", floor: "website", room: "Clinic Demo Suite", mapLabel: "Demos", color: "#86efac", fixture: "clinic",
    cast: [
      ["Isabel Vega", "Chief of Clinic Demo Programs"],
      ["Lucia Martin", "Clinic Demo Director"],
      ["Evan Wells", "Demo Experience Supervisor"],
      ["Andre Bell", "Clinic Demo Coordinator"],
    ],
  },
  {
    id: "ad-campaign", floor: "website", room: "Ad Campaign Studio", mapLabel: "Campaign", color: "#f6b971", fixture: "meeting",
    cast: [
      ["Jade Thompson", "Chief of Website Campaigns"],
      ["Sofia Morales", "Campaign Creative Director"],
      ["Malik Bennett", "Campaign QA Supervisor"],
      ["Camille Laurent", "Campaign Associate"],
    ],
  },
  {
    id: "admin-console", floor: "website", room: "Admin Console", mapLabel: "Admin", color: "#67e8f9", fixture: "workbench",
    cast: [
      ["Alex Rivera", "Chief of Admin Console Operations"],
      ["Rina Patel", "Admin Console Director"],
      ["Marcus Hill", "Admin Workflow Supervisor"],
      ["Tess Morgan", "Admin Console Associate"],
    ],
  },
  {
    id: "pricing", floor: "website", room: "Pricing & Checkout Office", mapLabel: "Pricing", color: "#f7de8d", fixture: "archive",
    cast: [
      ["Avery Brooks", "Chief of Online Checkout"],
      ["Mina Desai", "Checkout Experience Director"],
      ["Owen Shaw", "Checkout QA Supervisor"],
      ["Bea Santos", "Pricing Page Associate"],
    ],
  },
  {
    id: "education", floor: "website", room: "Learning Center Library", mapLabel: "Library", color: "#7cbfff", fixture: "archive",
    cast: [
      ["Iris Chen", "Chief of Website Education"],
      ["Sam Ellis", "Learning Center Director"],
      ["Noor Ahmed", "Editorial Supervisor"],
      ["Ellie Woods", "Learning Center Associate"],
    ],
  },
  {
    id: "contact", floor: "website", room: "Website Reception", mapLabel: "Contact", color: "#78d7b4", fixture: "support",
    cast: [
      ["Maya Reed", "Chief of Website Reception"],
      ["Liam Foster", "Website Reception Director"],
      ["Amara King", "Website Help Supervisor"],
      ["Zoe Brooks", "Website Reception Associate"],
    ],
  },
];
