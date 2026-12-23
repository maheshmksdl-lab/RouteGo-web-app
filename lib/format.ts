const DAY = 86_400_000;

export const formatNumber = (n: number) => n.toLocaleString("en-IN");

export function formatDuration(min: number) {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h ? `${h}h ${m}m` : `${m}m`;
}

export function formatClock(min: number) {
  const h = Math.floor(min / 60) % 24;
  const m = String(Math.round(min % 60)).padStart(2, "0");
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
