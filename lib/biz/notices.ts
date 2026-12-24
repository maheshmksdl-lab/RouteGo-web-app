import { dayText } from "./dates";
import type { BizData, BizKind } from "./types";

export interface BizNotice {
  id: string;
  title: string;
  detail: string;
  href: string;
}

/** Alerts that follow from the current records. */
export function bizNotices(kind: BizKind, data: BizData): BizNotice[] {
  if (kind === "sales")
    return [
      ...data.followups.filter((f) => f.status !== "Done" && Number(f.due) < 0).map((f) => ({ id: `n-${f.id}`, title: `Follow-up overdue: ${f.name}`, detail: `${f.owner} · due ${dayText(Number(f.due))}`, href: `/sales/followups?id=${f.id}` })),
      ...data.visits.filter((v) => v.day === 0 && v.status === "Planned").map((v) => ({ id: `n-${v.id}`, title: `Visit today: ${v.name}`, detail: `${v.time} · ${v.rep}`, href: `/sales/visits?id=${v.id}` })),
      ...data.leads.filter((l) => l.status === "New" && l.rating === "Hot").map((l) => ({ id: `n-${l.id}`, title: `New hot lead: ${l.name}`, detail: String(l.company), href: `/sales/leads?id=${l.id}` })),
    ];
  return [
    ...data.jobs.filter((j) => j.day === 0 && j.technician === "Unassigned").map((j) => ({ id: `n-${j.id}`, title: `Unassigned job: ${j.name}`, detail: `${j.customer} · ${j.time}`, href: `/service/jobs?id=${j.id}` })),
    ...data.requests.filter((r) => (r.status === "New" || r.status === "Reviewing") && Number(r.due) < 0).map((r) => ({ id: `n-${r.id}`, title: `Overdue request: ${r.name}`, detail: `${r.customer} · due ${dayText(Number(r.due))}`, href: `/service/requests?id=${r.id}` })),
    ...data.inventory.filter((p) => p.status !== "In stock").map((p) => ({ id: `n-${p.id}`, title: `${p.status}: ${p.name}`, detail: `${p.qty} on hand`, href: `/service/inventory?id=${p.id}` })),
  ];
}
