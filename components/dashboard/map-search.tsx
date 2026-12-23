"use client";

import { useId, useState } from "react";
import { MapPin } from "lucide-react";
import type { MapFocus } from "@/components/layout/shell-context";
import { searchOperations, type SearchHit } from "@/lib/search";
import type { Operations } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Location search on the map: customers, areas and field reps at their positions. */
export function MapSearch({ ops, onPick }: { ops: Operations; onPick: (kind: MapFocus["kind"], id: string) => void }) {
  const listId = useId();
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const results = searchOperations(ops, value, 40)
    .filter((h) => h.kind === "stop" || h.kind === "rep")
    .slice(0, 6);
  const show = open && value.trim().length > 0;

  const pick = (hit?: SearchHit) => {
    if (!hit) return;
    onPick(hit.kind, hit.id);
    setValue("");
    setOpen(false);
  };

  return (
    <div className="relative w-full sm:w-56">
      <MapPin size={14} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted" />
      <input
        type="search"
        role="combobox"
        aria-expanded={show}
        aria-controls={listId}
        aria-label="Search a location on the map"
        placeholder="Find customer or area…"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
          if (e.key === "Enter") pick(results[active]);
          if ((e.key === "ArrowDown" || e.key === "ArrowUp") && results.length) {
            e.preventDefault();
            setActive((i) => (i + (e.key === "ArrowDown" ? 1 : results.length - 1)) % results.length);
          }
        }}
        className="h-9 w-full rounded-lg border border-line bg-card pr-2 pl-8 text-[12.5px] text-ink outline-none placeholder:text-ink-muted focus:border-brand focus:ring-3 focus:ring-brand-10"
      />
      {show && (
        <ul id={listId} role="listbox" aria-label="Locations" className="absolute inset-x-0 top-[calc(100%+4px)] z-30 overflow-hidden rounded-xl border border-line bg-popover py-1 shadow-pop">
          {results.map((r, i) => (
            <li key={`${r.kind}-${r.id}`} role="option" aria-selected={i === active}>
              <button type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(r)} className={cn("block w-full px-3 py-1.5 text-left hover:bg-brand-surface", i === active && "bg-brand-surface")}>
                <span className="block truncate text-[12.5px] font-medium text-ink">{r.title}</span>
                <span className="block truncate text-[11.5px] text-ink-muted">{r.detail}</span>
              </button>
            </li>
          ))}
          {results.length === 0 && <li className="px-3 py-2 text-[12.5px] text-ink-muted">No location found.</li>}
        </ul>
      )}
    </div>
  );
}
