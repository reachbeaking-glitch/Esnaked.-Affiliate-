"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/db";
import { requireAffiliate } from "@/lib/auth";
import { getBalance } from "@/lib/stats";
import { formatCents } from "@/lib/money";
import { logActivity } from "@/lib/commissions";
import type { FormState } from "@/lib/actions/auth";

/**
 * Request a withdrawal of the full available balance.
 *
 * Tags the specific approved commissions into the payout so the ledger always
 * shows exactly which earnings a payment covered.
 */
export async function requestPayoutAction(
  _prev: FormState,
  _formData: FormData,
): Promise<FormState> {
  const affiliate = await requireAffiliate();

  if (!affiliate.payoutMethod || !affiliate.payoutAddress) {
    return {
      ok: false,
      errors: { form: "Add a payout method in Settings before withdrawing." },
    };
  }

  const balance = await getBalance(affiliate.id);

  if (!balance.canRequestPayout) {
    return {
      ok: false,
      errors: {
        form: `You need at least ${formatCents(balance.minPayoutCents)} available. You have ${formatCents(balance.availableCents)}.`,
      },
    };
  }

  const amount = balance.availableCents;

  await prisma.$transaction(async (tx) => {
    const payout = await tx.payout.create({
      data: {
        affiliateId: affiliate.id,
        amountCents: amount,
        method: affiliate.payoutMethod!,
        address: affiliate.payoutAddress!,
        currency: affiliate.payoutCurrency,
        status: "REQUESTED",
      },
    });

    await tx.commission.updateMany({
      where: { affiliateId: affiliate.id, status: "APPROVED", payoutId: null },
      data: { payoutId: payout.id },
    });
  });

  await logActivity(
    affiliate.id,
    "payout.requested",
    `Payout of ${formatCents(amount)} requested`,
    { amountCents: amount },
  );

  revalidatePath("/dashboard/payouts");
  revalidatePath("/dashboard");

  return { ok: true, message: `Payout of ${formatCents(amount)} requested.` };
}
