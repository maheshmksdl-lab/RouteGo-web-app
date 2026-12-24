"use client";

import { useState } from "react";
import { button, Field, input, Modal, Pick, primaryButton } from "@/components/planning/ui";
import { dayOf, isoOf } from "@/lib/biz/dates";
import type { BizData, FieldDef, ModuleDef, Rec } from "@/lib/biz/types";

const optionsOf = (f: FieldDef, data: BizData) => [...new Set([...(f.options ?? []), ...(f.from ? (data[f.from] ?? []).map((r) => String(r.name)) : [])])];

/** Add or edit one record. Mount it when needed so it starts from the record. */
export function RecordForm({ module: m, data, record, initial, onClose, onSave }: { module: ModuleDef; data: BizData; record?: Rec; initial?: Record<string, string | number>; onClose: () => void; onSave: (r: Rec) => void }) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      m.fields.map((f) => {
        const v = record?.[f.key] ?? initial?.[f.key];
        if (f.type === "date") return [f.key, isoOf(Number(v ?? 0))];
        if (v !== undefined) return [f.key, String(v)];
        return [f.key, f.type === "select" && !f.required ? (optionsOf(f, data)[0] ?? "") : ""];
      }),
    ),
  );
  const [tried, setTried] = useState(false);
  const missing = (f: FieldDef) => f.required && !values[f.key]?.trim();
  const set = (k: string, v: string) => setValues((s) => ({ ...s, [k]: v }));

  return (
    <Modal open onClose={onClose} title={record ? `Edit ${m.singular}` : `Add ${m.singular}`} description="Saved in this browser only. This prototype has no server." wide>
      <form
        noValidate
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (m.fields.some(missing)) return setTried(true);
          const base: Rec = record ?? { id: `NEW-${Date.now().toString(36).toUpperCase()}`, created: 0, ...initial };
          const next: Rec = { ...base };
          for (const f of m.fields) next[f.key] = f.type === "date" ? dayOf(values[f.key]) : f.type === "number" || f.type === "money" ? Number(values[f.key]) || 0 : values[f.key].trim();
          onSave(next);
          onClose();
        }}
      >
        {m.fields.map((f) => (
          <Field key={f.key} label={`${f.label}${f.required ? " *" : ""}`} error={tried && missing(f) ? `Enter ${f.label.toLowerCase()}` : undefined} className={f.type === "textarea" ? "sm:col-span-2" : undefined}>
            {(id) =>
              f.type === "select" ? (
                <Pick id={id} label={f.label} value={values[f.key]} onChange={(v) => set(f.key, v)} invalid={tried && missing(f)} options={[{ value: "", label: "Select…" }, ...optionsOf(f, data).map((o) => ({ value: o, label: o }))]} />
              ) : f.type === "textarea" ? (
                <textarea id={id} rows={3} className={`${input} h-auto py-2`} value={values[f.key]} onChange={(e) => set(f.key, e.target.value)} />
              ) : (
                <input id={id} className={input} type={f.type === "date" ? "date" : f.type === "number" || f.type === "money" ? "number" : "text"} min={f.type === "number" || f.type === "money" ? 0 : undefined} value={values[f.key]} aria-invalid={tried && missing(f)} onChange={(e) => set(f.key, e.target.value)} />
              )
            }
          </Field>
        ))}
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" className={button} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={primaryButton}>
            Save
          </button>
        </div>
      </form>
    </Modal>
  );
}
