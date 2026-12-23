"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, GripVertical, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Empty } from "@/components/shared/ui";
import { PREFS, formatClock } from "@/lib/format";
import { fromTime, PRIORITIES, STOP_TYPES, title, toTime } from "@/lib/planning/metrics";
import type { Customer, PlanStop } from "@/lib/planning/types";
import { cn } from "@/lib/utils";
import { button, Field, iconButton, input, Modal, Pick, primaryButton } from "./ui";

export function stopFrom(c: { name: string; address: string; contact: string; lat: number; lng: number; kind?: string }): PlanStop {
  return { id: `S-${Date.now().toString(36)}-${Math.round(Math.random() * 1e6).toString(36)}`, name: c.name, customer: c.kind === "area" ? "" : c.name, address: c.address, contact: c.contact, type: "delivery", priority: "normal", serviceMin: PREFS.serviceMin, preferredMin: null, loadKg: 50, notes: "", lat: c.lat, lng: c.lng, status: "pending" };
}

export function CustomerSearch({ customers, onPick, placeholder = "Search customers and locations to add…" }: { customers: Customer[]; onPick: (c: Customer) => void; placeholder?: string }) {
  const [q, setQ] = useState("");
  const hits = q.trim() ? customers.filter((c) => `${c.name} ${c.address}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 7) : [];
  const pick = (c: Customer) => {
    onPick(c);
    setQ("");
  };
  return (
    <div className="relative">
      <Search size={15} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted" />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && hits[0]) pick(hits[0]);
          if (e.key === "Escape") setQ("");
        }}
        className={cn(input, "pl-9")}
      />
      {q.trim() && (
        <ul className="absolute inset-x-0 top-[calc(100%+4px)] z-30 max-h-64 overflow-y-auto rounded-xl border border-line bg-popover py-1 shadow-pop">
          {hits.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => pick(c)} className="block w-full px-3 py-2 text-left hover:bg-brand-surface">
                <span className="block truncate text-[13px] font-medium text-ink">{c.name}</span>
                <span className="block truncate text-[12px] text-ink-muted">{c.kind === "area" ? "Location · " : ""}{c.address}</span>
              </button>
            </li>
          ))}
          {hits.length === 0 && <li className="px-3 py-3 text-[13px] text-ink-muted">Nothing matches. Use “Pick on map” or “New stop”.</li>}
        </ul>
      )}
    </div>
  );
}

export function StopForm({ stop, onClose, onSave }: { stop: PlanStop; onClose: () => void; onSave: (s: PlanStop) => void }) {
  const [s, setS] = useState(stop);
  const [tried, setTried] = useState(false);
  const set = (patch: Partial<PlanStop>) => setS({ ...s, ...patch });
  const errors = {
    name: s.name.trim() ? "" : "Stop name is required",
    address: s.address.trim() ? "" : "Address is required",
    contact: !s.contact.trim() || /^[+\d][\d\s-]{6,}$/.test(s.contact.trim()) ? "" : "Enter a phone number",
    serviceMin: s.serviceMin >= 0 && s.serviceMin <= 480 ? "" : "0 to 480 minutes",
  };
  const show = (k: keyof typeof errors) => (tried ? errors[k] : "");
  const text = (key: "name" | "customer" | "address" | "contact", label: string, className?: string) => (
    <Field label={label} error={key === "customer" ? undefined : show(key)} className={className}>
      {(id) => <input id={id} className={input} value={s[key]} aria-invalid={key !== "customer" && Boolean(show(key))} onChange={(e) => set({ [key]: e.target.value })} />}
    </Field>
  );
  return (
    <Modal open onClose={onClose} title="Stop details" description={`Location ${s.lat.toFixed(4)}, ${s.lng.toFixed(4)}`}>
      <form
        noValidate
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          setTried(true);
          if (Object.values(errors).every((x) => !x)) onSave(s);
        }}
      >
        {text("name", "Stop name", "sm:col-span-2")}
        {text("customer", "Customer name")}
        {text("contact", "Contact number")}
        {text("address", "Address", "sm:col-span-2")}
        <Field label="Stop type">{(id) => <Pick id={id} label="Stop type" value={s.type} onChange={(v) => set({ type: v as PlanStop["type"] })} options={STOP_TYPES.map((t) => ({ value: t, label: title(t) }))} />}</Field>
        <Field label="Priority">{(id) => <Pick id={id} label="Priority" value={s.priority} onChange={(v) => set({ priority: v as PlanStop["priority"] })} options={PRIORITIES.map((t) => ({ value: t, label: title(t) }))} />}</Field>
        <Field label="Service duration (min)" error={show("serviceMin")}>{(id) => <input id={id} type="number" min={0} max={480} className={input} value={s.serviceMin} onChange={(e) => set({ serviceMin: Number(e.target.value) })} />}</Field>
        <Field label="Preferred arrival (±30 min)">{(id) => <input id={id} type="time" className={input} value={toTime(s.preferredMin)} onChange={(e) => set({ preferredMin: fromTime(e.target.value) })} />}</Field>
        <Field label="Load (kg)">{(id) => <input id={id} type="number" min={0} className={input} value={s.loadKg} onChange={(e) => set({ loadKg: Math.max(0, Number(e.target.value)) })} />}</Field>
        <Field label="Notes" className="sm:col-span-2">{(id) => <textarea id={id} rows={2} className={cn(input, "h-auto py-2")} value={s.notes} onChange={(e) => set({ notes: e.target.value })} />}</Field>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" className={button} onClick={onClose}>Cancel</button>
          <button type="submit" className={primaryButton}>Save stop</button>
        </div>
      </form>
    </Modal>
  );
}

const move = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  next.splice(to, 0, next.splice(from, 1)[0]);
  return next;
};

/** Stops with drag-to-reorder (mouse and touch) plus up/down buttons for keyboards. */
export function StopList({ stops, arrivals, onChange, onEdit }: { stops: PlanStop[]; arrivals: number[]; onChange: (s: PlanStop[]) => void; onEdit: (s: PlanStop) => void }) {
  const [drag, setDrag] = useState<{ from: number; over: number } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  if (!stops.length) return <Empty>No stops yet. Search above, pick one on the map, or add a new stop.</Empty>;
  return (
    <ol aria-label="Stops in visiting order" className="space-y-1.5">
      {stops.map((s, i) => (
        <li
          key={s.id}
          data-stop-index={i}
          className={cn("rounded-lg border bg-card", drag?.from === i ? "border-brand opacity-60" : drag?.over === i ? "border-signal ring-2 ring-signal/40" : "border-line")}
        >
          <div className="flex items-center gap-1 py-1 pr-1">
            <button
              type="button"
              aria-label={`Drag to reorder ${s.name}`}
              className="flex h-10 w-8 shrink-0 cursor-grab touch-none items-center justify-center text-ink-muted active:cursor-grabbing"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setDrag({ from: i, over: i });
              }}
              onPointerMove={(e) => {
                if (!drag) return;
                const row = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-stop-index]");
                if (row) setDrag({ ...drag, over: Number(row.dataset.stopIndex) });
              }}
              onPointerUp={() => {
                if (drag && drag.from !== drag.over) onChange(move(stops, drag.from, drag.over));
                setDrag(null);
              }}
              onPointerCancel={() => setDrag(null)}
            >
              <GripVertical size={16} aria-hidden />
            </button>
            <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand text-[11px] font-bold text-primary-foreground">{i + 1}</span>
            <button type="button" aria-expanded={open === s.id} onClick={() => setOpen(open === s.id ? null : s.id)} className="min-w-0 flex-1 rounded px-1.5 py-0.5 text-left">
              <span className="block truncate text-[13px] font-semibold text-ink">{s.name}</span>
              <span className="block truncate text-[11.5px] text-ink-muted">
                ETA {formatClock(arrivals[i])} · {title(s.type)} · {s.serviceMin} min{s.priority === "high" || s.priority === "urgent" ? ` · ${title(s.priority)}` : ""}
              </span>
            </button>
            <span className="flex shrink-0 flex-col">
              <button type="button" className="flex h-5 w-7 items-center justify-center rounded text-ink-muted hover:bg-brand-10 disabled:opacity-30" aria-label={`Move ${s.name} up`} disabled={i === 0} onClick={() => onChange(move(stops, i, i - 1))}><ChevronUp size={14} /></button>
              <button type="button" className="flex h-5 w-7 items-center justify-center rounded text-ink-muted hover:bg-brand-10 disabled:opacity-30" aria-label={`Move ${s.name} down`} disabled={i === stops.length - 1} onClick={() => onChange(move(stops, i, i + 1))}><ChevronDown size={14} /></button>
            </span>
            <button type="button" className={iconButton} aria-label={`Edit ${s.name}`} onClick={() => onEdit(s)}><Pencil size={15} /></button>
            <button type="button" className={iconButton} aria-label={`Remove ${s.name}`} onClick={() => onChange(stops.filter((x) => x.id !== s.id))}><Trash2 size={15} /></button>
          </div>
          {open === s.id && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 border-t border-line-soft px-3 py-2 text-[12px]">
              {[["Customer", s.customer], ["Address", s.address], ["Contact", s.contact], ["Preferred", s.preferredMin === null ? "Any time" : formatClock(s.preferredMin)], ["Priority", title(s.priority)], ["Load", `${s.loadKg} kg`], ["Notes", s.notes]].map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-ink-muted">{k}</dt>
                  <dd className="min-w-0 text-ink-body">{v || "—"}</dd>
                </div>
              ))}
            </dl>
          )}
        </li>
      ))}
    </ol>
  );
}

export const AddButton = ({ onClick, children }: { onClick: () => void; children: string }) => (
  <button type="button" className={button} onClick={onClick}>
    <Plus size={14} aria-hidden /> {children}
  </button>
);
