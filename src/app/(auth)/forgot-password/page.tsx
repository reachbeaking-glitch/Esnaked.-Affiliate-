import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Reset your password" };

/**
 * Password reset needs an email provider (Resend/Postmark/SES) wired up before
 * it can actually send anything, so this page tells the truth rather than
 * pretending a mail went out. See README — "Wiring up password reset".
 */
export default function ForgotPasswordPage() {
  return (
    <div className="w-full max-w-md">
      <div className="panel p-7 sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-chalk">
          Reset your password
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-bone">
          Self-serve password reset isn&apos;t switched on yet — it needs an email
          provider connected first.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-ash">
          In the meantime, email{" "}
          <a
            href="mailto:partners@esnaked.com"
            className="font-semibold text-venom hover:underline"
          >
            partners@esnaked.com
          </a>{" "}
          from the address on your account and we&apos;ll reset it for you.
        </p>

        <Link href="/login" className="btn-ghost mt-6 w-full">
          Back to log in
        </Link>
      </div>
    </div>
  );
}
