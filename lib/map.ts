/** Leaflet setup shared by the Dashboard map and the planning maps. */
import L from "leaflet";

export type Basemap = "muted" | "street" | "satellite";

const OSM = { url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", attribution: "© OpenStreetMap contributors" };

/** Keyless tile sources. "muted" and dark mode are CSS filters over OpenStreetMap. */
export const TILES: Record<Basemap, { url: string; attribution: string; className?: string }> = {
  muted: { ...OSM, className: "tiles-muted" },
  street: { ...OSM, className: "tiles-street" },
  satellite: { url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", attribution: "Imagery © Esri" },
};

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function markerIcon(html: string, color: string, size: number, extra = "") {
  return L.divIcon({ className: `rg-marker ${extra}`, html: `<span style="position:absolute;inset:0;border-radius:inherit;background:${color}"></span><span style="position:relative;display:flex">${html}</span>`, iconSize: [size, size], iconAnchor: [size / 2, size / 2], popupAnchor: [0, -size / 2] });
}
