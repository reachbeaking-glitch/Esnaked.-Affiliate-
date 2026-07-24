import type { Metadata } from "next";

import { requireAffiliate } from "@/lib/auth";
import { APP_URL, DEFAULT_COMMISSION_BPS, PLATFORM_FEE_BPS } from "@/lib/config";
import { BANNER_SIZES, embedSnippet } from "@/lib/banners";
import { CopyField } from "@/components/CopyField";
import { formatBps } from "@/lib/money";

export const metadata: Metadata = { title: "Creatives" };

export default async function AssetsPage() {
  const affiliate = await requireAffiliate();

  const referralUrl = `${APP_URL}/r/${affiliate.code}`;

  const copyLines = [
    `Stop scrolling. Play Snake for real money on esnaked — you get matched against a real opponent and the winner takes the pot. Use code ${affiliate.code}: ${referralUrl}`,
    `I've been playing Snake duels on esnaked all week. Pure skill, no luck, instant matchmaking. Sign up with ${affiliate.code} → ${referralUrl}`,
    `eFootball-style matchmaking, but it's Snake, and there's money on it. Come get beaten: ${referralUrl}`,
    `New addiction: head-to-head Snake duels on esnaked. Fast games, real stakes. Code ${affiliate.code} at signup — ${referralUrl}`,
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-chalk">Creatives</h1>
        <p className="mt-1 text-sm text-ash">
          Every banner already has your code on it. Download, or hotlink the URL
          so it stays fresh if we update the art.
        </p>
      </div>

      {/* Banners */}
      <div className="space-y-4">
        {BANNER_SIZES.map((spec) => {
          const bannerUrl = `${APP_URL}/api/banner/${affiliate.code}/${spec.key}`;
          const snippet = embedSnippet(spec, affiliate.code, referralUrl, bannerUrl);

          return (
            <div key={spec.key} className="panel p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-bold text-chalk">{spec.label}</h2>
                  <p className="tabular mt-0.5 text-xs text-ash">
                    {spec.width}×{spec.height} · {spec.note}
                  </p>
                </div>
                <a
                  href={bannerUrl}
                  download={`esnaked-${affiliate.code}-${spec.key}.svg`}
                  className="btn-ghost px-3 py-1.5 text-xs"
                >
                  Download SVG
                </a>
              </div>

              <div className="mt-4 grid gap-4 lg:grid-cols-[auto_1fr]">
                <div className="flex items-center justify-center overflow-hidden rounded-xl border border-edge bg-void p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={bannerUrl}
                    alt={`${spec.label} banner with code ${affiliate.code}`}
                    width={spec.width}
                    height={spec.height}
                    className="h-auto max-h-56 w-auto max-w-full"
                  />
                </div>

                <div className="min-w-0 space-y-3">
                  <CopyField label="Image URL" value={bannerUrl} compact />
                  <div>
                    <p className="label">Embed code</p>
                    <pre className="no-scrollbar max-h-32 overflow-auto rounded-lg border border-edge bg-void p-3 font-mono text-[11px] leading-relaxed text-bone">
                      {snippet}
                    </pre>
                    <div className="mt-2">
                      <CopyField value={snippet} compact mono={false} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Copy templates */}
      <div className="panel p-5 sm:p-6">
        <h2 className="text-sm font-bold uppercase tracking-wider text-chalk">
          Ready-to-post copy
        </h2>
        <p className="mb-4 mt-1 text-xs text-ash">
          Swap the wording to sound like you — these convert better when they
          don&apos;t read like an ad.
        </p>

        <div className="space-y-3">
          {copyLines.map((line, i) => (
            <div key={i} className="rounded-lg border border-edge bg-void p-3">
              <p className="text-sm leading-relaxed text-bone">{line}</p>
              <div className="mt-2">
                <CopyField value={line} compact mono={false} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Rules */}
      <div className="panel border-warn/25 p-5 sm:p-6">
        <h2 className="text-sm font-bold uppercase tracking-wider text-warn">
          Promotion rules
        </h2>
        <ul className="mt-3 space-y-2 text-sm text-bone">
          {[
            "Never promise guaranteed winnings — esnaked is skill-based, not a payout scheme.",
            "Always disclose that your link is a referral link where the platform requires it.",
            "No paid search ads on the terms “esnaked” or “esnaked.com”.",
            "No incentivised or fake signups. Self-referrals and bot traffic get commissions reversed and the account closed.",
            "Only promote to over-18s, and only where skill-based wagering is legal.",
          ].map((rule) => (
            <li key={rule} className="flex gap-2.5">
              <span className="mt-0.5 shrink-0 text-warn">▸</span>
              {rule}
            </li>
          ))}
        </ul>
        <p className="mt-4 border-t border-edge pt-3 text-xs text-ash">
          Follow these and your {formatBps(affiliate.commissionBps)} share of the{" "}
          {formatBps(PLATFORM_FEE_BPS)} platform fee is safe.{" "}
          {affiliate.commissionBps > DEFAULT_COMMISSION_BPS
            ? "You're on a boosted rate — keep it clean."
            : "Hit real volume and we'll talk about a boosted rate."}
        </p>
      </div>
    </div>
  );
}
