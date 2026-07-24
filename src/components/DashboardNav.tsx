"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const LINKS = [
  { href: "/dashboard", label: "Overview", icon: "◧" },
  { href: "/dashboard/links", label: "Links & campaigns", icon: "🔗" },
  { href: "/dashboard/referrals", label: "Referred players", icon: "👥" },
  { href: "/dashboard/earnings", label: "Earnings", icon: "◆" },
  { href: "/dashboard/payouts", label: "Payouts", icon: "▤" },
  { href: "/dashboard/assets", label: "Creatives", icon: "▣" },
  { href: "/dashboard/leaderboard", label: "Leaderboard", icon: "▲" },
  { href: "/dashboard/settings", label: "Settings", icon: "⚙" },
];

function NavItems({
  isAdmin,
  pathname,
  onNavigate,
}: {
  isAdmin: boolean;
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <>
      {LINKS.map((link) => {
        // Only "/dashboard" itself matches exactly; the rest match by prefix.
        const active =
          link.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname.startsWith(link.href);

        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
              active
                ? "bg-venom/12 text-venom"
                : "text-bone hover:bg-raised hover:text-chalk"
            }`}
          >
            <span aria-hidden="true" className="w-4 text-center text-xs opacity-80">
              {link.icon}
            </span>
            {link.label}
          </Link>
        );
      })}

      {isAdmin ? (
        <Link
          href="/admin"
          onClick={onNavigate}
          className={`mt-2 flex items-center gap-2.5 rounded-lg border border-warn/30 px-3 py-2 text-sm font-medium transition ${
            pathname.startsWith("/admin")
              ? "bg-warn/12 text-warn"
              : "text-warn/80 hover:bg-warn/10"
          }`}
        >
          <span aria-hidden="true" className="w-4 text-center text-xs">
            ★
          </span>
          Admin
        </Link>
      ) : null}
    </>
  );
}

/**
 * Two presentations of the same nav:
 *   "mobile"  — hamburger in the header, collapses into a dropdown (hidden ≥lg)
 *   "sidebar" — always-open column beside the content (hidden <lg)
 *
 * The layout renders one of each; keeping them as separate variants stops both
 * copies showing up at desktop width.
 */
export function DashboardNav({
  isAdmin,
  variant,
}: {
  isAdmin: boolean;
  variant: "mobile" | "sidebar";
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  if (variant === "sidebar") {
    return (
      <nav className="space-y-1">
        <NavItems isAdmin={isAdmin} pathname={pathname} />
      </nav>
    );
  }

  return (
    <div className="lg:hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Toggle navigation"
        className="btn-ghost px-3 py-2"
      >
        ☰
      </button>

      {open ? (
        <nav className="absolute left-0 right-0 top-full z-30 space-y-1 border-y border-edge bg-pit p-3 shadow-xl">
          <NavItems
            isAdmin={isAdmin}
            pathname={pathname}
            onNavigate={() => setOpen(false)}
          />
        </nav>
      ) : null}
    </div>
  );
}
