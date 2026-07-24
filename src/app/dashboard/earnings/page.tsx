import Link from "next/link";
import type { Metadata } from "next";

import { requireAffiliate } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getBalance } from "@/lib/stats";
import { formatCents, formatBps, formatNumber } from "@/lib/money";
import { COMMISSION_HOLD_DAYS, PLATFORM_FEE_BPS } from "@/lib/config";
import { StatusBadge, EmptyState } from "@/components/badges";

export const metadata: Metadata = { title: "Earnings" };

const PAGE_SIZE = 30;

export default async function EarningsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string }>;
}) {
  const affiliate = await requireAffiliate();
  const sp = await searchParams;

  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const statusFilter = ["PENDING", "APPROVED", "PAID", "REVERSED"].includes(
    sp.status ?? "",
  )
    ? sp.status
    : undefined;

  const where = {
    affiliateId: affiliate.id,
    ...(statusFilter ? { status: statusFilter as never } : {}),
  };

  const [commissions, total, balance] = await Promise.all([
    prisma.commission.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        player: { select: { username: true, platformUserId: true } },
        duel: { select: { platformDuelId: true, potCents: true, won: true } },
      },
    }),
    prisma.commission.count({ where }),
    getBalance(affiliate.id),
  ]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const filters = [
    ["All", undefined],
    ["Pending", "PENDING"],
    ["Approved", "APPROVED"],
    ["Paid", "PAID"],
    ["Reversed", "REVERSED"],
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-chalk">Earnings</h1>
          <p className="mt-1 text-sm text-ash">
            Every commission you&apos;ve generated, one row per duel.
          </p>
        </div>
        {balance.canRequestPayout ? (
          <Link href="/dashboard/payouts" className="btn-venom text-sm">
            Withdraw {formatCents(balance.availableCents)}
          </Link>
        ) : null}
      </div>

      <div className="panel grid gap-px overflow-hidden bg-edge sm:grid-cols-4">
        {[
          ["Available", formatCents(balance.availableCents), "text-venom"],
          ["Pending", formatCents(balance.pendingCents), "text-warn"],
          ["Paid out", formatCents(balance.paidCents), "text-chalk"],
          ["Lifetime", formatCents(balance.lifetimeCents), "text-chalk"],
        ].map(([label, value, tone]) => (
          <div key={label} className="bg-panel p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-ash">
              {label}
            </p>
            <p className={`tabular mt-1.5 text-xl font-bold ${tone}`}>{value}</p>
          </div>
        ))}
      </div>

      <p className="panel p-4 text-xs leading-relaxed text-ash">
        <span className="font-semibold text-bone">How this works:</span> every duel
        your player takes is charged a {formatBps(PLATFORM_FEE_BPS)} platform fee on
        their stake. You earn {formatBps(affiliate.commissionBps)} of that fee.
        Commissions sit <span className="text-warn">pending</span> for{" "}
        {COMMISSION_HOLD_DAYS} days — our anti-fraud window — then become{" "}
        <span className="text-venom">approved</span> and withdrawable.
      </p>

      <div className="flex flex-wrap gap-1 rounded-lg border border-edge bg-void p-1">
        {filters.map(([label, value]) => {
          const active = statusFilter === value;
          const href = value
            ? `/dashboard/earnings?status=${value}`
            : "/dashboard/earnings";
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

      {commissions.length === 0 ? (
        <EmptyState
          title="No commissions yet"
          body="As soon as one of your referred players finishes a duel, the commission lands here — usually within seconds."
          action={
            <Link href="/dashboard/links" className="btn-venom">
              Share your link
            </Link>
          }
        />
      ) : (
        <div className="panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] text-sm">
              <thead>
                <tr className="border-b border-edge text-left">
                  {["Date", "Player", "Duel", "Pot", "Platform fee", "Rate", "You earned", "Status"].map(
                    (h, i) => (
                      <th
                        key={h}
                        className={`px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-ash ${
                          i >= 3 && i <= 6 ? "text-right" : ""
                        }`}
                      >
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-edge">
                {commissions.map((c) => (
                  <tr key={c.id} className="transition hover:bg-raised/50">
                    <td className="whitespace-nowrap px-4 py-3 text-ash">
                      {c.createdAt.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-3 text-bone">
                      {c.player?.username ??
                        (c.player ? `Player ${c.player.platformUserId.slice(0, 6)}` : "—")}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-ash">
                        {c.duel?.platformDuelId.slice(0, 12) ?? "—"}
                      </span>
                    </td>
                    <td className="tabular px-4 py-3 text-right text-ash">
                      {c.duel ? formatCents(c.duel.potCents) : "—"}
                    </td>
                    <td className="tabular px-4 py-3 text-right text-ash">
                      {formatCents(c.rakeCents)}
                    </td>
                    <td className="tabular px-4 py-3 text-right text-ash">
                      {formatBps(c.rateBps)}
                    </td>
                    <td
                      className={`tabular px-4 py-3 text-right font-bold ${
                        c.status === "REVERSED" ? "text-danger line-through" : "text-venom"
                      }`}
                    >
                      {formatCents(c.amountCents)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.status} kind="commission" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pages > 1 ? (
            <div className="flex items-center justify-between border-t border-edge px-4 py-3">
              <p className="text-xs text-ash">
                Page {page} of {pages} · {formatNumber(total)} commissions
              </p>
              <div className="flex gap-2">
                {page > 1 ? (
                  <Link
                    href={`/dashboard/earnings?page=${page - 1}${statusFilter ? `&status=${statusFilter}` : ""}`}
                    className="btn-ghost px-3 py-1.5 text-xs"
                  >
                    ← Previous
                  </Link>
                ) : null}
                {page < pages ? (
                  <Link
                    href={`/dashboard/earnings?page=${page + 1}${statusFilter ? `&status=${statusFilter}` : ""}`}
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
