import { DAYS_LOCALES, DAYS_PATH, DAYS_PDF_PATH, DAYS_THANKS_PATH } from "../../content/14days";
import { ARTICLE_SLUGS } from "../../data/learningCenter/slugs";
import type { WebsiteOfficeId } from "./offices";

type SitePath = `/${string}`;
type Access = "Public" | "Account" | "Clinic staff" | "Staff" | "Owner" | "Invite" | "System" | "Local";
type Kind = "Page" | "Short link" | "Redirect" | "Download" | "Site file" | "Flow" | "Template" | "Preview";

export type WebsitePage = {
  path: SitePath;
  label: string;
  access: Access;
  kind: Kind;
  note?: string;
  destination?: SitePath;
};

const page = (path: SitePath, label: string, access: Access = "Public", note?: string): WebsitePage =>
  ({ path, label, access, kind: "Page", note });
const alias = (path: SitePath, label: string, destination: SitePath, kind: "Short link" | "Redirect" = "Redirect"): WebsitePage =>
  ({ path, label, access: "Public", kind, destination });
const reference = (path: SitePath, label: string, access: Access, kind: "Flow" | "Template" | "Preview", note: string): WebsitePage =>
  ({ path, label, access, kind, note });
const file = (path: SitePath, label: string, kind: "Download" | "Site file"): WebsitePage =>
  ({ path, label, access: "Public", kind });

const articleTitles: Record<keyof typeof ARTICLE_SLUGS, string> = {
  pipSteps: "How to file a PIP claim in Florida",
  fourteenDay: "Florida PIP 14-day rule",
  needLawyer: "Do you need an attorney?",
  documents: "PIP claim documents checklist",
  mistakes: "Common PIP claim mistakes",
};
const language = { en: "English", es: "Spanish", fr: "French" };

/** Website entry points and useful public files; not API endpoints or build assets. */
export const WEBSITE_ROUTES = {
  "outreach-desk": [
    page("/claims-clinic-outreach", "Claim & Clinic Outreach Desk", "Staff"),
  ],
  "clinic-demo": [
    page("/clinic-demo", "Book a clinic demo"),
    alias("/demo", "Short demo URL", "/clinic-demo", "Short link"),
    page("/for-clinics", "For Clinics"),
    page("/clinic", "Clinic staff dashboard", "Clinic staff"),
    reference("/enroll/[code]", "Patient enrollment invitation", "Invite", "Template", "Use a real clinic-issued invite; this template is not an enrollment link."),
  ],
  "ad-campaign": [
    ...DAYS_LOCALES.map((locale) => page(DAYS_PATH[locale], `14-day PIP campaign · ${language[locale]}`)),
    ...DAYS_LOCALES.map((locale) => reference(DAYS_THANKS_PATH[locale], `Checklist confirmation · ${language[locale]}`, "Public", "Flow", "Shown after submitting the campaign form.")),
    ...DAYS_LOCALES.map((locale) => file(DAYS_PDF_PATH[locale], `PIP checklist PDF · ${language[locale]}`, "Download")),
    page("/films", "Promotional film review", "Staff"),
    reference("/:l([a-z0-9])", "One-character ad attribution links", "Public", "Template", "A single lowercase letter or digit redirects to the homepage with HeyCatch campaign attribution."),
  ],
  "admin-console": [
    page("/admin", "Admin Overview", "Staff"),
    page("/admin/hq", "Company HQ", "Staff"),
    page("/admin/leads", "14-day lead dashboard", "Staff"),
    page("/admin/users", "User search", "Staff"),
    reference("/admin/users/[id]", "User details", "Staff", "Template", "Open a user from User Search."),
    page("/admin/support", "Support tickets", "Staff"),
    reference("/admin/support/[id]", "Support ticket details", "Staff", "Template", "Open a ticket from the support queue."),
    page("/admin/clinics", "Clinic administration", "Owner"),
    reference("/admin/clinics/[id]", "Clinic details", "Owner", "Template", "Open a clinic from Clinic Administration."),
    page("/admin/pilots", "Clinic pilots", "Owner"),
    page("/admin/privacy", "Privacy requests", "Staff"),
    page("/admin/audit", "Audit log", "Owner"),
    page("/admin/roles", "Staff roles", "Owner"),
    page("/admin/system", "System status", "Staff", "Emergency revocation is owner-only."),
    page("/admin/pitch", "Internal pitch", "Owner"),
    page("/admin/results", "Verified results", "Owner"),
    reference("/admin/mfa", "Staff sign-in verification", "Staff", "Flow", "Shown when staff sign in and need to verify their session."),
    reference("/hq-preview", "HQ development preview", "Local", "Preview", "Development only; not available in production."),
  ],
  pricing: [
    page("/pricing", "Pricing and platform access"),
    reference("/checkout-account", "Account setup before checkout", "Public", "Flow", "Start from Pricing to enter the correct checkout flow."),
    reference("/success", "Purchase confirmation", "Account", "Flow", "Shown after a completed checkout."),
    alias("/notarization", "Legacy notarization URL", "/pricing"),
  ],
  education: [
    page("/learning-center", "Learning Center"),
    page("/how-it-works", "How It Works"),
    page("/when-to-call-an-attorney", "When to Call an Attorney"),
    ...Object.entries(ARTICLE_SLUGS).map(([key, slug]) =>
      page(`/learning-center/${slug}`, articleTitles[key as keyof typeof articleTitles])),
    page("/vs/lawyer-wont-take-my-pip-claim", "When a lawyer won’t take a PIP claim"),
    alias("/what-we-do", "Legacy product walkthrough", "/how-it-works"),
    alias("/need-professional-help", "Legacy professional help URL", "/when-to-call-an-attorney"),
  ],
  contact: [
    page("/contact", "Contact ClaimSaver+"),
    page("/", "Homepage"),
    page("/who-we-are", "Who We Are"),
    page("/license-credentials", "License & Credentials"),
    page("/accessibility", "Accessibility"),
    page("/data-handling", "Data Handling"),
    page("/privacy-policy", "Privacy Policy"),
    page("/terms-of-service", "Terms of Service"),
    page("/login", "Sign in"),
    page("/signup", "Create an account"),
    page("/forgot-password", "Request a password reset"),
    reference("/update-password", "Set a new password", "Account", "Flow", "Open from a valid password reset email."),
    reference("/auth/callback", "Verify an authentication link", "System", "Flow", "Receives a valid email verification or sign-in link; not a starting page."),
    page("/dashboard", "Patient dashboard", "Account", "Platform staff are redirected to Admin Overview."),
    page("/claim-form", "Guided PIP worksheet", "Account"),
    alias("/signin", "Legacy sign-in URL", "/login"),
    alias("/sign-in", "Alternate sign-in URL", "/login"),
    alias("/sign-up", "Alternate sign-up URL", "/signup"),
    file("/sitemap.xml", "Search engine sitemap", "Site file"),
    file("/robots.txt", "Crawler instructions", "Site file"),
    file("/manifest.webmanifest", "Web app manifest", "Site file"),
    file("/llms.txt", "Machine-readable site guide", "Site file"),
  ],
} satisfies Record<WebsiteOfficeId, WebsitePage[]>;

export function canOpenWebsitePage({ kind }: WebsitePage) {
  return kind !== "Template" && kind !== "Flow" && kind !== "Preview";
}

export function normalizeWebsiteQuery(query: string) {
  const term = query.trim().toLowerCase();
  const path = term.replace(/^https?:\/\/(?:www\.)?claimsaverplus\.com(?=[/?#]|$)/, "");
  if (path !== term || path.startsWith("/")) return path.split(/[?#]/, 1)[0].replace(/\/+$/, "") || "/";
  return term;
}

export function pageMatchesQuery(page: WebsitePage, query: string, room: string) {
  const terms = normalizeWebsiteQuery(query).split(/\s+/).filter(Boolean);
  const search = [room, page.path, page.label, page.access, page.kind, page.note, page.destination].join(" ").toLowerCase();
  return terms.every((term) => search.includes(term));
}
