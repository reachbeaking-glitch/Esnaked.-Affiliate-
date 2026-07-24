import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/db";
import { hashIp, randomId } from "@/lib/auth";
import {
  COOKIE_REF,
  COOKIE_VISITOR,
  PLATFORM_URL,
  ATTRIBUTION_WINDOW_DAYS,
} from "@/lib/config";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function detectDevice(ua: string): string {
  if (/tablet|ipad/i.test(ua)) return "tablet";
  if (/mobile|android|iphone/i.test(ua)) return "mobile";
  return "desktop";
}

function clientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "0.0.0.0";
}

/**
 * The referral link itself: https://partners.esnaked.com/r/VIPER7K
 *
 * Records the click, drops an attribution cookie, then bounces the visitor to
 * the game platform with ?ref= attached so the platform can echo it back on
 * registration.
 */
export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ code: string }> },
) {
  const { code } = await ctx.params;
  const url = new URL(req.url);
  const subId = url.searchParams.get("sid") ?? undefined;

  const affiliate = await prisma.affiliate.findUnique({
    where: { code: code.toUpperCase() },
    select: { id: true, status: true, code: true },
  });

  // Unknown or frozen code — send them to the platform anyway rather than
  // showing an error page. A dead link that still lands somewhere useful beats
  // a 404 in someone's TikTok bio.
  if (!affiliate || affiliate.status !== "ACTIVE") {
    return NextResponse.redirect(PLATFORM_URL, { status: 302 });
  }

  const link = subId
    ? await prisma.referralLink.findUnique({
        where: { affiliateId_subId: { affiliateId: affiliate.id, subId } },
        select: { id: true, destination: true },
      })
    : null;

  // Reuse the visitor id if this person has been here before, so repeat clicks
  // from one browser stay a single attributable visitor.
  const existingVisitor = req.cookies.get(COOKIE_VISITOR)?.value;
  const visitorId = existingVisitor ?? randomId(12);

  const ua = req.headers.get("user-agent") ?? "";

  // Never let an analytics write break the redirect — the click still routes.
  try {
    await prisma.click.create({
      data: {
        affiliateId: affiliate.id,
        linkId: link?.id ?? null,
        visitorId,
        ipHash: hashIp(clientIp(req)),
        userAgent: ua.slice(0, 400),
        referer: req.headers.get("referer")?.slice(0, 400) ?? null,
        country: req.headers.get("x-vercel-ip-country") ?? null,
        device: detectDevice(ua),
      },
    });
  } catch (err) {
    console.error("[track] failed to record click", err);
  }

  const destination = new URL(
    link?.destination && link.destination !== "/" ? link.destination : "/",
    PLATFORM_URL,
  );
  destination.searchParams.set("ref", affiliate.code);
  destination.searchParams.set("vid", visitorId);
  if (subId) destination.searchParams.set("sid", subId);

  const res = NextResponse.redirect(destination.toString(), { status: 302 });

  const maxAge = ATTRIBUTION_WINDOW_DAYS * 24 * 60 * 60;
  const cookieOpts = {
    httpOnly: false, // the platform's own JS may want to read these
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
  res.cookies.set(COOKIE_VISITOR, visitorId, cookieOpts);
  res.cookies.set(COOKIE_REF, affiliate.code, cookieOpts);

  return res;
}
