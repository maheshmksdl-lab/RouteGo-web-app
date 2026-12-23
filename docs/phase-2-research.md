# Phase 2 research: route planning workflows

Read on 23 December 2026. This adds to `competitor-research.md` (Phase 1).

**Limits:** based on web search summaries of public help and product pages for Route4Me,
OptimoRoute, Circuit and eLogii. No logged-in product or interface was seen. Searches returned
nothing usable on the planning screens of Zoho RouteIQ, Routific, Badger Maps, Salesforce Maps,
Zeo or SimpliRoute, so the design draws on the four above and on Phase 1.

| Finding | Source | Used in RouteGo |
|---|---|---|
| Date, then stops, then driver, then optimize; dispatchers can still reorder by hand | Circuit for Teams help | Planner flow; drag to reorder |
| Stops added by address search or bulk import; priority stops served first | Circuit for Teams | Customer search; priority constraint (import not built) |
| Reusable optimization settings; limits on distance, duration, weight, priority | Route4Me support | Constraints panel |
| "Master routes" are now called Route Templates | Route4Me support | Route Templates page |
| Recurring route and task templates | eLogii feature page | Route Templates page (recurrence not built) |
| Workload balancing across drivers; timeline view of routes | OptimoRoute help | Balance objective; day view timeline |

Sources: [Route4Me recurring routes](https://support.route4me.com/?p=24170),
[Route4Me planning](https://support.route4me.com/planning-a-route-on-the-web/),
[OptimoRoute intro](https://help.optimoroute.com/hc/en-us/articles/27712119329172-Intro-to-optimized-route-planning),
[Circuit help](https://help.getcircuit.com/en/articles/7213916-how-to-create-a-route),
[eLogii templates](https://elogii.com/features/recurring-route-and-task-templates/).
