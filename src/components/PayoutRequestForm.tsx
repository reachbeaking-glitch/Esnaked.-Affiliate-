"use client";

import { useActionState } from "react";
import Link from "next/link";

import { requestPayoutAction } from "@/lib/actions/payouts";
import { SubmitButton } from "@/components/ui";
import { formatCents } from "@/lib/money";

export function PayoutRequestForm({
  availableCents,
  minPayoutCents,
  hasPayoutMethod,
}: {
  availableCents: number;
  minPayoutCents: number;
  hasPayoutMethod: boolean;
}) {
  const [state, action] = useActionState(requestPayoutAction, { ok: false });
  const eligible = availableCents >= minPayoutCents;

  if (!hasPayoutMethod) {
    return (
      <div className="panel border-warn/35 bg-warn/[0.06] p-5">
        <h2 className="font-bold text-warn">Add a payout method first</h2>
        <p className="mt-1.5 text-sm text-bone">
          We need to know where to send your money before you can withdraw.
        </p>
        <Link href="/dashboard/settings" className="btn-venom mt-4 text-sm">
          Add payout details
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="panel p-5 sm:p-6">
      <h2 className="text-sm font-bold uppercase tracking-wider text-chalk">
        Request a payout
      </h2>

      <p className="tabular mt-3 text-3xl font-extrabold text-venom glow-text">
        {formatCents(availableCents)}
      </p>
      <p className="mt-1 text-sm text-ash">
        available to withdraw · minimum {formatCents(minPayoutCents)}
      </p>

      {state.errors?.form ? (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {state.errors.form}
        </p>
      ) : null}

      {state.ok && state.message ? (
        <p
          role="status"
          className="mt-4 rounded-lg border border-venom/40 bg-venom/10 px-3 py-2 text-sm text-venom"
        >
          {state.message}
        </p>
      ) : null}

      <div className="mt-5">
        <SubmitButton
          className="btn-venom w-full py-2.5 sm:w-auto"
          pendingLabel="Requesting…"
          disabled={!eligible}
        >
          {eligible
            ? `Withdraw ${formatCents(availableCents)}`
            : `Need ${formatCents(minPayoutCents - availableCents)} more`}
        </SubmitButton>
      </div>

      <p className="mt-3 text-xs text-ash">
        Payouts are reviewed and sent within 3–5 business days. Withdrawing takes
        your whole available balance in one request.
      </p>
    </form>
  );
}
