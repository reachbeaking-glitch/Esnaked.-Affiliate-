import "server-only";

import { prisma } from "@/lib/db";
import { applyBps } from "@/lib/money";
import { PLATFORM_FEE_BPS, COMMISSION_HOLD_DAYS } from "@/lib/config";
import type { Prisma } from "@prisma/client";

/**
 * Work out what a settled duel is worth to the referring affiliate.
 *
 *   stake -> platform fee (10% of the player's stake) -> affiliate share (20% of that fee)
 *
 * Rake is computed against the player's *own stake*, not the whole pot. In a
 * 1v1 where both players were referred by different affiliates, each affiliate
 * is paid on their own player's half — the platform fee never gets paid out
 * twice.
 */
export function computeDuelEconomics(input: {
  potCents: number;
  playerStakeCents?: number;
  rakeCentsOverride?: number;
  commissionBps: number;
}): { playerStakeCents: number; rakeCents: number; commissionCents: number } {
  const playerStakeCents =
    input.playerStakeCents ?? Math.round(input.potCents / 2); // default: 1v1 split

  const rakeCents =
    input.rakeCentsOverride ?? applyBps(playerStakeCents, PLATFORM_FEE_BPS);

  const commissionCents = applyBps(rakeCents, input.commissionBps);

  return { playerStakeCents, rakeCents, commissionCents };
}

/**
 * Record a settled duel and the commission it generates, atomically.
 *
 * Idempotent on (playerId, platformDuelId): if the platform retries a postback
 * we return the existing row instead of paying twice.
 */
export async function recordDuel(params: {
  playerId: string;
  affiliateId: string;
  commissionBps: number;
  platformDuelId: string;
  potCents: number;
  playerStakeCents?: number;
  rakeCentsOverride?: number;
  won: boolean;
  settledAt: Date;
}): Promise<{ duplicate: boolean; commissionCents: number }> {
  const existing = await prisma.duelRecord.findUnique({
    where: {
      playerId_platformDuelId: {
        playerId: params.playerId,
        platformDuelId: params.platformDuelId,
      },
    },
    select: { id: true, commissionCents: true },
  });
  if (existing) return { duplicate: true, commissionCents: existing.commissionCents };

  const { playerStakeCents, rakeCents, commissionCents } = computeDuelEconomics({
    potCents: params.potCents,
    playerStakeCents: params.playerStakeCents,
    rakeCentsOverride: params.rakeCentsOverride,
    commissionBps: params.commissionBps,
  });

  await prisma.$transaction(async (tx) => {
    const duel = await tx.duelRecord.create({
      data: {
        playerId: params.playerId,
        platformDuelId: params.platformDuelId,
        potCents: params.potCents,
        playerStakeCents,
        rakeCents,
        commissionCents,
        won: params.won,
        settledAt: params.settledAt,
      },
    });

    if (commissionCents > 0) {
      await tx.commission.create({
        data: {
          affiliateId: params.affiliateId,
          playerId: params.playerId,
          duelId: duel.id,
          amountCents: commissionCents,
          rateBps: params.commissionBps,
          rakeCents,
          status: "PENDING",
          createdAt: params.settledAt,
        },
      });
    }

    // Keep the player rollups warm so dashboards don't have to aggregate.
    await tx.referredPlayer.update({
      where: { id: params.playerId },
      data: {
        status: "ACTIVE",
        duelsPlayed: { increment: 1 },
        wageredCents: { increment: BigInt(playerStakeCents) },
        rakeCents: { increment: BigInt(rakeCents) },
        commissionCents: { increment: BigInt(commissionCents) },
        lastDuelAt: params.settledAt,
      },
    });
  });

  return { duplicate: false, commissionCents };
}

/**
 * Promote PENDING commissions past the hold window to APPROVED, making them
 * withdrawable. Call from a cron/scheduled job (or the admin panel button).
 */
export async function approveMaturedCommissions(): Promise<number> {
  const cutoff = new Date();
  cutoff.setUTCDate(cutoff.getUTCDate() - COMMISSION_HOLD_DAYS);

  const result = await prisma.commission.updateMany({
    where: {
      status: "PENDING",
      createdAt: { lte: cutoff },
      affiliate: { status: "ACTIVE" },
      OR: [{ player: null }, { player: { status: { not: "BANNED" } } }],
    },
    data: { status: "APPROVED", approvedAt: new Date() },
  });

  return result.count;
}

/** Freeze everything a banned player ever generated. */
export async function reverseCommissionsForPlayer(
  playerId: string,
  reason: string,
  tx: Prisma.TransactionClient = prisma,
): Promise<number> {
  const result = await tx.commission.updateMany({
    where: { playerId, status: { in: ["PENDING", "APPROVED"] } },
    data: { status: "REVERSED", note: reason },
  });
  return result.count;
}

export async function logActivity(
  affiliateId: string | null,
  type: string,
  message: string,
  meta?: Prisma.InputJsonValue,
): Promise<void> {
  await prisma.activityEvent.create({
    data: { affiliateId, type, message, meta },
  });
}
