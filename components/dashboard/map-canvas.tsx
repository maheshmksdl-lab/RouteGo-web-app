"use client";

import L from "leaflet";
import { useEffect, useRef } from "react";
import { formatClock } from "@/lib/format";
import { ROUTE_META } from "@/lib/route-meta";
import type { MapFocus } from "@/components/layout/shell-context";
import type { Operations, Route, RouteStatus } from "@/lib/types";

export type Basemap = "muted" | "street" | "satellite";
export type LayerKey = "routes" | "vehicles" | "drivers" | "stops" | "depot" | "territories";

export interface MapApi {
  zoomIn: () => void;
  zoomOut: () => void;
  fit: () => void;
}

export interface MapCanvasProps {
  ops: Operations;
  statuses: RouteStatus[];
  layers: Record<LayerKey, boolean>;
  basemap: Basemap;
  /** Route id → 0–1 progress (moves while the demo simulation runs). */
  progress: Record<string, number>;
  selectedRouteId: string | null;
  focus: MapFocus | null;
  onSelectRoute: (id: string | null) => void;
  onReady: (api: MapApi) => void;
}

const OSM = { url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", attribution: "© OpenStreetMap contributors" };

/** Keyless tile sources. "muted" and dark mode are CSS filters over OpenStreetMap. */
const TILES: Record<Basemap, { url: string; attribution: string; className?: string }> = {
  muted: { ...OSM, className: "tiles-muted" },
  street: { ...OSM, className: "tiles-street" },
  satellite: { url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", attribution: "Imagery © Esri" },
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const ICONS = {
  truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>',
  depot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21V9l9-6 9 6v12M9 21v-8h6v8"/></svg>',
};

function icon(html: string, color: string, size: number, extra = "") {
  return L.divIcon({ className: `rg-marker ${extra}`, html: `<span style="position:absolute;inset:0;border-radius:inherit;background:${color}"></span><span style="position:relative;display:flex">${html}</span>`, iconSize: [size, size], iconAnchor: [size / 2, size / 2], popupAnchor: [0, -size / 2] });
}

/** Point `t` (0–1) of the way along a path. */
function along(path: [number, number][], t: number): [number, number] {
  const lengths = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]));
  let left = Math.min(1, Math.max(0, t)) * lengths.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i] && lengths[i] > 0) {
      const f = left / lengths[i];
      return [path[i][0] + (path[i + 1][0] - path[i][0]) * f, path[i][1] + (path[i + 1][1] - path[i][1]) * f];
    }
    left -= lengths[i];
  }
  return path[path.length - 1];
}

const vehicleLabel = (ops: Operations, r: Route) => ({
  driver: ops.drivers.find((d) => d.id === r.driverId)?.name ?? "Unassigned",
  reg: ops.vehicles.find((v) => v.id === r.vehicleId)?.reg ?? "No vehicle",
});

export default function MapCanvas(props: MapCanvasProps) {
  const { ops, statuses, layers, basemap, progress, selectedRouteId, focus, onSelectRoute, onReady } = props;
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const tiles = useRef<L.TileLayer | null>(null);
  const overlay = useRef<L.LayerGroup | null>(null);
  const vehicleLayer = useRef<L.LayerGroup | null>(null);
  const markers = useRef(new Map<string, L.Marker | L.CircleMarker>());
  const vehicleMarkers = useRef(new Map<string, L.Marker>());
  const select = useRef(onSelectRoute);
  const visible = useRef<L.LatLngBounds | null>(null);
  const handledFocus = useRef(0);

  useEffect(() => {
    select.current = onSelectRoute;
  }, [onSelectRoute]);

  // Create the map once.
  useEffect(() => {
    const drawnVehicles = vehicleMarkers.current;
    const drawnStatic = markers.current;
    const m = L.map(el.current!, { zoomControl: false, scrollWheelZoom: false, center: [ops.depot.lat, ops.depot.lng], zoom: 11 });
    map.current = m;
    overlay.current = L.layerGroup().addTo(m);
    vehicleLayer.current = L.layerGroup().addTo(m);
    L.control.scale({ imperial: false, position: "bottomleft" }).addTo(m);
    // Wheel zoom only after the map is clicked, so page scrolling isn't trapped.
    m.on("focus click", () => m.scrollWheelZoom.enable());
    m.on("blur mouseout", () => m.scrollWheelZoom.disable());
    const observer = new ResizeObserver(() => m.invalidateSize());
    observer.observe(el.current!);
    onReady({ zoomIn: () => m.zoomIn(), zoomOut: () => m.zoomOut(), fit: () => visible.current && m.fitBounds(visible.current, { padding: [36, 36] }) });
    return () => {
      observer.disconnect();
      drawnVehicles.clear();
      drawnStatic.clear();
      m.remove();
      map.current = null;
    };
    // The map is created once; data changes are drawn by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = TILES[basemap];
    tiles.current?.remove();
    tiles.current = L.tileLayer(t.url, { attribution: t.attribution, className: t.className, maxZoom: 18 }).addTo(map.current!);
  }, [basemap]);

  // Static features: territories, routes, stops, depot, field reps.
  useEffect(() => {
    const group = overlay.current!;
    group.clearLayers();
    markers.current.clear();
    const points: [number, number][] = [[ops.depot.lat, ops.depot.lng]];

    if (layers.territories) {
      ops.areas.forEach((a) =>
        L.circle([a.lat, a.lng], { radius: 1500, color: "var(--brand)", weight: 1, opacity: 0.6, fillOpacity: 0.08, dashArray: "4 4" }).bindTooltip(esc(a.name)).addTo(group),
      );
    }

    const shown = ops.routes.filter((r) => statuses.includes(r.status));
    // Selected route last, so it draws on top.
    [...shown].sort((a, b) => Number(a.id === selectedRouteId) - Number(b.id === selectedRouteId)).forEach((r) => {
      const meta = ROUTE_META[r.status];
      const faded = selectedRouteId !== null && selectedRouteId !== r.id;
      const selected = selectedRouteId === r.id;
      points.push(...r.path);
      const { driver, reg } = vehicleLabel(ops, r);
      const summary = `<b>${r.id}</b> · ${meta.label}<br>${esc(r.name)}<br>${esc(driver)} · ${esc(reg)}<br>${r.distanceKm} km · ${r.stops.length} stops${r.delayMin ? `<br>Running ${r.delayMin} min late` : ""}`;
      if (layers.routes) {
        if (selected) L.polyline(r.path, { color: "#ffffff", weight: 9, opacity: 0.9, interactive: false }).addTo(group);
        L.polyline(r.path, { color: meta.color, weight: selected ? 5 : 3.5, opacity: faded ? 0.25 : 0.9, dashArray: meta.dash })
          .bindTooltip(summary, { sticky: true })
          .on("click", () => select.current(r.id))
          .addTo(group);
      }
      if (layers.stops && !faded) {
        r.stops.forEach((s, i) => {
          const done = r.progress >= (i + 1) / r.stops.length;
          const marker = L.circleMarker([s.lat, s.lng], { radius: selected ? 7 : 5, color: meta.color, weight: 2.5, fillColor: done ? meta.color : "#ffffff", fillOpacity: 1 })
            .bindPopup(`<b>${esc(s.customer)}</b><br>${esc(s.area)}<br>Stop ${i + 1} of ${r.stops.length} · ${r.id}<br>${done ? "Delivered" : `ETA ${formatClock(s.eta + r.delayMin)}`}`)
            .addTo(group);
          markers.current.set(`stop:${s.id}`, marker);
        });
      }
      if (selected) {
        const end = r.path[r.path.length - 1];
        L.marker(r.path[0], { icon: icon("S", "#14213d", 22) }).bindTooltip("Start").addTo(group);
        L.marker(end, { icon: icon("E", "var(--signal)", 22), zIndexOffset: 500 }).bindTooltip("End").addTo(group);
      }
    });

    if (layers.depot) {
      L.marker([ops.depot.lat, ops.depot.lng], { icon: icon(ICONS.depot, "#14213d", 30, "rg-marker-square"), title: ops.depot.name })
        .bindPopup(`<b>${esc(ops.depot.name)}</b><br>Start point for all routes`)
        .addTo(group);
    }
    if (layers.drivers) {
      ops.reps.forEach((p) => {
        points.push([p.lat, p.lng]);
        const marker = L.marker([p.lat, p.lng], { icon: icon(p.name.split(" ").map((w) => w[0]).join(""), "#7c3aed", 26), title: `${p.name} (field rep)` })
          .bindPopup(`<b>${esc(p.name)}</b> · Field rep<br>${esc(p.activity)}<br>${p.visitsDone} of ${p.visitsPlanned} visits done`)
          .addTo(group);
        markers.current.set(`rep:${p.id}`, marker);
      });
    }
    visible.current = L.latLngBounds(points);
  }, [ops, statuses, layers, selectedRouteId]);

  // Refit when the workspace, filters or selection change — not on every redraw.
  useEffect(() => {
    const route = ops.routes.find((r) => r.id === selectedRouteId);
    const bounds = route ? L.latLngBounds(route.path) : visible.current;
    if (bounds) map.current!.fitBounds(bounds, { padding: [36, 36], animate: false });
  }, [ops, statuses, selectedRouteId]);

  // Vehicles (with their driver) on running and finished routes.
  useEffect(() => {
    const group = vehicleLayer.current!;
    const live = new Set<string>();
    if (layers.vehicles) {
      ops.routes
        .filter((r) => (r.status === "active" || r.status === "delayed") && statuses.includes(r.status))
        .forEach((r) => {
          const { driver, reg } = vehicleLabel(ops, r);
          const at = along(r.path, progress[r.id] ?? r.progress);
          const key = `${r.vehicleId}:${r.status}`;
          live.add(key);
          let marker = vehicleMarkers.current.get(key);
          const popup = `<b>${esc(reg)}</b><br>Driver: ${esc(driver)}<br>${r.id} · ${ROUTE_META[r.status].label}<br>${Math.round((progress[r.id] ?? r.progress) * 100)}% of route done`;
          if (!marker) {
            marker = L.marker(at, { icon: icon(ICONS.truck, ROUTE_META[r.status].color, 30), title: `${reg} · ${driver}`, zIndexOffset: 1000 }).bindPopup(popup).on("click", () => select.current(r.id));
            marker.addTo(group);
            vehicleMarkers.current.set(key, marker);
          } else {
            marker.setLatLng(at).setPopupContent(popup);
          }
        });
    }
    vehicleMarkers.current.forEach((marker, key) => {
      if (!live.has(key)) {
        marker.remove();
        vehicleMarkers.current.delete(key);
      }
    });
  }, [ops, statuses, layers.vehicles, progress]);

  // Open the popup for a searched or listed item, once its marker is drawn.
  useEffect(() => {
    if (!focus || focus.nonce === handledFocus.current) return;
    const route = ops.routes.find((r) => r.id === selectedRouteId);
    let marker: L.Marker | L.CircleMarker | undefined;
    if (focus.kind === "vehicle" || focus.kind === "driver") {
      const vehicleId = focus.kind === "vehicle" ? focus.id : ops.drivers.find((d) => d.id === focus.id)?.vehicleId;
      marker = [...vehicleMarkers.current.entries()].find(([k]) => k.startsWith(`${vehicleId}:`))?.[1];
    } else if (focus.kind !== "route") {
      marker = markers.current.get(`${focus.kind}:${focus.id}`);
    }
    if (marker) {
      map.current!.setView(marker.getLatLng(), 14);
      marker.openPopup();
    } else if (route) {
      map.current!.fitBounds(L.latLngBounds(route.path), { padding: [36, 36] });
    }
    handledFocus.current = focus.nonce;
  }, [focus, ops, selectedRouteId, statuses, layers]);

  return <div ref={el} role="application" aria-label="Operations map with demo vehicle positions" className="absolute inset-0 z-0" />;
}
