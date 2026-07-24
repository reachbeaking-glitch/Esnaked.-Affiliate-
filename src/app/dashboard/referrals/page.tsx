import Link from "next/link";
import type { Metadata } from "next";

import { requireAffiliate } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatCents, formatNumber, toNum } from "@/lib/money";
import { StatusBadge, EmptyState } from "@/components/badges";

export const metadata: Metadata = { title: "Referred players" };

const PAGE_SIZE = 25;

export default async function ReferralsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string }>;
}) {
  const affiliate = await requireAffiliate();
  const sp = await searchParams;

  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const statusFilter = ["REGISTERED", "ACTIVE", "DORMANT", "BANNED"].includes(
    sp.status ?? "",
  )
    ? sp.status
    : undefined;

  const where = {
    affiliateId: affiliate.id,
    ...(statusFilter ? { status: statusFilter as never } : {}),
  };

  const [players, total, agg] = await Promise.all([
    prisma.referredPlayer.findMany({
      where,
      orderBy: { registeredAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.referredPlayer.count({ where }),
    prisma.referredPlayer.aggregate({
      where: { affiliateId: affiliate.id },
      _sum: { duelsPlayed: true, wageredCents: true, commissionCents: true },
    }),
  ]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const filters = [
    ["All", undefined],
    ["Active", "ACTIVE"],
    ["Registered", "REGISTERED"],
    ["Dormant", "DORMANT"],
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-chalk">
            Referred players
          </h1>
          <p className="mt-1 text-sm text-ash">
            Everyone who signed up through your links, and what they&apos;ve earned you.
          </p>
        </div>

        <div className="flex gap-1 rounded-lg border border-edge bg-void p-1">
          {filters.map(([label, value]) => {
            const active = statusFilter === value;
            const href = value
              ? `/dashboard/referrals?status=${value}`
              : "/dashboard/referrals";
            return (
              <Link
                key={label}
                href={href}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  active ? "bg-venom text-[#04120b]" : "text-ash hover:text-chalk"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Rollup */}
      <div className="panel grid gap-px overflow-hidden bg-edge sm:grid-cols-4">
        {[
          ["Players", formatNumber(total)],
          ["Total duels", formatNumber(toNum(agg._sum.duelsPlayed))],
          [
            "Volume wagered",
            formatCents(toNum(agg._sum.wageredCents), "USD", { compact: true }),
          ],
          ["You earned", formatCents(toNum(agg._sum.commissionCents))],
        ].map(([label, value], i) => (
          <div key={label} className="bg-panel p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-ash">
              {label}
            </p>
            <p
              className={`tabular mt-1.5 text-xl font-bold ${
                i === 3 ? "text-venom" : "text-chalk"
              }`}
            >
              {value}
            </p>
          </div>
        ))}
      </div>

      {players.length === 0 ? (
        <EmptyState
          title="No players here yet"
          body="Once someone signs up through your link they'll appear here, along with every duel they play and what it earned you."
          action={
            <Link href="/dashboard/links" className="btn-venom">
              Get your referral link
            </Link>
          }
        />
      ) : (
        <div className="panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] text-sm">
              <thead>
                <tr className="border-b border-edge text-left">
                  {["Player", "Joined", "Source", "Duels", "Wagered", "You earned", "Status"].map(
                    (h, i) => (
                      <th
                        key={h}
                        className={`px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-ash ${
                          i >= 3 && i <= 5 ? "text-right" : ""
                        }`}
                      >
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-edge">
                {players.map((p) => (
                  <tr key={p.id} className="transition hover:bg-raised/50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-chalk">
                        {p.username ?? `Player ${p.platformUserId.slice(0, 8)}`}
                      </p>
                      {p.country ? (
                        <p className="text-xs text-ash">{p.country}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-ash">
                      {p.registeredAt.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-ash">
                        {p.subId ?? "direct"}
                      </span>
                    </td>
                    <td className="tabular px-4 py-3 text-right text-bone">
                      {formatNumber(p.duelsPlayed)}
                    </td>
                    <td className="tabular px-4 py-3 text-right text-bone">
                      {formatCents(p.wageredCents)}
                    </td>
                    <td className="tabular px-4 py-3 text-right font-bold text-venom">
                      {formatCents(p.commissionCents)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={p.status} kind="player" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pages > 1 ? (
            <div className="flex items-center justify-between border-t border-edge px-4 py-3">
              <p className="text-xs text-ash">
                Page {page} of {pages} · {formatNumber(total)} players
              </p>
              <div className="flex gap-2">
                {page > 1 ? (
                  <Link
                    href={`/dashboard/referrals?page=${page - 1}${statusFilter ? `&status=${statusFilter}` : ""}`}
                    className="btn-ghost px-3 py-1.5 text-xs"
                  >
                    ← Previous
                  </Link>
                ) : null}
                {page < pages ? (
                  <Link
                    href={`/dashboard/referrals?page=${page + 1}${statusFilter ? `&status=${statusFilter}` : ""}`}
                    className="btn-ghost px-3 py-1.5 text-xs"
                  >
                    Next →
                  </Link>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
