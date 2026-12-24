/** Demo service data for Field Service. Statuses, types, zones and plans follow EVOQ ServiceOps and its New York area samples. */
import type { BizData, Rec } from "./types";

export const WO_STATUS = ["New", "Awaiting approval", "Ready to schedule", "Scheduled", "In progress", "Completed", "Cancelled"];
export const JOB_STATUS = ["Yet to Start", "Scheduled", "En route", "On site", "Pending", "Incomplete", "Completed", "Cancelled"];
export const REQUEST_STATUS = ["New", "Reviewing", "Converted", "Declined"];
export const SERVICE_TYPES = ["HVAC", "Mechanical", "Plumbing", "Electrical", "Preventive", "Elevator"];
export const PRIORITIES = ["High", "Medium", "Low"];
export const ZONES = ["North", "South", "East", "West", "Central"];
export const TECH_STATUS = ["Available", "On job", "On break", "Off today"];

export const ZONE_CENTER: Record<string, { lat: number; lng: number }> = {
  North: { lat: 41.03, lng: -73.8 }, South: { lat: 40.58, lng: -74.18 }, East: { lat: 40.74, lng: -73.62 }, West: { lat: 40.76, lng: -74.32 }, Central: { lat: 40.73, lng: -73.99 },
};
export const SERVICE_DEPOT = { lat: 40.7306, lng: -73.9866, name: "Depot" };

const TECHS = ["Michael Thomas", "Sarah Wilson", "Ravi Kumar", "Chris Walker", "Emily Johnson", "Daniel Smith", "James Lee", "Robert Davis"];
const CUSTOMERS: [string, string, string][] = [
  ["ABC Manufacturing", "New York, NY", "Central"], ["Global Electronics", "Newark, NJ", "West"], ["City Facilities", "New York, NY", "Central"], ["Riverside Office", "New York, NY", "Central"], ["Metro Hospital", "Brooklyn, NY", "South"],
  ["Sunrise Retail", "Jersey City, NJ", "West"], ["Lakeside Resort", "Stamford, CT", "North"], ["Pinnacle Apartments", "New York, NY", "Central"], ["Harbor View Hotel", "Hoboken, NJ", "West"], ["Summit Tech Park", "White Plains, NY", "North"],
  ["Greenfield School", "Yonkers, NY", "North"], ["Northgate Mall", "Paramus, NJ", "West"], ["Brookside Clinic", "Queens, NY", "East"], ["Oakwood Residences", "Greenwich, CT", "North"],
];
const ISSUES: Record<string, string[]> = {
  HVAC: ["AC not cooling", "Rooftop unit noisy"], Mechanical: ["Pump vibration", "Conveyor belt fault"], Plumbing: ["Leak under sink", "Low water pressure"],
  Electrical: ["Breaker trips", "Lighting circuit down"], Preventive: ["Quarterly maintenance", "Annual inspection"], Elevator: ["Lift stuck between floors", "Door sensor fault"],
};

export function buildService(): BizData {
  const pick = <T,>(list: readonly T[], i: number) => list[((i % list.length) + list.length) % list.length];
  const spot = (i: number, zone: string) => ({ lat: +(ZONE_CENTER[zone].lat + (((i * 37) % 17) - 8) * 0.005).toFixed(5), lng: +(ZONE_CENTER[zone].lng + (((i * 53) % 19) - 9) * 0.0055).toFixed(5) });

  const customers: Rec[] = CUSTOMERS.map(([name, city, zone], i) => ({
    id: `CUST-${101 + i}`, name, city, zone, type: pick(["Industrial", "Commercial", "Commercial", "Healthcare", "Retail", "Hospitality"], i), plan: pick(["Gold AMC", "Silver AMC", "Pay per visit"], i), status: i === 13 ? "On hold" : "Active", ...spot(i, zone),
  }));
  const job = (i: number) => {
    const c = pick(customers, i * 5 + 2);
    const type = pick(SERVICE_TYPES, i);
    return { c, type, title: pick(ISSUES[type], Math.floor(i / 6)) };
  };
  // Jobs from three weeks back to a week ahead; today has a full board.
  const jobs: Rec[] = Array.from({ length: 90 }, (_, i) => {
    const { c, type, title } = job(i);
    const day = i < 16 ? 0 : i < 28 ? 1 + (i % 7) : -(1 + ((i * 5) % 21));
    const status = day > 0 ? "Scheduled" : day === 0 ? pick(["Completed", "On site", "En route", "Scheduled", "Yet to Start", "Completed", "On site", "Pending"], i) : i % 13 === 0 ? "Cancelled" : i % 17 === 0 ? "Incomplete" : "Completed";
    const unassigned = (status === "Yet to Start" || status === "Pending") && day === 0;
    const hour = 8 + (i % 10);
    return {
      id: `JOB-${10480 + i}`, name: title, customer: c.name, zone: c.zone, type, priority: pick(PRIORITIES, i + Math.floor(i / 5)), status, technician: unassigned ? "Unassigned" : pick(TECHS, i), day, time: `${String(hour).padStart(2, "0")}:${i % 2 ? "30" : "00"}`,
      responseHrs: +(1 + ((i * 7) % 20) / 4).toFixed(1), resolutionHrs: +(2 + ((i * 11) % 30) / 4).toFixed(1), onTime: i % 7 === 3 ? "No" : "Yes", lat: c.lat, lng: c.lng,
    };
  });
  const workOrders: Rec[] = Array.from({ length: 36 }, (_, i) => {
    const { c, type, title } = job(i + 3);
    const status = pick(WO_STATUS, i % 11 < 8 ? i : 5);
    return { id: `WO-${5001 + i}`, name: title, customer: c.name, type, priority: pick(PRIORITIES, i), status, source: pick(["Phone", "Email", "Customer portal", "Service contract", "Technician", "Partner"], i), due: ((i * 7) % 21) - 6, amount: 180 + ((i * 97) % 30) * 45, created: -((i * 3) % 40), completed: status === "Completed" ? -(i % 14) : 1 };
  });
  const requests: Rec[] = Array.from({ length: 22 }, (_, i) => {
    const { c, type, title } = job(i + 7);
    const status = pick(REQUEST_STATUS, i % 5 < 3 ? i % 2 : i);
    return { id: `REQ-${2001 + i}`, name: title, customer: c.name, type, priority: pick(PRIORITIES, i + 1), status, created: -((i * 2) % 16), due: ((i * 5) % 11) - 5, lat: c.lat, lng: c.lng, zone: c.zone };
  });
  const technicians: Rec[] = TECHS.map((name, i) => {
    const zone = pick(ZONES, i);
    return { id: `TECH-${i + 1}`, name, status: pick(["On job", "On job", "Available", "On job", "Available", "On break", "Available", "Off today"], i), skill: pick(SERVICE_TYPES, i), zone, rating: +(4.4 + (i % 6) / 10).toFixed(1), ...spot(i + 60, zone) };
  });
  const assets: Rec[] = Array.from({ length: 26 }, (_, i) => {
    const c = pick(customers, i * 3);
    const type = pick(["HVAC", "Mechanical", "Plumbing", "Electrical", "Elevator"], i);
    return { id: `AST-${3001 + i}`, name: `${pick({ HVAC: ["Rooftop unit", "Split AC"], Mechanical: ["Water pump", "Conveyor"], Plumbing: ["Boiler", "Booster set"], Electrical: ["Main panel", "Generator"], Elevator: ["Passenger lift", "Service lift"] }[type] ?? ["Unit"], i)} ${i + 1}`, customer: c.name, type, status: pick(["Operational", "Operational", "Operational", "Needs attention", "Under service", "Operational", "Out of service"], i), nextService: ((i * 9) % 60) - 5 };
  });
  const inventory: Rec[] = ["Capacitor 45µF", "Contactor 30A", "Air filter 20x25", "Refrigerant R-410A", "Pipe coupling 1in", "Circuit breaker 20A", "Door sensor", "Pump seal kit", "Drive belt", "Thermostat", "LED driver", "Ball valve"].map((name, i) => {
    const qty = (i * 7) % 26;
    return { id: `PART-${4001 + i}`, name, qty, reorderAt: 8, price: 8 + i * 6, status: qty === 0 ? "Out of stock" : qty <= 8 ? "Low stock" : "In stock" };
  });
  const catalog: Rec[] = SERVICE_TYPES.map((t, i) => ({ id: `SRV-${i + 1}`, name: `${t} service visit`, type: t, hours: [2, 3, 1.5, 2, 1, 3][i], price: [240, 320, 180, 210, 150, 420][i], status: "Active" }));
  const plans: Rec[] = customers.filter((c) => c.plan !== "Pay per visit").map((c, i) => ({ id: `PLN-${i + 1}`, name: `${c.plan} — ${c.name}`, customer: c.name, plan: c.plan, visitsPerYear: c.plan === "Gold AMC" ? 4 : 2, nextVisit: (i * 8) % 45, status: "Active" }));
  const partners: Rec[] = ["Hudson Electrical Co", "Metro Lift Services", "Tri-State Plumbing", "Summit Mechanical"].map((name, i) => ({ id: `PTR-${i + 1}`, name, type: pick(["Electrical", "Elevator", "Plumbing", "Mechanical"], i), status: i === 3 ? "On hold" : "Active", openJobs: (i * 2) % 5 }));
  const billing: Rec[] = workOrders.filter((w) => w.status === "Completed").map((w, i) => ({ id: `INV-${6001 + i}`, name: `${w.customer} · ${w.id}`, customer: w.customer, amount: w.amount, status: pick(["Paid", "Sent", "Overdue", "Paid", "Draft"], i), due: ((i * 6) % 30) - 12 }));
  const timesheets: Rec[] = TECHS.flatMap((t, i) => [0, -1, -2].map((day) => ({ id: `TS-${i + 1}-${-day}`, name: t, day, hours: 6 + ((i - day) % 4), travelHours: 1 + ((i - day) % 3) * 0.5, status: day === 0 ? "Submitted" : "Approved" })));
  const agents: Rec[] = [["AI Receptionist (web chat)", "Collects booking details on the public page"], ["Field AI", "Troubleshooting chat and voice checklists for technicians"], ["Job costing and profitability AI", "Explains what is driving margin"], ["Review replies", "Drafts public replies to customer reviews"]].map(([name, description], i) => ({ id: `AGT-${i + 1}`, name, description, status: i === 3 ? "Off" : "On" }));
  return { requests, "work-orders": workOrders, jobs, technicians, customers, partners, assets, inventory, catalog, plans, billing, timesheets, "ai-hub": agents };
}
