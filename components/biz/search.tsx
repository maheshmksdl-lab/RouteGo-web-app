"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useBiz } from "@/hooks/use-biz";
import { MODULES } from "@/lib/biz/modules";
import type { BizKind } from "@/lib/biz/types";
import { cn } from "@/lib/utils";

/** Header search over the active CRM or service workspace only. */
export function BizSearch({ kind, className, autoFocus, onDone }: { kind: BizKind; className?: string; autoFocus?: boolean; onDone?: () => void }) {
  const { data } = useBiz(kind);
  const router = useRouter();
  const ref = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const what = kind === "sales" ? "leads, accounts, deals, contacts…" : "jobs, work orders, customers…";

  const results = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return [];
    return MODULES[kind]
      .flatMap((m) => (data[m.collection] ?? []).map((r) => ({ m, r })))
      .filter(({ r }) => Object.values(r).some((v) => String(v).toLowerCase().includes(q)))
      .slice(0, 8);
  }, [data, kind, value]);
  const show = open && value.trim().length > 0;

  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName);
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
    router.push(`/${kind}/${hit.m.slug}?id=${hit.r.id}`);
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
        aria-label={`Search ${what}`}
        placeholder={`Search ${what}`}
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
        className="h-10 w-full rounded-lg border border-line bg-background pr-3 pl-10 text-[13px] text-ink outline-none placeholder:text-ink-muted focus:border-brand focus:bg-card focus:ring-3 focus:ring-brand-10"
      />
      {show && (
        <ul id={listId} role="listbox" aria-label="Search results" className="absolute inset-x-0 top-[calc(100%+6px)] z-50 max-h-80 overflow-y-auto rounded-xl border border-line bg-popover py-1 shadow-pop">
          {results.map(({ m, r }, i) => (
            <li key={r.id} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
              <button type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(i)} className={cn("flex w-full items-center gap-3 px-3 py-2 text-left text-[13px] hover:bg-brand-surface", i === active && "bg-brand-surface")}>
                <span className="w-20 shrink-0 text-[10px] font-semibold tracking-wide text-brand-depth uppercase">{m.singular}</span>
                <span className="min-w-0 flex-1 truncate font-medium text-ink">{r.name}</span>
                <span className="shrink-0 text-[12px] text-ink-muted">{r.id}</span>
              </button>
            </li>
          ))}
          {results.length === 0 && <li className="px-3 py-3 text-[13px] text-ink-muted">Nothing matches “{value.trim()}”.</li>}
        </ul>
      )}
    </div>
  );
}
