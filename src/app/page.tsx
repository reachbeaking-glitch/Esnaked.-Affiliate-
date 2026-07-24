import Link from "next/link";

import { Logo, SnakeMark } from "@/components/Logo";
import { EarningsCalculator } from "@/components/EarningsCalculator";
import {
  PLATFORM_FEE_BPS,
  DEFAULT_COMMISSION_BPS,
  ATTRIBUTION_WINDOW_DAYS,
  MIN_PAYOUT_CENTS,
  netAffiliateBps,
} from "@/lib/config";
import { formatBps, formatCents } from "@/lib/money";
import { currentAffiliate } from "@/lib/auth";

export default async function LandingPage() {
  const affiliate = await currentAffiliate();

  const steps = [
    {
      n: "01",
      title: "Sign up free",
      body: "Takes about a minute. No traffic minimums, no interview, no waiting on approval.",
    },
    {
      n: "02",
      title: "Get your code & links",
      body: "You're handed a personal code the moment you join, plus unlimited tracked links so you can tell TikTok from Discord.",
    },
    {
      n: "03",
      title: "Earn on every duel",
      body: `Your players duel, esnaked takes ${formatBps(PLATFORM_FEE_BPS)}, and you keep ${formatBps(DEFAULT_COMMISSION_BPS)} of that — every duel, forever.`,
    },
  ];

  const perks = [
    ["Lifetime revenue share", "You keep earning from a player for as long as they duel. Not 30 days. Not first deposit only. Life."],
    ["Real-time tracking", "Clicks, signups and commissions land on your dashboard as they happen — no overnight batch."],
    ["Unlimited campaign links", "Separate sub-IDs per channel so you know exactly which video actually converted."],
    ["Fast payouts", `Withdraw from ${formatCents(MIN_PAYOUT_CENTS)}. Bank, PayPal, USDT or mobile money.`],
    [`${ATTRIBUTION_WINDOW_DAYS}-day cookie`, "Someone clicks today and signs up three weeks later? Still yours."],
    ["Ready-made creatives", "Banners, copy and embeds sized for every platform, in your colours, with your code baked in."],
  ];

  return (
    <div className="relative overflow-hidden">
      {/* Ambient glow */}
      <div
        className="pointer-events-none absolute -top-40 left-1/2 h-[36rem] w-[36rem] -translate-x-1/2 rounded-full bg-venom/10 blur-[120px]"
        aria-hidden="true"
      />

      {/* --- Nav --- */}
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-6">
        <Logo />
        <nav className="flex items-center gap-2 sm:gap-3">
          {affiliate ? (
            <Link href="/dashboard" className="btn-venom text-sm">
              Open dashboard
            </Link>
          ) : (
            <>
              {/* Below sm there's only room for the primary action. */}
              <Link href="/login" className="btn-ghost hidden text-sm sm:inline-flex">
                Log in
              </Link>
              <Link href="/signup" className="btn-venom text-sm">
                <span className="sm:hidden">Join</span>
                <span className="hidden sm:inline">Become a partner</span>
              </Link>
            </>
          )}
        </nav>
      </header>

      {/* --- Hero --- */}
      <section className="relative z-10 mx-auto max-w-6xl px-5 pb-16 pt-10 sm:pt-16">
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <span className="chip border-venom/40 bg-venom/10 text-venom">
              <span className="animate-pulse-glow">●</span> Partner programme open
            </span>

            {/* Each line is its own block so the break never lands mid-phrase. */}
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight text-chalk sm:text-5xl xl:text-6xl">
              <span className="block text-balance">Get paid every time</span>
              <span className="block text-balance">
                your players{" "}
                <span className="inline-block text-venom glow-text animate-slither">
                  strike.
                </span>
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-lg leading-relaxed text-bone">
              esnaked is a skill-based Snake arena — players get matched
              head-to-head, eFootball style, and duel for a pot. We take{" "}
              <span className="font-bold text-chalk">
                {formatBps(PLATFORM_FEE_BPS)}
              </span>{" "}
              of that pot as the platform fee, and{" "}
              <span className="font-bold text-venom">
                {formatBps(DEFAULT_COMMISSION_BPS)} of our fee is yours
              </span>{" "}
              — on every duel your referrals ever play.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/signup" className="btn-venom px-6 py-3 text-base">
                Start earning — it&apos;s free
              </Link>
              <Link href="/login" className="btn-ghost px-6 py-3 text-base">
                I already have an account
              </Link>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-edge pt-6">
              {[
                [formatBps(DEFAULT_COMMISSION_BPS), "of platform fee"],
                [formatBps(netAffiliateBps(DEFAULT_COMMISSION_BPS)), "of all volume"],
                ["Lifetime", "not 30 days"],
              ].map(([v, k]) => (
                <div key={k}>
                  <dt className="tabular text-2xl font-extrabold text-venom">{v}</dt>
                  <dd className="mt-0.5 text-xs text-ash">{k}</dd>
                </div>
              ))}
            </dl>
          </div>

          <EarningsCalculator
            platformFeeBps={PLATFORM_FEE_BPS}
            commissionBps={DEFAULT_COMMISSION_BPS}
          />
        </div>
      </section>

      {/* --- How it works --- */}
      <section className="relative z-10 border-y border-edge bg-pit/50 py-16">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-center text-3xl font-extrabold tracking-tight text-chalk">
            Three steps to your first commission
          </h2>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {steps.map((s) => (
              <div key={s.n} className="panel panel-hover p-6">
                <span className="tabular text-xs font-bold tracking-widest text-venom">
                  {s.n}
                </span>
                <h3 className="mt-3 text-lg font-bold text-chalk">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ash">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --- The maths --- */}
      <section className="relative z-10 mx-auto max-w-6xl px-5 py-16">
        <div className="panel overflow-hidden">
          <div className="scan-line" />
          <div className="p-6 sm:p-10">
            <h2 className="text-2xl font-extrabold tracking-tight text-chalk">
              Exactly how a commission is calculated
            </h2>
            <p className="mt-2 text-sm text-ash">
              No mystery formulas. Here&apos;s a single{" "}
              {formatCents(1000)} duel, end to end.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-4">
              {[
                ["Duel pot", formatCents(1000), "Two players, $5 each"],
                [
                  `Platform fee (${formatBps(PLATFORM_FEE_BPS)})`,
                  formatCents(100),
                  "What esnaked keeps",
                ],
                [
                  `Your cut (${formatBps(DEFAULT_COMMISSION_BPS)})`,
                  formatCents(20),
                  "Of the platform fee",
                ],
                [
                  "Effective rate",
                  formatBps(netAffiliateBps(DEFAULT_COMMISSION_BPS)),
                  "Of everything wagered",
                ],
              ].map(([label, value, hint], i) => (
                <div
                  key={label}
                  className={`rounded-xl border p-4 ${
                    i === 2
                      ? "border-venom/40 bg-venom/[0.06]"
                      : "border-edge bg-void"
                  }`}
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-ash">
                    {label}
                  </p>
                  <p
                    className={`tabular mt-1.5 text-2xl font-extrabold ${
                      i === 2 ? "text-venom" : "text-chalk"
                    }`}
                  >
                    {value}
                  </p>
                  <p className="mt-1 text-xs text-ash">{hint}</p>
                </div>
              ))}
            </div>

            <p className="mt-6 text-sm text-ash">
              Both players staked $5. We charge the fee on each player&apos;s own
              stake, so if two different partners referred the two duellists,
              each is paid on their own player — nobody&apos;s commission is
              diluted.
            </p>
          </div>
        </div>
      </section>

      {/* --- Perks --- */}
      <section className="relative z-10 mx-auto max-w-6xl px-5 pb-20">
        <h2 className="text-3xl font-extrabold tracking-tight text-chalk">
          What you get
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {perks.map(([title, body]) => (
            <div key={title} className="panel panel-hover p-5">
              <div className="flex items-center gap-2">
                <SnakeMark className="h-5 w-5" />
                <h3 className="font-bold text-chalk">{title}</h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ash">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* --- CTA --- */}
      <section className="relative z-10 mx-auto max-w-4xl px-5 pb-24 text-center">
        <div className="panel border-venom/25 bg-venom/[0.04] px-6 py-14">
          <h2 className="text-3xl font-extrabold tracking-tight text-chalk sm:text-4xl">
            Your code is waiting.
          </h2>
          <p className="mx-auto mt-3 max-w-md text-bone">
            Sign up, copy your link, drop it wherever your people are. You could
            be tracking your first click in five minutes.
          </p>
          <Link href="/signup" className="btn-venom mt-7 px-8 py-3.5 text-base">
            Become a partner
          </Link>
        </div>
      </section>

      <footer className="relative z-10 border-t border-edge py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 sm:flex-row">
          <Logo />
          <p className="text-xs text-ash">
            © {new Date().getFullYear()} esnaked. Skill-based play only — 18+.
          </p>
        </div>
      </footer>
    </div>
  );
}
