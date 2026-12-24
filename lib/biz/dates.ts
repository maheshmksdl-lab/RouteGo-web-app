import { daysAgo, formatDate, isoDate } from "@/lib/format";

export const isoOf = (day: number) => isoDate(daysAgo(-day));
export const dayText = (day: number) => (day === 0 ? "Today" : day === 1 ? "Tomorrow" : day === -1 ? "Yesterday" : formatDate(isoOf(day)));
export const dayOf = (iso: string) => Math.round((new Date(`${iso}T00:00`).getTime() - new Date(`${isoDate(new Date())}T00:00`).getTime()) / 86_400_000);
