import { can, type StaffRole } from "../../lib/auth/permissions";

type Overview = {
  actor: { role: StaffRole };
  counts: { leads14daysWeek: number; openTickets: number };
  unavailableCounts?: { leads14daysWeek: boolean; openTickets: boolean };
};

type PilotTracker = {
  pilots: { baaStatus: string; conversionAsk: boolean }[];
};

export type BriefMetric = {
  label: string;
  count: number | null;
  href: string;
  source: string;
};

export async function loadLiveBrief(get: <T>(path: string) => Promise<T>): Promise<BriefMetric[]> {
  const { actor, counts, unavailableCounts } = await get<Overview>("/api/v1/admin/overview");
  const metrics: BriefMetric[] = [
    {
      label: "New 14-day leads · last 7 days",
      count: unavailableCounts?.leads14daysWeek ? null : counts.leads14daysWeek,
      href: "/admin/leads",
      source: "Leads dashboard",
    },
  ];

  if (can(actor.role, "support.tickets")) {
    metrics.push({
      label: "Unclosed support tickets",
      count: unavailableCounts?.openTickets ? null : counts.openTickets,
      href: "/admin/support",
      source: "Support dashboard",
    });
  }

  if (can(actor.role, "clinics.manage")) {
    const tracker = await get<PilotTracker>("/api/v1/admin/pilots").catch(() => null);
    metrics.push(
      {
        label: "Clinic pilots without a signed BAA",
        count: tracker?.pilots.filter((pilot) => pilot.baaStatus !== "SIGNED").length ?? null,
        href: "/admin/pilots",
        source: "Pilot tracker",
      },
      {
        label: "Clinic pilots in the conversion window",
        count: tracker?.pilots.filter((pilot) => pilot.conversionAsk).length ?? null,
        href: "/admin/pilots",
        source: "Pilot tracker",
      },
    );
  }

  return metrics;
}
