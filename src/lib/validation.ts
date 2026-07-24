import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Tell us your name").max(80),
  email: z.string().trim().toLowerCase().email("That email doesn't look right"),
  password: z
    .string()
    .min(8, "Use at least 8 characters")
    .max(200)
    .refine((v) => /[a-zA-Z]/.test(v) && /[0-9]/.test(v), {
      message: "Mix in at least one letter and one number",
    }),
  country: z.string().trim().max(60).optional().or(z.literal("")),
  promotionMethod: z.string().trim().max(120).optional().or(z.literal("")),
  audienceSize: z.string().trim().max(60).optional().or(z.literal("")),
  website: z.string().trim().max(200).optional().or(z.literal("")),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("That email doesn't look right"),
  password: z.string().min(1, "Enter your password"),
});

export const linkSchema = z.object({
  label: z.string().trim().min(1, "Give the link a name").max(60),
  destination: z
    .string()
    .trim()
    .max(200)
    .default("/")
    .refine((v) => v.startsWith("/"), { message: "Destination must start with /" }),
});

export const payoutMethodEnum = z.enum([
  "BANK_TRANSFER",
  "PAYPAL",
  "CRYPTO_USDT",
  "MOBILE_MONEY",
]);

export const settingsSchema = z.object({
  name: z.string().trim().min(2).max(80),
  country: z.string().trim().max(60).optional().or(z.literal("")),
  website: z.string().trim().max(200).optional().or(z.literal("")),
  promotionMethod: z.string().trim().max(120).optional().or(z.literal("")),
  payoutMethod: payoutMethodEnum.optional().or(z.literal("")),
  payoutAddress: z.string().trim().max(200).optional().or(z.literal("")),
});

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: z
      .string()
      .min(8, "Use at least 8 characters")
      .refine((v) => /[a-zA-Z]/.test(v) && /[0-9]/.test(v), {
        message: "Mix in at least one letter and one number",
      }),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

export const payoutRequestSchema = z.object({
  amountCents: z.number().int().positive(),
});

// --- Postbacks fired by the game platform ---------------------------------

export const registrationPostbackSchema = z.object({
  /** Referral code, if the platform captured it directly (?ref=CODE). */
  ref: z.string().trim().max(40).optional(),
  /** Visitor id from our tracking cookie, if the platform forwarded it. */
  visitorId: z.string().trim().max(64).optional(),
  platformUserId: z.string().trim().min(1).max(64),
  username: z.string().trim().max(60).optional(),
  country: z.string().trim().max(60).optional(),
  subId: z.string().trim().max(40).optional(),
  registeredAt: z.string().datetime().optional(),
});

export const duelPostbackSchema = z.object({
  platformUserId: z.string().trim().min(1).max(64),
  platformDuelId: z.string().trim().min(1).max(64),
  /** Total pot for the duel, in cents. */
  potCents: z.number().int().nonnegative().max(100_000_000),
  /** What this player staked, in cents. Defaults to half the pot (1v1). */
  playerStakeCents: z.number().int().nonnegative().max(100_000_000).optional(),
  /**
   * Optional override: the platform fee attributable to this player, in cents.
   * If omitted we derive it from PLATFORM_FEE_BPS.
   */
  rakeCents: z.number().int().nonnegative().max(100_000_000).optional(),
  won: z.boolean().optional(),
  settledAt: z.string().datetime().optional(),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

/** Flatten a ZodError into { field: message } for form rendering. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
