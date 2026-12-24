"use client";

import L from "leaflet";
import { useEffect, useRef } from "react";
import { esc, markerIcon, TILES, type Basemap } from "@/lib/map";

export interface Point {
  id: string;
  layer: string;
  lat: number;
  lng: number;
  title: string;
  /** Short text inside the pin. */
  short: string;
  color: string;
  square?: boolean;
}

export interface Area {
  name: string;
  lat: number;
  lng: number;
  radiusKm: number;
  selected?: boolean;
}

export interface PointMapProps {
  points: Point[];
  areas: Area[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  basemap: Basemap;
  /** Changes when the view should fit the points again. */
  fitKey: string;
}

export default function PointMapCanvas({ points, areas, selectedId, onSelect, basemap, fitKey }: PointMapProps) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const select = useRef(onSelect);
  useEffect(() => {
    select.current = onSelect;
  });

  useEffect(() => {
    const m = L.map(el.current!, { scrollWheelZoom: false, center: [20, 0], zoom: 2 });
    map.current = m;
    layer.current = L.layerGroup().addTo(m);
    m.on("focus click", () => m.scrollWheelZoom.enable());
    m.on("blur mouseout", () => m.scrollWheelZoom.disable());
    const observer = new ResizeObserver(() => m.invalidateSize());
    observer.observe(el.current!);
    return () => {
      observer.disconnect();
      m.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const t = TILES[basemap];
    const tiles = L.tileLayer(t.url, { attribution: t.attribution, className: t.className, maxZoom: 18 }).addTo(map.current!);
    return () => void tiles.remove();
  }, [basemap]);

  useEffect(() => {
    const group = layer.current!.clearLayers();
    areas.forEach((a) =>
      L.circle([a.lat, a.lng], { radius: a.radiusKm * 1000, color: "var(--brand)", weight: a.selected ? 2.5 : 1, fillOpacity: a.selected ? 0.14 : 0.05, dashArray: "4 4", interactive: false }).bindTooltip(esc(a.name)).addTo(group),
    );
    points.forEach((p) => {
      const selected = p.id === selectedId;
      L.marker([p.lat, p.lng], { icon: markerIcon(esc(p.short), p.color, selected ? 32 : 22, `${p.square ? "rg-marker-square" : ""} ${selected ? "rg-marker-next" : ""}`), title: p.title, zIndexOffset: selected ? 1000 : 0 })
        .on("click", () => select.current(p.id))
        .addTo(group);
    });
  }, [points, areas, selectedId]);

  useEffect(() => {
    const all: [number, number][] = points.map((p) => [p.lat, p.lng]);
    areas.filter((a) => a.selected).forEach((a) => all.push([a.lat + a.radiusKm / 111, a.lng], [a.lat - a.radiusKm / 111, a.lng]));
    if (all.length) map.current!.fitBounds(all, { padding: [30, 30], maxZoom: 14, animate: false });
    // Refit only when the filters change, not on each redraw.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey]);

  return <div ref={el} className="absolute inset-0" role="application" aria-label="Map" />;
}
