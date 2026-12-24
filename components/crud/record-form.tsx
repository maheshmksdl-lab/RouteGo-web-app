"use client";

import { useRef, useState, type ReactNode } from "react";
import { Card } from "@/components/shared/ui";
import { button, Field, input, Pick, primaryButton, type Option } from "@/components/planning/ui";
import { RouteMap } from "@/components/planning/route-map";
import { fromTime, toTime } from "@/lib/planning/metrics";
import { cn } from "@/lib/utils";

export type Values = Record<string, unknown>;
export interface FieldDef {
  key: string;
  label: string;
  type?: "text" | "textarea" | "number" | "date" | "time" | "email" | "tel" | "select" | "check" | "checks" | "point" | "photo" | "files" | "lookup";
  /** Known places for "lookup": choosing one fills address, lat and lng. */
  places?: { name: string; address: string; lat: number; lng: number }[];
  options?: Option[];
  required?: boolean;
  min?: number;
  max?: number;
  wide?: boolean;
  hint?: string;
  validate?: (value: unknown, all: Values) => string | undefined;
  /** Field groups get a heading. */
  section?: string;
}

function problem(f: FieldDef, v: unknown, all: Values): string | undefined {
  const empty = v === "" || v === null || v === undefined || (Array.isArray(v) && !v.length);
  if (f.required && empty) return `${f.label} is required`;
  if (empty) return f.validate?.(v, all);
  if (f.type === "email" && !/^\S+@\S+\.\S+$/.test(String(v))) return "Enter a valid email address";
  if (f.type === "tel" && !/^[+\d][\d\s-]{6,}$/.test(String(v))) return "Enter a valid phone number";
  if (f.type === "number" && (Number.isNaN(Number(v)) || (f.min !== undefined && Number(v) < f.min) || (f.max !== undefined && Number(v) > f.max))) return `Enter a number${f.min !== undefined ? ` from ${f.min}` : ""}${f.max !== undefined ? ` to ${f.max}` : ""}`;
  return f.validate?.(v, all);
}

/** Downscale a picture so it fits in browser storage. */
export function shrinkImage(file: File, size = 360): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, size / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.75));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Not an image")); };
    img.src = url;
  });
}

function Control({ f, id, value, set, invalid, all }: { f: FieldDef; id: string; value: unknown; set: (patch: Values) => void; invalid: boolean; all: Values }) {
  const one = (v: unknown) => set({ [f.key]: v });
  const base = { id, className: input, "aria-invalid": invalid };
  switch (f.type) {
    case "textarea":
      return <textarea {...base} rows={3} className={cn(input, "h-auto py-2")} value={String(value ?? "")} onChange={(e) => one(e.target.value)} />;
    case "select":
      return <Pick id={id} label={f.label} invalid={invalid} value={String(value ?? "")} onChange={one} options={f.options ?? []} />;
    case "time":
      return <input {...base} type="time" value={toTime(value as number)} onChange={(e) => one(fromTime(e.target.value) ?? 0)} />;
    case "number":
      return <input {...base} type="number" min={f.min} max={f.max} value={value === null || value === undefined ? "" : String(value)} onChange={(e) => one(e.target.value === "" ? "" : Number(e.target.value))} />;
    case "check":
      return (
        <label className="flex h-9 cursor-pointer items-center gap-2 text-[12.5px] text-ink-body">
          <input id={id} type="checkbox" className="size-4 accent-[var(--brand)]" checked={Boolean(value)} onChange={(e) => one(e.target.checked)} /> Enabled
        </label>
      );
    case "checks": {
      const list = (value as string[]) ?? [];
      return (
        <div id={id} role="group" aria-label={f.label} className="grid max-h-44 gap-x-3 overflow-y-auto rounded-lg border border-line px-3 py-2 sm:grid-cols-2">
          {(f.options ?? []).map((o) => (
            <label key={o.value} className="flex min-h-8 cursor-pointer items-center gap-2 text-[12.5px] text-ink-body">
              <input type="checkbox" className="size-4 shrink-0 accent-[var(--brand)]" checked={list.includes(o.value)} onChange={(e) => one(e.target.checked ? [...list, o.value] : list.filter((x) => x !== o.value))} />
              {o.label}
            </label>
          ))}
        </div>
      );
    }
    case "point": {
      const lat = Number(all.lat), lng = Number(all.lng);
      return (
        <div id={id}>
          <RouteMap className="h-64 rounded-lg border border-line" routes={[{ id: "pin", label: "Selected location", color: "#1a73e8", path: [], start: { lat, lng, name: "Selected location" }, end: null, stops: [] }]} onPickPoint={(p) => set({ lat: +p.lat.toFixed(5), lng: +p.lng.toFixed(5) })} />
          <p className="mt-1 text-[11.5px] text-ink-muted">Click the map to move the pin. Selected: {lat.toFixed(5)}, {lng.toFixed(5)}</p>
        </div>
      );
    }
    case "lookup": {
      const q = String(value ?? "").trim().toLowerCase();
      const hits = q.length > 1 ? (f.places ?? []).filter((p) => `${p.name} ${p.address}`.toLowerCase().includes(q) && p.address !== all.address).slice(0, 6) : [];
      return (
        <div>
          <input {...base} type="search" value={String(value ?? "")} onChange={(e) => one(e.target.value)} placeholder="Type an area or business name" />
          {hits.length > 0 && (
            <ul aria-label="Matching places" className="mt-1 divide-y divide-line-soft rounded-lg border border-line">
              {hits.map((p, i) => (
                <li key={i}>
                  <button type="button" className="block w-full px-3 py-1.5 text-left text-[12.5px] hover:bg-brand-surface" onClick={() => set({ [f.key]: "", address: p.address, lat: p.lat, lng: p.lng })}>
                    <span className="font-semibold text-ink">{p.name}</span> <span className="text-ink-muted">{p.address}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      );
    }
    case "photo":
      return (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- a local data URL, not a remote asset */}
          {value ? <img src={String(value)} alt="" className="size-12 rounded-lg object-cover" /> : null}
          <input id={id} type="file" accept="image/*" className="min-w-0 text-[12px]" onChange={async (e) => { const file = e.target.files?.[0]; if (file) one(await shrinkImage(file).catch(() => "")); }} />
          {value ? <button type="button" className={button} onClick={() => one("")}>Remove</button> : null}
        </div>
      );
    case "files": {
      const list = (value as string[]) ?? [];
      return (
        <div>
          <input id={id} type="file" multiple className="w-full text-[12px]" onChange={(e) => { one([...list, ...Array.from(e.target.files ?? []).map((x) => x.name)]); e.target.value = ""; }} />
          <ul className="mt-1 text-[12px]">
            {list.map((name, i) => (
              <li key={i} className="flex justify-between gap-2"><span className="truncate">{name}</span><button type="button" className="text-danger" onClick={() => one(list.filter((_, k) => k !== i))}>Remove</button></li>
            ))}
          </ul>
          <p className="text-[11.5px] text-ink-muted">Prototype: only file names are kept; nothing is uploaded.</p>
        </div>
      );
    }
    default:
      return <input {...base} type={f.type === "email" || f.type === "date" || f.type === "tel" ? f.type : "text"} value={String(value ?? "")} onChange={(e) => one(e.target.value)} />;
  }
}

export function RecordForm({ fields, initial, onSave, onCancel, submit = "Save", children, bare }: { fields: FieldDef[]; initial: Values; onSave: (values: Values) => void; onCancel?: () => void; submit?: string; children?: (values: Values) => ReactNode; bare?: boolean }) {
  const [values, setValues] = useState(initial);
  const [tried, setTried] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const set = (patch: Values) => setValues((v) => ({ ...v, ...patch }));
  const errors = Object.fromEntries(fields.map((f) => [f.key, problem(f, values[f.key], values)]).filter(([, e]) => e));
  const sections = [...new Set(fields.map((f) => f.section ?? ""))];

  const body = (
    <form
      ref={form}
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (!Object.keys(errors).length) onSave(values);
        else requestAnimationFrame(() => form.current?.querySelector('[role="alert"]')?.scrollIntoView({ block: "center" }));
      }}
    >
      {sections.map((s) => (
        <fieldset key={s} className="grid gap-3 sm:grid-cols-2">
          {s && <legend className="mb-2 text-[13px] font-semibold text-ink">{s}</legend>}
          {fields.filter((f) => (f.section ?? "") === s).map((f) => (
            <Field key={f.key} label={f.label} error={tried ? errors[f.key] : undefined} className={f.wide || f.type === "point" || f.type === "checks" || f.type === "lookup" ? "sm:col-span-2" : undefined}>
              {(id) => (
                <>
                  <Control f={f} id={id} value={values[f.key]} set={set} invalid={tried && Boolean(errors[f.key])} all={values} />
                  {f.hint && <p className="text-[11.5px] text-ink-muted">{f.hint}</p>}
                </>
              )}
            </Field>
          ))}
        </fieldset>
      ))}
      {children?.(values)}
      <div className="flex justify-end gap-2">
        {onCancel && <button type="button" className={button} onClick={onCancel}>Cancel</button>}
        <button type="submit" className={primaryButton}>{submit}</button>
      </div>
    </form>
  );
  return bare ? body : <Card className="max-w-3xl p-4 sm:p-5">{body}</Card>;
}
