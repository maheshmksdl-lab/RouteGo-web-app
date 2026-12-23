"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Card, Empty } from "@/components/shared/ui";
import type { Planning } from "@/hooks/use-planning";
import { formatDuration, formatKm, isoDate, shortDate } from "@/lib/format";
import { routeMetrics } from "@/lib/planning/metrics";
import type { PlanRoute, RouteTemplate } from "@/lib/planning/types";
import { CustomerSearch, stopFrom, StopList } from "./stops";
import { button, Confirm, Field, iconButton, input, Modal, Page, Pick, primaryButton, signalButton } from "./ui";

const measure = (t: RouteTemplate) => routeMetrics({ ...t, startMin: 540 } as unknown as PlanRoute);

function TemplateForm({ plan, template, onClose }: { plan: Planning; template: RouteTemplate; onClose: () => void }) {
  const [t, setT] = useState(template);
  const [tried, setTried] = useState(false);
  const depot = plan.ops!.depot;
  const places = [depot, ...plan.ops!.areas, t.start, ...(t.end ? [t.end] : [])].filter((p, i, a) => a.findIndex((x) => x.name === p.name) === i);
  const exists = plan.templates.some((x) => x.id === t.id);
  const m = measure(t);
  return (
    <Modal open onClose={onClose} wide title={exists ? "Edit template" : "Create template"} description={`${t.stops.length} stops · ${m.distanceKm} km · ${formatDuration(m.totalMin)}`}>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Template name" error={tried && !t.name.trim() ? "Name is required" : undefined}>{(id) => <input id={id} className={input} value={t.name} onChange={(e) => setT({ ...t, name: e.target.value })} />}</Field>
        <Field label="Starting location">{(id) => <Pick id={id} label="Starting location" value={t.start.name} onChange={(v) => setT({ ...t, start: places.find((p) => p.name === v)! })} options={places.map((p) => ({ value: p.name, label: p.name }))} />}</Field>
        <Field label="Destination">{(id) => <Pick id={id} label="Destination" value={t.end?.name ?? ""} onChange={(v) => setT({ ...t, end: places.find((p) => p.name === v) ?? null })} options={[{ value: "", label: "The last stop" }, ...places.map((p) => ({ value: p.name, label: p.name }))]} />}</Field>
      </div>
      <CustomerSearch customers={plan.customers} onPick={(c) => setT({ ...t, stops: [...t.stops, stopFrom(c)] })} />
      {tried && !t.stops.length && <p role="alert" className="text-[12px] text-danger">Add at least one stop</p>}
      <div className="max-h-72 overflow-y-auto">
        <StopList stops={t.stops} arrivals={m.arrivals} onChange={(stops) => setT({ ...t, stops })} onEdit={() => toast("Edit stop details after creating a route from this template")} />
      </div>
      <p className="text-[11.5px] text-ink-muted">Arrival times assume a 9:00 AM start.</p>
      <div className="flex justify-end gap-2">
        <button type="button" className={button} onClick={onClose}>Cancel</button>
        <button
          type="button"
          className={primaryButton}
          onClick={() => {
            setTried(true);
            if (!t.name.trim() || !t.stops.length) return;
            plan.saveTemplate({ ...t, name: t.name.trim() });
            toast.success(exists ? "Template updated" : "Template created");
            onClose();
          }}
        >
          Save template
        </button>
      </div>
    </Modal>
  );
}

export function TemplatesView({ plan }: { plan: Planning }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<RouteTemplate | null>(null);
  const [removing, setRemoving] = useState<RouteTemplate | null>(null);
  const list = plan.templates.filter((t) => t.name.toLowerCase().includes(query.trim().toLowerCase()));
  const depot = plan.ops!.depot;

  return (
    <Page
      title="Route Templates"
      subtitle="Reusable stop lists for routes you run again and again."
      actions={
        <button type="button" className={signalButton} onClick={() => setEditing({ id: plan.nextId("template"), name: "", start: { name: depot.name, lat: depot.lat, lng: depot.lng }, end: null, stops: [], createdOn: isoDate(new Date()) })}>
          <Plus size={15} aria-hidden /> Create template
        </button>
      }
    >
      <input type="search" aria-label="Search templates" placeholder="Search templates…" className={`${input} sm:max-w-72`} value={query} onChange={(e) => setQuery(e.target.value)} />
      {!list.length && <Card><Empty>No templates match.</Empty></Card>}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {list.map((t) => {
          const m = measure(t);
          return (
            <Card key={t.id} label={t.name} className="flex flex-col gap-2 p-4">
              <h2 className="text-[15px] font-semibold text-ink">{t.name}</h2>
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[12.5px]">
                {[
                  ["Start", t.start.name],
                  ["Destination", t.end?.name ?? t.stops.at(-1)?.name ?? "—"],
                  ["Stops", String(t.stops.length)],
                  ["Est. distance", formatKm(m.distanceKm)],
                  ["Est. duration", formatDuration(m.totalMin)],
                  ["Created", shortDate(new Date(`${t.createdOn}T00:00`))],
                ].map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-ink-muted">{k}</dt>
                    <dd className="truncate text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="line-clamp-2 text-[12px] text-ink-muted">{t.stops.map((s) => s.customer || s.name).join(" → ")}</p>
              <div className="mt-auto flex items-center gap-1 pt-1">
                <button type="button" className={`${primaryButton} mr-auto`} onClick={() => router.push(`/route-planner?template=${t.id}`)}>Use template</button>
                <button type="button" className={iconButton} aria-label={`Edit ${t.name}`} onClick={() => setEditing(t)}><Pencil size={15} /></button>
                <button
                  type="button"
                  className={iconButton}
                  aria-label={`Duplicate ${t.name}`}
                  onClick={() => {
                    plan.saveTemplate({ ...t, id: plan.nextId("template"), name: `${t.name} (copy)`, createdOn: isoDate(new Date()) });
                    toast.success("Template duplicated");
                  }}
                >
                  <Copy size={15} />
                </button>
                <button type="button" className={iconButton} aria-label={`Delete ${t.name}`} onClick={() => setRemoving(t)}><Trash2 size={15} /></button>
              </div>
            </Card>
          );
        })}
      </div>
      {editing && <TemplateForm plan={plan} template={editing} onClose={() => setEditing(null)} />}
      <Confirm
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title="Delete this template?"
        description={`${removing?.name ?? ""} will be removed. Routes already created from it are not affected.`}
        action="Delete template"
        onConfirm={() => {
          plan.deleteTemplate(removing!.id);
          toast.success("Template deleted");
        }}
      />
    </Page>
  );
}
