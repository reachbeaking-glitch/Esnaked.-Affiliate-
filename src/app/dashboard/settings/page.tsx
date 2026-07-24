import type { Metadata } from "next";

import { requireAffiliate } from "@/lib/auth";
import { ProfileSettingsForm, PasswordForm } from "@/components/SettingsForms";
import { CopyField } from "@/components/CopyField";
import { APP_URL, PLATFORM_FEE_BPS, netAffiliateBps } from "@/lib/config";
import { formatBps } from "@/lib/money";
import { StatusBadge } from "@/components/badges";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const affiliate = await requireAffiliate();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-chalk">Settings</h1>
        <p className="mt-1 text-sm text-ash">
          Your profile, payout details and password.
        </p>
      </div>

      {/* Account summary */}
      <div className="panel p-5 sm:p-6">
        <h2 className="text-sm font-bold uppercase tracking-wider text-chalk">Account</h2>

        <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-ash">
              Email
            </dt>
            <dd className="mt-1 truncate text-sm text-bone" title={affiliate.email}>
              {affiliate.email}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-ash">
              Status
            </dt>
            <dd className="mt-1">
              <StatusBadge status={affiliate.status} kind="affiliate" />
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-ash">
              Your rate
            </dt>
            <dd className="mt-1 text-sm font-bold text-venom">
              {formatBps(affiliate.commissionBps)} of the{" "}
              {formatBps(PLATFORM_FEE_BPS)} fee
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-ash">
              Effective
            </dt>
            <dd className="mt-1 text-sm font-bold text-chalk">
              {formatBps(netAffiliateBps(affiliate.commissionBps))} of volume
            </dd>
          </div>
        </dl>

        <div className="mt-5 grid gap-4 border-t border-edge pt-4 sm:grid-cols-2">
          <div>
            <p className="label">Affiliate code</p>
            <p className="font-mono text-xl font-extrabold tracking-widest text-venom">
              {affiliate.code}
            </p>
          </div>
          <CopyField
            label="Referral link"
            value={`${APP_URL}/r/${affiliate.code}`}
            compact
          />
        </div>

        <p className="mt-4 text-xs text-ash">
          Member since{" "}
          {affiliate.createdAt.toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
          })}
          . Your code can&apos;t be changed — it&apos;s already out in the world on
          your links.
        </p>
      </div>

      {/* Profile + payout */}
      <div className="panel p-5 sm:p-6">
        <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-chalk">
          Profile &amp; payouts
        </h2>
        <ProfileSettingsForm
          defaults={{
            name: affiliate.name,
            country: affiliate.country ?? "",
            website: affiliate.website ?? "",
            promotionMethod: affiliate.promotionMethod ?? "",
            payoutMethod: affiliate.payoutMethod ?? "",
            payoutAddress: affiliate.payoutAddress ?? "",
          }}
        />
      </div>

      {/* Password */}
      <div className="panel p-5 sm:p-6">
        <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-chalk">
          Password
        </h2>
        <PasswordForm />
      </div>
    </div>
  );
}
