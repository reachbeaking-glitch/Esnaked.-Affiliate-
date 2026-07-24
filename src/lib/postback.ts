import "server-only";

import { createHmac } from "crypto";
import { NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { timingSafeEqual } from "@/lib/auth";

/**
 * Postbacks are server-to-server calls from esnaked.com telling us a player
 * registered or a duel settled. They move money, so they're authenticated with
 * an HMAC over the raw body rather than a bearer token in a query string.
 *
 *   X-Esnaked-Signature: sha256=<hex hmac of the raw request body>
 *   X-Esnaked-Idempotency-Key: <unique per logical event>
 */

export function verifySignature(rawBody: string, header: string | null): boolean {
  const secret = process.env.POSTBACK_SECRET;
  if (!secret) {
    console.error("[postback] POSTBACK_SECRET is not set — rejecting");
    return false;
  }
  if (!header) return false;

  const provided = header.startsWith("sha256=") ? header.slice(7) : header;
  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");

  return timingSafeEqual(provided.toLowerCase(), expected);
}

export function unauthorized() {
  return NextResponse.json({ ok: false, error: "invalid_signature" }, { status: 401 });
}

export function badRequest(error: string, details?: unknown) {
  return NextResponse.json({ ok: false, error, details }, { status: 400 });
}

/**
 * Claim an idempotency key. Returns false if this event was already processed,
 * which lets the caller return the success response without redoing the work.
 */
export async function claimIdempotencyKey(
  key: string,
  endpoint: string,
  payload: unknown,
): Promise<boolean> {
  try {
    await prisma.postbackLog.create({
      data: {
        idempotencyKey: key,
        endpoint,
        payload: payload as never,
        status: "ok",
      },
    });
    return true;
  } catch {
    // Unique constraint violation == we've seen this key before.
    return false;
  }
}

export async function logPostbackError(key: string, endpoint: string, error: string) {
  await prisma.postbackLog
    .updateMany({
      where: { idempotencyKey: key },
      data: { status: "error", error: error.slice(0, 500) },
    })
    .catch(() => {});
}
