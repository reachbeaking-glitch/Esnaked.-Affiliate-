import Link from "next/link";
import { redirect } from "next/navigation";

import { Logo } from "@/components/Logo";
import { DashboardNav } from "@/components/DashboardNav";
import { CopyField } from "@/components/CopyField";
import { currentAffiliate } from "@/lib/auth";
import { logoutAction } from "@/lib/actions/auth";
import { getBalance } from "@/lib/stats";
import { formatCents } from "@/lib/money";
import { APP_URL } from "@/lib/config";
import { StatusBadge } from "@/components/badges";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const affiliate = await currentAffiliate();
  if (!affiliate) redirect("/login");

  const balance = await getBalance(affiliate.id);
  const referralUrl = `${APP_URL}/r/${affiliate.code}`;

  return (
    <div className="min-h-screen">
      <header className="relative sticky top-0 z-20 border-b border-edge bg-void/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[90rem] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <DashboardNav isAdmin={affiliate.role === "ADMIN"} variant="mobile" />
            <Link href="/dashboard" aria-label="Dashboard home">
              <Logo />
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ash">
                Available
              </p>
              <p className="tabular text-sm font-bold text-venom">
                {formatCents(balance.availableCents)}
              </p>
            </div>

            <div className="hidden text-right md:block">
              <p className="max-w-[12rem] truncate text-sm font-semibold text-chalk">
                {affiliate.name}
              </p>
              <p className="font-mono text-xs text-ash">{affiliate.code}</p>
            </div>

            <form action={logoutAction}>
              <button
                type="submit"
                className="btn-ghost px-3 py-2 text-xs"
                aria-label="Log out"
              >
                Log out
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[90rem] gap-6 px-4 py-6 sm:px-6">
        {/* Sidebar */}
        <aside className="hidden w-60 shrink-0 lg:block">
          <div className="sticky top-[5.25rem] space-y-5">
            <DashboardNav isAdmin={affiliate.role === "ADMIN"} variant="sidebar" />

            <div className="panel p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ash">
                Your referral link
              </p>
              <div className="mt-2">
                <CopyField value={referralUrl} compact />
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-edge pt-3">
                <span className="text-xs text-ash">Status</span>
                <StatusBadge status={affiliate.status} kind="affiliate" />
              </div>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 pb-16">{children}</main>
      </div>
    </div>
  );
}
