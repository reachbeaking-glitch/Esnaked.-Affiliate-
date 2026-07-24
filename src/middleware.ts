import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

import { COOKIE_SESSION } from "@/lib/config";

/**
 * Edge-side gate for the private areas. The page layouts re-check properly
 * (role, status, DB state) — this just bounces obviously-logged-out visitors
 * before any server component work happens.
 */
export async function middleware(req: NextRequest) {
  const token = req.cookies.get(COOKIE_SESSION)?.value;

  const loginUrl = new URL("/login", req.url);
  loginUrl.searchParams.set("next", req.nextUrl.pathname);

  if (!token) return NextResponse.redirect(loginUrl);

  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    // Misconfigured deployment — fail closed rather than letting everyone in.
    console.error("[middleware] SESSION_SECRET missing/too short");
    return NextResponse.redirect(loginUrl);
  }

  try {
    await jwtVerify(token, new TextEncoder().encode(secret), {
      algorithms: ["HS256"],
    });
    return NextResponse.next();
  } catch {
    const res = NextResponse.redirect(loginUrl);
    res.cookies.delete(COOKIE_SESSION);
    return res;
  }
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*"],
};
