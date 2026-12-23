"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import { Layers, Maximize2, Minimize2, Minus, Plus, ScanSearch } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { PREFS } from "@/lib/format";
import type { Basemap } from "@/lib/map";
import { cn } from "@/lib/utils";
import type { RouteMapProps } from "./route-map-canvas";

const Canvas = dynamic(() => import("./route-map-canvas"), { ssr: false, loading: () => <Skeleton className="absolute inset-0 rounded-none" /> });

const control = "inline-flex size-10 items-center justify-center text-ink-body hover:bg-brand-10 hover:text-ink sm:size-9";
type Api = Parameters<RouteMapProps["onReady"]>[0];

/** Map with zoom, fit, layer and full-screen controls. Size it with `className`. */
export function RouteMap({ className, ...props }: Omit<RouteMapProps, "basemap" | "onReady"> & { className?: string }) {
  const [basemap, setBasemap] = useState<Basemap>(PREFS.basemap);
  const [api, setApi] = useState<Api | null>(null);
  const [full, setFull] = useState(false);
  const onReady = useCallback((a: Api) => setApi(a), []);
  return (
    <div className={cn("relative isolate overflow-hidden", className, full && "fixed inset-0 z-[45] h-dvh! rounded-none")}>
      <Canvas {...props} basemap={basemap} onReady={onReady} />
      <div className="absolute top-3 right-3 z-10 flex flex-col divide-y divide-line overflow-hidden rounded-lg border border-line bg-card shadow-pop">
        <button type="button" className={control} aria-label="Zoom in" onClick={() => api?.zoomIn()}>
          <Plus size={17} />
        </button>
        <button type="button" className={control} aria-label="Zoom out" onClick={() => api?.zoomOut()}>
          <Minus size={17} />
        </button>
        <button type="button" className={control} aria-label="Fit route" onClick={() => api?.fit()}>
          <ScanSearch size={17} />
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger className={control} aria-label="Map layers">
            <Layers size={16} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="z-[70] w-40 rounded-xl">
            <DropdownMenuLabel>Map view</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={basemap} onValueChange={(v) => setBasemap(v as Basemap)}>
              <DropdownMenuRadioItem value="muted">Muted</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="street">Street</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="satellite">Satellite</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <button type="button" className={control} aria-label={full ? "Exit full screen map" : "Full screen map"} onClick={() => setFull(!full)}>
          {full ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>
      </div>
    </div>
  );
}
