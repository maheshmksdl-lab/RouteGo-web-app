const DAY = 86_400_000;

/** Display preferences from Settings, applied by <Preferences>. */
export const PREFS = {
  timeFormat: "12h" as "12h" | "24h",
  dateFormat: "D MMM YYYY",
  distanceUnit: "km" as "km" | "mi",
  currency: "INR" as "INR" | "USD" | "EUR" | "GBP",
  basemap: "muted" as "muted" | "street" | "satellite",
  routeStartMin: 540,
  serviceMin: 15,
  maxRouteHours: 10,
  fuelCostPerKm: 14,
  driverCostPerHour: 180,
};

export const formatKm = (km: number) => (PREFS.distanceUnit === "mi" ? `${+(km * 0.621371).toFixed(1)} mi` : `${+km.toFixed(1)} km`);
/** Amounts are not converted between currencies; this is a demo. */
export const formatMoney = (n: number) => `${{ INR: "₹", USD: "$", EUR: "€", GBP: "£" }[PREFS.currency]}${Math.round(n).toLocaleString("en-IN")}`;
export function formatDate(iso: string) {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  if (PREFS.dateFormat === "DD/MM/YYYY") return `${d}/${m}/${y}`;
  if (PREFS.dateFormat === "MM/DD/YYYY") return `${m}/${d}/${y}`;
  if (PREFS.dateFormat === "YYYY-MM-DD") return iso;
  return new Date(`${iso}T00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export const formatNumber = (n: number) => n.toLocaleString("en-IN");

export function formatDuration(min: number) {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h ? `${h}h ${m}m` : `${m}m`;
}

export function formatClock(min: number) {
  const h = Math.floor(min / 60) % 24;
  const m = String(Math.round(min % 60)).padStart(2, "0");
  if (PREFS.timeFormat === "24h") return `${String(h).padStart(2, "0")}:${m}`;
  return `${h % 12 || 12}:${m} ${h < 12 ? "AM" : "PM"}`;
}

export const formatAgo = (min: number) => (min < 60 ? `${min} min ago` : `${Math.floor(min / 60)} h ${min % 60} min ago`);

export const daysAgo = (offset: number) => new Date(Date.now() - offset * DAY);

export const shortDate = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export const longDate = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

/** yyyy-mm-dd in local time, for date inputs. */
export const isoDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const initials = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
