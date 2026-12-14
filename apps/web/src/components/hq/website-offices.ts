import type { Department, WebsiteOfficeId } from "./offices";

type WebsiteDepartment = Omit<Department, "id" | "floor" | "metric" | "pages"> & {
  id: WebsiteOfficeId;
  floor: "website";
};

/** Scripted teams for real site routes. The destination pages control their own access. */
export const WEBSITE_DEPARTMENTS: readonly WebsiteDepartment[] = [
  {
    id: "outreach-desk", floor: "website", room: "Claim Outreach Desk", mapLabel: "Outreach", status: "On track", color: "#5eead4", fixture: "support",
    briefing: "I’m the staff outreach desk. I organize follow-ups with clinics and prospective clients so the next person knows where to pick up. I don’t handle anyone’s claim paperwork.",
    priority: "Walk through a sample follow-up from first contact to next action.",
    blocker: "No blockers in this simulation. Clinic walkthrough requests go to the demo team.",
    next: "clinic-demo", handoff: "Send clinic walkthrough requests to the Clinic Demo Suite.",
    cast: [
      ["Nina Reyes", "Chief of Outreach Desk Operations", "Brief Michael on outreach follow-ups and clinic handoffs."],
      ["Mateo Cruz", "Outreach Desk Director", "Review the sample follow-up workflow."],
      ["Simone Price", "Outreach Desk Supervisor", "Check that every sample follow-up has an owner and a next step."],
      ["Leo Park", "Outreach Coordinator", "Rehearse routing a demo request without adding claim details."],
    ],
  },
  {
    id: "clinic-demo", floor: "website", room: "Clinic Demo Suite", mapLabel: "Demos", status: "On track", color: "#86efac", fixture: "clinic",
    briefing: "I’m the clinic demo page with a meeting room attached. I show clinics how to book a 15-minute walkthrough. My short link works from a handout, too.",
    priority: "Rehearse the path from the For Clinics page or the short link to booking a walkthrough.",
    blocker: "The demo can go ahead in the simulation. Booking a demo doesn’t open enrollment.",
    next: "revenue", handoff: "Send demo feedback and prospective clinic questions to Revenue & Partnerships.",
    cast: [
      ["Isabel Vega", "Chief of Clinic Demo Programs", "Brief Michael on the clinic demo experience."],
      ["Lucia Martin", "Clinic Demo Director", "Coordinate the clinic walkthrough and booking experience."],
      ["Evan Wells", "Demo Experience Supervisor", "Check that the short and canonical demo links reach the same booking page."],
      ["Andre Bell", "Clinic Demo Coordinator", "Practice showing a clinic where to book a demo."],
    ],
  },
  {
    id: "ad-campaign", floor: "website", room: "Ad Campaign Studio", mapLabel: "Campaign", status: "On track", color: "#f6b971", fixture: "meeting",
    briefing: "I’m the ad campaign’s front door. Ads send people to my 14-day PIP checklist, and my studio reviews the promos. I give people a guide, not legal advice.",
    priority: "Review how the ads hand off to the checklist in English, Spanish, and French.",
    blocker: "No blockers in the simulation. The next creative review is still on the checklist.",
    next: "growth", handoff: "Take landing-page and creative findings to Marketing & Education.",
    cast: [
      ["Jade Thompson", "Chief of Website Campaigns", "Brief Michael on campaign pages and creative handoffs."],
      ["Sofia Morales", "Campaign Creative Director", "Review whether the ads match what visitors find on the campaign pages."],
      ["Malik Bennett", "Campaign QA Supervisor", "Organize mobile checks of all three campaign languages."],
      ["Camille Laurent", "Campaign Associate", "Walk the localized campaign pages and report confusing wording."],
    ],
  },
  {
    id: "admin-console", floor: "website", room: "Admin Console", mapLabel: "Admin", status: "On track", color: "#67e8f9", fixture: "workbench",
    briefing: "I’m the staff overview. I put activity counts, support tickets, and system health in one place so teams know where to follow up. I show claim counts, not claim contents.",
    priority: "Walk through where the overview sends staff to follow up on a ticket, a lead, or a clinic.",
    blocker: "No blockers in the simulation. The real overview only shows tools and counts your staff role can access.",
    next: "ops", handoff: "Bring cross-team follow-ups from the overview to Operations.",
    cast: [
      ["Alex Rivera", "Chief of Admin Console Operations", "Brief Michael on what the staff overview shows and where it sends teams for follow-up."],
      ["Rina Patel", "Admin Console Director", "Review the overview and its links to staff tools."],
      ["Marcus Hill", "Admin Workflow Supervisor", "Coordinate sample walkthroughs for staff roles."],
      ["Tess Morgan", "Admin Console Associate", "Trace a sample support ticket from the overview to the support queue."],
    ],
  },
  {
    id: "pricing", floor: "website", room: "Pricing & Checkout Office", mapLabel: "Pricing", status: "On track", color: "#f7de8d", fixture: "archive",
    briefing: "I’m the pricing page. I explain what platform access includes and show people where to go if they decide to buy.",
    priority: "Check that the pricing page and checkout explain the same purchase.",
    blocker: "No blockers in the simulation. Finance reviews receipts after checkout.",
    next: "finance", handoff: "Ask Finance to verify that the displayed offer matches the receipt.",
    cast: [
      ["Avery Brooks", "Chief of Online Checkout", "Brief Michael on what customers see before purchasing access."],
      ["Mina Desai", "Checkout Experience Director", "Review the switch from the pricing page to account setup."],
      ["Owen Shaw", "Checkout QA Supervisor", "Coordinate a simulated checkout review on desktop and phone."],
      ["Bea Santos", "Pricing Page Associate", "Compare the offer on the pricing page with the test checkout summary."],
    ],
  },
  {
    id: "education", floor: "website", room: "Learning Center Library", mapLabel: "Library", status: "On track", color: "#7cbfff", fixture: "archive",
    briefing: "I’m the website’s library. I help visitors find Florida PIP guides, understand the software, and know when a question belongs with a lawyer.",
    priority: "Review the links between the introductory guides and the software walkthrough.",
    blocker: "No blockers in the simulation. New policy language goes to Legal & Compliance.",
    next: "legal", handoff: "Ask Legal & Compliance to check wording that could be mistaken for legal advice.",
    cast: [
      ["Iris Chen", "Chief of Website Education", "Brief Michael on the help content visitors use before signing up."],
      ["Sam Ellis", "Learning Center Director", "Keep the education pages and platform walkthrough aligned."],
      ["Noor Ahmed", "Editorial Supervisor", "Review links and flag guidance that is easy to misread."],
      ["Ellie Woods", "Learning Center Associate", "Walk through the introductory articles and check their links."],
    ],
  },
  {
    id: "contact", floor: "website", room: "Website Reception", mapLabel: "Contact", status: "On track", color: "#78d7b4", fixture: "support",
    briefing: "I’m the contact page with a reception desk. I help visitors find the right place for a platform question without asking for claim documents.",
    priority: "Test where the contact page directs a visitor with a sign-in or software question.",
    blocker: "No blockers in the simulation. Account questions still go through Customer Care.",
    next: "support", handoff: "Send recurring software questions to Customer Care without including claimant details.",
    cast: [
      ["Maya Reed", "Chief of Website Reception", "Brief Michael on the path from website questions to platform support."],
      ["Liam Foster", "Website Reception Director", "Review whether the contact page sends people to the right team."],
      ["Amara King", "Website Help Supervisor", "Rehearse routing common sign-in and navigation questions."],
      ["Zoe Brooks", "Website Reception Associate", "Check that visitors can find the platform support link on a phone."],
    ],
  },
];
