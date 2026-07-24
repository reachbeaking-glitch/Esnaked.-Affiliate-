import Link from "next/link";
import type { Metadata } from "next";

import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatCents, formatNumber, toNum } from "@/lib/money";
import { COMMISSION_HOLD_DAYS, PLATFORM_FEE_BPS } from "@/lib/config";
import { formatBps } from "@/lib/money";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/badges";
import { approveCommissionsAction } from "@/lib/actions/admin";

export const metadata: Metadata = { title: "Admin overview" };

export default async function AdminPage() {
  await requireAdmin();

  const [
    affiliateCount,
    pendingAffiliates,
    playerCount,
    duelAgg,
    commissionByStatus,
    pendingPayouts,
    recentSignups,
  ] = await Promise.all([
    prisma.affiliate.count({ where: { role: "AFFILIATE" } }),
    prisma.affiliate.count({ where: { status: "PENDING" } }),
    prisma.referredPlayer.count(),
    prisma.duelRecord.aggregate({
      _count: { _all: true },
      _sum: { playerStakeCents: true, rakeCents: true },
    }),
    prisma.commission.groupBy({
      by: ["status"],
      _sum: { amountCents: true },
      _count: { _all: true },
    }),
    prisma.payout.count({ where: { status: "REQUESTED" } }),
    prisma.affiliate.findMany({
      where: { role: "AFFILIATE" },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { _count: { select: { players: true, clicks: true } } },
    }),
  ]);

  const sum = (s: string) =>
    commissionByStatus.find((r) => r.status === s)?._sum.amountCents ?? 0;

  const owed = sum("APPROVED");
  const pending = sum("PENDING");
  const paid = sum("PAID");
  const totalRake = toNum(duelAgg._sum.rakeCents);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-chalk">
            Programme overview
          </h1>
          <p className="mt-1 text-sm text-ash">
            Everything across every partner. Platform fee is{" "}
            {formatBps(PLATFORM_FEE_BPS)} of each player&apos;s stake.
          </p>
        </div>

        <form action={approveCommissionsAction}>
          <button type="submit" className="btn-venom text-sm">
            Approve matured commissions
          </button>
        </form>
      </div>

      {pendingAffiliates > 0 || pendingPayouts > 0 ? (
        <div className="panel flex flex-wrap items-center gap-4 border-warn/35 bg-warn/[0.06] p-4">
          <span className="text-sm font-semibold text-warn">Needs your attention:</span>
          {pendingAffiliates > 0 ? (
            <Link
              href="/admin/affiliates?status=PENDING"
              className="text-sm text-bone underline hover:text-chalk"
            >
              {pendingAffiliates} affiliate{pendingAffiliates === 1 ? "" : "s"} awaiting approval
            </Link>
          ) : null}
          {pendingPayouts > 0 ? (
            <Link
              href="/admin/payouts"
              className="text-sm text-bone underline hover:text-chalk"
            >
              {pendingPayouts} payout request{pendingPayouts === 1 ? "" : "s"}
            </Link>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Affiliates" value={formatNumber(affiliateCount)} hint={`${pendingAffiliates} pending`} />
        <StatCard label="Referred players" value={formatNumber(playerCount)} />
        <StatCard
          label="Duels tracked"
          value={formatNumber(duelAgg._count._all)}
          hint={`${formatCents(toNum(duelAgg._sum.playerStakeCents), "USD", { compact: true })} wagered`}
        />
        <StatCard
          label="Platform fee generated"
          value={formatCents(totalRake, "USD", { compact: true })}
          hint="from referred players only"
          accent
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Owed to affiliates"
          value={formatCents(owed)}
          hint="approved, not yet paid"
          accent
        />
        <StatCard
          label="Pending clearance"
          value={formatCents(pending)}
          hint={`${COMMISSION_HOLD_DAYS}-day hold`}
        />
        <StatCard label="Paid out to date" value={formatCents(paid)} />
      </div>

      <div className="panel p-5">
        <p className="text-sm text-bone">
          Of the{" "}
          <span className="font-bold text-chalk">{formatCents(totalRake)}</span> in
          platform fees these referrals generated, affiliates have earned{" "}
          <span className="font-bold text-venom">
            {formatCents(owed + pending + paid)}
          </span>{" "}
          — leaving{" "}
          <span className="font-bold text-chalk">
            {formatCents(Math.max(0, totalRake - (owed + pending + paid)))}
          </span>{" "}
          net to esnaked from referred traffic.
        </p>
      </div>

      <div className="panel overflow-hidden">
        <div className="flex items-center justify-between border-b border-edge px-5 py-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-chalk">
            Newest affiliates
          </h2>
          <Link
            href="/admin/affiliates"
            className="text-xs font-semibold text-venom hover:underline"
          >
            View all →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-sm">
            <thead>
              <tr className="border-b border-edge text-left">
                {["Name", "Code", "Channel", "Clicks", "Players", "Status"].map((h, i) => (
                  <th
                    key={h}
                    className={`px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-ash ${
                      i === 3 || i === 4 ? "text-right" : ""
                    }`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-edge">
              {recentSignups.map((a) => (
                <tr key={a.id} className="transition hover:bg-raised/50">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-chalk">{a.name}</p>
                    <p className="text-xs text-ash">{a.email}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-venom">{a.code}</td>
                  <td className="px-4 py-3 text-ash">{a.promotionMethod ?? "—"}</td>
                  <td className="tabular px-4 py-3 text-right text-bone">
                    {formatNumber(a._count.clicks)}
                  </td>
                  <td className="tabular px-4 py-3 text-right text-bone">
                    {formatNumber(a._count.players)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={a.status} kind="affiliate" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
