"use client";

import { useMemo, useState } from "react";

import { formatCents, formatNumber } from "@/lib/money";
import type { SeriesPoint } from "@/lib/stats";

type Metric = "earnedCents" | "clicks" | "players";

const METRICS: { key: Metric; label: string }[] = [
  { key: "earnedCents", label: "Earnings" },
  { key: "clicks", label: "Clicks" },
  { key: "players", label: "Signups" },
];

const W = 760;
const H = 240;
const PAD = { top: 16, right: 12, bottom: 26, left: 48 };

/**
 * Hand-rolled SVG area chart. No charting library — this needs to be exactly
 * two colours and render on the server-ish, and a dependency would be heavier
 * than the 80 lines of path maths it saves.
 */
export function PerformanceChart({ data }: { data: SeriesPoint[] }) {
  const [metric, setMetric] = useState<Metric>("earnedCents");
  const [hover, setHover] = useState<number | null>(null);

  const { path, area, points, max, ticks } = useMemo(() => {
    const values = data.map((d) => d[metric]);
    const rawMax = Math.max(...values, 1);
    // Round the axis up to something human ("1,200" not "1,187").
    const mag = Math.pow(10, Math.floor(Math.log10(rawMax)));
    const max = Math.ceil(rawMax / mag) * mag || 1;

    const innerW = W - PAD.left - PAD.right;
    const innerH = H - PAD.top - PAD.bottom;

    const x = (i: number) =>
      PAD.left + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
    const y = (v: number) => PAD.top + innerH - (v / max) * innerH;

    const pts = data.map((d, i) => ({ x: x(i), y: y(d[metric]), d }));

    const path = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");
    const area =
      pts.length > 0
        ? `${path} L${pts[pts.length - 1].x},${PAD.top + innerH} L${pts[0].x},${PAD.top + innerH} Z`
        : "";

    const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => ({
      v: max * f,
      y: PAD.top + innerH - f * innerH,
    }));

    return { path, area, points: pts, max, ticks };
  }, [data, metric]);

  const fmt = (v: number) =>
    metric === "earnedCents" ? formatCents(v, "USD", { compact: true }) : formatNumber(v);

  const active = hover !== null ? points[hover] : null;

  return (
    <div className="panel p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-chalk">
            Performance
          </h2>
          <p className="mt-0.5 text-xs text-ash">
            {data.length} days · hover for daily detail
          </p>
        </div>

        <div className="flex gap-1 rounded-lg border border-edge bg-void p-1">
          {METRICS.map((m) => (
            <button
              key={m.key}
              onClick={() => setMetric(m.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                metric === m.key
                  ? "bg-venom text-[#04120b]"
                  : "text-ash hover:text-chalk"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full"
          style={{ height: "auto" }}
          role="img"
          aria-label={`${METRICS.find((m) => m.key === metric)?.label} over the last ${data.length} days`}
          onMouseLeave={() => setHover(null)}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = ((e.clientX - rect.left) / rect.width) * W;
            const innerW = W - PAD.left - PAD.right;
            const frac = Math.min(1, Math.max(0, (relX - PAD.left) / innerW));
            setHover(Math.round(frac * (data.length - 1)));
          }}
        >
          <defs>
            <linearGradient id="venomFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00ff88" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#00ff88" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Gridlines + y axis */}
          {ticks.map((t, i) => (
            <g key={i}>
              <line
                x1={PAD.left}
                y1={t.y}
                x2={W - PAD.right}
                y2={t.y}
                stroke="#1e2b24"
                strokeDasharray="3 5"
              />
              <text
                x={PAD.left - 8}
                y={t.y + 4}
                textAnchor="end"
                className="tabular"
                fill="#6b7d74"
                fontSize="10"
              >
                {fmt(t.v)}
              </text>
            </g>
          ))}

          {area ? <path d={area} fill="url(#venomFill)" /> : null}
          {path ? (
            <path
              d={path}
              fill="none"
              stroke="#00ff88"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ) : null}

          {/* Hover crosshair */}
          {active ? (
            <g>
              <line
                x1={active.x}
                y1={PAD.top}
                x2={active.x}
                y2={H - PAD.bottom}
                stroke="#00ff88"
                strokeOpacity="0.4"
              />
              <circle cx={active.x} cy={active.y} r="4.5" fill="#00ff88" />
              <circle cx={active.x} cy={active.y} r="9" fill="#00ff88" fillOpacity="0.2" />
            </g>
          ) : null}

          {/* X labels — first, middle, last only, so they never collide */}
          {[0, Math.floor(data.length / 2), data.length - 1]
            .filter((i, idx, arr) => i >= 0 && arr.indexOf(i) === idx && data[i])
            .map((i) => (
              <text
                key={i}
                x={points[i]?.x}
                y={H - 8}
                textAnchor="middle"
                fill="#6b7d74"
                fontSize="10"
              >
                {new Date(`${data[i].date}T00:00:00Z`).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  timeZone: "UTC",
                })}
              </text>
            ))}
        </svg>

        {active ? (
          <div
            className="pointer-events-none absolute top-2 rounded-lg border border-edge-bright bg-pit px-3 py-2 text-xs shadow-xl"
            style={{
              left: `${(active.x / W) * 100}%`,
              transform: "translateX(-50%)",
            }}
          >
            <p className="font-semibold text-chalk">
              {new Date(`${active.d.date}T00:00:00Z`).toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
                timeZone: "UTC",
              })}
            </p>
            <p className="tabular mt-1 text-venom">
              {formatCents(active.d.earnedCents)} earned
            </p>
            <p className="tabular text-ash">
              {active.d.clicks} clicks · {active.d.players} signups
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
