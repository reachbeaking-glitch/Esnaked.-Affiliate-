import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { duelPostbackSchema, fieldErrors } from "@/lib/validation";
import {
  verifySignature,
  unauthorized,
  badRequest,
  claimIdempotencyKey,
  logPostbackError,
} from "@/lib/postback";
import { recordDuel } from "@/lib/commissions";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * POST /api/v1/postback/duel
 *
 * Fired by esnaked.com every time a duel settles. This is where affiliates
 * actually get paid: platform fee on the player's stake, then the affiliate's
 * share of that fee.
 *
 * Safe to retry — idempotent on (player, platformDuelId).
 */
export async function POST(req: NextRequest) {
  const raw = await req.text();

  if (!verifySignature(raw, req.headers.get("x-esnaked-signature"))) {
    return unauthorized();
  }

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return badRequest("invalid_json");
  }

  const parsed = duelPostbackSchema.safeParse(json);
  if (!parsed.success) return badRequest("invalid_payload", fieldErrors(parsed.error));
  const data = parsed.data;

  const idempotencyKey =
    req.headers.get("x-esnaked-idempotency-key") ??
    `duel:${data.platformUserId}:${data.platformDuelId}`;

  if (!(await claimIdempotencyKey(idempotencyKey, "duel", data))) {
    return NextResponse.json({ ok: true, status: "duplicate" });
  }

  const player = await prisma.referredPlayer.findUnique({
    where: { platformUserId: data.platformUserId },
    include: {
      affiliate: { select: { id: true, status: true, commissionBps: true } },
    },
  });

  // Player isn't one of ours — the platform fires postbacks for everyone, and
  // most players are organic. Acknowledge so it stops retrying.
  if (!player) {
    return NextResponse.json({ ok: true, status: "not_referred" });
  }

  if (player.status === "BANNED") {
    return NextResponse.json({ ok: true, status: "player_banned" });
  }

  if (player.affiliate.status !== "ACTIVE") {
    return NextResponse.json({ ok: true, status: "affiliate_inactive" });
  }

  try {
    const result = await recordDuel({
      playerId: player.id,
      affiliateId: player.affiliate.id,
      commissionBps: player.affiliate.commissionBps,
      platformDuelId: data.platformDuelId,
      potCents: data.potCents,
      playerStakeCents: data.playerStakeCents,
      rakeCentsOverride: data.rakeCents,
      won: data.won ?? false,
      settledAt: data.settledAt ? new Date(data.settledAt) : new Date(),
    });

    return NextResponse.json({
      ok: true,
      status: result.duplicate ? "duplicate" : "recorded",
      commissionCents: result.commissionCents,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown_error";
    console.error("[postback/duel] failed", err);
    await logPostbackError(idempotencyKey, "duel", message);
    return NextResponse.json({ ok: false, error: "processing_failed" }, { status: 500 });
  }
}
