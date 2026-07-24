import type { Metadata } from "next";

import { requireAffiliate } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getBalance } from "@/lib/stats";
import { formatCents } from "@/lib/money";
import { PayoutRequestForm } from "@/components/PayoutRequestForm";
import { StatusBadge } from "@/components/badges";

export const metadata: Metadata = { title: "Payouts" };

const METHOD_LABELS: Record<string, string> = {
  BANK_TRANSFER: "Bank transfer",
  PAYPAL: "PayPal",
  CRYPTO_USDT: "USDT",
  MOBILE_MONEY: "Mobile money",
};

export default async function PayoutsPage() {
  const affiliate = await requireAffiliate();

  const [balance, payouts] = await Promise.all([
    getBalance(affiliate.id),
    prisma.payout.findMany({
      where: { affiliateId: affiliate.id },
      orderBy: { requestedAt: "desc" },
      take: 50,
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-chalk">Payouts</h1>
        <p className="mt-1 text-sm text-ash">
          Withdraw your approved commissions and track past payments.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <PayoutRequestForm
          availableCents={balance.availableCents}
          minPayoutCents={balance.minPayoutCents}
          hasPayoutMethod={Boolean(affiliate.payoutMethod && affiliate.payoutAddress)}
        />

        <div className="panel p-5 sm:p-6">
          <h2 className="text-sm font-bold uppercase tracking-wider text-chalk">
            Where your money goes
          </h2>

          {affiliate.payoutMethod ? (
            <dl className="mt-4 space-y-3">
              <div className="flex justify-between gap-4">
                <dt className="text-sm text-ash">Method</dt>
                <dd className="text-sm font-semibold text-chalk">
                  {METHOD_LABELS[affiliate.payoutMethod] ?? affiliate.payoutMethod}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-sm text-ash">Destination</dt>
                <dd className="max-w-[60%] truncate font-mono text-sm text-bone">
                  {affiliate.payoutAddress}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-sm text-ash">Currency</dt>
                <dd className="text-sm font-semibold text-chalk">
                  {affiliate.payoutCurrency}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-4 text-sm text-ash">
              No payout method set yet — add one in Settings.
            </p>
          )}

          <div className="mt-5 space-y-2 border-t border-edge pt-4">
            <div className="flex justify-between text-sm">
              <span className="text-ash">Pending clearance</span>
              <span className="tabular font-semibold text-warn">
                {formatCents(balance.pendingCents)}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-ash">In an open payout</span>
              <span className="tabular font-semibold text-info">
                {formatCents(balance.inFlightCents)}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-ash">Paid to date</span>
              <span className="tabular font-semibold text-chalk">
                {formatCents(balance.paidCents)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="panel overflow-hidden">
        <div className="border-b border-edge px-5 py-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-chalk">
            Payout history
          </h2>
        </div>

        {payouts.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-ash">
            No payouts yet. Your first one shows up here once you withdraw.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[38rem] text-sm">
              <thead>
                <tr className="border-b border-edge text-left">
                  {["Requested", "Amount", "Method", "Reference", "Status"].map((h, i) => (
                    <th
                      key={h}
                      className={`px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-ash ${
                        i === 1 ? "text-right" : ""
                      }`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-edge">
                {payouts.map((p) => (
                  <tr key={p.id} className="transition hover:bg-raised/50">
                    <td className="whitespace-nowrap px-4 py-3 text-ash">
                      {p.requestedAt.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>
                    <td className="tabular px-4 py-3 text-right font-bold text-venom">
                      {formatCents(p.amountCents, p.currency)}
                    </td>
                    <td className="px-4 py-3 text-bone">
                      {METHOD_LABELS[p.method] ?? p.method}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-ash">
                        {p.reference ?? "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={p.status} kind="payout" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
