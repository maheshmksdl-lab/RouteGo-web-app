"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { input, Pick, primaryButton } from "@/components/planning/ui";
import { Badge, Card, CardHeader } from "@/components/shared/ui";
import { Skeleton } from "@/components/ui/skeleton";
import type { Basemap } from "@/lib/map";
import { PREFS } from "@/lib/format";
import { toneOf } from "@/lib/biz/types";
import { cn } from "@/lib/utils";
import type { Area, Point } from "./point-map-canvas";

const Canvas = dynamic(() => import("./point-map-canvas"), { ssr: false, loading: () => <Skeleton className="absolute inset-0 rounded-none" /> });

export interface MapPoint extends Point {
  /** Text the filters and the search match on. */
  tags: Record<string, string>;
  status: string;
  lines: [string, string][];
  href: string;
}

export interface MapLayer {
  id: string;
  label: string;
  color: string;
}

export interface MapFilter {
  key: string;
  label: string;
  values: string[];
}

/** Map with layers, filters, search and a details panel; shared by Field Sales and Field Service. */
export function OpsMap({ id, title, subtitle, points, areas = [], layers, filters, tall, actions }: { id?: string; title: string; subtitle: string; points: MapPoint[]; areas?: (Area & { tag?: string })[]; layers: MapLayer[]; filters: MapFilter[]; tall?: boolean; actions?: (p: MapPoint) => ReactNode }) {
  const [hidden, setHidden] = useState<string[]>([]);
  const [showAreas, setShowAreas] = useState(true);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [basemap, setBasemap] = useState<Basemap>(PREFS.basemap);

  const q = search.trim().toLowerCase();
  const shown = points.filter(
    (p) =>
      !hidden.includes(p.layer) &&
      // A filter applies only to pins that carry that tag.
      filters.every((f) => !picked[f.key] || p.tags[f.key] === undefined || p.tags[f.key] === picked[f.key]) &&
      (!q || `${p.title} ${Object.values(p.tags).join(" ")}`.toLowerCase().includes(q)),
  );
  const selected = shown.find((p) => p.id === selectedId);
  const fitKey = `${hidden.join()}|${JSON.stringify(picked)}|${q}`;

  return (
    <Card id={id} label={title} className="scroll-mt-20 overflow-hidden">
      <CardHeader title={title} subtitle={subtitle} />
      <div className="grid grid-cols-2 gap-2 px-4 pb-3 sm:flex sm:flex-wrap sm:items-center sm:px-5">
        <input type="search" aria-label="Search the map by name or location" placeholder="Find by name or location" className={cn(input, "col-span-2 sm:w-56")} value={search} onChange={(e) => setSearch(e.target.value)} />
        {filters.map((f) => (
          <Pick key={f.key} label={f.label} className="sm:w-44" value={picked[f.key] ?? ""} onChange={(v) => setPicked((s) => ({ ...s, [f.key]: v }))} options={[{ value: "", label: `${f.label}: all` }, ...f.values.map((v) => ({ value: v, label: v }))]} />
        ))}
        <Pick label="Base map" className="sm:w-36" value={basemap} onChange={(v) => setBasemap(v as Basemap)} options={[{ value: "muted", label: "Muted map" }, { value: "street", label: "Street map" }, { value: "satellite", label: "Satellite" }]} />
      </div>
      <div role="group" aria-label="Map layers" className="flex flex-wrap gap-2 px-4 pb-3 sm:px-5">
        {[...layers, ...(areas.length ? [{ id: "areas", label: "Territories", color: "var(--brand)" }] : [])].map((l) => {
          const on = l.id === "areas" ? showAreas : !hidden.includes(l.id);
          return (
            <button
              key={l.id}
              type="button"
              aria-pressed={on}
              onClick={() => (l.id === "areas" ? setShowAreas(!showAreas) : setHidden(on ? [...hidden, l.id] : hidden.filter((h) => h !== l.id)))}
              className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold", on ? "border-brand bg-brand-10 text-ink" : "border-line text-ink-muted")}
            >
              <span aria-hidden className="size-2.5 rounded-full" style={{ background: l.color }} />
              {l.label}
              {l.id !== "areas" && <span className="text-ink-muted tabular-nums">{points.filter((p) => p.layer === l.id).length}</span>}
            </button>
          );
        })}
      </div>
      <div className="grid border-t border-line lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className={cn("relative isolate h-[380px]", tall ? "lg:h-[640px]" : "lg:h-[500px]")}>
          <Canvas points={shown} areas={showAreas ? areas.map((a) => ({ ...a, selected: Boolean(picked.territory) && a.name === picked.territory })) : []} selectedId={selectedId} onSelect={setSelectedId} basemap={basemap} fitKey={fitKey} />
        </div>
        <aside aria-label="Details" className={cn("min-w-0 border-t border-line lg:border-t-0 lg:border-l", tall ? "lg:max-h-[640px]" : "lg:max-h-[500px]", "lg:overflow-y-auto")}>
          {selected ? (
            <div className="space-y-3 p-4">
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-ink-muted uppercase">{layers.find((l) => l.id === selected.layer)?.label}</p>
                <h3 className="text-[15px] font-semibold text-ink">{selected.title}</h3>
                <Badge tone={toneOf(selected.status)}>{selected.status}</Badge>
              </div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px]">
                {selected.lines.map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-ink-muted">{k}</dt>
                    <dd className="min-w-0 text-ink-body">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="flex flex-wrap gap-2">
                <Link href={selected.href} className={primaryButton}>
                  Open record
                </Link>
                {actions?.(selected)}
                <button type="button" className="rounded px-2 text-[12px] font-semibold text-brand-depth" onClick={() => setSelectedId(null)}>
                  Back to list
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="px-4 py-2.5 text-[12px] text-ink-muted">{shown.length} on the map · select a pin or a row</p>
              <ul className="max-h-72 overflow-y-auto lg:max-h-none">
                {shown.slice(0, 40).map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => setSelectedId(p.id)} className="flex w-full items-center gap-2.5 px-4 py-2 text-left hover:bg-brand-surface">
                      <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: p.color }} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-semibold text-ink">{p.title}</span>
                        <span className="block truncate text-[11.5px] text-ink-muted">{p.status}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {shown.length > 40 && <p className="px-4 py-2 text-[11.5px] text-ink-muted">Showing 40 of {shown.length}. Search or filter to narrow.</p>}
            </>
          )}
        </aside>
      </div>
    </Card>
  );
}
