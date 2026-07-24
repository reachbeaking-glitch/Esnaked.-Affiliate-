"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/db";
import { requireAffiliate } from "@/lib/auth";
import { slugifySubId } from "@/lib/code";
import { linkSchema, fieldErrors } from "@/lib/validation";
import type { FormState } from "@/lib/actions/auth";

export async function createLinkAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const affiliate = await requireAffiliate();

  const parsed = linkSchema.safeParse({
    label: formData.get("label"),
    destination: formData.get("destination") || "/",
  });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };

  const count = await prisma.referralLink.count({
    where: { affiliateId: affiliate.id, archived: false },
  });
  if (count >= 50) {
    return { ok: false, errors: { form: "You've hit the 50-link limit." } };
  }

  // Sub-ids must be unique per affiliate; add a suffix if the slug is taken.
  const base = slugifySubId(parsed.data.label);
  let subId = base;
  for (let i = 2; i <= 20; i++) {
    const clash = await prisma.referralLink.findUnique({
      where: { affiliateId_subId: { affiliateId: affiliate.id, subId } },
      select: { id: true },
    });
    if (!clash) break;
    subId = `${base}-${i}`;
  }

  await prisma.referralLink.create({
    data: {
      affiliateId: affiliate.id,
      label: parsed.data.label,
      destination: parsed.data.destination,
      subId,
    },
  });

  revalidatePath("/dashboard/links");
  return { ok: true, message: `Created "${parsed.data.label}"` };
}

export async function archiveLinkAction(formData: FormData): Promise<void> {
  const affiliate = await requireAffiliate();
  const id = String(formData.get("id") ?? "");

  // Scope by affiliateId so nobody can archive someone else's link by id.
  await prisma.referralLink.updateMany({
    where: { id, affiliateId: affiliate.id },
    data: { archived: true },
  });

  revalidatePath("/dashboard/links");
}
