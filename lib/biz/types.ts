import type { Tone } from "@/lib/route-meta";

/** A record in a Field Sales or Field Service module. `day` fields are offsets from today (0 today, -1 yesterday). */
export type Rec = { id: string } & Record<string, string | number>;
export type BizData = Record<string, Rec[]>;
export type BizKind = "sales" | "service";

export interface FieldDef {
  key: string;
  label: string;
  type?: "text" | "number" | "money" | "date" | "select" | "textarea";
  options?: string[];
  /** Options come from another collection's `name`. */
  from?: string;
  required?: boolean;
}

export interface ModuleDef {
  slug: string;
  title: string;
  singular: string;
  subtitle: string;
  collection: string;
  fields: FieldDef[];
  /** Keys shown as table columns, first is the title. */
  columns: string[];
  /** Selects offered as filters above the table. */
  filters: string[];
  readOnly?: boolean;
}

const TONES: Record<string, Tone> = {
  New: "info", Contacted: "info", "In Progress": "info", "In progress": "info", Scheduled: "info", Planned: "info", "En route": "info", "On site": "info", Sent: "info", Reviewing: "info", "On job": "info", Picked: "info", Open: "info",
  Qualified: "success", "Closed Won": "success", Completed: "success", Converted: "success", Active: "success", Operational: "success", "In stock": "success", Paid: "success", Approved: "success", Available: "success", Resolved: "success", Done: "success", On: "success",
  Lost: "danger", "Closed Lost": "danger", Overdue: "danger", "Out of service": "danger", "Out of stock": "danger", Missed: "danger", Cancelled: "danger", Declined: "danger", High: "danger", Hot: "danger",
  "Awaiting approval": "warning", "Ready to schedule": "warning", "Needs attention": "warning", "Low stock": "warning", "Under service": "warning", "Yet to Start": "warning", Pending: "warning", Incomplete: "warning", "On hold": "warning", Medium: "warning", Warm: "warning", Submitted: "warning",
};
export const toneOf = (value: string): Tone => TONES[value] ?? "neutral";
