import { ZONE_CENTER } from "./service-data";
import type { BizData, Rec } from "./types";

/** Fills the fields a form doesn't ask for: map position and the day something closed. */
export function normalize(collection: string, rec: Rec, data: BizData): Rec {
  const r = { ...rec };
  if (r.deleted) return r;
  const find = (list: string, name: unknown) => data[list]?.find((x) => x.name === name);
  const at = (src: Rec | undefined, keys: string[]) => {
    if (src) for (const k of keys) if (src[k] !== undefined) r[k] = src[k];
  };
  const doneOn = (done: boolean, was: unknown) => (done ? (typeof was === "number" && was <= 0 ? was : 0) : 1);

  if (collection === "visits") at(find("accounts", r.name), ["lat", "lng", "territory"]);
  if (collection === "leads" || collection === "accounts") {
    const t = find("territories", r.territory) ?? data.territories?.[0];
    const moved = data[collection]?.find((x) => x.id === r.id)?.territory !== r.territory;
    if (t && (r.lat === undefined || moved)) Object.assign(r, { territory: t.name, lat: t.lat, lng: t.lng });
  }
  if (collection === "territories" && r.lat === undefined) Object.assign(r, { lat: data.territories[0].lat, lng: data.territories[0].lng });
  if (collection === "deals") r.closed = doneOn(String(r.stage).startsWith("Closed"), r.closed);
  if (collection === "followups") r.done = doneOn(r.status === "Done", r.done);
  if (collection === "work-orders") r.completed = doneOn(r.status === "Completed", r.completed);
  if (collection === "jobs" || collection === "requests") at(find("customers", r.customer), ["lat", "lng", "zone"]);
  if (collection === "customers" || collection === "technicians") {
    const c = ZONE_CENTER[String(r.zone)];
    const moved = data[collection]?.find((x) => x.id === r.id)?.zone !== r.zone;
    if (c && (r.lat === undefined || moved)) Object.assign(r, c);
    if (collection === "technicians") r.rating ??= "—";
  }
  return r;
}
