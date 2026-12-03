"use client";

import { useId, useState } from "react";

import { inr } from "@/lib/frontend-services/calc";

/**
 * Small dependency-free SVG charts. Colours come from the theme tokens so they
 * follow light/dark mode.
 */

export interface Point {
  label: string;
  value: number;
}

const COLORS = [
  "var(--primary)",
  "oklch(0.52 0.15 142)",
  "oklch(0.72 0.14 75)",
  "oklch(0.6 0.12 230)",
  "oklch(0.55 0.19 26)",
  "oklch(0.6 0.02 250)",
];

export function AreaChart({
  data,
  height = 220,
  width = 640,
  format = inr,
  ariaLabel,
}: {
  data: Point[];
  height?: number;
  /** viewBox width; use a smaller one in narrow panels so labels stay legible. */
  width?: number;
  format?: (v: number) => string;
  ariaLabel: string;
}) {
  const gradId = useId();
  const [hover, setHover] = useState<number | null>(null);
  const W = width;
  const pad = { l: 20, r: 20, t: 12, b: 24 };
  const max = Math.max(1, ...data.map((d) => d.value));
  const innerW = W - pad.l - pad.r;
  const innerH = height - pad.t - pad.b;
  const x = (i: number) => pad.l + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
  const y = (v: number) => pad.t + innerH - (v / max) * innerH;
  const line = data.map((d, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(" ");
  const area = data.length
    ? `${line} L${x(data.length - 1).toFixed(1)},${pad.t + innerH} L${x(0).toFixed(1)},${pad.t + innerH} Z`
    : "";
  const step = Math.max(1, Math.ceil(data.length / (W < 500 ? 4 : 7)));
  const active = hover !== null ? data[hover] : null;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${height}`}
        role="img"
        aria-label={ariaLabel}
        className="h-auto w-full"
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((t) => (
          <line
            key={t}
            x1={pad.l}
            x2={W - pad.r}
            y1={pad.t + innerH * t}
            y2={pad.t + innerH * t}
            stroke="var(--border)"
            strokeDasharray="3 4"
          />
        ))}
        {area ? <path d={area} fill={`url(#${gradId})`} /> : null}
        {line ? <path d={line} fill="none" stroke="var(--primary)" strokeWidth="2.25" strokeLinejoin="round" /> : null}
        {data.map((d, i) => (
          <g key={d.label + i}>
            <rect
              x={x(i) - innerW / Math.max(1, data.length) / 2}
              y={pad.t}
              width={innerW / Math.max(1, data.length)}
              height={innerH}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
            />
            {hover === i ? <circle cx={x(i)} cy={y(d.value)} r="4.5" fill="var(--primary)" stroke="var(--card)" strokeWidth="2" /> : null}
            {i % step === 0 ? (
              <text x={x(i)} y={height - 6} textAnchor="middle" fontSize="10" fill="var(--muted-foreground)">
                {d.label}
              </text>
            ) : null}
          </g>
        ))}
      </svg>
      <p className="text-muted-foreground mt-1 h-5 text-xs" aria-live="polite">
        {active ? `${active.label}: ${format(active.value)}` : "Hover the chart for exact values"}
      </p>
    </div>
  );
}

export function BarChart({
  data,
  format = inr,
  ariaLabel,
}: {
  data: Point[];
  format?: (v: number) => string;
  ariaLabel: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul aria-label={ariaLabel} className="space-y-3">
      {data.map((d, i) => (
        <li key={d.label}>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="text-foreground truncate pr-2">{d.label}</span>
            <span className="text-muted-foreground tabular-nums">{format(d.value)}</span>
          </div>
          <div className="bg-muted h-2 overflow-hidden rounded-full">
            <div
              className="h-full rounded-full"
              style={{ width: `${(d.value / max) * 100}%`, background: COLORS[i % COLORS.length] }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function DonutChart({ data, ariaLabel }: { data: Point[]; ariaLabel: string }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const R = 52;
  const C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <svg viewBox="0 0 140 140" role="img" aria-label={ariaLabel} className="size-36 shrink-0 -rotate-90">
        <circle cx="70" cy="70" r={R} fill="none" stroke="var(--muted)" strokeWidth="18" />
        {total > 0
          ? data.map((d, i) => {
              const len = (d.value / total) * C;
              const el = (
                <circle
                  key={d.label}
                  cx="70"
                  cy="70"
                  r={R}
                  fill="none"
                  stroke={COLORS[i % COLORS.length]}
                  strokeWidth="18"
                  strokeDasharray={`${len} ${C - len}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += len;
              return el;
            })
          : null}
        <text x="70" y="70" transform="rotate(90 70 70)" textAnchor="middle" dominantBaseline="central" fontSize="22" fontWeight="600" fill="var(--foreground)">
          {total}
        </text>
      </svg>
      <ul className="w-full space-y-1.5 text-sm">
        {data.map((d, i) => (
          <li key={d.label} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <span className="size-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
              {d.label}
            </span>
            <span className="text-muted-foreground tabular-nums">{d.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
