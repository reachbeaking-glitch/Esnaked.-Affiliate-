"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatCents } from "@/lib/money";
import {
  approveMaturedCommissions,
  logActivity,
  reverseCommissionsForPlayer,
} from "@/lib/commissions";
import type { AffiliateStatus, PayoutStatus } from "@prisma/client";

export async function setAffiliateStatusAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as AffiliateStatus;

  if (!["PENDING", "ACTIVE", "SUSPENDED", "REJECTED"].includes(status)) return;

  await prisma.affiliate.update({ where: { id }, data: { status } });
  await logActivity(id, "status.changed", `Your account is now ${status.toLowerCase()}`);

  revalidatePath("/admin/affiliates");
}

export async function setCommissionRateAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  const percent = Number(formData.get("percent"));

  // Percent here is the affiliate's share OF THE PLATFORM FEE.
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) return;

  await prisma.affiliate.update({
    where: { id },
    data: { commissionBps: Math.round(percent * 100) },
  });
  await logActivity(
    id,
    "rate.changed",
    `Your commission rate is now ${percent}% of the platform fee`,
  );

  revalidatePath("/admin/affiliates");
}

export async function setPayoutStatusAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as PayoutStatus;
  const reference = String(formData.get("reference") ?? "") || null;

  if (!["REQUESTED", "APPROVED", "PROCESSING", "COMPLETED", "REJECTED"].includes(status)) {
    return;
  }

  const payout = await prisma.payout.findUnique({ where: { id } });
  if (!payout) return;

  await prisma.$transaction(async (tx) => {
    await tx.payout.update({
      where: { id },
      data: {
        status,
        reference,
        processedAt: ["COMPLETED", "REJECTED"].includes(status) ? new Date() : null,
      },
    });

    if (status === "COMPLETED") {
      // Money has left the building — mark the covered commissions as paid.
      await tx.commission.updateMany({
        where: { payoutId: id },
        data: { status: "PAID" },
      });
    }

    if (status === "REJECTED") {
      // Release the commissions back into the available balance.
      await tx.commission.updateMany({
        where: { payoutId: id },
        data: { payoutId: null },
      });
    }
  });

  await logActivity(
    payout.affiliateId,
    "payout.updated",
    `Your ${formatCents(payout.amountCents)} payout is now ${status.toLowerCase()}`,
    { payoutId: id, status },
  );

  revalidatePath("/admin/payouts");
}

export async function approveCommissionsAction(): Promise<void> {
  await requireAdmin();
  const count = await approveMaturedCommissions();
  console.log(`[admin] approved ${count} matured commissions`);
  revalidatePath("/admin");
}

export async function banPlayerAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  const reason = String(formData.get("reason") ?? "Fraud review");

  await prisma.$transaction(async (tx) => {
    await tx.referredPlayer.update({ where: { id }, data: { status: "BANNED" } });
    await reverseCommissionsForPlayer(id, reason, tx);
  });

  revalidatePath("/admin");
}
