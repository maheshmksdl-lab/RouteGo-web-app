/** Demo CRM data for Field Sales. Stage, status and rating names follow EVOQ CRM. */
import geography from "@/lib/mock-data/geography.json";
import type { BizData, Rec } from "./types";

export const DEAL_STAGES = ["Qualification", "Needs Analysis", "Value Proposition", "Identify Decision Makers", "Proposal/Price Quote", "Negotiation/Review", "Closed Won", "Closed Lost"];
export const LEAD_STATUS = ["New", "Contacted", "Qualified", "In Progress", "Lost", "Unqualified"];
export const RATINGS = ["Hot", "Warm", "Cold"];
export const PRIORITIES = ["High", "Medium", "Low"];
export const SEGMENTS = ["Enterprise", "Mid-market", "Small business"];
export const REPS = ["Nisha Kapoor", "Aditya Sen", "Fatima Khan", "Sanjay Murthy", "Ritika Rao", "Vivek Nair"];

const NAMES = ["Orbit Electronics", "Blue Peak Traders", "City Care Clinic", "Nova Stationers", "Silverline Hardware", "Urban Threads", "Kite Cafe", "Prime Auto Parts", "Lotus Home Store", "Quick Cart", "Metro Mart", "Sunrise Pharmacy", "GreenLeaf Grocers", "Fresh Basket", "Pearl Infotech", "Deccan Foods", "Charminar Textiles", "Banyan Logistics", "Kakatiya Labs", "Hussain Interiors"];
const PEOPLE = ["Ravi Teja", "Sana Ahmed", "Kiran Kumar", "Deepa Reddy", "Arun Varma", "Meghana Das", "Imran Ali", "Swathi Rao", "Naveen Goud", "Anjali Shah", "Rakesh Jain", "Priyanka Sen", "Suresh Babu", "Farah Siddiqui", "Manish Gupta", "Lavanya Iyer", "Harsha Vardhan", "Neelima Chowdary", "Yusuf Khan", "Divya Menon", "Prakash Yadav", "Keerthi Nair", "Ashok Verma", "Ramya Pillai", "Sameer Joshi", "Bhavana Shetty", "Gopal Krishna", "Zoya Mirza", "Tarun Bhatia", "Madhuri Kulkarni", "Vikram Chauhan", "Sneha Patil", "Rahul Dev", "Amrita Bose", "Nikhil Saxena", "Pallavi Hegde"];
const SOURCES = ["Website", "Referral", "Trade show", "Cold call", "Partner"];

export function buildSales(): BizData {
  const areas = geography.hyd.areas;
  const pick = <T,>(list: readonly T[], i: number) => list[((i % list.length) + list.length) % list.length];
  const spot = (i: number) => {
    const a = pick(areas, i * 7 + 3);
    return { territory: a.name, lat: +(a.lat + ((i * 13) % 11 - 5) * 0.0016).toFixed(5), lng: +(a.lng + ((i * 29) % 11 - 5) * 0.0018).toFixed(5) };
  };

  const accounts: Rec[] = Array.from({ length: 24 }, (_, i) => ({
    id: `ACC-${101 + i}`, name: `${pick(NAMES, i)}${i >= NAMES.length ? " South" : ""}`, segment: pick(SEGMENTS, i + Math.floor(i / 3)), priority: pick(PRIORITIES, i), owner: pick(REPS, i), phone: `+91 90000 ${String(10000 + i * 37)}`,
    followUp: pick(["Up to date", "Up to date", "Due", "Overdue"], i), lastVisit: -((i * 5) % 40), created: -((i * 9) % 150), updated: -((i * 3) % 12), ...spot(i),
  }));
  const contacts: Rec[] = Array.from({ length: 30 }, (_, i) => {
    const a = pick(accounts, i);
    return { id: `CON-${101 + i}`, name: pick(PEOPLE, i * 5), account: a.name, title: pick(["Owner", "Purchase manager", "Operations head", "Store manager"], i), email: `contact${i + 1}@example.com`, phone: `+91 91000 ${String(20000 + i * 53)}`, owner: a.owner, created: -((i * 7) % 120) };
  });
  const leads: Rec[] = Array.from({ length: 34 }, (_, i) => ({
    id: `LEAD-${201 + i}`, name: pick(PEOPLE, i + 2), company: `${pick(NAMES, i * 3 + 5)} ${pick(["Group", "Ventures", "Retail", "Works"], i)}`, status: pick(LEAD_STATUS, i % 9 < 3 ? 0 : (i + Math.floor(i / 6)) % 6), rating: pick(RATINGS, i), source: pick(SOURCES, i), owner: pick(REPS, i + 1),
    followUp: pick(["Up to date", "Due", "Up to date", "Overdue", "Up to date"], i), created: -((i * i + i) % 75), ...spot(i + 40),
  }));
  const deals: Rec[] = Array.from({ length: 28 }, (_, i) => {
    const a = pick(accounts, i * 5);
    const stage = pick(DEAL_STAGES, i % 11 < 8 ? i : i % 6);
    const probability = stage === "Closed Won" ? 100 : stage === "Closed Lost" ? 0 : [10, 20, 40, 60, 75, 90][DEAL_STAGES.indexOf(stage)];
    const created = -((i * 11) % 90) - 2;
    return { id: `DEAL-${301 + i}`, name: `${a.name} · ${pick(["Annual contract", "Rollout", "Renewal", "Pilot"], i)}`, account: a.name, stage, amount: 45000 + ((i * 137) % 40) * 12500, probability, owner: a.owner, closing: ((i * 6) % 45) - 8, created, closed: stage.startsWith("Closed") ? Math.min(0, created + ((i * 4) % 30)) : 1 };
  });
  // Visits from three weeks back to a week ahead; today has a fuller list.
  const visits: Rec[] = Array.from({ length: 96 }, (_, i) => {
    const day = i < 12 ? 0 : i < 24 ? 1 + (i % 7) : -(1 + ((i * 5) % 21));
    const a = pick(accounts, i * 5 + 1);
    const hour = 9 + (i % 9);
    const status = day > 0 ? "Planned" : day === 0 ? (i < 5 ? "Completed" : i === 5 ? "In progress" : "Planned") : i % 8 === 0 ? "Missed" : "Completed";
    return { id: `VIS-${401 + i}`, name: a.name, rep: a.owner, day, time: `${String(hour).padStart(2, "0")}:${i % 2 ? "30" : "00"}`, purpose: pick(["Product demo", "Renewal discussion", "Check-in", "Order follow-up", "Site survey"], i), status, territory: a.territory, lat: a.lat, lng: a.lng, notes: "" };
  });
  const followups: Rec[] = Array.from({ length: 22 }, (_, i) => {
    const lead = i % 2 === 0 ? pick(leads, i) : null;
    const who = lead ? String(lead.company) : String(pick(accounts, i * 5).name);
    const due = (i % 9) - 4;
    const isDone = i % 7 === 0 || i % 5 === 0;
    return { id: `FUP-${501 + i}`, name: `${pick(["Call", "Send quote to", "Email", "Revisit"], i)} ${who}`, related: who, owner: pick(REPS, i), due, priority: pick(PRIORITIES, i + 1), status: isDone ? "Done" : "Open", done: isDone ? Math.min(0, due) : 1 };
  });
  const tasks: Rec[] = Array.from({ length: 16 }, (_, i) => ({
    id: `TASK-${601 + i}`, name: pick(["Prepare proposal", "Update account plan", "Verify contact details", "Book demo room", "Share price list", "Review territory coverage"], i) + ` — ${pick(accounts, i * 7).name}`, owner: pick(REPS, i + 2), due: (i % 8) - 2, priority: pick(PRIORITIES, i), status: pick(["Open", "In progress", "Open", "Done"], i),
  }));
  const comms: Rec[] = Array.from({ length: 18 }, (_, i) => {
    const c = pick(contacts, i * 3);
    return { id: `MSG-${701 + i}`, name: pick(["Quote shared", "Visit confirmation", "Demo recap", "Renewal reminder", "Product question"], i), contact: c.name, account: c.account, channel: pick(["Email", "Call", "WhatsApp", "SMS"], i), owner: c.owner, day: -(i % 10), notes: "Logged in the demo CRM. Nothing is sent from this prototype." };
  });
  const territories: Rec[] = areas.map((a, i) => ({ id: `TER-${i + 1}`, name: a.name, rep: pick(REPS, i), radiusKm: 1.6, lat: a.lat, lng: a.lng }));
  const reps: Rec[] = REPS.map((name, i) => ({ id: `REP-${i + 1}`, name, status: i === 5 ? "Offline" : "Active", target: 20, ...spot(i * 3 + 90) }));
  return { leads, deals, contacts, accounts, tasks, comms, visits, followups, territories, reps };
}
