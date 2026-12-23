"use client";

import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Download, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Card, Empty } from "@/components/shared/ui";
import { button, input, Pick, type Option } from "@/components/planning/ui";
import { download, toCsv } from "@/lib/db/csv";
import { cn } from "@/lib/utils";

export interface Column<T> {
  key: string;
  label: string;
  /** Plain value: used for sorting, searching and CSV. */
  value: (row: T) => string | number;
  cell?: (row: T) => ReactNode;
  /** Leave out of the table (still searched and exported). */
  hidden?: boolean;
}
export interface Filter<T> {
  key: string;
  label: string;
  options: Option[];
  match: (row: T, value: string) => boolean;
}
const PAGE = 10;

/** Searchable, filterable, sortable, paged list. Cards replace the table below the desktop breakpoint. */
export function DataTable<T>({ name, rows, columns, rowKey, filters = [], date, onOpen, actions, initialSort, initialFilters = {}, toolbar }: {
  /** Plural noun; also names the CSV file. */
  name: string;
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  filters?: Filter<T>[];
  /** Adds a from–to date filter. */
  date?: (row: T) => string;
  onOpen?: (row: T) => void;
  actions?: (row: T) => ReactNode;
  initialSort?: { key: string; dir: 1 | -1 };
  initialFilters?: Record<string, string>;
  toolbar?: ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [values, setValues] = useState<Record<string, string>>(initialFilters);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState(initialSort ?? { key: columns[0].key, dir: 1 as 1 | -1 });
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);

  const q = query.trim().toLowerCase();
  const col = columns.find((c) => c.key === sort.key) ?? columns[0];
  const list = rows
    .filter((r) => !q || columns.some((c) => String(c.value(r)).toLowerCase().includes(q)))
    .filter((r) => filters.every((f) => !values[f.key] || f.match(r, values[f.key])))
    .filter((r) => !date || ((!from || date(r) >= from) && (!to || date(r) <= to)))
    .sort((a, b) => {
      const x = col.value(a), y = col.value(b);
      return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true })) * sort.dir;
    });
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const current = Math.min(page, pages - 1);
  const visible = list.slice(current * PAGE, (current + 1) * PAGE);
  const shown = columns.filter((c) => !c.hidden);
  const active = Object.values(values).filter(Boolean).length + (from ? 1 : 0) + (to ? 1 : 0);
  const sortBy = (key: string) => { setSort({ key, dir: sort.key === key ? (-sort.dir as 1 | -1) : 1 }); setPage(0); };
  const render = (c: Column<T>, r: T) => (c.cell ? c.cell(r) : c.value(r));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input type="search" aria-label={`Search ${name}`} placeholder={`Search ${name}…`} className={cn(input, "w-full sm:w-64")} value={query} onChange={(e) => { setQuery(e.target.value); setPage(0); }} />
        {(filters.length > 0 || date) && (
          <button type="button" className={cn(button, "lg:hidden")} aria-expanded={open} onClick={() => setOpen(!open)}>
            <SlidersHorizontal size={14} aria-hidden /> Filters{active ? ` (${active})` : ""}
          </button>
        )}
        <div className={cn("w-full flex-wrap items-center gap-2 lg:flex lg:w-auto", open ? "flex" : "hidden")}>
          {filters.map((f) => (
            <Pick key={f.key} label={`Filter by ${f.label.toLowerCase()}`} className="w-full sm:w-44" value={values[f.key] ?? ""} onChange={(v) => { setValues({ ...values, [f.key]: v }); setPage(0); }} options={[{ value: "", label: `${f.label}: all` }, ...f.options]} />
          ))}
          {date && (
            <>
              <input type="date" aria-label="From date" className={cn(input, "w-[9.5rem]")} value={from} onChange={(e) => { setFrom(e.target.value); setPage(0); }} />
              <input type="date" aria-label="To date" className={cn(input, "w-[9.5rem]")} value={to} onChange={(e) => { setTo(e.target.value); setPage(0); }} />
            </>
          )}
          {active > 0 && <button type="button" className={button} onClick={() => { setValues({}); setFrom(""); setTo(""); setPage(0); }}>Clear filters</button>}
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          {toolbar}
          <button type="button" className={button} disabled={!list.length} onClick={() => { download(`routego-${name.replace(/\s+/g, "-")}.csv`, toCsv(columns.map((c) => c.label), list.map((r) => columns.map((c) => c.value(r))))); toast.success(`${list.length} rows exported`); }}>
            <Download size={14} aria-hidden /> CSV
          </button>
        </div>
      </div>

      <Card label={name} className="overflow-hidden">
        <div className="relative hidden overflow-x-auto scrollbar-thin lg:block">
          <table className="w-full text-left text-[12.5px]">
            <thead className="border-b border-line text-[11.5px] text-ink-muted">
              <tr>
                {shown.map((c) => (
                  <th key={c.key} scope="col" aria-sort={sort.key === c.key ? (sort.dir === 1 ? "ascending" : "descending") : "none"} className="px-3 py-2 font-semibold whitespace-nowrap">
                    <button type="button" onClick={() => sortBy(c.key)} className="inline-flex items-center gap-1 rounded hover:text-ink">
                      {c.label}
                      {sort.key !== c.key ? <ArrowUpDown size={11} aria-hidden /> : sort.dir === 1 ? <ArrowUp size={11} aria-hidden /> : <ArrowDown size={11} aria-hidden />}
                    </button>
                  </th>
                ))}
                {actions && <th scope="col" className="px-3 py-2"><span className="sr-only">Actions</span></th>}
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={rowKey(r)} className="border-b border-line-soft last:border-0 hover:bg-brand-surface">
                  {shown.map((c, i) => (
                    <td key={c.key} className="max-w-52 truncate px-3 py-2.5 whitespace-nowrap">
                      {i === 0 && onOpen ? <button type="button" className="rounded font-semibold text-ink hover:underline" onClick={() => onOpen(r)}>{render(c, r)}</button> : render(c, r)}
                    </td>
                  ))}
                  {actions && <td className="px-3 py-1 text-right whitespace-nowrap">{actions(r)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="divide-y divide-line lg:hidden">
          {visible.map((r) => (
            <li key={rowKey(r)} className="px-4 py-3">
              <button type="button" disabled={!onOpen} onClick={() => onOpen?.(r)} className="mb-1 block w-full text-left text-[13.5px] font-semibold text-ink">{render(shown[0], r)}</button>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-[12px]">
                {shown.slice(1).map((c) => (
                  <div key={c.key} className="min-w-0">
                    <dt className="text-[11px] text-ink-muted">{c.label}</dt>
                    <dd className="truncate text-ink">{render(c, r)}</dd>
                  </div>
                ))}
              </dl>
              {actions && <div className="mt-2 flex flex-wrap justify-end gap-1">{actions(r)}</div>}
            </li>
          ))}
        </ul>
        {!visible.length && <Empty>{rows.length ? `No ${name} match.` : `No ${name} yet.`}</Empty>}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-[12.5px]">
          <span aria-live="polite">{list.length ? `${current * PAGE + 1}–${current * PAGE + visible.length} of ${list.length}` : "0"} {name}</span>
          <span className="flex items-center gap-2">
            <button type="button" className={button} disabled={current === 0} onClick={() => setPage(current - 1)}>Previous</button>
            <span>Page {current + 1} of {pages}</span>
            <button type="button" className={button} disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>Next</button>
          </span>
        </div>
      </Card>
    </div>
  );
}
