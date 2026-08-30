"use client";

import { useEffect, useRef, useState } from "react";
import { fmtCompact, fmtMoney } from "./model";

export type Series = { name: string; data: number[]; color: string };
export type Marker = { x?: number; y?: number; label: string; color: string };

/** Measures the container so one SVG user unit equals one CSS pixel.
 *  A fixed viewBox scaled into a 340px column renders 11px labels at 4px,
 *  which is how charts end up unreadable on a phone without anyone noticing. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(720);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const ro = new ResizeObserver(() => setW(Math.max(260, Math.round(node.getBoundingClientRect().width))));
    ro.observe(node);
    setW(Math.max(260, Math.round(node.getBoundingClientRect().width)));
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export function LineChart({ labels, series, markers = [], height = 280, ariaLabel }: {
  labels: string[]; series: Series[]; markers?: Marker[]; height?: number; ariaLabel: string;
}) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const narrow = W < 430;
  const H = height;
  const P = { t: 16, r: narrow ? 40 : 62, b: 26, l: narrow ? 44 : 58 };
  const n = labels.length;
  if (!n || !series.length) return null;

  const all = series.flatMap(s => s.data);
  let lo = Math.min(0, ...all), hi = Math.max(...all);
  if (hi === lo) hi = lo + 1;
  const pad = (hi - lo) * 0.1;
  hi += pad; lo = lo < 0 ? lo - pad : 0;

  const X = (i: number) => P.l + ((W - P.l - P.r) * (n === 1 ? 0 : i / (n - 1)));
  const Y = (v: number) => P.t + (H - P.t - P.b) * (1 - (v - lo) / (hi - lo));
  const ticks = narrow ? 4 : 5;
  const step = narrow ? (n > 18 ? 9 : n > 12 ? 6 : n > 6 ? 3 : 1) : (n > 18 ? 6 : n > 12 ? 3 : n > 6 ? 2 : 1);

  return (
    <div className="vp-chartwrap" ref={ref}>
      <svg className="vp-chart" viewBox={`0 0 ${W} ${H}`} height={H} role="img" aria-label={ariaLabel}
        onMouseLeave={() => setHover(null)}
        onMouseMove={e => {
          const r = e.currentTarget.getBoundingClientRect();
          const sx = ((e.clientX - r.left) / r.width) * W;
          const i = Math.max(0, Math.min(n - 1, Math.round((sx - P.l) / ((W - P.l - P.r) / (n - 1 || 1)))));
          setHover(i);
        }}>
        {Array.from({ length: ticks + 1 }, (_, i) => {
          const v = lo + ((hi - lo) * i) / ticks, y = Y(v);
          return (
            <g key={i}>
              <line className="vp-grid" x1={P.l} y1={y} x2={W - P.r} y2={y} />
              <text className="vp-axis" x={P.l - 8} y={y + 3} textAnchor="end">{fmtCompact(v)}</text>
            </g>
          );
        })}
        {lo < 0 && <line className="vp-zero" x1={P.l} y1={Y(0)} x2={W - P.r} y2={Y(0)} />}
        {labels.map((l, i) => (i % step === 0 || i === n - 1) && (
          <text key={l} className="vp-axis" x={X(i)} y={H - 8} textAnchor="middle">{l}</text>
        ))}
        {markers.map((mk, i) => (
          <g key={i}>
            {mk.x != null && <>
              <line className="vp-marker" x1={X(mk.x)} y1={P.t} x2={X(mk.x)} y2={H - P.b} stroke={mk.color} />
              <text className="vp-markertext" x={X(mk.x) + 4} y={P.t + 10} fill={mk.color}>{mk.label}</text>
            </>}
            {mk.y != null && <>
              <line className="vp-marker" x1={P.l} y1={Y(mk.y)} x2={W - P.r} y2={Y(mk.y)} stroke={mk.color} />
              <text className="vp-markertext" x={W - P.r - 4} y={Y(mk.y) - 5} textAnchor="end" fill={mk.color}>{mk.label}</text>
            </>}
          </g>
        ))}
        {series.map(s => {
          const d = s.data.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(" ");
          const li = s.data.length - 1;
          return (
            <g key={s.name}>
              <path className="vp-serie" d={d} stroke={s.color} />
              <circle cx={X(li)} cy={Y(s.data[li])} r={3.4} fill={s.color} stroke="var(--vp-surface)" strokeWidth={2} />
              <text className="vp-endlabel" x={X(li) + 8} y={Y(s.data[li]) + 3.5} fill={s.color}>{fmtCompact(s.data[li])}</text>
            </g>
          );
        })}
        {hover != null && <line className="vp-cross" x1={X(hover)} y1={P.t} x2={X(hover)} y2={H - P.b} />}
      </svg>
      {hover != null && (
        <div className="vp-tip" style={{ left: `${(X(hover) / W) * 100}%` }}>
          <b>{labels[hover]}</b>
          {series.map(s => (
            <div className="vp-tiprow" key={s.name}>
              <span><i style={{ background: s.color }} />{s.name}</span>
              <em>{fmtMoney(s.data[hover])}</em>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Allocation is a decomposition, not a trend — a segmented bar, not a line. */
export function AllocationBar({ items, total }: {
  items: { name: string; value: number; color: string }[]; total: number;
}) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const narrow = W < 520;
  let x = 0;
  return (
    <div className="vp-chartwrap" ref={ref}>
      <svg className="vp-chart" viewBox={`0 0 ${W} 96`} height={96} role="img"
        aria-label="Allocation of starting capital between launch spending and operating reserve">
        {items.map(it => {
          const w = (it.value / total) * W - 2;
          const el = (
            <g key={it.name}>
              <rect x={x} y={24} width={Math.max(2, w)} height={32} rx={3} fill={it.color} />
              {w > (narrow ? 48 : 62) && <>
                <text className="vp-axis" x={x + 6} y={16}>{narrow ? it.name.split(" ")[0] : it.name}</text>
                <text className="vp-endlabel" x={x + 6} y={45} fill="var(--vp-surface)">{fmtCompact(it.value)}</text>
              </>}
            </g>
          );
          x += w + 2;
          return el;
        })}
      </svg>
    </div>
  );
}
