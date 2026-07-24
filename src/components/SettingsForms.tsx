"use client";

import { useActionState } from "react";

import { updateSettingsAction, changePasswordAction } from "@/lib/actions/settings";
import { SubmitButton } from "@/components/ui";

const METHODS = [
  { value: "BANK_TRANSFER", label: "Bank transfer", hint: "Account number + bank name" },
  { value: "PAYPAL", label: "PayPal", hint: "Your PayPal email" },
  { value: "CRYPTO_USDT", label: "USDT (TRC-20)", hint: "Your wallet address" },
  { value: "MOBILE_MONEY", label: "Mobile money", hint: "Phone number + provider" },
];

function Notice({ state }: { state: { ok: boolean; message?: string; errors?: Record<string, string> } }) {
  if (state.errors?.form) {
    return (
      <p
        role="alert"
        className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger"
      >
        {state.errors.form}
      </p>
    );
  }
  if (state.ok && state.message) {
    return (
      <p
        role="status"
        className="rounded-lg border border-venom/40 bg-venom/10 px-3 py-2 text-sm text-venom"
      >
        {state.message}
      </p>
    );
  }
  return null;
}

export function ProfileSettingsForm({
  defaults,
}: {
  defaults: {
    name: string;
    country: string;
    website: string;
    promotionMethod: string;
    payoutMethod: string;
    payoutAddress: string;
  };
}) {
  const [state, action] = useActionState(updateSettingsAction, { ok: false });
  const errors = state.errors ?? {};

  return (
    <form action={action} className="space-y-4">
      <Notice state={state} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="name">
            Name
          </label>
          <input
            id="name"
            name="name"
            defaultValue={defaults.name}
            required
            className={`field ${errors.name ? "field-error" : ""}`}
          />
          {errors.name ? <p className="mt-1 text-xs text-danger">{errors.name}</p> : null}
        </div>

        <div>
          <label className="label" htmlFor="country">
            Country
          </label>
          <input
            id="country"
            name="country"
            defaultValue={defaults.country}
            className="field"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="promotionMethod">
            Main channel
          </label>
          <input
            id="promotionMethod"
            name="promotionMethod"
            defaultValue={defaults.promotionMethod}
            placeholder="TikTok"
            className="field"
          />
        </div>
        <div>
          <label className="label" htmlFor="website">
            Channel / website link
          </label>
          <input
            id="website"
            name="website"
            defaultValue={defaults.website}
            placeholder="tiktok.com/@yourhandle"
            className="field"
          />
        </div>
      </div>

      <div className="border-t border-edge pt-4">
        <h3 className="text-sm font-bold text-chalk">Payout details</h3>
        <p className="mb-3 mt-0.5 text-xs text-ash">
          Where we send your money. Double-check it — payments to a wrong address
          can&apos;t always be recovered.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="payoutMethod">
              Method
            </label>
            <select
              id="payoutMethod"
              name="payoutMethod"
              defaultValue={defaults.payoutMethod}
              className="field"
            >
              <option value="">Select…</option>
              {METHODS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="payoutAddress">
              Account / address
            </label>
            <input
              id="payoutAddress"
              name="payoutAddress"
              defaultValue={defaults.payoutAddress}
              placeholder="Account number, email or wallet"
              className={`field ${errors.payoutAddress ? "field-error" : ""}`}
            />
            {errors.payoutAddress ? (
              <p className="mt-1 text-xs text-danger">{errors.payoutAddress}</p>
            ) : null}
          </div>
        </div>
      </div>

      <SubmitButton className="btn-venom" pendingLabel="Saving…">
        Save changes
      </SubmitButton>
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState(changePasswordAction, { ok: false });
  const errors = state.errors ?? {};

  return (
    <form action={action} className="space-y-4">
      <Notice state={state} />

      <div>
        <label className="label" htmlFor="currentPassword">
          Current password
        </label>
        <input
          id="currentPassword"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
          className={`field ${errors.currentPassword ? "field-error" : ""}`}
        />
        {errors.currentPassword ? (
          <p className="mt-1 text-xs text-danger">{errors.currentPassword}</p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="newPassword">
            New password
          </label>
          <input
            id="newPassword"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            required
            className={`field ${errors.newPassword ? "field-error" : ""}`}
          />
          {errors.newPassword ? (
            <p className="mt-1 text-xs text-danger">{errors.newPassword}</p>
          ) : null}
        </div>

        <div>
          <label className="label" htmlFor="confirmPassword">
            Confirm new password
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            className={`field ${errors.confirmPassword ? "field-error" : ""}`}
          />
          {errors.confirmPassword ? (
            <p className="mt-1 text-xs text-danger">{errors.confirmPassword}</p>
          ) : null}
        </div>
      </div>

      <SubmitButton className="btn-ghost" pendingLabel="Updating…">
        Update password
      </SubmitButton>
    </form>
  );
}
