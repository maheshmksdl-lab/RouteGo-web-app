/** Domain types. The mock API returns these shapes; a real backend should too. */

export type RouteStatus = "active" | "delayed" | "completed" | "pending";
export type DriverStatus = "on-route" | "available" | "break" | "offline";
export type VehicleStatus = "in-use" | "available" | "maintenance";

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Place extends LatLng {
  name: string;
}

export interface Stop extends LatLng {
  id: string;
  customer: string;
  area: string;
  /** Minutes after midnight. */
  eta: number;
}

export interface Route {
  id: string;
  name: string;
  status: RouteStatus;
  driverId: string | null;
  vehicleId: string | null;
  stops: Stop[];
  /** Road-following line as [lat, lng] pairs, depot first. */
  path: [number, number][];
  distanceKm: number;
  durationMin: number;
  startMin: number;
  /** 0–1 along the path. */
  progress: number;
  delayMin: number;
}

export interface Driver {
  id: string;
  name: string;
  status: DriverStatus;
  vehicleId: string | null;
  routeId: string | null;
}

export interface Vehicle {
  /** Rated payload; falls back to the model's figure. */
  capacityKg?: number;
  id: string;
  reg: string;
  model: string;
  status: VehicleStatus;
  driverId: string | null;
  note?: string;
}

export interface FieldRep extends LatLng {
  id: string;
  name: string;
  activity: string;
  visitsDone: number;
  visitsPlanned: number;
}

export type ActivityKind = "route" | "assignment" | "delivery" | "optimization" | "vehicle" | "delay";

export interface Activity {
  id: string;
  kind: ActivityKind;
  title: string;
  detail: string;
  minutesAgo: number;
}

export interface Task {
  id: string;
  title: string;
  detail: string;
  priority: "high" | "medium" | "low";
  due: string;
}

/** One day of operations. `offset` 0 is today, 1 is yesterday. */
export interface DayStat {
  offset: number;
  totalRoutes: number;
  completed: number;
  pending: number;
  delayed: number;
  deliveries: number;
  onTimePct: number;
  avgDurationMin: number;
  avgDistanceKm: number;
  efficiencyPct: number;
  activeRoutes: number;
  activeDrivers: number;
  totalDrivers: number;
  totalVehicles: number;
}

export interface Operations {
  workspaceId: string;
  depot: Place;
  areas: Place[];
  routes: Route[];
  drivers: Driver[];
  vehicles: Vehicle[];
  reps: FieldRep[];
  activities: Activity[];
  tasks: Task[];
  /** Newest first: history[0] is today. */
  history: DayStat[];
}
