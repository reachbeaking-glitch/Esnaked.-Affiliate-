import type { ReactNode } from "react";

export function StatCard({
  label,
  value,
  hint,
  trend,
  accent = false,
  icon,
}: {
  label: string;
  value: string;
  hint?: string;
  /** Percentage change vs the previous window. Positive = good. */
  trend?: number | null;
  accent?: boolean;
  icon?: ReactNode;
}) {
  return (
    <div
      className={`panel panel-hover p-5 ${
        accent ? "border-venom/35 bg-venom/[0.04]" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-ash">{label}</p>
        {icon ? <span className="text-ash">{icon}</span> : null}
      </div>

      <p
        className={`tabular mt-2.5 text-2xl font-bold sm:text-3xl ${
          accent ? "text-venom glow-text" : "text-chalk"
        }`}
      >
        {value}
      </p>

      <div className="mt-1.5 flex items-center gap-2">
        {typeof trend === "number" && Number.isFinite(trend) ? (
          <span
            className={`tabular text-xs font-bold ${
              trend >= 0 ? "text-venom" : "text-danger"
            }`}
          >
            {trend >= 0 ? "▲" : "▼"} {Math.abs(trend).toFixed(1)}%
          </span>
        ) : null}
        {hint ? <span className="text-xs text-ash">{hint}</span> : null}
      </div>
    </div>
  );
}
