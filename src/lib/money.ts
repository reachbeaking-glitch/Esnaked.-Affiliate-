/**
 * Money helpers. Everything internal is integer cents — no floats, ever.
 */

/** Apply a basis-point rate to a cent amount, rounding half-up. */
export function applyBps(cents: number, bps: number): number {
  return Math.round((cents * bps) / 10_000);
}

export function formatCents(
  cents: number | bigint,
  currency = "USD",
  opts: { compact?: boolean } = {},
): string {
  const value = Number(cents) / 100;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    notation: opts.compact && Math.abs(value) >= 10_000 ? "compact" : "standard",
    minimumFractionDigits: opts.compact && Math.abs(value) >= 10_000 ? 1 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatNumber(n: number | bigint, opts: { compact?: boolean } = {}): string {
  return new Intl.NumberFormat("en-US", {
    notation: opts.compact && Math.abs(Number(n)) >= 10_000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(Number(n));
}

export function formatBps(bps: number): string {
  const pct = bps / 100;
  return `${Number.isInteger(pct) ? pct : pct.toFixed(2)}%`;
}

export function formatPercent(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return "0%";
  return `${(value * 100).toFixed(digits)}%`;
}

/** Turn BigInt rollups into plain numbers for the UI layer. */
export function toNum(v: number | bigint | null | undefined): number {
  if (v === null || v === undefined) return 0;
  return Number(v);
}
