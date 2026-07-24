import "server-only";

import { prisma } from "@/lib/db";
import { MIN_PAYOUT_CENTS } from "@/lib/config";

export type Range = "7d" | "30d" | "90d" | "all";

export function rangeStart(range: Range): Date {
  const days = range === "7d" ? 7 : range === "30d" ? 30 : range === "90d" ? 90 : 3650;
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - (days - 1));
  return d;
}

export type Totals = {
  clicks: number;
  players: number;
  activePlayers: number;
  duels: number;
  wageredCents: number;
  rakeCents: number;
  earnedCents: number;
  conversionRate: number; // players / clicks
  epcCents: number; // earnings per click
  avgPerPlayerCents: number;
};

/** Headline numbers for one affiliate over a window. */
export async function getTotals(affiliateId: string, range: Range): Promise<Totals> {
  const since = rangeStart(range);

  const [clicks, players, activePlayers, duelAgg, earnedAgg] = await Promise.all([
    prisma.click.count({ where: { affiliateId, createdAt: { gte: since } } }),
    prisma.referredPlayer.count({ where: { affiliateId, registeredAt: { gte: since } } }),
    prisma.referredPlayer.count({ where: { affiliateId, status: "ACTIVE" } }),
    prisma.duelRecord.aggregate({
      where: { player: { affiliateId }, settledAt: { gte: since } },
      _count: { _all: true },
      _sum: { playerStakeCents: true, rakeCents: true },
    }),
    prisma.commission.aggregate({
      where: {
        affiliateId,
        createdAt: { gte: since },
        status: { in: ["PENDING", "APPROVED", "PAID"] },
      },
      _sum: { amountCents: true },
    }),
  ]);

  const earnedCents = earnedAgg._sum.amountCents ?? 0;
  const duels = duelAgg._count._all;

  return {
    clicks,
    players,
    activePlayers,
    duels,
    wageredCents: duelAgg._sum.playerStakeCents ?? 0,
    rakeCents: duelAgg._sum.rakeCents ?? 0,
    earnedCents,
    conversionRate: clicks > 0 ? players / clicks : 0,
    epcCents: clicks > 0 ? Math.round(earnedCents / clicks) : 0,
    avgPerPlayerCents: players > 0 ? Math.round(earnedCents / players) : 0,
  };
}

export type BalanceSummary = {
  pendingCents: number;
  availableCents: number;
  paidCents: number;
  lifetimeCents: number;
  inFlightCents: number; // sitting in a payout that hasn't completed
  canRequestPayout: boolean;
  minPayoutCents: number;
};

/** What the affiliate can actually withdraw right now. */
export async function getBalance(affiliateId: string): Promise<BalanceSummary> {
  const [byStatus, inFlight] = await Promise.all([
    prisma.commission.groupBy({
      by: ["status"],
      where: { affiliateId },
      _sum: { amountCents: true },
    }),
    prisma.payout.aggregate({
      where: { affiliateId, status: { in: ["REQUESTED", "APPROVED", "PROCESSING"] } },
      _sum: { amountCents: true },
    }),
  ]);

  const sum = (status: string) =>
    byStatus.find((r) => r.status === status)?._sum.amountCents ?? 0;

  const pendingCents = sum("PENDING");
  const approvedCents = sum("APPROVED");
  const paidCents = sum("PAID");
  const inFlightCents = inFlight._sum.amountCents ?? 0;

  // Approved commissions minus anything already tied up in an open payout.
  const availableCents = Math.max(0, approvedCents - inFlightCents);

  return {
    pendingCents,
    availableCents,
    paidCents,
    lifetimeCents: pendingCents + approvedCents + paidCents,
    inFlightCents,
    canRequestPayout: availableCents >= MIN_PAYOUT_CENTS,
    minPayoutCents: MIN_PAYOUT_CENTS,
  };
}

export type SeriesPoint = {
  date: string; // YYYY-MM-DD
  clicks: number;
  players: number;
  earnedCents: number;
};

/**
 * Daily time series for the dashboard chart. Buckets in JS rather than SQL so
 * this stays portable and every day in the window is present (charts need
 * zero-filled gaps, not missing points).
 */
export async function getDailySeries(
  affiliateId: string,
  range: Range,
): Promise<SeriesPoint[]> {
  const since = rangeStart(range);

  const [clicks, players, commissions] = await Promise.all([
    prisma.click.findMany({
      where: { affiliateId, createdAt: { gte: since } },
      select: { createdAt: true },
    }),
    prisma.referredPlayer.findMany({
      where: { affiliateId, registeredAt: { gte: since } },
      select: { registeredAt: true },
    }),
    prisma.commission.findMany({
      where: { affiliateId, createdAt: { gte: since }, status: { not: "REVERSED" } },
      select: { createdAt: true, amountCents: true },
    }),
  ]);

  const key = (d: Date) => d.toISOString().slice(0, 10);
  const buckets = new Map<string, SeriesPoint>();

  // Zero-fill every day in the window first.
  const cursor = new Date(since);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  while (cursor <= today) {
    buckets.set(key(cursor), { date: key(cursor), clicks: 0, players: 0, earnedCents: 0 });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  for (const c of clicks) {
    const b = buckets.get(key(c.createdAt));
    if (b) b.clicks += 1;
  }
  for (const p of players) {
    const b = buckets.get(key(p.registeredAt));
    if (b) b.players += 1;
  }
  for (const c of commissions) {
    const b = buckets.get(key(c.createdAt));
    if (b) b.earnedCents += c.amountCents;
  }

  return [...buckets.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** Traffic split by campaign sub-id, so affiliates can see what's working. */
export async function getCampaignBreakdown(affiliateId: string, range: Range) {
  const since = rangeStart(range);

  const links = await prisma.referralLink.findMany({
    where: { affiliateId, archived: false },
    include: {
      _count: { select: { clicks: { where: { createdAt: { gte: since } } } } },
    },
    orderBy: { createdAt: "asc" },
  });

  const players = await prisma.referredPlayer.groupBy({
    by: ["subId"],
    where: { affiliateId, registeredAt: { gte: since } },
    _count: { _all: true },
    _sum: { commissionCents: true },
  });

  const bySubId = new Map(players.map((p) => [p.subId ?? "", p]));

  return links.map((link) => {
    const stat = bySubId.get(link.subId);
    const clicks = link._count.clicks;
    const signups = stat?._count._all ?? 0;
    return {
      id: link.id,
      label: link.label,
      subId: link.subId,
      destination: link.destination,
      clicks,
      signups,
      earnedCents: Number(stat?._sum.commissionCents ?? 0),
      conversionRate: clicks > 0 ? signups / clicks : 0,
    };
  });
}

/** Public leaderboard — anonymised to first name + last initial. */
export async function getLeaderboard(limit = 20) {
  const rows = await prisma.commission.groupBy({
    by: ["affiliateId"],
    where: { status: { in: ["APPROVED", "PAID"] } },
    _sum: { amountCents: true },
    orderBy: { _sum: { amountCents: "desc" } },
    take: limit,
  });

  const affiliates = await prisma.affiliate.findMany({
    where: { id: { in: rows.map((r) => r.affiliateId) } },
    select: { id: true, name: true, country: true, _count: { select: { players: true } } },
  });
  const byId = new Map(affiliates.map((a) => [a.id, a]));

  return rows.map((row, i) => {
    const a = byId.get(row.affiliateId);
    const parts = (a?.name ?? "Anonymous").trim().split(/\s+/);
    const display =
      parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0];
    return {
      rank: i + 1,
      affiliateId: row.affiliateId,
      display,
      country: a?.country ?? null,
      players: a?._count.players ?? 0,
      earnedCents: row._sum.amountCents ?? 0,
    };
  });
}
