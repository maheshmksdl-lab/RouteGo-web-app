import { Badge } from "@/components/shared/ui";
import { dayText } from "@/lib/biz/dates";
import { toneOf, type FieldDef, type Rec } from "@/lib/biz/types";
import { formatMoney } from "@/lib/format";

/** Service samples are in the New York area and priced in dollars. */
export const money = (n: number, kind: "sales" | "service") => (kind === "service" ? `$${Math.round(n).toLocaleString("en-US")}` : formatMoney(n));

export function fieldValue(r: Rec, f: FieldDef, kind: "sales" | "service") {
  const v = r[f.key];
  if (v === undefined || v === "") return "—";
  if (f.type === "date") return dayText(Number(v));
  if (f.type === "money") return money(Number(v), kind);
  if (["status", "stage", "rating", "priority", "followUp"].includes(f.key)) return <Badge tone={toneOf(String(v))}>{v}</Badge>;
  return String(v);
}
