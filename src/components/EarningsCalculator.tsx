"use client";

import { useState } from "react";

import { formatCents } from "@/lib/money";

/**
 * Landing-page calculator. Shows a prospective affiliate what their traffic is
 * worth before they sign up — the single most persuasive thing on the page.
 */
export function EarningsCalculator({
  platformFeeBps,
  commissionBps,
}: {
  platformFeeBps: number;
  commissionBps: number;
}) {
  const [players, setPlayers] = useState(50);
  const [duelsPerWeek, setDuelsPerWeek] = useState(8);
  const [stakeDollars, setStakeDollars] = useState(5);

  const stakeCents = stakeDollars * 100;
  const monthlyDuels = players * duelsPerWeek * 4.33;
  const monthlyWagered = monthlyDuels * stakeCents;
  const monthlyRake = (monthlyWagered * platformFeeBps) / 10_000;
  const monthlyEarnings = Math.round((monthlyRake * commissionBps) / 10_000);

  const rows: [string, string, number, number, number, (v: number) => void][] = [
    ["Players you refer", `${players}`, 5, 1000, players, setPlayers],
    ["Duels each, per week", `${duelsPerWeek}`, 1, 40, duelsPerWeek, setDuelsPerWeek],
    ["Average stake", `$${stakeDollars}`, 1, 100, stakeDollars, setStakeDollars],
  ];

  return (
    <div className="panel p-6 sm:p-8">
      <h3 className="text-sm font-bold uppercase tracking-wider text-venom">
        Earnings calculator
      </h3>
      <p className="mt-1 text-sm text-ash">
        Drag the sliders. This is recurring — it repeats every month those players
        keep duelling.
      </p>

      <div className="mt-6 space-y-5">
        {rows.map(([label, display, min, max, value, set]) => (
          <div key={label}>
            <div className="mb-1.5 flex items-baseline justify-between">
              <label className="text-sm text-bone">{label}</label>
              <span className="tabular text-sm font-bold text-chalk">{display}</span>
            </div>
            <input
              type="range"
              min={min}
              max={max}
              value={value}
              onChange={(e) => set(Number(e.target.value))}
              aria-label={label}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-edge accent-[#00ff88]"
            />
          </div>
        ))}
      </div>

      <div className="mt-7 rounded-xl border border-venom/30 bg-venom/[0.06] p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-ash">
          Your estimated monthly earnings
        </p>
        <p className="tabular mt-1 text-4xl font-extrabold text-venom glow-text">
          {formatCents(monthlyEarnings)}
        </p>
        <p className="tabular mt-2 text-xs text-ash">
          {formatCents(Math.round(monthlyWagered), "USD", { compact: true })} wagered →{" "}
          {formatCents(Math.round(monthlyRake), "USD", { compact: true })} platform fee →{" "}
          your {commissionBps / 100}% cut
        </p>
        <p className="tabular mt-3 border-t border-venom/20 pt-3 text-sm text-bone">
          That&apos;s{" "}
          <span className="font-bold text-chalk">
            {formatCents(monthlyEarnings * 12)}
          </span>{" "}
          a year at this pace.
        </p>
      </div>
    </div>
  );
}
