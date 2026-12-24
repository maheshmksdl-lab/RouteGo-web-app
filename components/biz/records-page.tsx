"use client";

import { useState } from "react";
import { Download, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { button, Confirm, dangerButton, input, Modal, Page, Pick, primaryButton } from "@/components/planning/ui";
import { Card } from "@/components/shared/ui";
import { Skeleton } from "@/components/ui/skeleton";
import { useBiz } from "@/hooks/use-biz";
import { useHydrated } from "@/hooks/use-hydrated";
import { MODULES } from "@/lib/biz/modules";
import type { BizKind, ModuleDef, Rec } from "@/lib/biz/types";
import { download, toCsv } from "@/lib/db/csv";
import { dayText } from "@/lib/biz/dates";
import { cn } from "@/lib/utils";
import { fieldValue } from "./format";
import { RecordForm } from "./record-form";

const PAGE = 12;

export interface RecordsQuery {
  id?: string;
  new?: boolean;
  /** Preset for one filter, e.g. from a KPI card. */
  status?: string;
  /** Prefills the name of a new record. */
  account?: string;
}

/** Table, filters, details and forms for one CRM or service module. */
export function RecordsPage({ kind, slug, query }: { kind: BizKind; slug: string; query: RecordsQuery }) {
  const hydrated = useHydrated();
  if (!hydrated) return <Skeleton className="m-4 h-[560px] rounded-xl" />;
  const m = MODULES[kind].find((x) => x.slug === slug)!;
  return <Records key={`${slug}-${query.id}-${query.new}-${query.status}-${query.account}`} kind={kind} module={m} query={query} />;
}

function Records({ kind, module: m, query }: { kind: BizKind; module: ModuleDef; query: RecordsQuery }) {
  const { data, save } = useBiz(kind);
  const rows = data[m.collection] ?? [];
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>(query.status && m.filters.includes("status") ? { status: query.status } : {});
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [page, setPage] = useState(0);
  const [openId, setOpenId] = useState(query.id ?? null);
  const [form, setForm] = useState<{ record?: Rec } | null>(query.new ? {} : null);
  const [removing, setRemoving] = useState<Rec | null>(null);

  const columns = m.columns.map((k) => m.fields.find((f) => f.key === k) ?? { key: k, label: k.replace(/^./, (c) => c.toUpperCase()) });
  const q = search.trim().toLowerCase();
  const shown = rows.filter((r) => (!q || Object.values(r).some((v) => String(v).toLowerCase().includes(q))) && m.filters.every((k) => !filters[k] || String(r[k]) === filters[k]));
  if (sort)
    shown.sort((a, b) => {
      const x = a[sort.key] ?? "";
      const y = b[sort.key] ?? "";
      return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))) * sort.dir;
    });
  const pages = Math.max(1, Math.ceil(shown.length / PAGE));
  const at = Math.min(page, pages - 1);
  const open = rows.find((r) => r.id === openId);
  const statusField = m.fields.find((f) => (f.key === "status" || f.key === "stage") && f.options);

  return (
    <Page
      title={m.title}
      subtitle={m.subtitle}
      actions={
        <>
          <button
            type="button"
            className={button}
            disabled={!shown.length}
            onClick={() => download(`routego-${kind}-${m.slug}.csv`, toCsv(columns.map((c) => c.label), shown.map((r) => columns.map((c) => (c.type === "date" ? dayText(Number(r[c.key])) : r[c.key])))))}
          >
            <Download size={14} aria-hidden /> Export CSV
          </button>
          <button type="button" className={primaryButton} onClick={() => setForm({})}>
            <Plus size={14} aria-hidden /> Add {m.singular}
          </button>
        </>
      }
    >
      <Card label={m.title}>
        <div className="flex flex-wrap gap-2 border-b border-line p-3">
          <input type="search" aria-label={`Search ${m.title}`} placeholder={`Search ${m.title.toLowerCase()}…`} className={cn(input, "sm:w-64")} value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} />
          {m.filters.map((k) => {
            const label = m.fields.find((f) => f.key === k)?.label ?? k;
            const values = [...new Set(rows.map((r) => String(r[k] ?? "")))].filter(Boolean).sort();
            return <Pick key={k} label={label} className="sm:w-48" value={filters[k] ?? ""} onChange={(v) => { setFilters((s) => ({ ...s, [k]: v })); setPage(0); }} options={[{ value: "", label: `${label}: all` }, ...values.map((v) => ({ value: v, label: v }))]} />;
          })}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[12.5px]">
            <thead className="text-[11.5px] text-ink-muted">
              <tr>
                {columns.map((c) => (
                  <th key={c.key} scope="col" aria-sort={sort?.key === c.key ? (sort.dir === 1 ? "ascending" : "descending") : "none"} className="border-b border-line px-4 py-2 font-medium">
                    <button type="button" className="font-medium hover:text-ink" onClick={() => setSort(sort?.key === c.key ? { key: c.key, dir: sort.dir === 1 ? -1 : 1 } : { key: c.key, dir: 1 })}>
                      {c.label} {sort?.key === c.key ? (sort.dir === 1 ? "↑" : "↓") : ""}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.slice(at * PAGE, at * PAGE + PAGE).map((r) => (
                <tr key={r.id} className="border-b border-line-soft last:border-0 hover:bg-brand-surface">
                  {columns.map((c, i) => (
                    <td key={c.key} className="px-4 py-2.5 text-ink-body">
                      {i === 0 ? (
                        <button type="button" className="text-left font-semibold text-brand-depth hover:underline" onClick={() => setOpenId(r.id)}>
                          {r.name}
                        </button>
                      ) : (
                        fieldValue(r, c, kind)
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!shown.length && <p className="p-6 text-center text-[13px] text-ink-muted">No {m.title.toLowerCase()} match. Clear the search or filters.</p>}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-[12px] text-ink-muted">
          <span>
            {shown.length} of {rows.length}
          </span>
          <span className="flex items-center gap-2">
            <button type="button" className={button} disabled={at === 0} onClick={() => setPage(at - 1)}>Previous</button>
            Page {at + 1} of {pages}
            <button type="button" className={button} disabled={at >= pages - 1} onClick={() => setPage(at + 1)}>Next</button>
          </span>
        </div>
      </Card>

      <Modal open={Boolean(open) && !form} onClose={() => setOpenId(null)} title={String(open?.name ?? "")} description={`${open?.id} · ${m.singular}`}>
        {open && (
          <>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px]">
              {m.fields.filter((f) => f.key !== "name").map((f) => (
                <div key={f.key} className="contents">
                  <dt className="text-ink-muted">{f.label}</dt>
                  <dd className="min-w-0 text-ink">{fieldValue(open, f, kind)}</dd>
                </div>
              ))}
            </dl>
            {statusField && (
              <div className="flex items-center gap-2 text-[12px] text-ink-muted">
                Move to
                <Pick label={`Change ${statusField.label.toLowerCase()}`} className="flex-1" value={String(open[statusField.key])} options={statusField.options!.map((o) => ({ value: o, label: o }))} onChange={(v) => { save(m.collection, { ...open, [statusField.key]: v }); toast.success(`${statusField.label} set to ${v}`); }} />
              </div>
            )}
            <div className="flex justify-between gap-2">
              <button type="button" className={dangerButton} onClick={() => { setRemoving(open); setOpenId(null); }}>
                <Trash2 size={14} aria-hidden /> Delete
              </button>
              <button type="button" className={primaryButton} onClick={() => setForm({ record: open })}>
                <Pencil size={14} aria-hidden /> Edit
              </button>
            </div>
          </>
        )}
      </Modal>
      {form && <RecordForm module={m} data={data} record={form.record} initial={query.account ? { name: query.account } : undefined} onClose={() => setForm(null)} onSave={(r) => { save(m.collection, r); toast.success(`${m.singular.replace(/^./, (c) => c.toUpperCase())} saved`); }} />}
      <Confirm open={Boolean(removing)} onClose={() => setRemoving(null)} onConfirm={() => removing && save(m.collection, { ...removing, deleted: 1 })} title={`Delete ${m.singular}?`} description={`${removing?.name} is removed from this browser's demo data.`} action="Delete" />
    </Page>
  );
}
