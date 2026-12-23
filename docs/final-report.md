# RouteGo: development report (all phases)

24 December 2026. Frontend prototype on demo data. No backend, sign-in, GPS or external system is connected.

## Status by phase

"Done" means built and exercised in a headless Edge browser against the production build.

| Phase | Scope | Status | Limits |
|---|---|---|---|
| 1 | Dashboard | Done, verified again | Untouched figures are unchanged (12 routes, 18 drivers, 14 vehicles, 27 deliveries on 23 Dec) |
| 2 | Planning, optimisation, schedule, map, trips, templates | Done, verified again | Demo optimiser on straight-line estimates |
| 3 | Fleet dashboard, vehicles, maintenance, documents, drivers, performance, availability | Done | Attachments keep file names only |
| 4 | Customers, locations, territories, visits, field activities, tasks | Done | Address search covers demo places; no geocoding |
| 5 | Delivery dashboard, deliveries, dispatch, proof of delivery, exceptions | Done | Photos and signatures stay in this browser |
| 6 | Reports, notifications, integrations, settings | Done as UI | Integrations connect to nothing; roles and security are not enforced |
| 7 | Shared data, sync, global search, navigation | Done | One browser only; no multi-user sync |

## Test results

| Check | Result |
|---|---|
| Phases 1–2 regression | 29 passed |
| Phase 3 | 41 passed |
| Phase 4 | 53 passed |
| Phase 5 | 45 passed |
| Phase 6 | 74 passed |
| Sync, search, sidebar, map, workspaces | 24 passed |
| Delivery to report and notification, vehicle delete guard | 3 passed |
| 74 pages at 1440, 820 and 390 px | No horizontal overflow, missing heading or console error |
| `npm run typecheck`, `npm run lint`, `npm run build` | Pass |

Not covered: real phones, Safari and Firefox, accessibility audit, load or performance testing.
The repository has no automated test suite; the scripts used here are temporary and not committed.

## Cross-module workflows

| # | Workflow | Verified by |
|---|---|---|
| 1 | New route appears on Dashboard | Phases 1–2 run |
| 2, 3 | Driver and vehicle assignment show in their modules | Phase 3 run |
| 4 | New delivery appears in Delivery Management | Phase 5 run |
| 5 | Dispatch updates route and driver status | Phase 5 run |
| 6 | Completing a delivery updates reports | Delivery report count 90 to 91 |
| 7 | Completing a route updates analytics | Sync run |
| 8 | New customer is available in route planning | Phase 4 run |
| 9 | Scheduled visit updates field operations | Phase 4 run |
| 10, 12 | Vehicle availability and maintenance block assignment | Phase 3 run |
| 11 | Driver on leave is not offered for dispatch | Sync run |
| 13 | Changes raise notifications | Delivery completion raised one |

## Known limitations

- Data lives in `localStorage`, per browser and per workspace. Clearing the browser clears it.
- Edits to deliveries on today's seeded routes are dropped the next day, when those routes are reseeded.
- Vehicle positions on Map View are estimates (last completed stop). Sales representatives are not plotted.
- Currency changes the symbol only. Time zone is recorded but not applied.
- PDF export is the browser's print dialog. CSV import exists for customers only.
- Consistency with the Campaign, Billing and Inventory apps was checked by shell pattern and Billing's table and form components, not screen by screen.

## Integrations that need credentials

Map tiles and routing (a licensed provider and key), geocoding, GPS or telematics, CRM, ERP, SMS or
chat, email (SMTP or API), webhooks, and RouteGo's own API. The last two need a backend first.

## Project structure

```
app/(app)/            one folder per screen (dashboard, planning, fleet, drivers, customers,
                      delivery, reports, notifications, integrations, settings)
components/modules/   Phase 3–6 screens
components/planning/  Phase 2 screens
components/crud/      shared table, form, signature pad and small UI pieces
components/dashboard/ Phase 1 widgets
components/layout/    sidebar, header, search, preferences
hooks/                use-db (all records), use-planning, use-operations
lib/db/               types, seed, merge rules, search, notifications, CSV, settings
lib/planning/         metrics and demo optimiser
docs/                 research, this report, screenshots
```

Screenshots: `docs/screenshots/complete` (desktop, tablet, mobile, dark).
Research: `docs/competitor-research.md`, `docs/phase-2-research.md`.

## Recommended next steps

1. Backend with a database whose tables follow `lib/db/types.ts`, replacing `hooks/use-db.ts`.
2. Sign-in and server-side roles.
3. Licensed map tiles, geocoding and road routing; then a real optimiser.
4. A driver mobile app or web view for location and proof of delivery, with file storage.
5. Automated tests in the repository and CI.
6. Integrations, starting with email or SMS notifications.
