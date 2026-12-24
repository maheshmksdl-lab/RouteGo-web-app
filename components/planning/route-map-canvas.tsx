"use client";

import L from "leaflet";
import { useEffect, useRef } from "react";
import { esc, markerIcon, TILES, type Basemap } from "@/lib/map";
import type { LatLng } from "@/lib/types";

export interface MapRoute {
  id: string;
  label: string;
  color: string;
  dash?: string;
  path: [number, number][];
  start: LatLng & { name: string };
  end: (LatLng & { name: string }) | null;
  stops: (LatLng & { label: string; color?: string; done?: boolean; next?: boolean })[];
}

export interface RouteMapProps {
  routes: MapRoute[];
  basemap: Basemap;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  customers?: (LatLng & { id: string; name: string })[];
  onPickCustomer?: (id: string) => void;
  /** When set, a click on empty map reports the location. */
  onPickPoint?: (p: LatLng) => void;
  flyTo?: (LatLng & { name: string; nonce: number }) | null;
  /** Territory outlines. */
  areas?: (LatLng & { id: string; name: string; radiusKm: number; selected?: boolean })[];
  /** Vehicle, driver or representative positions (demo). */
  people?: (LatLng & { id: string; label: string; short: string; color: string })[];
  onReady: (api: { zoomIn: () => void; zoomOut: () => void; fit: () => void }) => void;
}

export default function RouteMapCanvas({ routes, basemap, selectedId, onSelect, customers, onPickCustomer, onPickPoint, flyTo, areas, people, onReady }: RouteMapProps) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const overlay = useRef<L.LayerGroup | null>(null);
  const bounds = useRef<L.LatLngBounds | null>(null);
  const handlers = useRef({ onSelect, onPickCustomer, onPickPoint });
  useEffect(() => {
    handlers.current = { onSelect, onPickCustomer, onPickPoint };
  });

  useEffect(() => {
    const m = L.map(el.current!, { zoomControl: false, scrollWheelZoom: false, center: [20, 78], zoom: 5 });
    map.current = m;
    overlay.current = L.layerGroup().addTo(m);
    L.control.scale({ imperial: false, position: "bottomleft" }).addTo(m);
    m.on("focus click", () => m.scrollWheelZoom.enable());
    m.on("blur mouseout", () => m.scrollWheelZoom.disable());
    m.on("click", (e) => handlers.current.onPickPoint?.(e.latlng));
    const observer = new ResizeObserver(() => m.invalidateSize());
    observer.observe(el.current!);
    onReady({ zoomIn: () => m.zoomIn(), zoomOut: () => m.zoomOut(), fit: () => bounds.current && m.fitBounds(bounds.current, { padding: [36, 36] }) });
    return () => {
      observer.disconnect();
      m.remove();
      map.current = null;
    };
    // Created once; later effects redraw.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = TILES[basemap];
    const layer = L.tileLayer(t.url, { attribution: t.attribution, className: t.className, maxZoom: 18 }).addTo(map.current!);
    return () => void layer.remove();
  }, [basemap]);

  useEffect(() => {
    const group = overlay.current!;
    group.clearLayers();
    areas?.forEach((a) =>
      L.circle([a.lat, a.lng], { radius: a.radiusKm * 1000, color: "var(--brand)", weight: a.selected ? 2.5 : 1, fillOpacity: a.selected ? 0.14 : 0.06, dashArray: "4 4" })
        .bindTooltip(esc(a.name))
        .on("click", () => handlers.current.onSelect?.(a.id))
        .addTo(group),
    );
    people?.forEach((p) => L.marker([p.lat, p.lng], { icon: markerIcon(esc(p.short), p.color, 28), title: p.label, zIndexOffset: 600 }).bindPopup(esc(p.label)).addTo(group));
    customers?.forEach((c) =>
      L.circleMarker([c.lat, c.lng], { radius: 4, color: "#174ea6", weight: 1.5, fillColor: "#ffffff", fillOpacity: 1, bubblingMouseEvents: false })
        .bindTooltip(esc(c.name))
        .on("click", () => handlers.current.onPickCustomer?.(c.id))
        .addTo(group),
    );
    // Selected route last, so it draws on top.
    [...routes].sort((a, b) => Number(a.id === selectedId) - Number(b.id === selectedId)).forEach((r) => {
      const selected = selectedId === r.id;
      const faded = Boolean(selectedId) && !selected;
      if (r.path.length > 1) {
        if (selected) L.polyline(r.path, { color: r.color === "var(--route-active)" ? "var(--route-casing)" : "var(--bg-card)", weight: 9, opacity: 0.9, interactive: false }).addTo(group);
        L.polyline(r.path, { color: r.color, weight: selected ? 5 : 3.5, opacity: faded ? 0.2 : 0.9, dashArray: r.dash, bubblingMouseEvents: false })
          .bindTooltip(esc(r.label), { sticky: true })
          .on("click", () => handlers.current.onSelect?.(r.id))
          .addTo(group);
      }
      if (faded) return;
      L.marker([r.start.lat, r.start.lng], { icon: markerIcon("S", "#1f2430", 24, "rg-marker-square"), title: `Start: ${r.start.name}` }).bindTooltip(esc(`Start: ${r.start.name}`)).addTo(group);
      if (r.end) {
        const icon = markerIcon("E", "#174ea6", 24);
        // Ending on the last stop: sit beside it so its number stays readable.
        const last = r.stops.at(-1);
        if (last && last.lat === r.end.lat && last.lng === r.end.lng) icon.options.iconAnchor = [-6, 26];
        L.marker([r.end.lat, r.end.lng], { icon, title: `End: ${r.end.name}`, zIndexOffset: 400 }).bindTooltip(esc(`End: ${r.end.name}`)).addTo(group);
      }
      r.stops.forEach((s, i) => {
        const solo = selected || routes.length === 1;
        const size = s.next && solo ? 32 : solo ? 24 : 20;
        L.marker([s.lat, s.lng], { icon: markerIcon(String(i + 1), s.next ? "var(--signal)" : (s.color ?? r.color), size, s.next ? "rg-marker-next" : ""), title: `${s.next ? "Next stop" : `Stop ${i + 1}`}: ${s.label}`, zIndexOffset: s.next ? 500 : 0 })
          .bindPopup(`<b>${i + 1}. ${esc(s.label)}</b><br>${esc(r.label)}${s.next ? "<br>Next stop" : ""}`)
          .on("click", () => handlers.current.onSelect?.(r.id))
          .addTo(group);
      });
    });
  }, [routes, selectedId, customers, areas, people]);

  // Refit only when what is shown actually changes.
  const shown = routes.filter((r) => !selectedId || r.id === selectedId);
  const all: [number, number][] = (shown.length ? shown : routes).flatMap((r) => [...r.path, [r.start.lat, r.start.lng] as [number, number]]);
  // A route with no stops yet: show the customers that can be added.
  if (customers && routes.every((r) => !r.stops.length)) all.push(...customers.map((c) => [c.lat, c.lng] as [number, number]));
  areas?.filter((a) => a.selected || !areas.some((x) => x.selected)).forEach((a) => all.push([a.lat + a.radiusKm / 111, a.lng], [a.lat - a.radiusKm / 111, a.lng]));
  people?.forEach((p) => all.push([p.lat, p.lng]));
  const fitKey = all.map((p) => `${p[0].toFixed(4)},${p[1].toFixed(4)}`).join();
  useEffect(() => {
    if (!all.length) return;
    bounds.current = L.latLngBounds(all);
    map.current!.fitBounds(bounds.current, { padding: [36, 36], animate: false, maxZoom: 14 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey]);

  useEffect(() => {
    if (!flyTo) return;
    map.current!.setView([flyTo.lat, flyTo.lng], 15);
    const tip = L.popup().setLatLng([flyTo.lat, flyTo.lng]).setContent(`<b>${esc(flyTo.name)}</b>`).openOn(map.current!);
    return () => void tip.remove();
  }, [flyTo]);

  return <div ref={el} role="application" aria-label="Route map" className="absolute inset-0 z-0" />;
}
