"use client";

import { useId, useState, type PointerEvent } from "react";

const W = 720, H = 240, LEFT = 44, RIGHT = 12, TOP = 12, BOTTOM = 30;

/** Round steps for the axis: 0.5, 1, 2, 5 and so on. */
function ticks(max: number): number[] {
  const rough = max / 4;
  const unit = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((n) => n * unit).find((n) => n >= rough) ?? rough;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

export function LossChart({ points, steps }: { points: [number, number][]; steps: number }) {
  const id = useId();
  const [at, setAt] = useState<number | null>(null);
  if (points.length < 2) return <p className="text-soft">The curve appears after the second step.</p>;

  const marks = ticks(Math.max(...points.map(([, v]) => v), 0.1));
  const top = marks[marks.length - 1]!;
  const x = (step: number) => LEFT + ((step - 1) / Math.max(1, steps - 1)) * (W - LEFT - RIGHT);
  const y = (loss: number) => TOP + (1 - loss / top) * (H - TOP - BOTTOM);
  const shown = at === null ? null : points[at];

  function follow(e: PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const step = 1 + (((e.clientX - box.left) / box.width) * W - LEFT) / (W - LEFT - RIGHT) * (steps - 1);
    setAt(points.reduce((best, [s], i) => (Math.abs(s - step) < Math.abs(points[best]![0] - step) ? i : best), 0));
  }

  return (
    <figure>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={id} className="block w-full touch-pan-y" onPointerMove={follow} onPointerLeave={() => setAt(null)}>
          <title id={id}>{`Loss went from ${points[0]![1]} at step ${points[0]![0]} to ${points[points.length - 1]![1]} at step ${points[points.length - 1]![0]}`}</title>
          {marks.map((v) => (
            <g key={v}>
              <line x1={LEFT} x2={W - RIGHT} y1={y(v)} y2={y(v)} stroke="var(--color-line)" />
              <text x={LEFT - 8} y={y(v) + 4} textAnchor="end" fontSize={13} fill="var(--color-soft)">{Number(v.toFixed(2))}</text>
            </g>
          ))}
          <text x={LEFT} y={H - 8} fontSize={13} fill="var(--color-soft)">Step 1</text>
          <text x={W - RIGHT} y={H - 8} textAnchor="end" fontSize={13} fill="var(--color-soft)">{steps}</text>
          <polyline fill="none" stroke="var(--color-leaf)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" points={points.map(([s, v]) => `${x(s)},${y(v)}`).join(" ")} />
          {shown && (
            <g>
              <line x1={x(shown[0])} x2={x(shown[0])} y1={TOP} y2={H - BOTTOM} stroke="var(--color-edge)" />
              <circle cx={x(shown[0])} cy={y(shown[1])} r={5} fill="var(--color-leaf)" stroke="var(--color-paper)" strokeWidth={2} />
            </g>
          )}
        </svg>
        {shown && (
          <div className="pointer-events-none absolute top-1 rounded-md border border-line bg-paper px-3 py-1.5 text-[0.94rem] whitespace-nowrap shadow-lift tabular-nums"
            style={{ left: `${(x(shown[0]) / W) * 100}%`, transform: shown[0] > steps / 2 ? "translateX(calc(-100% - 10px))" : "translateX(10px)" }}>
            <strong>{shown[1]}</strong> <span className="text-soft">at step {shown[0]}</span>
          </div>
        )}
      </div>
      <details className="mt-2 text-[0.94rem]">
        <summary className="text-soft">Show the numbers</summary>
        <div className="mt-2 max-h-56 overflow-y-auto"><table className="tabular-nums"><thead><tr><th className="pr-8 text-left font-semibold">Step</th><th className="text-left font-semibold">Loss</th></tr></thead><tbody>{points.map(([s, v]) => <tr key={s}><td className="pr-8">{s}</td><td>{v}</td></tr>)}</tbody></table></div>
      </details>
    </figure>
  );
}
