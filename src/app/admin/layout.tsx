import Link from "next/link";
import { redirect } from "next/navigation";

import { currentAffiliate } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { logoutAction } from "@/lib/actions/auth";

const TABS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/affiliates", label: "Affiliates" },
  { href: "/admin/payouts", label: "Payouts" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const affiliate = await currentAffiliate();
  if (!affiliate) redirect("/login");
  if (affiliate.role !== "ADMIN") redirect("/dashboard");

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-warn/25 bg-void/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[85rem] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/admin" aria-label="Admin home">
              <Logo />
            </Link>
            <span className="chip border-warn/40 bg-warn/10 text-warn">Admin</span>
          </div>

          <div className="flex items-center gap-2">
            <nav className="flex gap-1 rounded-lg border border-edge bg-void p-1">
              {TABS.map((t) => (
                <Link
                  key={t.href}
                  href={t.href}
                  className="rounded-md px-3 py-1.5 text-xs font-semibold text-ash transition hover:text-chalk"
                >
                  {t.label}
                </Link>
              ))}
            </nav>

            <Link href="/dashboard" className="btn-ghost px-3 py-2 text-xs">
              My dashboard
            </Link>

            <form action={logoutAction}>
              <button type="submit" className="btn-ghost px-3 py-2 text-xs">
                Log out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[85rem] px-4 py-6 pb-16 sm:px-6">{children}</main>
    </div>
  );
}
