/**
 * Central place for the numbers that define the affiliate programme.
 *
 * The economics, spelled out once:
 *   - Two players duel for a pot.
 *   - esnaked takes PLATFORM_FEE_BPS of that pot as the platform fee (10%).
 *   - An affiliate earns DEFAULT_COMMISSION_BPS *of that fee* (20%) for every
 *     duel their referred player takes part in, for the life of the account.
 *   - Net to the affiliate: 10% x 20% = 2% of everything their players wager.
 */

function intFromEnv(key: string, fallback: number): number {
  const raw = process.env[key];
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) ? n : fallback;
}

/** esnaked's cut of each duel pot, in basis points. 1000 = 10%. */
export const PLATFORM_FEE_BPS = intFromEnv("PLATFORM_FEE_BPS", 1000);

/** Affiliate's default cut *of the platform fee*, in bps. 2000 = 20%. */
export const DEFAULT_COMMISSION_BPS = intFromEnv("DEFAULT_COMMISSION_BPS", 2000);

/** How long after a click a registration still counts as referred. */
export const ATTRIBUTION_WINDOW_DAYS = intFromEnv("ATTRIBUTION_WINDOW_DAYS", 30);

/** Affiliates can't withdraw below this. */
export const MIN_PAYOUT_CENTS = intFromEnv("MIN_PAYOUT_CENTS", 5000);

/**
 * Commissions sit PENDING for this long before becoming withdrawable, giving
 * you a window to reverse them if a player turns out to be a cheat.
 */
export const COMMISSION_HOLD_DAYS = intFromEnv("COMMISSION_HOLD_DAYS", 7);

export const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "http://localhost:3000";

export const PLATFORM_URL =
  process.env.NEXT_PUBLIC_PLATFORM_URL?.replace(/\/$/, "") || "https://esnaked.com";

export const COOKIE_VISITOR = "esk_vid";
export const COOKIE_REF = "esk_ref";
export const COOKIE_SESSION = "esk_session";

/** Effective take-rate on wagered volume, for display. 2% by default. */
export function netAffiliateBps(commissionBps: number): number {
  return Math.round((PLATFORM_FEE_BPS * commissionBps) / 10_000);
}
