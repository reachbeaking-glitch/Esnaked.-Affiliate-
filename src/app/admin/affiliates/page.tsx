import Link from "next/link";
import type { Metadata } from "next";

import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatCents, formatNumber, formatBps, toNum } from "@/lib/money";
import { StatusBadge } from "@/components/badges";
import {
  setAffiliateStatusAction,
  setCommissionRateAction,
} from "@/lib/actions/admin";

export const metadata: Metadata = { title: "Affiliates" };

const PAGE_SIZE = 25;

export default async function AdminAffiliatesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string; q?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;

  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const statusFilter = ["PENDING", "ACTIVE", "SUSPENDED", "REJECTED"].includes(
    sp.status ?? "",
  )
    ? sp.status
    : undefined;
  const q = sp.q?.trim();

  const where = {
    role: "AFFILIATE" as const,
    ...(statusFilter ? { status: statusFilter as never } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } },
            { code: { contains: q.toUpperCase() } },
          ],
        }
      : {}),
  };

  const [affiliates, total] = await Promise.all([
    prisma.affiliate.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        _count: { select: { clicks: true, players: true } },
        players: { select: { commissionCents: true } },
      },
    }),
    prisma.affiliate.count({ where }),
  ]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const filters = [
    ["All", undefined],
    ["Pending", "PENDING"],
    ["Active", "ACTIVE"],
    ["Suspended", "SUSPENDED"],
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-chalk">Affiliates</h1>
          <p className="mt-1 text-sm text-ash">
            Approve, suspend, and set individual commission rates.
          </p>
        </div>

        <form className="flex gap-2" action="/admin/affiliates">
          <input
            name="q"
            defaultValue={q}
            placeholder="Search name, email or code"
            className="field w-56 py-2 text-sm"
          />
          <button type="submit" className="btn-ghost px-3 py-2 text-xs">
            Search
          </button>
        </form>
      </div>

      <div className="flex flex-wrap gap-1 rounded-lg border border-edge bg-void p-1">
        {filters.map(([label, value]) => {
          const active = statusFilter === value;
          const href = value
            ? `/admin/affiliates?status=${value}`
            : "/admin/affiliates";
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

      {affiliates.length === 0 ? (
        <p className="panel px-5 py-12 text-center text-sm text-ash">
          No affiliates match this filter.
        </p>
      ) : (
        <div className="space-y-3">
          {affiliates.map((a) => {
            const earned = a.players.reduce((sum, p) => sum + toNum(p.commissionCents), 0);

            return (
              <div key={a.id} className="panel p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-bold text-chalk">{a.name}</h2>
                      <StatusBadge status={a.status} kind="affiliate" />
                      <span className="font-mono text-xs text-venom">{a.code}</span>
                    </div>
                    <p className="mt-1 text-sm text-ash">{a.email}</p>
                    <p className="mt-0.5 text-xs text-ash">
                      {a.country ?? "—"} · {a.promotionMethod ?? "no channel given"} ·{" "}
                      {a.audienceSize ?? "size unknown"}
                      {a.website ? ` · ${a.website}` : ""}
                    </p>
                  </div>

                  <dl className="flex gap-6">
                    {[
                      ["Clicks", formatNumber(a._count.clicks)],
                      ["Players", formatNumber(a._count.players)],
                      ["Earned", formatCents(earned)],
                    ].map(([k, v], i) => (
                      <div key={k} className="text-right">
                        <dt className="text-[10px] font-semibold uppercase tracking-wider text-ash">
                          {k}
                        </dt>
                        <dd
                          className={`tabular mt-0.5 text-sm font-bold ${
                            i === 2 ? "text-venom" : "text-chalk"
                          }`}
                        >
                          {v}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-edge pt-4">
                  {/* Status controls */}
                  <div className="flex flex-wrap gap-2">
                    {(["ACTIVE", "SUSPENDED", "REJECTED"] as const)
                      .filter((s) => s !== a.status)
                      .map((s) => (
                        <form key={s} action={setAffiliateStatusAction}>
                          <input type="hidden" name="id" value={a.id} />
                          <input type="hidden" name="status" value={s} />
                          <button
                            type="submit"
                            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                              s === "ACTIVE"
                                ? "border-venom/40 text-venom hover:bg-venom/10"
                                : "border-danger/40 text-danger hover:bg-danger/10"
                            }`}
                          >
                            {s === "ACTIVE"
                              ? "Activate"
                              : s === "SUSPENDED"
                                ? "Suspend"
                                : "Reject"}
                          </button>
                        </form>
                      ))}
                  </div>

                  {/* Rate control */}
                  <form
                    action={setCommissionRateAction}
                    className="ml-auto flex items-end gap-2"
                  >
                    <input type="hidden" name="id" value={a.id} />
                    <div>
                      <label
                        className="label mb-1 text-[10px]"
                        htmlFor={`rate-${a.id}`}
                      >
                        Share of platform fee (currently {formatBps(a.commissionBps)})
                      </label>
                      <input
                        id={`rate-${a.id}`}
                        name="percent"
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        defaultValue={a.commissionBps / 100}
                        className="field w-24 py-1.5 text-sm"
                      />
                    </div>
                    <button type="submit" className="btn-ghost px-3 py-1.5 text-xs">
                      Set rate
                    </button>
                  </form>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {pages > 1 ? (
        <div className="flex items-center justify-between">
          <p className="text-xs text-ash">
            Page {page} of {pages} · {formatNumber(total)} affiliates
          </p>
          <div className="flex gap-2">
            {page > 1 ? (
              <Link
                href={`/admin/affiliates?page=${page - 1}${statusFilter ? `&status=${statusFilter}` : ""}`}
                className="btn-ghost px-3 py-1.5 text-xs"
              >
                ← Previous
              </Link>
            ) : null}
            {page < pages ? (
              <Link
                href={`/admin/affiliates?page=${page + 1}${statusFilter ? `&status=${statusFilter}` : ""}`}
                className="btn-ghost px-3 py-1.5 text-xs"
              >
                Next →
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
