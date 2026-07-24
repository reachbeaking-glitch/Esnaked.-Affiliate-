import Link from "next/link";
import type { Metadata } from "next";

import { requireAffiliate } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getTotals, getBalance, getDailySeries, type Range } from "@/lib/stats";
import { formatCents, formatNumber, formatPercent, formatBps } from "@/lib/money";
import { APP_URL, netAffiliateBps, PLATFORM_FEE_BPS } from "@/lib/config";
import { StatCard } from "@/components/StatCard";
import { PerformanceChart } from "@/components/PerformanceChart";
import { CopyField } from "@/components/CopyField";
import { RangePicker } from "@/components/RangePicker";
import { StatusBadge, EmptyState } from "@/components/badges";

export const metadata: Metadata = { title: "Overview" };

const VALID: Range[] = ["7d", "30d", "90d", "all"];

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; welcome?: string }>;
}) {
  const affiliate = await requireAffiliate();
  const sp = await searchParams;

  const range: Range = VALID.includes(sp.range as Range) ? (sp.range as Range) : "30d";
  const isNew = sp.welcome === "1";

  const [totals, balance, series, recentPlayers, activity] = await Promise.all([
    getTotals(affiliate.id, range),
    getBalance(affiliate.id),
    getDailySeries(affiliate.id, range),
    prisma.referredPlayer.findMany({
      where: { affiliateId: affiliate.id },
      orderBy: { registeredAt: "desc" },
      take: 5,
    }),
    prisma.activityEvent.findMany({
      where: { affiliateId: affiliate.id },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);

  const referralUrl = `${APP_URL}/r/${affiliate.code}`;

  return (
    <div className="space-y-6">
      {isNew ? (
        <div className="panel border-venom/35 bg-venom/[0.05] p-5 sm:p-6">
          <h2 className="text-lg font-extrabold text-chalk">
            You&apos;re in. Here&apos;s your code: <span className="text-venom">{affiliate.code}</span>
          </h2>
          <p className="mt-1.5 text-sm text-bone">
            Share the link below. Every player who signs up through it is tied to
            you permanently, and you earn {formatBps(affiliate.commissionBps)} of our{" "}
            {formatBps(PLATFORM_FEE_BPS)} fee on every duel they play.
          </p>
          <div className="mt-4 max-w-xl">
            <CopyField value={referralUrl} />
          </div>
        </div>
      ) : null}

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-chalk">
            Welcome back, {affiliate.name.split(" ")[0]}
          </h1>
          {/* Inline flow, not flex — flex would break each phrase into its own column. */}
          <p className="mt-1 text-sm text-ash">
            Earning {formatBps(affiliate.commissionBps)} of the platform fee ={" "}
            <span className="font-semibold text-venom">
              {formatBps(netAffiliateBps(affiliate.commissionBps))}
            </span>{" "}
            of everything your players wager{" "}
            <span className="ml-1 inline-block align-middle">
              <StatusBadge status={affiliate.status} kind="affiliate" />
            </span>
          </p>
        </div>
        <RangePicker current={range} />
      </div>

      {affiliate.status === "PENDING" ? (
        <p className="panel border-warn/35 bg-warn/[0.06] p-4 text-sm text-warn">
          Your account is awaiting approval — links won&apos;t track conversions
          until an admin activates you.
        </p>
      ) : null}

      {/* Balance strip */}
      <div className="panel grid gap-px overflow-hidden bg-edge sm:grid-cols-4">
        {[
          ["Available now", formatCents(balance.availableCents), "text-venom"],
          ["Pending clearance", formatCents(balance.pendingCents), "text-warn"],
          ["Paid out", formatCents(balance.paidCents), "text-chalk"],
          ["Lifetime earned", formatCents(balance.lifetimeCents), "text-chalk"],
        ].map(([label, value, tone]) => (
          <div key={label} className="bg-panel p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-ash">
              {label}
            </p>
            <p className={`tabular mt-1.5 text-xl font-bold ${tone}`}>{value}</p>
          </div>
        ))}
      </div>

      {balance.canRequestPayout ? (
        <div className="panel flex flex-wrap items-center justify-between gap-3 border-venom/30 bg-venom/[0.05] p-4">
          <p className="text-sm text-bone">
            You have{" "}
            <span className="font-bold text-venom">
              {formatCents(balance.availableCents)}
            </span>{" "}
            ready to withdraw.
          </p>
          <Link href="/dashboard/payouts" className="btn-venom text-sm">
            Request payout
          </Link>
        </div>
      ) : null}

      {/* Core stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Earnings"
          value={formatCents(totals.earnedCents)}
          hint={`in the last ${range === "all" ? "lifetime" : range}`}
          accent
        />
        <StatCard label="Clicks" value={formatNumber(totals.clicks)} hint="tracked visits" />
        <StatCard
          label="Players referred"
          value={formatNumber(totals.players)}
          hint={`${formatPercent(totals.conversionRate)} of clicks`}
        />
        <StatCard
          label="Duels played"
          value={formatNumber(totals.duels)}
          hint={`${formatCents(totals.wageredCents, "USD", { compact: true })} wagered`}
        />
      </div>

      <PerformanceChart data={series} />

      {/* Secondary stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Earnings per click"
          value={formatCents(totals.epcCents)}
          hint="EPC — how much a click is worth"
        />
        <StatCard
          label="Avg per player"
          value={formatCents(totals.avgPerPlayerCents)}
          hint="lifetime value to you"
        />
        <StatCard
          label="Active players"
          value={formatNumber(totals.activePlayers)}
          hint="duelled at least once"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent players */}
        <div className="panel p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-chalk">
              Newest players
            </h2>
            <Link
              href="/dashboard/referrals"
              className="text-xs font-semibold text-venom hover:underline"
            >
              View all →
            </Link>
          </div>

          {recentPlayers.length === 0 ? (
            <p className="py-8 text-center text-sm text-ash">
              No players yet. Share your link to get started.
            </p>
          ) : (
            <ul className="divide-y divide-edge">
              {recentPlayers.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-chalk">
                      {p.username ?? `Player ${p.platformUserId.slice(0, 6)}`}
                    </p>
                    <p className="text-xs text-ash">
                      {p.duelsPlayed} duels ·{" "}
                      {p.registeredAt.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="tabular text-sm font-bold text-venom">
                      {formatCents(p.commissionCents)}
                    </span>
                    <StatusBadge status={p.status} kind="player" />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Activity feed */}
        <div className="panel p-5">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-chalk">
            Recent activity
          </h2>

          {activity.length === 0 ? (
            <p className="py-8 text-center text-sm text-ash">Nothing yet.</p>
          ) : (
            <ul className="space-y-3">
              {activity.map((a) => (
                <li key={a.id} className="flex gap-3">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-venom" />
                  <div className="min-w-0">
                    <p className="text-sm text-bone">{a.message}</p>
                    <p className="text-xs text-ash">
                      {a.createdAt.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {totals.clicks === 0 && !isNew ? (
        <EmptyState
          title="No clicks yet"
          body="Your link works — it just hasn't been clicked. Drop it in a bio, a Discord pin, or a video description and watch this page light up."
          action={
            <Link href="/dashboard/links" className="btn-venom">
              Get your links
            </Link>
          }
        />
      ) : null}
    </div>
  );
}
