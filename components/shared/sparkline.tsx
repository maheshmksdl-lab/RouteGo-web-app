/** Tiny trend line. Decorative: the value and change beside it carry the meaning. */
export function Sparkline({ data, color = "var(--series-completed)", width = 72, height = 28 }: { data: number[]; color?: string; width?: number; height?: number }) {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const span = Math.max(...data) - min;
  const points = data.map((v, i) => [(i / (data.length - 1)) * (width - 6) + 3, span ? height - 4 - ((v - min) / span) * (height - 8) : height / 2]);
  const [x, y] = points[points.length - 1];
  return (
    <svg width={width} height={height} aria-hidden className="shrink-0 overflow-visible">
      <polyline points={points.map((p) => p.join(",")).join(" ")} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x} cy={y} r={2.5} fill={color} />
    </svg>
  );
}
