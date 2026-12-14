import { can, type StaffRole } from "../../lib/auth/permissions";

type Overview = {
  actor: { role: StaffRole };
  counts: { leads14daysWeek: number; openTickets: number; usersNewWeek: number; pendingDeletions: number };
  unavailableCounts?: { leads14daysWeek: boolean; openTickets: boolean };
};

type PilotTracker = {
  pilots: { baaStatus: string; conversionAsk: boolean }[];
};

type MetricId = "leads" | "signups" | "tickets" | "privacy" | "pilot-agreements" | "pilot-conversions";

export type BriefMetric = {
  id: MetricId;
  label: string;
  count: number | null;
  href: string;
  source: string;
};

export async function loadLiveBrief(get: <T>(path: string) => Promise<T>): Promise<BriefMetric[]> {
  const { actor, counts, unavailableCounts } = await get<Overview>("/api/v1/admin/overview");
  const metrics: BriefMetric[] = [
    {
      id: "leads",
      label: "New 14-day leads · last 7 days",
      count: unavailableCounts?.leads14daysWeek ? null : counts.leads14daysWeek ?? null,
      href: "/admin/leads",
      source: "Leads dashboard",
    },
    {
      id: "signups",
      label: "New accounts · last 7 days",
      count: counts.usersNewWeek ?? null,
      href: "/admin",
      source: "Admin Overview",
    },
  ];

  if (can(actor.role, "support.tickets")) {
    metrics.push({
      id: "tickets",
      label: "Unclosed support tickets",
      count: unavailableCounts?.openTickets ? null : counts.openTickets ?? null,
      href: "/admin/support",
      source: "Support dashboard",
    });
  }

  if (can(actor.role, "privacy.deletion.view")) {
    metrics.push({
      id: "privacy",
      label: "Unfinished deletion requests",
      count: counts.pendingDeletions ?? null,
      href: "/admin/privacy",
      source: "Privacy queue",
    });
  }

  if (can(actor.role, "clinics.manage")) {
    const tracker = await get<PilotTracker>("/api/v1/admin/pilots").catch(() => null);
    metrics.push(
      {
        id: "pilot-agreements",
        label: "Clinic pilots without a signed BAA",
        count: tracker?.pilots?.filter((pilot) => pilot.baaStatus !== "SIGNED").length ?? null,
        href: "/admin/pilots",
        source: "Pilot tracker",
      },
      {
        id: "pilot-conversions",
        label: "Clinic pilots in the conversion window",
        count: tracker?.pilots?.filter((pilot) => pilot.conversionAsk).length ?? null,
        href: "/admin/pilots",
        source: "Pilot tracker",
      },
    );
  }

  return metrics;
}

const FOLLOW_UPS = [
  { id: "privacy", item: "unfinished deletion request", action: "Review their status and deadlines in the privacy queue." },
  { id: "pilot-agreements", item: "pilot without a signed BAA", plural: "pilots without a signed BAA", action: "Confirm the agreements before opening enrollment." },
  { id: "tickets", item: "unclosed support ticket", action: "Check the queue for tickets that need a response." },
  { id: "pilot-conversions", item: "pilot in the conversion window", plural: "pilots in the conversion window", action: "Review which clinics are ready for a follow-up." },
] as const;

/** Recommendations use only returned counts; missing data never reads as an empty queue. */
export function analyzeLiveBrief(metrics: readonly BriefMetric[]) {
  const byId = new Map(metrics.map((metric) => [metric.id, metric]));
  const followUps = FOLLOW_UPS.flatMap((rule) => {
    const metric = byId.get(rule.id);
    if (!metric || metric.count === null || metric.count <= 0) return [];
    const noun = metric.count === 1 ? rule.item : ("plural" in rule ? rule.plural : `${rule.item}s`);
    return [{ id: metric.id, title: `${metric.count.toLocaleString()} ${noun}`, action: rule.action, href: metric.href }];
  });
  return { followUps, unavailable: metrics.filter((metric) => metric.count === null) };
}
