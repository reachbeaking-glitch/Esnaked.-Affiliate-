import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { ATTRIBUTION_WINDOW_DAYS } from "@/lib/config";
import { registrationPostbackSchema, fieldErrors } from "@/lib/validation";
import {
  verifySignature,
  unauthorized,
  badRequest,
  claimIdempotencyKey,
} from "@/lib/postback";
import { logActivity } from "@/lib/commissions";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * POST /api/v1/postback/registration
 *
 * Fired by esnaked.com the moment a player finishes signing up. Attributes the
 * new player to an affiliate, either by the `ref` code the platform captured
 * from the landing URL, or by matching the `visitorId` back to a recent click.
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

  const parsed = registrationPostbackSchema.safeParse(json);
  if (!parsed.success) return badRequest("invalid_payload", fieldErrors(parsed.error));
  const data = parsed.data;

  const idempotencyKey =
    req.headers.get("x-esnaked-idempotency-key") ?? `reg:${data.platformUserId}`;

  if (!(await claimIdempotencyKey(idempotencyKey, "registration", data))) {
    return NextResponse.json({ ok: true, status: "duplicate" });
  }

  // Already tracked? Nothing to do — a player belongs to one affiliate forever.
  const existing = await prisma.referredPlayer.findUnique({
    where: { platformUserId: data.platformUserId },
    select: { id: true, affiliateId: true },
  });
  if (existing) {
    return NextResponse.json({ ok: true, status: "already_attributed" });
  }

  // --- Resolve the affiliate -----------------------------------------------
  let affiliateId: string | null = null;
  let subId: string | null = data.subId ?? null;

  if (data.ref) {
    const affiliate = await prisma.affiliate.findUnique({
      where: { code: data.ref.toUpperCase() },
      select: { id: true, status: true },
    });
    if (affiliate?.status === "ACTIVE") affiliateId = affiliate.id;
  }

  // No usable code — fall back to the last click from this visitor inside the
  // attribution window (last-click attribution).
  if (!affiliateId && data.visitorId) {
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - ATTRIBUTION_WINDOW_DAYS);

    const click = await prisma.click.findFirst({
      where: {
        visitorId: data.visitorId,
        createdAt: { gte: since },
        affiliate: { status: "ACTIVE" },
      },
      orderBy: { createdAt: "desc" },
      include: { link: { select: { subId: true } } },
    });

    if (click) {
      affiliateId = click.affiliateId;
      subId = subId ?? click.link?.subId ?? null;
      await prisma.click.update({
        where: { id: click.id },
        data: { converted: true },
      });
    }
  }

  if (!affiliateId) {
    // Organic signup — not an error, there's just nobody to credit.
    return NextResponse.json({ ok: true, status: "unattributed" });
  }

  const player = await prisma.referredPlayer.create({
    data: {
      affiliateId,
      platformUserId: data.platformUserId,
      username: data.username ?? null,
      country: data.country ?? null,
      subId,
      registeredAt: data.registeredAt ? new Date(data.registeredAt) : new Date(),
    },
  });

  await logActivity(
    affiliateId,
    "player.registered",
    `${data.username ?? "A new player"} signed up through your link`,
    { platformUserId: data.platformUserId, subId },
  );

  return NextResponse.json({
    ok: true,
    status: "attributed",
    playerId: player.id,
    affiliateId,
  });
}
