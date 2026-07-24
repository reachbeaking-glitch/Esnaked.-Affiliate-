import { NextRequest, NextResponse } from "next/server";

import { BANNER_SIZES, buildBannerSvg } from "@/lib/banners";

export const runtime = "nodejs";

/**
 * Serves a banner as a real SVG URL, so affiliates can hotlink it from their
 * own sites instead of pasting a giant data URI into their HTML.
 *
 *   /api/banner/VIPER7K/leaderboard
 */
export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ code: string; size: string }> },
) {
  const { code, size } = await ctx.params;

  const spec = BANNER_SIZES.find((s) => s.key === size);
  if (!spec) {
    return NextResponse.json({ error: "unknown_size" }, { status: 404 });
  }

  // Codes are alphanumeric by construction; reject anything else rather than
  // rendering caller-supplied text into the image.
  const safeCode = code.toUpperCase();
  if (!/^[A-Z0-9]{3,20}$/.test(safeCode)) {
    return NextResponse.json({ error: "invalid_code" }, { status: 400 });
  }

  const svg = buildBannerSvg(spec, safeCode);

  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      // Banners are pure functions of (code, size) — cache them hard.
      "Cache-Control": "public, max-age=86400, s-maxage=604800, immutable",
    },
  });
}
