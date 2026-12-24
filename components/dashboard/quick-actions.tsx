"use client";

import { useRouter } from "next/navigation";
import { MapPinPlus, Radar, Route, Sparkles, UserPlus } from "lucide-react";

const ACTIONS = [
  { label: "Create route", href: "/route-planner", icon: Route },
  { label: "Optimize routes", href: "/route-optimization", icon: Sparkles },
  { label: "Assign driver", href: "/dispatch", icon: UserPlus },
];

const button = "inline-flex items-center gap-2 rounded-lg border border-line bg-card px-3 py-2 text-[12.5px] font-semibold text-ink hover:border-brand-soft hover:bg-brand-surface";
// The one accent-filled action on the screen.
const keyButton = "inline-flex items-center gap-2 rounded-lg border border-brand bg-brand px-3 py-2 text-[12.5px] font-semibold text-primary-foreground hover:border-brand-press hover:bg-brand-press";

export function QuickActions({ onTrack }: { onTrack: () => void }) {
  const router = useRouter();
  return (
    <div role="group" aria-label="Quick actions" className="flex flex-wrap gap-2">
      {ACTIONS.map((a, i) => (
        <button key={a.label} type="button" onClick={() => router.push(a.href)} className={i === 0 ? keyButton : button}>
          <a.icon size={15} aria-hidden className={i === 0 ? undefined : "text-brand-depth"} />
          {a.label}
        </button>
      ))}
      <button type="button" onClick={onTrack} className={button}>
        <Radar size={15} aria-hidden className="text-brand-depth" />
        Track vehicles
      </button>
      <button type="button" onClick={() => router.push("/customers/new")} className={button}>
        <MapPinPlus size={15} aria-hidden className="text-brand-depth" />
        Add customer
      </button>
    </div>
  );
}
