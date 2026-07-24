import "server-only";

import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { cache } from "react";
import { createHash, randomBytes } from "crypto";

import { prisma } from "@/lib/db";
import { COOKIE_SESSION } from "@/lib/config";
import type { Affiliate } from "@prisma/client";

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

function secretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "SESSION_SECRET is missing or too short (need >= 32 chars). See .env.example.",
    );
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export type SessionPayload = { sub: string; role: string };

export async function createSession(affiliateId: string, role: string): Promise<void> {
  const token = await new SignJWT({ role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(affiliateId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(secretKey());

  const jar = await cookies();
  jar.set(COOKIE_SESSION, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE_SESSION);
}

export async function readSession(): Promise<SessionPayload | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_SESSION)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    if (!payload.sub) return null;
    return { sub: payload.sub, role: String(payload.role ?? "AFFILIATE") };
  } catch {
    // Expired or tampered-with token — treat as logged out.
    return null;
  }
}

/**
 * Current affiliate, or null. Cached per-request so a page that calls it from
 * several components still only hits the database once.
 */
export const currentAffiliate = cache(async (): Promise<Affiliate | null> => {
  const session = await readSession();
  if (!session) return null;
  const affiliate = await prisma.affiliate.findUnique({ where: { id: session.sub } });
  if (!affiliate || affiliate.status === "REJECTED") return null;
  return affiliate;
});

/** Use in pages/handlers that must have a logged-in affiliate. */
export async function requireAffiliate(): Promise<Affiliate> {
  const affiliate = await currentAffiliate();
  if (!affiliate) throw new Error("UNAUTHENTICATED");
  return affiliate;
}

export async function requireAdmin(): Promise<Affiliate> {
  const affiliate = await requireAffiliate();
  if (affiliate.role !== "ADMIN") throw new Error("FORBIDDEN");
  return affiliate;
}

// --- misc crypto helpers ---------------------------------------------------

/** Hash an IP before storing it, so the raw address never lands in the DB. */
export function hashIp(ip: string): string {
  const salt = process.env.SESSION_SECRET ?? "esnaked";
  return createHash("sha256").update(`${ip}:${salt}`).digest("hex").slice(0, 32);
}

export function randomId(bytes = 16): string {
  return randomBytes(bytes).toString("hex");
}

/** Constant-time string compare, for signature checks. */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
