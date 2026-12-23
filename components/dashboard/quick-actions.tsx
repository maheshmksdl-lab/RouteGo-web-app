"use client";

import { useState } from "react";
import { MapPinPlus, Radar, Route, Sparkles, UserPlus, type LucideIcon } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

interface Planned {
  label: string;
  icon: LucideIcon;
  module: string;
  points: string[];
}

const PLANNED: Planned[] = [
  { label: "Create Route", icon: Route, module: "Route Planner", points: ["Add or import stops", "Set start and end points", "Time windows and vehicle capacity"] },
  { label: "Optimize Routes", icon: Sparkles, module: "Route Planner", points: ["Re-order stops for shortest time or distance", "Balance work across drivers", "Compare before and after"] },
  { label: "Assign Driver", icon: UserPlus, module: "Dispatch Board", points: ["See who is free", "Drag routes onto drivers", "Notify the driver"] },
  { label: "Add Customer", icon: MapPinPlus, module: "Customers & Sites", points: ["Contact details", "Pin the location on the map", "Preferred visit times"] },
];

const button = "inline-flex items-center gap-2 rounded-lg border border-line bg-card px-3 py-2 text-[12.5px] font-semibold text-ink hover:border-brand-soft hover:bg-brand-surface";
// The one accent-filled action on the screen.
const keyButton = "inline-flex items-center gap-2 rounded-lg border border-signal bg-signal px-3 py-2 text-[12.5px] font-semibold text-signal-foreground hover:border-signal-press hover:bg-signal-press";

export function QuickActions({ onTrack }: { onTrack: () => void }) {
  const [open, setOpen] = useState<Planned | null>(null);
  return (
    <div role="group" aria-label="Quick actions" className="flex flex-wrap gap-2">
      {PLANNED.slice(0, 3).map((a, i) => (
        <button key={a.label} type="button" onClick={() => setOpen(a)} className={i === 0 ? keyButton : button}>
          <a.icon size={15} aria-hidden className={i === 0 ? undefined : "text-brand"} />
          {a.label}
        </button>
      ))}
      <button type="button" onClick={onTrack} className={button}>
        <Radar size={15} aria-hidden className="text-brand" />
        Track Vehicles
      </button>
      <button type="button" onClick={() => setOpen(PLANNED[3])} className={button}>
        <MapPinPlus size={15} aria-hidden className="text-brand" />
        Add Customer
      </button>

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="sm:max-w-md">
          {open && (
            <>
              <DialogTitle className="flex items-center gap-2 text-ink">
                <open.icon size={18} aria-hidden className="text-brand" />
                {open.label}
              </DialogTitle>
              <DialogDescription>
                Coming in a later phase as part of <strong className="text-ink">{open.module}</strong>. Nothing is created from this preview.
              </DialogDescription>
              <ul className="list-disc space-y-1 pl-5 text-[13px] text-ink-body">
                {open.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
              <button type="button" onClick={() => setOpen(null)} className="justify-self-end rounded-lg bg-brand px-4 py-2 text-[13px] font-semibold text-primary-foreground hover:bg-brand-press">
                Got it
              </button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
