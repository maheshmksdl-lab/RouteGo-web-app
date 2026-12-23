"use client";

import { useSearchParams } from "next/navigation";
import { DetailsView } from "./details-view";
import { MapView } from "./map-view";
import { OptimizeView } from "./optimize-view";
import { PlannerView } from "./planner-view";
import { ScheduleView } from "./schedule-view";
import { TemplatesView } from "./templates-view";
import { TripsView } from "./trips-view";
import { PlanningGate } from "./ui";

export function PlannerScreen() {
  const q = useSearchParams();
  const source = { id: q.get("id"), templateId: q.get("template"), date: q.get("date") };
  // Keyed by what was opened. A first save changes the key, and the form reloads from the saved route.
  return <PlanningGate>{(plan) => <PlannerView key={q.toString()} plan={plan} source={source} />}</PlanningGate>;
}

export function OptimizeScreen() {
  const ids = useSearchParams().get("ids")?.split(",") ?? [];
  return <PlanningGate>{(plan) => <OptimizeView key={ids.join()} plan={plan} ids={ids} />}</PlanningGate>;
}

export function MapScreen() {
  const id = useSearchParams().get("id");
  return <PlanningGate>{(plan) => <MapView key={id} plan={plan} initialId={id} />}</PlanningGate>;
}

export const DetailsScreen = ({ id }: { id: string }) => <PlanningGate>{(plan) => <DetailsView plan={plan} id={id} />}</PlanningGate>;
export const ScheduleScreen = () => <PlanningGate>{(plan) => <ScheduleView plan={plan} />}</PlanningGate>;
export const TripsScreen = () => <PlanningGate>{(plan) => <TripsView plan={plan} />}</PlanningGate>;
export const TemplatesScreen = () => <PlanningGate>{(plan) => <TemplatesView plan={plan} />}</PlanningGate>;
