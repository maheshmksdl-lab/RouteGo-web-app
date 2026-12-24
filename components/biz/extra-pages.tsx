"use client";

/** Module pages that are not a plain table: maps, boards, figures and settings. */
import { useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { button, Confirm, dangerButton, Page, Pick, primaryButton } from "@/components/planning/ui";
import { Badge, Card, CardHeader } from "@/components/shared/ui";
import { Skeleton } from "@/components/ui/skeleton";
import { useBiz, type Biz } from "@/hooks/use-biz";
import { useHydrated } from "@/hooks/use-hydrated";
import { dayText } from "@/lib/biz/dates";
import { MODULES } from "@/lib/biz/modules";
import { toneOf, type BizData, type BizKind, type Rec } from "@/lib/biz/types";
import { download, toCsv } from "@/lib/db/csv";
import { BarsCard } from "./dashboard-parts";
import { money } from "./format";
import { useNotices } from "./notifications";
import { SalesMap } from "./sales-map";

export function ExtraPage({ kind, slug }: { kind: BizKind; slug: string }) {
  const hydrated = useHydrated();
  const biz = useBiz(kind);
  if (!hydrated) return <Skeleton className="m-4 h-[560px] rounded-xl" />;
  if (slug === "map")
    return (
      <Page title="Sales map" subtitle="Filter, search and select a pin to see the record.">
        <SalesMap data={biz.data} tall />
      </Page>
    );
  if (slug === "dispatch") return <Dispatch biz={biz} />;
  if (slug === "reports") return <Reports kind={kind} data={biz.data} />;
  if (slug === "insights") return <Insights data={biz.data} />;
  if (slug === "profitability") return <Profitability data={biz.data} />;
  if (slug === "notifications") return <Notifications kind={kind} />;
  if (slug === "help") return <Help />;
  if (slug === "integrations")
    return (
      <Page title="Integrations" subtitle="Nothing is connected in this prototype.">
        <Integrations />
      </Page>
    );
  return <Settings kind={kind} biz={biz} />;
}

/** Assign technicians to the day's jobs. */
function Dispatch({ biz }: { biz: Biz }) {
  const [day, setDay] = useState("0");
  const jobs = biz.data.jobs.filter((j) => j.day === Number(day) && j.status !== "Cancelled").sort((a, b) => String(a.time).localeCompare(String(b.time)));
  const names = biz.data.technicians.map((t) => String(t.name));
  const assign = (j: Rec, technician: string) => {
    biz.save("jobs", { ...j, technician, status: technician === "Unassigned" ? "Yet to Start" : j.status === "Yet to Start" || j.status === "Pending" ? "Scheduled" : j.status });
    toast.success(technician === "Unassigned" ? `${j.id} is unassigned` : `${j.id} assigned to ${technician}`);
  };
  return (
    <Page title="Dispatch" subtitle="Assign jobs to technicians." actions={<Pick label="Day" className="w-40" value={day} onChange={setDay} options={[0, 1, 2, 3, 4, 5, 6, 7].map((d) => ({ value: String(d), label: dayText(d) }))} />}>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {["Unassigned", ...names].map((name) => {
          const mine = jobs.filter((j) => j.technician === name);
          return (
            <Card key={name} label={name}>
              <CardHeader title={name} subtitle={`${mine.length} job${mine.length === 1 ? "" : "s"}`} />
              <ul className="space-y-2 px-3 pb-3">
                {mine.map((j) => (
                  <li key={j.id} className="space-y-1.5 rounded-lg border border-line p-2.5">
                    <Link href={`/service/jobs?id=${j.id}`} className="block text-[12.5px] font-semibold text-ink hover:underline">
                      {j.time} · {j.name}
                    </Link>
                    <p className="text-[11.5px] text-ink-muted">{j.customer} · {j.zone}</p>
                    <Badge tone={toneOf(String(j.status))}>{j.status}</Badge>
                    {j.status !== "Completed" && <Pick label={`Technician for ${j.id}`} value={String(j.technician)} onChange={(v) => assign(j, v)} options={["Unassigned", ...names].map((n) => ({ value: n, label: n }))} />}
                  </li>
                ))}
              </ul>
              {!mine.length && <p className="px-5 pb-4 text-[12px] text-ink-muted">Nothing booked.</p>}
            </Card>
          );
        })}
      </div>
    </Page>
  );
}

const countBy = (rows: Rec[], key: string) => [...new Set(rows.map((r) => String(r[key])))].map((label) => ({ label, a: rows.filter((r) => String(r[key]) === label).length }));

function Reports({ kind, data }: { kind: BizKind; data: BizData }) {
  const charts: [string, Rec[], string][] =
    kind === "sales"
      ? [["Leads by status", data.leads, "status"], ["Deals by stage", data.deals, "stage"], ["Visits by representative", data.visits, "rep"], ["Accounts by segment", data.accounts, "segment"]]
      : [["Work orders by status", data["work-orders"], "status"], ["Jobs by service type", data.jobs, "type"], ["Jobs by technician", data.jobs, "technician"], ["Requests by stage", data.requests, "status"]];
  return (
    <Page title="Reports" subtitle="Built from the records in this workspace.">
      <div className="grid gap-4 lg:grid-cols-2">
        {charts.map(([title, rows, key]) => {
          const series = countBy(rows, key);
          return (
            <div key={title} className="min-w-0 space-y-2">
              <BarsCard title={title} subtitle="All records" series={["Records"]} data={series} />
              <button type="button" className={button} onClick={() => download(`${title.toLowerCase().replaceAll(" ", "-")}.csv`, toCsv([key, "count"], series.map((s) => [s.label, s.a])))}>
                <Download size={14} aria-hidden /> Export {title.toLowerCase()}
              </button>
            </div>
          );
        })}
      </div>
    </Page>
  );
}

function Insights({ data }: { data: BizData }) {
  const open = data.jobs.filter((j) => j.technician === "Unassigned" && j.day === 0).length;
  const low = data.inventory.filter((p) => p.status !== "In stock").length;
  const overdue = data.billing.filter((b) => b.status === "Overdue");
  const assets = data.assets.filter((a) => a.status !== "Operational").length;
  const items: [string, string, string][] = [
    [`${open} jobs today have no technician`, "Assign them before the day fills up.", "/service/dispatch"],
    [`${low} parts are low or out of stock`, "Reorder before a job is blocked.", "/service/inventory"],
    [`${overdue.length} invoices are overdue`, `${money(overdue.reduce((n, b) => n + Number(b.amount), 0), "service")} outstanding.`, "/service/billing"],
    [`${assets} assets need attention`, "Plan a visit for equipment that is not fully working.", "/service/assets"],
  ];
  return (
    <Page title="Insights" subtitle="Plain rules over the demo records; no AI service is called.">
      <div className="grid gap-4 md:grid-cols-2">
        {items.map(([title, detail, href]) => (
          <Card key={href} className="p-4">
            <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
            <p className="mb-3 text-[13px] text-ink-muted">{detail}</p>
            <Link href={href} className={button}>Review</Link>
          </Card>
        ))}
      </div>
    </Page>
  );
}

function Profitability({ data }: { data: BizData }) {
  const rows = SERVICE_TYPE_ROWS(data);
  return (
    <Page title="Profitability" subtitle="Completed work orders. Cost is a demo assumption of 62% of revenue, plus travel.">
      <Card label="Margin by service type">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-[12.5px] tabular-nums">
            <thead className="text-[11.5px] text-ink-muted">
              <tr>{["Service type", "Work orders", "Revenue", "Cost", "Margin"].map((h) => <th key={h} scope="col" className="border-b border-line px-4 py-2 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.type} className="border-b border-line-soft last:border-0">
                  <th scope="row" className="px-4 py-2 font-semibold text-ink">{r.type}</th>
                  <td className="px-4">{r.count}</td>
                  <td className="px-4">{money(r.revenue, "service")}</td>
                  <td className="px-4">{money(r.cost, "service")}</td>
                  <td className="px-4">{r.revenue ? `${Math.round(((r.revenue - r.cost) / r.revenue) * 100)}%` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </Page>
  );
}

function SERVICE_TYPE_ROWS(data: BizData) {
  const done = data["work-orders"].filter((w) => w.status === "Completed");
  return [...new Set(done.map((w) => String(w.type)))].map((type) => {
    const mine = done.filter((w) => w.type === type);
    const revenue = mine.reduce((n, w) => n + Number(w.amount), 0);
    return { type, count: mine.length, revenue, cost: revenue * 0.62 + mine.length * 25 };
  });
}

function Notifications({ kind }: { kind: BizKind }) {
  const { list, unread, mark } = useNotices(kind);
  return (
    <Page title="Notifications" subtitle={`${unread.length} unread`} actions={<button type="button" className={primaryButton} disabled={!unread.length} onClick={() => mark(unread.map((n) => n.id))}>Mark all as read</button>}>
      <Card label="Notifications">
        <ul>
          {list.map((n) => (
            <li key={n.id} className="border-b border-line-soft last:border-0">
              <Link href={n.href} onClick={() => mark([n.id])} className="flex items-center gap-3 px-4 py-3 hover:bg-brand-surface">
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-semibold text-ink">{n.title}</span>
                  <span className="block text-[12px] text-ink-muted">{n.detail}</span>
                </span>
                {!n.read && <Badge tone="info">Unread</Badge>}
              </Link>
            </li>
          ))}
        </ul>
        {!list.length && <p className="p-6 text-center text-[13px] text-ink-muted">Nothing to show.</p>}
      </Card>
    </Page>
  );
}

const HELP: [string, string][] = [
  ["How does work flow?", "A request is reviewed and becomes a work order. It is scheduled as a job, assigned in Dispatch, completed, then billed."],
  ["Where do I assign a technician?", "Open Dispatch and pick a technician on the job card."],
  ["Are positions live?", "No. Technician positions, jobs and figures are demo data."],
  ["Where are my changes kept?", "In this browser only. Settings can reset them."],
];

function Help() {
  return (
    <Page title="Help" subtitle="Common questions about this workspace.">
      <Card label="Questions">
        {HELP.map(([q, a]) => (
          <details key={q} className="border-b border-line-soft px-4 py-3 last:border-0">
            <summary className="cursor-pointer text-[13.5px] font-semibold text-ink">{q}</summary>
            <p className="mt-1.5 text-[13px] text-ink-body">{a}</p>
          </details>
        ))}
      </Card>
    </Page>
  );
}

function Integrations() {
  return (
    <Card label="Integrations">
      <ul>
        {["Email", "Calendar", "Maps and geocoding", "Accounting"].map((n) => (
          <li key={n} className="flex items-center justify-between gap-3 border-b border-line-soft px-4 py-3 text-[13px] last:border-0">
            <span className="font-semibold text-ink">{n}</span>
            <Badge tone="neutral">Not connected</Badge>
          </li>
        ))}
      </ul>
      <p className="px-4 py-3 text-[12px] text-ink-muted">Connecting a provider needs the backend, which this prototype does not have.</p>
    </Card>
  );
}

function Settings({ kind, biz }: { kind: BizKind; biz: Biz }) {
  const [asking, setAsking] = useState(false);
  const changed = Object.values(biz.edits).reduce((n, c) => n + Object.keys(c).length, 0);
  return (
    <Page title="Settings" subtitle="Demo data held for this workspace.">
      <Card className="space-y-3 p-4">
        <p className="text-[13px] text-ink">
          {changed} record{changed === 1 ? "" : "s"} added or changed, across {MODULES[kind].length} modules.
        </p>
        <button type="button" className={dangerButton} disabled={!changed} onClick={() => setAsking(true)}>
          Reset this workspace&apos;s data
        </button>
      </Card>
      {kind === "service" && <Integrations />}
      <Confirm open={asking} onClose={() => setAsking(false)} onConfirm={biz.reset} title="Reset this workspace?" description={`All ${changed} changed records are discarded.`} action="Reset" />
    </Page>
  );
}
