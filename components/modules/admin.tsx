"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { button, dangerButton, Modal, Pick, primaryButton, TextLink } from "@/components/planning/ui";
import { DataTable } from "@/components/crud/data-table";
import { RecordForm, type FieldDef, type Values } from "@/components/crud/record-form";
import { BackLink, options, Panel, rowButton, Rows, Status, words } from "@/components/crud/kit";
import { Card, Empty } from "@/components/shared/ui";
import { drop, put, type Db } from "@/hooks/use-db";
import { useTheme } from "@/hooks/use-theme";
import { download } from "@/lib/db/csv";
import { CATEGORIES, noticesOf, wanted, type Notice } from "@/lib/db/notifications";
import type { IntegrationConfig, Role, Settings, User } from "@/lib/db/types";
import { byId, FormModal, nameOf, Page, saved, screen, useConfirm } from "./common";

const choose = (list: string[]) => list.map((v) => ({ value: v, label: v }));
const when = (at: string) => new Date(at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

// ---------- Notifications ----------

export function NotificationsScreen() {
  return screen((db) => <Notifications db={db} />);
}
function Notifications({ db }: { db: Db }) {
  const router = useRouter();
  const [category, setCategory] = useState("");
  const [state, setState] = useState("");
  const [open, setOpen] = useState<Notice | null>(null);
  const [shown, setShown] = useState(25);
  const all = wanted(noticesOf(db.data, db.settings), db.settings);
  const list = all.filter((n) => (!category || n.category === category) && (!state || (state === "read") === n.read));
  const mark = (ids: string[], read = true) => db.commit(ids.map((id) => (read ? put("read", { id }) : drop("read", id))));
  return (
    <Page
      title="Notifications" subtitle={`${all.filter((n) => !n.read).length} unread`}
      actions={<><TextLink href="/settings/notifications" className={button}>Preferences</TextLink><button type="button" className={primaryButton} disabled={!all.some((n) => !n.read)} onClick={() => { mark(all.filter((n) => !n.read).map((n) => n.id)); saved("All marked as read"); }}>Mark all as read</button></>}
    >
      <div className="flex flex-wrap gap-2">
        <Pick label="Notification category" className="w-full sm:w-52" value={category} onChange={setCategory} options={[{ value: "", label: "All categories" }, ...choose(CATEGORIES)]} />
        <Pick label="Read state" className="w-full sm:w-40" value={state} onChange={setState} options={[{ value: "", label: "Read and unread" }, { value: "unread", label: "Unread" }, { value: "read", label: "Read" }]} />
      </div>
      <Card label="Notification list" className="overflow-hidden">
        {list.length ? (
          <ul>
            {list.slice(0, shown).map((n) => (
              <li key={n.id} className="flex items-start gap-3 border-b border-line-soft px-4 py-2.5 last:border-0">
                <span aria-hidden className={`mt-2 size-2 shrink-0 rounded-full ${n.read ? "bg-transparent" : "bg-brand"}`} />
                <button type="button" className="min-w-0 flex-1 text-left" onClick={() => { setOpen(n); if (!n.read) mark([n.id]); }}>
                  <span className={`block text-[13px] text-ink ${n.read ? "" : "font-semibold"}`}>{n.title}{!n.read && <span className="sr-only"> (unread)</span>}</span>
                  <span className="block truncate text-[12px] text-ink-muted">{n.category} · {n.detail}</span>
                </button>
                <button type="button" className={rowButton} aria-label={`Mark ${n.title} as ${n.read ? "unread" : "read"}`} onClick={() => mark([n.id], !n.read)}>{n.read ? "Mark unread" : "Mark read"}</button>
              </li>
            ))}
          </ul>
        ) : <Empty>No notifications match.</Empty>}
        {list.length > shown && <button type="button" className="px-4 py-3 text-[12px] font-semibold text-brand-depth" onClick={() => setShown(shown + 25)}>Show more ({list.length - shown})</button>}
      </Card>
      <Modal open={open !== null} onClose={() => setOpen(null)} title={open?.title ?? ""} description={open ? `${open.category} · ${when(open.at)}` : ""}>
        <p className="text-[13px] text-ink">{open?.detail}</p>
        <div className="flex justify-end"><button type="button" className={primaryButton} onClick={() => router.push(open!.href)}>Open record</button></div>
      </Modal>
    </Page>
  );
}

// ---------- Integrations ----------

const INTEGRATIONS = [
  { id: "maps", name: "Mapping services", about: "Tiles, geocoding and road routing.", needs: "A provider account and key held by a server." },
  { id: "gps", name: "GPS tracking providers", about: "Live vehicle positions.", needs: "Telematics provider API access." },
  { id: "crm", name: "CRM systems", about: "Sync accounts and visits.", needs: "OAuth app in the CRM." },
  { id: "erp", name: "ERP systems", about: "Pull orders as deliveries.", needs: "ERP API user and network access." },
  { id: "comms", name: "Communication services", about: "SMS and chat updates to customers.", needs: "Messaging provider account." },
  { id: "email", name: "Email services", about: "Alerts and report delivery.", needs: "SMTP or email API credentials." },
  { id: "webhooks", name: "Webhooks", about: "Send events to your systems.", needs: "A backend to sign and deliver events." },
  { id: "api", name: "API access", about: "Let other software read and write RouteGo data.", needs: "A RouteGo backend and key management." },
];

const log = (source: string, text: string) => put("logs", { id: `LOG-${Date.now()}`, at: new Date().toISOString(), source, text });

export function IntegrationsScreen() {
  return screen((db) => <Integrations db={db} />);
}
function Integrations({ db }: { db: Db }) {
  const [editing, setEditing] = useState<{ id: string; values: Values } | null>(null);
  const { ask, dialog } = useConfirm();
  const nameFor = (id: string) => INTEGRATIONS.find((i) => i.id === id)!.name;
  const configured = db.data.integrations;
  const save = (values: Values) => {
    const id = editing!.id;
    db.commit([put("integrations", { ...(values as unknown as IntegrationConfig), id, updatedAt: new Date().toISOString() }), log(id, "Configuration saved in this browser. Nothing was sent.")], { category: "System", title: `${nameFor(id)} configured`, detail: "Saved, not connected", href: "/integrations" });
    saved("Configuration saved", "Not connected: this prototype has no server.");
  };
  return (
    <Page title="Integrations" subtitle="No external system is connected from this prototype.">
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {INTEGRATIONS.map((i) => {
          const c = byId(configured, i.id);
          return (
            <li key={i.id}>
              <Card label={i.name} className="flex h-full flex-col gap-2 p-4">
                <h2 className="text-[14px] font-semibold text-ink">{i.name}</h2>
                <span><Status value={c ? "pending" : i.id === "maps" ? "active" : "inactive"} label={c ? "Configured, not connected" : i.id === "maps" ? "Public map tiles in use" : "Not connected"} /></span>
                <p className="text-[12.5px] text-ink-muted">{i.about}</p>
                <p className="text-[11.5px] text-ink-muted">Needs: {i.needs}</p>
                <div className="mt-auto flex flex-wrap gap-2">
                  <button type="button" className={button} aria-label={`Configure ${i.name}`} onClick={() => setEditing({ id: i.id, values: c ? { ...c } : { endpoint: "", account: "", events: [] } })}>Configure</button>
                  {c && <button type="button" className={button} aria-label={`Test ${i.name}`} onClick={() => { db.commit([log(i.id, "Connection test not run: there is no server to connect from.")]); toast.warning("Can't test from this prototype", { description: "A backend is needed to reach the provider." }); }}>Test</button>}
                  {c && <button type="button" className={dangerButton} aria-label={`Disconnect ${i.name}`} onClick={() => ask({ title: `Remove ${i.name}?`, description: "Its saved configuration is deleted.", action: "Disconnect", run: () => { db.commit([drop("integrations", i.id), log(i.id, "Configuration removed.")]); saved("Disconnected"); } })}>Disconnect</button>}
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
      <Panel title="Integration logs">
        <Rows empty="Nothing logged yet." rows={[...db.data.logs].sort((a, b) => b.at.localeCompare(a.at)).map((l) => ({ key: l.id, title: `${nameFor(l.source)}: ${l.text}`, detail: when(l.at) }))} />
      </Panel>
      <FormModal
        title={editing ? `Configure ${nameFor(editing.id)}` : ""} description="API keys and secrets are not collected here: browser storage is not safe for them." initial={editing?.values ?? null} onClose={() => setEditing(null)} onSave={save}
        fields={[
          { key: "endpoint", label: "API endpoint or webhook URL", required: true, wide: true, validate: (v) => (/^https:\/\/[^\s/]+\.[^\s]+$/.test(String(v)) ? undefined : "Enter a full https:// address") },
          { key: "account", label: "Account or workspace name", required: true, wide: true },
          { key: "events", label: "Events to share", type: "checks", options: choose(["Route dispatched", "Route completed", "Delivery completed", "Delivery failed", "Visit completed", "Customer changed"]) },
        ]}
      />
      {dialog}
    </Page>
  );
}

// ---------- Settings ----------

export const SECTIONS = [
  { id: "general", title: "General", summary: "Time, date, distance, currency and theme." },
  { id: "organization", title: "Organization", summary: "Organisation profile and company details." },
  { id: "users", title: "User management", summary: "User accounts and their roles." },
  { id: "roles", title: "Roles & permissions", summary: "What each role may do." },
  { id: "notifications", title: "Notifications", summary: "Which notices you see." },
  { id: "routes", title: "Route settings", summary: "Defaults for new routes and optimisation." },
  { id: "vehicles", title: "Vehicle settings", summary: "Service interval, warnings and cost rates." },
  { id: "delivery", title: "Delivery settings", summary: "Proof of delivery and failure reasons." },
  { id: "map", title: "Map settings", summary: "Default map style." },
  { id: "security", title: "Security", summary: "Sign-in policy for a future backend." },
  { id: "data", title: "Data management", summary: "Export, import and reset." },
];

export function SettingsIndexScreen() {
  return screen(() => (
    <Page title="Settings" subtitle="Preferences are stored in this browser.">
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {SECTIONS.map((s) => (
          <li key={s.id}>
            <Link href={`/settings/${s.id}`} className="block h-full rounded-xl border border-line bg-card p-4 shadow-card hover:border-brand-soft hover:shadow-pop">
              <span className="block text-[15px] font-semibold text-ink">{s.title}</span>
              <span className="block text-[12.5px] text-ink-muted">{s.summary}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  ));
}

const FORMS: Record<string, FieldDef[]> = {
  general: [
    { key: "timeFormat", label: "Time format", type: "select", options: [{ value: "12h", label: "12-hour" }, { value: "24h", label: "24-hour" }] },
    { key: "dateFormat", label: "Date format", type: "select", options: choose(["D MMM YYYY", "DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"]) },
    { key: "distanceUnit", label: "Distance units", type: "select", options: [{ value: "km", label: "Kilometres" }, { value: "mi", label: "Miles" }] },
    { key: "currency", label: "Currency", type: "select", options: choose(["INR", "USD", "EUR", "GBP"]), hint: "Changes the symbol only; amounts are not converted." },
    { key: "timezone", label: "Time zone", type: "select", options: choose(["Asia/Kolkata", "Asia/Dubai", "Europe/London", "America/New_York"]), hint: "Recorded for a backend; times show as entered." },
  ],
  organization: [
    { key: "orgName", label: "Organisation name", required: true },
    { key: "legalName", label: "Legal company name", required: true },
    { key: "orgEmail", label: "Contact email", type: "email", required: true },
    { key: "orgPhone", label: "Contact phone", type: "tel" },
    { key: "taxId", label: "Tax registration number" },
    { key: "orgAddress", label: "Registered address", type: "textarea", wide: true },
  ],
  notifications: [
    { key: "notifyCategories", label: "Show these notifications", type: "checks", options: choose(CATEGORIES) },
    { key: "emailDigest", label: "Email digest", type: "select", options: options(["off", "daily", "weekly"]), hint: "No email service is connected; nothing is sent." },
  ],
  routes: [
    { key: "routeStartMin", label: "Default start time", type: "time", required: true },
    { key: "serviceMin", label: "Default service time (min)", type: "number", required: true, min: 0, max: 480 },
    { key: "maxRouteHours", label: "Maximum route duration (hours)", type: "number", required: true, min: 1, max: 24 },
  ],
  vehicles: [
    { key: "serviceIntervalDays", label: "Service interval (days)", type: "number", required: true, min: 7, max: 730 },
    { key: "expiryWarningDays", label: "Warn before expiry (days)", type: "number", required: true, min: 1, max: 180 },
    { key: "fuelCostPerKm", label: "Fuel cost per km", type: "number", required: true, min: 0, max: 1000 },
    { key: "driverCostPerHour", label: "Driver cost per hour", type: "number", required: true, min: 0, max: 10000 },
  ],
  delivery: [
    { key: "requireSignature", label: "Require a signature", type: "check" },
    { key: "requirePhoto", label: "Require a photo", type: "check" },
    { key: "failureReasons", label: "Failure reasons (comma separated)", type: "textarea", wide: true, required: true },
  ],
  map: [{ key: "basemap", label: "Default map style", type: "select", options: [{ value: "muted", label: "Muted" }, { value: "street", label: "Street" }, { value: "satellite", label: "Satellite" }] }],
  security: [
    { key: "sessionMinutes", label: "Session timeout (min)", type: "number", required: true, min: 5, max: 1440 },
    { key: "passwordMinLength", label: "Minimum password length", type: "number", required: true, min: 8, max: 64 },
    { key: "twoFactor", label: "Require two-factor sign-in", type: "check" },
  ],
};

export function SettingsSectionScreen({ id }: { id: string }) {
  return screen((db) => <Section db={db} id={id} />);
}
function Section({ db, id }: { db: Db; id: string }) {
  const { theme, setTheme } = useTheme();
  const meta = SECTIONS.find((s) => s.id === id);
  if (!meta) return <Page title="Settings page not found" subtitle="Choose one from the list." actions={<BackLink href="/settings">Settings</BackLink>}><span /></Page>;
  const back = <BackLink href="/settings">Settings</BackLink>;
  const note = id === "security" ? "There is no sign-in yet, so these are stored but not enforced." : meta.summary;
  return (
    <Page title={meta.title} subtitle={note} actions={back}>
      {FORMS[id] && (
        <RecordForm key={id} fields={FORMS[id]} initial={db.settings as unknown as Values} submit="Save settings" onSave={(v) => { db.saveSettings(Object.fromEntries(FORMS[id].map((f) => [f.key, v[f.key]])) as Partial<Settings>); saved("Settings saved"); }} />
      )}
      {id === "general" && (
        <Card label="Theme" className="flex max-w-3xl items-center justify-between gap-3 p-4">
          <span className="text-[13px] font-semibold text-ink">Theme</span>
          <Pick label="Theme" className="w-40" value={theme} onChange={(v) => setTheme(v === "dark" ? "dark" : "light")} options={[{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }]} />
        </Card>
      )}
      {id === "users" && <Users db={db} />}
      {id === "roles" && <Roles db={db} />}
      {id === "data" && <DataTools db={db} />}
    </Page>
  );
}

function Users({ db }: { db: Db }) {
  const [editing, setEditing] = useState<Values | null>(null);
  const { ask, dialog } = useConfirm();
  const admins = db.data.users.filter((u) => u.roleId === "ROLE-ADMIN" && u.status === "active");
  const lastAdmin = (id: unknown) => admins.length === 1 && admins[0].id === id;
  const fields: FieldDef[] = [
    { key: "name", label: "Full name", required: true },
    { key: "email", label: "Email", type: "email", required: true, validate: (v, all) => (db.data.users.some((u) => u.id !== all.id && u.email.toLowerCase() === String(v).toLowerCase()) ? "That email already has an account" : undefined) },
    { key: "roleId", label: "Role", type: "select", required: true, options: db.data.roles.map((r) => ({ value: r.id, label: r.name })), validate: (v, all) => (lastAdmin(all.id) && v !== "ROLE-ADMIN" ? "Keep at least one active administrator" : undefined) },
    { key: "status", label: "Status", type: "select", required: true, options: options(["active", "invited", "disabled"]), validate: (v, all) => (lastAdmin(all.id) && v !== "active" ? "Keep at least one active administrator" : undefined) },
  ];
  return (
    <>
      <p className="text-[12.5px] text-ink-muted">Accounts are records only: no invitations are sent and there is no sign-in.</p>
      <DataTable
        name="users" rows={db.data.users} rowKey={(u) => u.id}
        toolbar={<button type="button" className={primaryButton} onClick={() => setEditing({ name: "", email: "", roleId: "ROLE-VIEW", status: "invited" })}>Add user</button>}
        columns={[
          { key: "name", label: "Name", value: (u) => u.name },
          { key: "email", label: "Email", value: (u) => u.email },
          { key: "role", label: "Role", value: (u) => nameOf(db.data.roles, u.roleId, "None") },
          { key: "status", label: "Status", value: (u) => words(u.status), cell: (u) => <Status value={u.status} /> },
        ]}
        filters={[{ key: "role", label: "Role", options: db.data.roles.map((r) => ({ value: r.id, label: r.name })), match: (u: User, v) => u.roleId === v }]}
        actions={(u) => (
          <>
            <button type="button" className={rowButton} aria-label={`Edit ${u.name}`} onClick={() => setEditing({ ...u })}>Edit</button>
            <button type="button" className={rowButton} aria-label={`Delete ${u.name}`} disabled={lastAdmin(u.id)} onClick={() => ask({ title: `Delete ${u.name}?`, description: "The account record is removed.", action: "Delete user", run: () => { db.commit([drop("users", u.id)]); saved("User deleted"); } })}>Delete</button>
          </>
        )}
      />
      <FormModal title={editing?.id ? "Edit user" : "Add user"} description="Role decides what they would be allowed to do." fields={fields} initial={editing} onClose={() => setEditing(null)} onSave={(v) => { db.commit([put("users", { ...(v as unknown as User), id: (v.id as string) || db.nextId("users", "USR", db.data.users) })]); saved("User saved"); }} />
      {dialog}
    </>
  );
}

const PERMISSIONS = ["View", "Create", "Edit", "Delete", "Dispatch", "Manage users", "Manage settings"];

function Roles({ db }: { db: Db }) {
  const [adding, setAdding] = useState<Values | null>(null);
  const { ask, dialog } = useConfirm();
  const toggle = (r: Role, p: string, on: boolean) => db.commit([put("roles", { ...r, permissions: on ? [...r.permissions, p] : r.permissions.filter((x) => x !== p) })]);
  return (
    <>
      <p className="text-[12.5px] text-ink-muted">Permissions are recorded for a backend to enforce; this prototype has no sign-in.</p>
      <ul className="grid gap-3 md:grid-cols-2">
        {db.data.roles.map((r) => (
          <li key={r.id}>
            <Card label={r.name} className="h-full p-4">
              <div className="flex items-start justify-between gap-2">
                <div><h2 className="text-[14px] font-semibold text-ink">{r.name}</h2><p className="text-[12px] text-ink-muted">{r.description} · {db.data.users.filter((u) => u.roleId === r.id).length} user(s)</p></div>
                {r.id !== "ROLE-ADMIN" && <button type="button" className={rowButton} aria-label={`Delete role ${r.name}`} onClick={() => (db.data.users.some((u) => u.roleId === r.id) ? toast.error("Move its users to another role first") : ask({ title: `Delete ${r.name}?`, description: "The role is removed.", action: "Delete role", run: () => { db.commit([drop("roles", r.id)]); saved("Role deleted"); } }))}>Delete</button>}
              </div>
              <div role="group" aria-label={`${r.name} permissions`} className="mt-2 grid grid-cols-2 gap-x-3">
                {PERMISSIONS.map((p) => (
                  <label key={p} className="flex min-h-8 items-center gap-2 text-[12.5px] text-ink-body">
                    <input type="checkbox" className="size-4 accent-[var(--brand)]" checked={r.permissions.includes(p)} disabled={r.id === "ROLE-ADMIN"} onChange={(e) => toggle(r, p, e.target.checked)} /> {p}
                  </label>
                ))}
              </div>
            </Card>
          </li>
        ))}
      </ul>
      <div><button type="button" className={primaryButton} onClick={() => setAdding({ name: "", description: "", permissions: ["View"] })}>Add role</button></div>
      <FormModal title="Add role" description="Name it and choose what it may do." initial={adding} onClose={() => setAdding(null)} onSave={(v) => { db.commit([put("roles", { ...(v as unknown as Role), id: db.nextId("roles", "ROLE", db.data.roles) })]); saved("Role added"); }}
        fields={[{ key: "name", label: "Role name", required: true }, { key: "description", label: "Description", required: true }, { key: "permissions", label: "Permissions", type: "checks", options: choose(PERMISSIONS), required: true }]} />
      {dialog}
    </>
  );
}

function DataTools({ db }: { db: Db }) {
  const file = useRef<HTMLInputElement>(null);
  const { ask, dialog } = useConfirm();
  const count = Object.values(db.changes).reduce((n, c) => n + Object.keys(c ?? {}).length, 0);
  const size = Math.round(new Blob([JSON.stringify(db.changes)]).size / 1024);
  const restore = async (f: File) => {
    try {
      const parsed = JSON.parse(await f.text());
      const ok = parsed?.app === "routego" && parsed.changes && typeof parsed.changes === "object" && Object.values(parsed.changes).every((c) => c && typeof c === "object");
      if (!ok) throw new Error("shape");
      ask({ title: "Replace this workspace's changes?", description: `Your ${count} changed record(s) are replaced by the file's.`, action: "Import", run: () => { db.setChanges(parsed.changes); saved("Data imported"); } });
    } catch {
      toast.error("That isn't a RouteGo export file");
    }
  };
  return (
    <Card label="Data management" className="max-w-3xl space-y-3 p-4">
      <p className="text-[13px] text-ink">This workspace holds <b>{count}</b> changed record(s), about {size} KB, on top of the demo data.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} onClick={() => { download(`routego-${db.workspaceId}-changes.json`, JSON.stringify({ app: "routego", workspace: db.workspaceId, changes: db.changes }, null, 2), "application/json"); saved("Export downloaded"); }}>Export changes</button>
        <input ref={file} type="file" accept=".json,application/json" aria-label="Import data file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void restore(f); e.target.value = ""; }} />
        <button type="button" className={button} onClick={() => file.current?.click()}>Import changes</button>
        <button type="button" className={dangerButton} disabled={!count} onClick={() => ask({ title: "Reset this workspace?", description: `All ${count} changed record(s) are deleted and the demo data returns. Export first if you want them back.`, action: "Reset data", run: () => { db.setChanges({}); saved("Workspace reset"); } })}>Reset workspace</button>
      </div>
      {dialog}
    </Card>
  );
}
