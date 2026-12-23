"use client";

import { useEffect, useRef } from "react";
import { button } from "@/components/planning/ui";

/** Pointer-drawn signature, stored as a PNG data URL. */
export function SignaturePad({ onChange }: { onChange: (data: string) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const ctx = () => canvas.current!.getContext("2d")!;
  useEffect(() => {
    const c = ctx();
    c.lineWidth = 2;
    c.lineCap = "round";
    c.strokeStyle = "#14213d";
  }, []);
  const at = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return [((e.clientX - r.left) * canvas.current!.width) / r.width, ((e.clientY - r.top) * canvas.current!.height) / r.height] as const;
  };
  const end = () => {
    if (!drawing.current) return;
    drawing.current = false;
    onChange(canvas.current!.toDataURL("image/png"));
  };
  return (
    <div>
      <canvas
        ref={canvas} width={500} height={150} aria-label="Signature pad" role="img"
        className="w-full max-w-[500px] touch-none rounded-lg border border-dashed border-line bg-white"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drawing.current = true; ctx().beginPath(); ctx().moveTo(...at(e)); }}
        onPointerMove={(e) => { if (!drawing.current) return; ctx().lineTo(...at(e)); ctx().stroke(); }}
        onPointerUp={end}
        onPointerCancel={end}
      />
      <button type="button" className={button} onClick={() => { ctx().clearRect(0, 0, 500, 150); onChange(""); }}>Clear signature</button>
    </div>
  );
}
