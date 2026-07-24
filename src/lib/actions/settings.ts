"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/db";
import { requireAffiliate, hashPassword, verifyPassword } from "@/lib/auth";
import { settingsSchema, passwordChangeSchema, fieldErrors } from "@/lib/validation";
import type { PayoutMethod } from "@prisma/client";
import type { FormState } from "@/lib/actions/auth";

export async function updateSettingsAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const affiliate = await requireAffiliate();

  const parsed = settingsSchema.safeParse({
    name: formData.get("name"),
    country: formData.get("country"),
    website: formData.get("website"),
    promotionMethod: formData.get("promotionMethod"),
    payoutMethod: formData.get("payoutMethod"),
    payoutAddress: formData.get("payoutAddress"),
  });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const d = parsed.data;

  if (d.payoutMethod && !d.payoutAddress) {
    return {
      ok: false,
      errors: { payoutAddress: "Add the account or address we should send to." },
    };
  }

  await prisma.affiliate.update({
    where: { id: affiliate.id },
    data: {
      name: d.name,
      country: d.country || null,
      website: d.website || null,
      promotionMethod: d.promotionMethod || null,
      payoutMethod: (d.payoutMethod || null) as PayoutMethod | null,
      payoutAddress: d.payoutAddress || null,
    },
  });

  revalidatePath("/dashboard/settings");
  return { ok: true, message: "Settings saved." };
}

export async function changePasswordAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const affiliate = await requireAffiliate();

  const parsed = passwordChangeSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };

  const valid = await verifyPassword(parsed.data.currentPassword, affiliate.passwordHash);
  if (!valid) {
    return { ok: false, errors: { currentPassword: "That's not your current password" } };
  }

  await prisma.affiliate.update({
    where: { id: affiliate.id },
    data: { passwordHash: await hashPassword(parsed.data.newPassword) },
  });

  return { ok: true, message: "Password updated." };
}
