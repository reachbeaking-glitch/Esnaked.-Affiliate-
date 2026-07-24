import type { Metadata } from "next";
import QRCode from "qrcode";

import { requireAffiliate } from "@/lib/auth";
import { getCampaignBreakdown, type Range } from "@/lib/stats";
import { prisma } from "@/lib/db";
import { APP_URL, PLATFORM_URL, ATTRIBUTION_WINDOW_DAYS } from "@/lib/config";
import { formatCents, formatNumber, formatPercent } from "@/lib/money";
import { CopyField } from "@/components/CopyField";
import { CreateLinkForm } from "@/components/CreateLinkForm";
import { archiveLinkAction } from "@/lib/actions/links";

export const metadata: Metadata = { title: "Links & campaigns" };

export default async function LinksPage() {
  const affiliate = await requireAffiliate();

  const [campaigns, links] = await Promise.all([
    getCampaignBreakdown(affiliate.id, "all" as Range),
    prisma.referralLink.findMany({
      where: { affiliateId: affiliate.id, archived: false },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const referralUrl = `${APP_URL}/r/${affiliate.code}`;

  // Rendered server-side into a data URI — no client-side QR library shipped.
  const qrDataUrl = await QRCode.toDataURL(referralUrl, {
    width: 320,
    margin: 1,
    color: { dark: "#00ff88", light: "#0a0e0c" },
  });

  const statsBySubId = new Map(campaigns.map((c) => [c.subId, c]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-chalk">
          Links &amp; campaigns
        </h1>
        <p className="mt-1 text-sm text-ash">
          Your code is permanent. Make a separate link per channel so you can see
          what actually converts.
        </p>
      </div>

      {/* Primary code + link + QR */}
      <div className="panel p-5 sm:p-6">
        <div className="grid gap-6 lg:grid-cols-[1fr_auto]">
          <div className="min-w-0 space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ash">
                Your affiliate code
              </p>
              <p className="mt-1.5 font-mono text-3xl font-extrabold tracking-[0.2em] text-venom glow-text">
                {affiliate.code}
              </p>
            </div>

            <CopyField label="Your main referral link" value={referralUrl} />

            <CopyField
              label="Direct link (if someone types the code on site)"
              value={`${PLATFORM_URL}/?ref=${affiliate.code}`}
            />

            <p className="text-xs leading-relaxed text-ash">
              Clicks are remembered for {ATTRIBUTION_WINDOW_DAYS} days. If someone
              clicks today and signs up three weeks from now, they still count as
              yours.
            </p>
          </div>

          <div className="flex flex-col items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrDataUrl}
              alt={`QR code for referral link ${referralUrl}`}
              className="h-40 w-40 rounded-xl border border-edge"
              width={160}
              height={160}
            />
            <p className="text-xs text-ash">Scan or print</p>
            <a
              href={qrDataUrl}
              download={`esnaked-${affiliate.code}-qr.png`}
              className="btn-ghost px-3 py-1.5 text-xs"
            >
              Download PNG
            </a>
          </div>
        </div>
      </div>

      {/* Create new campaign link */}
      <div className="panel p-5 sm:p-6">
        <h2 className="text-sm font-bold uppercase tracking-wider text-chalk">
          New campaign link
        </h2>
        <p className="mb-4 mt-1 text-xs text-ash">
          Each one gets its own sub-ID, tracked separately.
        </p>
        <CreateLinkForm />
      </div>

      {/* Existing links */}
      <div className="panel overflow-hidden">
        <div className="border-b border-edge px-5 py-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-chalk">
            Your links ({links.length})
          </h2>
        </div>

        <div className="divide-y divide-edge">
          {links.map((link) => {
            const url = `${APP_URL}/r/${affiliate.code}?sid=${link.subId}`;
            const stat = statsBySubId.get(link.subId);

            return (
              <div key={link.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-bold text-chalk">{link.label}</h3>
                    <p className="mt-0.5 font-mono text-xs text-ash">
                      sid={link.subId} → {link.destination}
                    </p>
                  </div>

                  <form action={archiveLinkAction}>
                    <input type="hidden" name="id" value={link.id} />
                    <button
                      type="submit"
                      className="text-xs font-semibold text-ash transition hover:text-danger"
                    >
                      Archive
                    </button>
                  </form>
                </div>

                <div className="mt-3">
                  <CopyField value={url} compact />
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-edge pt-3 sm:grid-cols-4">
                  {[
                    ["Clicks", formatNumber(stat?.clicks ?? 0)],
                    ["Signups", formatNumber(stat?.signups ?? 0)],
                    ["Conv. rate", formatPercent(stat?.conversionRate ?? 0)],
                    ["Earned", formatCents(stat?.earnedCents ?? 0)],
                  ].map(([k, v], i) => (
                    <div key={k}>
                      <dt className="text-[10px] font-semibold uppercase tracking-wider text-ash">
                        {k}
                      </dt>
                      <dd
                        className={`tabular mt-0.5 text-sm font-bold ${
                          i === 3 ? "text-venom" : "text-chalk"
                        }`}
                      >
                        {v}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
