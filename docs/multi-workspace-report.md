# RouteGo multi-workspace report (24 December 2026)

## Workspaces

| Workspace | Purpose | Location shown | Menus |
| --- | --- | --- | --- |
| Evoq Logistics | Route, fleet and delivery operations | Bengaluru | Unchanged |
| Evoq Field Sales | CRM and field sales | Hyderabad | EVOQ CRM modules plus field tools |
| Evoq Field Service | Service and technician operations | New York area (where ServiceOps places its sample customers) | ServiceOps menu |
| Evoq Express | Existing entry, kept | Chennai | Same as Logistics |

## Source and reference research

### EVOQ CRM (`../Evoq-crm-v1`, source code)
- Sidebar: Dashboard, Leads, Deals, Contacts, Accounts, Tasks, Customer Comms, Reports, Settings.
- Dashboard cards: Total Contacts, Active Leads, Open Deals, Booked Revenue.
- Lead statuses: New, Contacted, Qualified, In Progress, Lost, Unqualified; ratings Hot, Warm, Cold.
- Deal stages: Qualification, Needs Analysis, Value Proposition, Identify Decision Makers, Proposal/Price Quote, Negotiation/Review, Closed Won. RouteGo adds Closed Lost, which the CRM uses elsewhere.

Added in RouteGo because the CRM has no such module: Sales map, Field visits, Follow-ups, Territories, Notifications, Integrations.

### EVOQ ServiceOps (`../ServiceOps`, source code)
- Sidebar: Home; Work (Requests, Work Orders, Dispatch, Jobs); AI (AI hub); Records (Customers, Partners, Assets, Inventory, Catalog, Plans); Business (Billing, Insights, Timesheets, Reports, Profitability); Help; Settings.
- Vocabulary reused: work order statuses, job statuses, service types, priorities, service zones, AMC plans, technician availability, New York area sample locations.
- ServiceOps has no Technicians, Checklists, Teams or Appointments menu. RouteGo adds none of these to the sidebar; technicians are reached from the dashboard and search.

The live URLs were not used to verify menus; the source code was.

### Badger Maps (public marketing pages, not the product)
Sales Mapping, Route Planner, AI, Lead Generation, Meeting Execution, Field Data & Reporting, Field Management, Maps for Field Sales, Field Sales CRM, CRM Integration and Territory Management pages were read.

| Capability described | In RouteGo |
| --- | --- |
| Accounts on a map, filtered by any field | Sales map layers and filters |
| Territory view and rep assignment | Territory outlines, Territories module, coverage widget |
| Nearby prospects | New or contacted leads within 2 km of today's visits |
| Visit logging and notes | Field visits with status and notes |
| Follow-up reminders | Follow-ups module, overdue list, notifications |
| Manager view of reps | Rep pins and performance table |
| Lasso selection, AI assistant, business lead search, voice notes, card scanner, calendar and CRM sync | Reserved (below) |

## Reserved for later development
- Backend, real database and per-user accounts. CRM and service data is demo data stored in the browser.
- Route building from the Sales map or Service map, turn-by-turn navigation and live GPS.
- Lasso selection and bulk reassignment.
- External lead discovery, AI assistant, voice-to-CRM, business card scanning.
- Calendar, email, CRM and accounting integrations.
- Line items for estimates and invoices, payments, part requests and returns.
- Per-workspace access rights.

## Testing and build results
- TypeScript, ESLint and production build: pass.
- 67 pages across the four workspaces loaded at 1366px and 375px: each showed its heading, with no script errors and no sideways scrolling.
- Checked in the browser: workspace list and switching, sidebar per workspace, map layers, search and pin details (Field Service), pin details (Field Sales), the filters on both maps, add-record validation and save, record delete, dispatch assignment, global search, notifications list, dark theme, phone menu.
- Logistics dashboard after switching back: same widgets, no CRM or service content.
- Sales map filters apply to the pins that carry that value: for example Segment narrows customers and opportunities, and leaves leads and visits visible.
- Also checked on 29 December: the edit form and CSV export of all 22 Field Sales and Field Service tables, a tooltip on each dashboard chart type, and the profile menu.
- Not exercised by hand: every option of every filter.
- Screenshots: `docs/screenshots/workspace-logistics.png`, `workspace-field-sales.png`, `workspace-field-service.png`.
