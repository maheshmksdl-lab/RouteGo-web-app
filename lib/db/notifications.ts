/** Notices: recorded changes plus alerts that follow from the current data. */
import { formatDate, isoDate } from "@/lib/format";
import type { Seed } from "./seed";
import { dayFrom } from "./seed";
import type { Settings } from "./types";

export const CATEGORIES = ["Route", "Driver", "Vehicle", "Delivery", "Maintenance", "Task", "System"];

export interface Notice { id: string; category: string; title: string; detail: string; href: string; at: string; read: boolean }

export function noticesOf(data: Seed, settings: Settings): Notice[] {
  const today = isoDate(new Date());
  const soon = dayFrom(settings.expiryWarningDays);
  const read = new Set(data.read.map((r) => r.id));
  const alerts: Omit<Notice, "read">[] = [];
  const alert = (id: string, category: string, title: string, detail: string, href: string) => alerts.push({ id, category, title, detail, href, at: `${today}T00:00:00` });

  for (const r of data.routes.filter((r) => r.date === today)) {
    if (r.status === "delayed") alert(`A-late-${r.id}-${today}`, "Route", `${r.name} is delayed`, r.id, `/routes/${r.id}`);
    if (r.status === "scheduled" && !r.driverId) alert(`A-nodriver-${r.id}-${today}`, "Route", `${r.name} has no driver`, r.id, "/dispatch");
  }
  for (const v of data.vehicles.filter((v) => v.status !== "inactive")) {
    if (v.nextService && v.nextService <= soon) alert(`A-service-${v.id}-${v.nextService}`, "Maintenance", `Service due: ${v.reg}`, `Due ${formatDate(v.nextService)}`, `/vehicles/${v.id}`);
    if (v.insuranceExpiry && v.insuranceExpiry <= soon) alert(`A-ins-${v.id}-${v.insuranceExpiry}`, "Vehicle", `Insurance expiring: ${v.reg}`, formatDate(v.insuranceExpiry), `/vehicles/${v.id}`);
    if (v.registrationExpiry && v.registrationExpiry <= soon) alert(`A-reg-${v.id}-${v.registrationExpiry}`, "Vehicle", `Registration expiring: ${v.reg}`, formatDate(v.registrationExpiry), `/vehicles/${v.id}`);
  }
  for (const d of data.drivers.filter((d) => d.employment === "active" && d.licenseExpiry && d.licenseExpiry <= soon))
    alert(`A-lic-${d.id}-${d.licenseExpiry}`, "Driver", `Licence expiring: ${d.name}`, formatDate(d.licenseExpiry), `/drivers/${d.id}`);
  for (const d of data.deliveries.filter((d) => d.exceptionOpen)) alert(`A-exc-${d.id}`, "Delivery", `${d.exceptionType}: ${d.customerName}`, d.id, `/deliveries/${d.id}`);
  for (const t of data.tasks.filter((t) => t.status !== "done" && t.due < today)) alert(`A-task-${t.id}-${t.due}`, "Task", `Task overdue: ${t.title}`, t.assignee, `/tasks/${t.id}`);

  return [...[...data.events].sort((a, b) => b.at.localeCompare(a.at)), ...alerts].map((n) => ({ ...n, read: read.has(n.id) }));
}

/** What the person has asked to see. */
export const wanted = (list: Notice[], settings: Settings) => list.filter((n) => settings.notifyCategories.includes(n.category));
