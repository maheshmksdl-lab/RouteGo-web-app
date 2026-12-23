"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { useOperations } from "@/hooks/use-operations";
import { searchOperations } from "@/lib/search";
import { cn } from "@/lib/utils";
import { useShell } from "./shell-context";

/** Header search over routes, drivers, vehicles, customers and field reps. A result opens on the map. */
export function GlobalSearch({ autoFocus, onDone, className }: { autoFocus?: boolean; onDone?: () => void; className?: string }) {
  const { workspaceId, showOnMap } = useShell();
  const { data } = useOperations(workspaceId);
  const ref = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const results = useMemo(() => (data ? searchOperations(data, value) : []), [data, value]);
  const show = open && value.trim().length > 0;

  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName));
      if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !typing)) {
        if (!ref.current || ref.current.offsetParent === null) return;
        e.preventDefault();
        ref.current.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const pick = (i: number) => {
    const hit = results[i];
    if (!hit) return;
    showOnMap(hit.kind, hit.id);
    setValue("");
    setOpen(false);
    ref.current?.blur();
    onDone?.();
  };

  return (
    <div role="search" className={cn("relative", className)}>
      <Search size={16} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-muted" />
      <input
        ref={ref}
        type="search"
        role="combobox"
        aria-expanded={show}
        aria-controls={listId}
        aria-activedescendant={show && results.length ? `${listId}-${active}` : undefined}
        aria-label="Search routes, drivers, vehicles and customers"
        placeholder="Search routes, drivers, vehicles…"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setOpen(false);
            onDone?.();
          }
          if (e.key === "Enter") pick(active);
          if ((e.key === "ArrowDown" || e.key === "ArrowUp") && results.length) {
            e.preventDefault();
            setActive((i) => (i + (e.key === "ArrowDown" ? 1 : results.length - 1)) % results.length);
          }
        }}
        className="h-10 w-full rounded-lg border border-line bg-background pr-3 pl-10 text-[13px] text-ink outline-none placeholder:text-ink-muted focus:border-brand focus:bg-card focus:ring-3 focus:ring-brand-10 lg:pr-14"
      />
      <kbd aria-hidden className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border border-line bg-card px-1.5 font-sans text-[11px] leading-[18px] text-ink-muted lg:inline">
        Ctrl K
      </kbd>
      {show && (
        <ul id={listId} role="listbox" aria-label="Search results" className="absolute inset-x-0 top-[calc(100%+6px)] z-50 max-h-80 overflow-y-auto rounded-xl border border-line bg-popover py-1 shadow-pop">
          {results.map((r, i) => (
            <li key={`${r.kind}-${r.id}`} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
              <button
                type="button"
                tabIndex={-1}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(i)}
                className={cn("flex w-full items-center gap-3 px-3 py-2 text-left text-[13px] hover:bg-brand-surface", i === active && "bg-brand-surface")}
              >
                <span className="w-16 shrink-0 text-[10px] font-semibold tracking-wide text-brand uppercase">{r.kind === "stop" ? "Customer" : r.kind}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-ink">{r.title}</span>
                  <span className="block truncate text-[12px] text-ink-muted">{r.detail}</span>
                </span>
              </button>
            </li>
          ))}
          {results.length === 0 && <li className="px-3 py-3 text-[13px] text-ink-muted">Nothing matches “{value.trim()}”.</li>}
        </ul>
      )}
    </div>
  );
}
