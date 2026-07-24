import type { Metadata } from "next";

import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatCents, formatNumber } from "@/lib/money";
import { StatusBadge } from "@/components/badges";
import { setPayoutStatusAction } from "@/lib/actions/admin";

export const metadata: Metadata = { title: "Payouts" };

const METHOD_LABELS: Record<string, string> = {
  BANK_TRANSFER: "Bank transfer",
  PAYPAL: "PayPal",
  CRYPTO_USDT: "USDT (TRC-20)",
  MOBILE_MONEY: "Mobile money",
};

const NEXT_ACTIONS: Record<string, { status: string; label: string; tone: string }[]> = {
  REQUESTED: [
    { status: "APPROVED", label: "Approve", tone: "venom" },
    { status: "REJECTED", label: "Reject", tone: "danger" },
  ],
  APPROVED: [
    { status: "PROCESSING", label: "Mark processing", tone: "info" },
    { status: "REJECTED", label: "Reject", tone: "danger" },
  ],
  PROCESSING: [
    { status: "COMPLETED", label: "Mark paid", tone: "venom" },
    { status: "REJECTED", label: "Reject", tone: "danger" },
  ],
};

export default async function AdminPayoutsPage() {
  await requireAdmin();

  const [payouts, openTotal] = await Promise.all([
    prisma.payout.findMany({
      orderBy: [{ status: "asc" }, { requestedAt: "desc" }],
      take: 100,
      include: {
        affiliate: { select: { name: true, email: true, code: true } },
        _count: { select: { commissions: true } },
      },
    }),
    prisma.payout.aggregate({
      where: { status: { in: ["REQUESTED", "APPROVED", "PROCESSING"] } },
      _sum: { amountCents: true },
      _count: { _all: true },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-chalk">Payouts</h1>
        <p className="mt-1 text-sm text-ash">
          Approve requests, then mark them paid once the money has actually left.
        </p>
      </div>

      <div className="panel grid gap-px overflow-hidden bg-edge sm:grid-cols-2">
        <div className="bg-panel p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-ash">
            Open requests
          </p>
          <p className="tabular mt-1.5 text-xl font-bold text-warn">
            {formatNumber(openTotal._count._all)}
          </p>
        </div>
        <div className="bg-panel p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-ash">
            Total to disburse
          </p>
          <p className="tabular mt-1.5 text-xl font-bold text-venom">
            {formatCents(openTotal._sum.amountCents ?? 0)}
          </p>
        </div>
      </div>

      {payouts.length === 0 ? (
        <p className="panel px-5 py-12 text-center text-sm text-ash">
          No payout requests yet.
        </p>
      ) : (
        <div className="space-y-3">
          {payouts.map((p) => {
            const actions = NEXT_ACTIONS[p.status] ?? [];

            return (
              <div key={p.id} className="panel p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-bold text-chalk">{p.affiliate.name}</h2>
                      <span className="font-mono text-xs text-venom">
                        {p.affiliate.code}
                      </span>
                      <StatusBadge status={p.status} kind="payout" />
                    </div>
                    <p className="mt-1 text-sm text-ash">{p.affiliate.email}</p>
                    <p className="mt-2 text-sm text-bone">
                      <span className="text-ash">Send via</span>{" "}
                      {METHOD_LABELS[p.method] ?? p.method}{" "}
                      <span className="text-ash">to</span>{" "}
                      <span className="font-mono text-chalk">{p.address}</span>
                    </p>
                    <p className="mt-1 text-xs text-ash">
                      Requested{" "}
                      {p.requestedAt.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}{" "}
                      · covers {p._count.commissions} commission
                      {p._count.commissions === 1 ? "" : "s"}
                    </p>
                  </div>

                  <p className="tabular text-2xl font-extrabold text-venom">
                    {formatCents(p.amountCents, p.currency)}
                  </p>
                </div>

                {actions.length > 0 ? (
                  <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-edge pt-4">
                    {actions.map((a) => (
                      <form key={a.status} action={setPayoutStatusAction} className="flex items-end gap-2">
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="status" value={a.status} />
                        {a.status === "COMPLETED" ? (
                          <div>
                            <label
                              className="label mb-1 text-[10px]"
                              htmlFor={`ref-${p.id}`}
                            >
                              Transaction reference
                            </label>
                            <input
                              id={`ref-${p.id}`}
                              name="reference"
                              placeholder="TX id / bank ref"
                              className="field w-48 py-1.5 text-sm"
                            />
                          </div>
                        ) : null}
                        <button
                          type="submit"
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                            a.tone === "venom"
                              ? "border-venom/40 text-venom hover:bg-venom/10"
                              : a.tone === "danger"
                                ? "border-danger/40 text-danger hover:bg-danger/10"
                                : "border-info/40 text-info hover:bg-info/10"
                          }`}
                        >
                          {a.label}
                        </button>
                      </form>
                    ))}
                  </div>
                ) : p.reference ? (
                  <p className="mt-3 border-t border-edge pt-3 font-mono text-xs text-ash">
                    Ref: {p.reference}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
