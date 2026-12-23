# RouteGo: competitor research (Phase 1)

Read on 23 December 2026. All 21 reference products were covered.

## How far this research goes

- Sources are **public pages only**: home, feature, help and tour pages, plus a few screenshots of public marketing pages. **No logged-in dashboard was accessed.**
- Only **Route4Me** publishes its web app's navigation menu. Where another product shows "not published", any item listed comes from feature pages or help-centre categories.
- **Salesforce Maps:** the supplied URL returns 404. Used `salesforce.com/sales/mapping-software/` instead.
- **Circuit:** `getcircuit.com` redirects to `spoke.com` (Spoke). The page does not itself say "Circuit is now Spoke"; a help-article URL suggests it.
- **Not readable:** OptimoRoute help centre and Repsly knowledge base (HTTP 403).

## Product by product

| # | Product | Navigation (app) | Dashboard widgets / KPIs seen | Worth borrowing |
|---|---|---|---|---|
| 1 | Zoho RouteIQ | Not published; lives inside Zoho CRM | None documented | Heat and cluster map reports, "explore nearest" |
| 2 | Badger Maps | Not published | Real-time dashboards, account coverage, visit frequency, rep activity | Colour pins by any field, lasso select, overdue-account alerts |
| 3 | Route4Me | **Published:** Dynamic Routing, Strategic Routing, Business Operations, Dispatch & Tracking, Team & Equipment, Customer Experience, Database, ERP, Optimization Settings, Settings, Security | Operations Dashboard (live users and vehicles, completion, priority events), planned vs actual, Activity Feed | Grouping by planning / operations / data / admin; assignment board with an "Unassigned" strip |
| 4 | OptimoRoute | Not published (help titles: Orders, Plan routes, Driver app, Analytics) | Live driver status, analytics reports | Planned vs actual breadcrumbs, workload balancing |
| 5 | Circuit / Spoke | Not published | Dispatcher dashboard, delivery analytics | Live tracking with dynamic ETAs, delivery zones, recipient tracking page |
| 6 | Zeo | Not published (web "Fleet Manager") | Total / completed / remaining stops, driver list, alerts, progress bars, battery | Map + driver list side by side; green/amber/red status |
| 7 | BeatRoute | Not published | Visits, coverage %, performance %, order value | Beat plans, missed or out-of-sequence visit alerts |
| 8 | Salesforce Maps | Not published; inside Salesforce | No named widgets | Territory and thematic layers, account prioritisation |
| 9 | SPOTIO | Not published | Completed visits, time in field, territory coverage, leaderboards | "Find my team" map, location-verified visits |
| 10 | Repsly | Not published | Team performance, rep scorecards, compliance reports | Territory balance warnings |
| 11 | Skynamo | Not published (help topics: customers, products, users, forms, reporting) | Sales by month, top/bottom customers, activities by user | Customer risk scoring |
| 12 | Onfleet | Not published | Task count, delay, service time, distance, succeeded/failed by day, on-time rate | "Live Command Center" map with delay alerts and reassignment |
| 13 | FarEye | Not published (modules: Ship, Route, Plan, Track, Execute, Analyze…) | Routes per vehicle, route score, stops per route | Control tower with exception management |
| 14 | Locus | Not published | Plan vs actual, SLA adherence, on-time trend, driver metrics | Exception-first control tower |
| 15 | Routific | Not published (help: route planning, drivers, tracking, account, integrations) | Planned vs actual, driver KPIs | Map / timeline / list views of one plan |
| 16 | eLogii | Not published | Capacity utilisation, cost per stop, SLA, late tasks | Filterable live map, lateness red flags |
| 17 | Mapbox | Developer platform, no operations app | Not applicable | Basemap styles, navigation-grade map controls |
| 18 | Geopointe | Not published; inside Salesforce | Charting only | Territory shapes and map layers |
| 19 | Portatour | Not published | Calls per day, overdue customers, call duration | Calendar-based visit planning. Does not track GPS |
| 20 | SimpliRoute | Not published | Km, time on route, visit status, vehicles used | Success/failed delivery map, customer tracking link |
| 21 | Maptive | Not published | None (planning and mapping tool) | Territory builder, lasso, drive-time areas |

## Common dashboard patterns

1. A **live map is the centre of the screen**, with a driver or route list beside it.
2. A short **KPI row**: routes, stops/deliveries, drivers, vehicles, on-time rate.
3. **Status colouring** on the map and lists: on track, delayed, completed, not started.
4. **Exceptions come first**: late stops, deviations, unassigned work.
5. **Planned vs actual** comparison for time, distance and completion.
6. An **activity or alert feed** next to operations.

## Features common to several products

| Feature | Seen in |
|---|---|
| Route optimisation with constraints | Route4Me, OptimoRoute, Zeo, Locus, FarEye, Routific, eLogii, SimpliRoute, Spoke |
| Live GPS tracking | Route4Me, OptimoRoute, Zeo, Onfleet, Routific, eLogii, SimpliRoute, Spoke, FarEye, Locus |
| Proof of delivery | OptimoRoute, Zeo, Onfleet, Spoke, Routific, eLogii, SimpliRoute, Locus |
| Customer tracking link and ETA alerts | Onfleet, OptimoRoute, Zeo, Routific, eLogii, SimpliRoute, Spoke |
| Territory management | Badger, SPOTIO, Repsly, Geopointe, Salesforce Maps, Maptive, Portatour, BeatRoute |
| Visit scheduling and check-in | Zoho, Badger, SPOTIO, Repsly, Skynamo, BeatRoute, Portatour |
| Reports and analytics | Nearly all |
| Integrations / API | Nearly all |

## What this means for RouteGo

**Navigation.** The proposed menu was kept, with duplicates merged:

| Proposed | Now |
|---|---|
| Live Tracking, Map View, Vehicle Tracking | **Live Map** |
| Route Planning, Route Optimization | **Route Planner** (optimisation is a step of planning) |
| Trip Management | **Trips & History** |
| Fleet Management | **Fleet Management** (includes maintenance) |
| Customers, Locations | **Customers & Sites** |

**Final sidebar**

- **Overview:** Dashboard, Live Map
- **Planning & Operations:** Route Planner, Dispatch Board, Trips & History, Schedule
- **Fleet & Workforce:** Fleet Management, Drivers, Field Team
- **Customers & Sales:** Customers & Sites, Territories, Field Visits, Sales Activities
- **Delivery & Service:** Deliveries, Tasks, Proof of Delivery
- **Insights:** Reports & Analytics
- **Administration:** Notifications, Integrations, Settings

**Dashboard order:** KPIs, live map with route panel, performance, driver and fleet status, upcoming and exceptions, activity, quick actions.

## Addendum: later phases (23 December 2026)

The "Final sidebar" above was the Phase 1 proposal; the built one is in `components/layout/nav-config.ts`.
A short further look at proof of delivery, dispatch and field-sales tools used these vendor pages, whose
claims were not independently checked:

- https://onfleet.com/proof-of-delivery
- https://onfleet.com/assignment-and-dispatching
- https://support.onfleet.com/hc/en-us/articles/9382652814228
- https://spotio.com/compare
- https://www.g2.com/compare/badger-maps-vs-repsly
- https://www.capterra.com/compare/148607-212159/Badger-Maps-vs-Repsly
