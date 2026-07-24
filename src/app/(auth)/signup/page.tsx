import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

import { SignupForm } from "@/components/SignupForm";
import { currentAffiliate } from "@/lib/auth";
import { DEFAULT_COMMISSION_BPS, PLATFORM_FEE_BPS, MIN_PAYOUT_CENTS } from "@/lib/config";
import { formatBps, formatCents } from "@/lib/money";

export const metadata: Metadata = { title: "Become a partner" };

export default async function SignupPage() {
  if (await currentAffiliate()) redirect("/dashboard");

  return (
    <div className="grid w-full max-w-4xl gap-8 lg:grid-cols-[1fr_1.15fr]">
      <aside className="hidden lg:block">
        <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-chalk">
          Turn your audience into
          <span className="text-venom glow-text"> recurring income.</span>
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-bone">
          Every duel your referred players take pays you {formatBps(DEFAULT_COMMISSION_BPS)} of
          the {formatBps(PLATFORM_FEE_BPS)} platform fee. Not once — every single
          time they play, for as long as they play.
        </p>

        <ul className="mt-7 space-y-3.5">
          {[
            "Free to join, no traffic minimums",
            "Your code is issued instantly",
            "Unlimited tracked campaign links",
            `Withdraw from ${formatCents(MIN_PAYOUT_CENTS)}`,
            "Live click and commission tracking",
          ].map((item) => (
            <li key={item} className="flex items-start gap-2.5 text-sm text-bone">
              <span className="mt-0.5 text-venom">▸</span>
              {item}
            </li>
          ))}
        </ul>
      </aside>

      <div>
        <div className="panel p-7 sm:p-8">
          <h2 className="text-2xl font-extrabold tracking-tight text-chalk">
            Create your account
          </h2>
          <p className="mt-1.5 text-sm text-ash">
            You&apos;ll get your referral code on the next screen.
          </p>

          <div className="mt-6">
            <SignupForm />
          </div>
        </div>

        <p className="mt-5 text-center text-sm text-ash">
          Already a partner?{" "}
          <Link href="/login" className="font-semibold text-venom hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
