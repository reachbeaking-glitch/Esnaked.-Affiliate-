"use server";

import { redirect } from "next/navigation";

import { prisma } from "@/lib/db";
import { hashPassword, verifyPassword, createSession, destroySession } from "@/lib/auth";
import { generateAffiliateCode, slugifySubId } from "@/lib/code";
import { signupSchema, loginSchema, fieldErrors } from "@/lib/validation";
import { DEFAULT_COMMISSION_BPS } from "@/lib/config";
import { logActivity } from "@/lib/commissions";

export type FormState = {
  ok: boolean;
  errors?: Record<string, string>;
  message?: string;
};

export async function signupAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = signupSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    country: formData.get("country"),
    promotionMethod: formData.get("promotionMethod"),
    audienceSize: formData.get("audienceSize"),
    website: formData.get("website"),
  });

  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const data = parsed.data;

  const existing = await prisma.affiliate.findUnique({
    where: { email: data.email },
    select: { id: true },
  });
  if (existing) {
    return {
      ok: false,
      errors: { email: "An account with that email already exists" },
    };
  }

  const code = await generateAffiliateCode(data.name);

  const affiliate = await prisma.affiliate.create({
    data: {
      name: data.name,
      email: data.email,
      passwordHash: await hashPassword(data.password),
      code,
      commissionBps: DEFAULT_COMMISSION_BPS,
      country: data.country || null,
      promotionMethod: data.promotionMethod || null,
      audienceSize: data.audienceSize || null,
      website: data.website || null,
      // Auto-approve so new partners can start promoting immediately. Flip to
      // PENDING here if you'd rather vet every application by hand.
      status: "ACTIVE",
      links: {
        create: {
          label: "Default link",
          subId: slugifySubId("default"),
          destination: "/",
        },
      },
    },
  });

  await logActivity(
    affiliate.id,
    "signup",
    `Welcome aboard — your code is ${code}`,
    { code },
  );

  await createSession(affiliate.id, affiliate.role);
  redirect("/dashboard?welcome=1");
}

export async function loginAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const { email, password } = parsed.data;

  const affiliate = await prisma.affiliate.findUnique({ where: { email } });

  // Same message either way — don't leak which emails have accounts.
  const invalid: FormState = {
    ok: false,
    errors: { form: "Email or password is incorrect" },
  };

  if (!affiliate) {
    // Burn roughly the same time as a real bcrypt compare so the response time
    // doesn't reveal whether the account exists.
    await hashPassword(password);
    return invalid;
  }

  if (!(await verifyPassword(password, affiliate.passwordHash))) return invalid;

  if (affiliate.status === "REJECTED") {
    return { ok: false, errors: { form: "This application was not approved." } };
  }

  await prisma.affiliate.update({
    where: { id: affiliate.id },
    data: { lastLoginAt: new Date() },
  });

  await createSession(affiliate.id, affiliate.role);
  redirect(affiliate.role === "ADMIN" ? "/admin" : "/dashboard");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/login");
}
