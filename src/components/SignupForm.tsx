"use client";

import { useActionState } from "react";

import { signupAction } from "@/lib/actions/auth";
import { SubmitButton } from "@/components/ui";

const AUDIENCE_SIZES = [
  "Just getting started",
  "Under 1,000",
  "1,000 – 10,000",
  "10,000 – 100,000",
  "100,000+",
];

const CHANNELS = [
  "TikTok",
  "YouTube",
  "Instagram",
  "X / Twitter",
  "Discord community",
  "WhatsApp / Telegram group",
  "Twitch",
  "Website or blog",
  "Word of mouth",
  "Other",
];

export function SignupForm() {
  const [state, action] = useActionState(signupAction, { ok: false });
  const errors = state.errors ?? {};

  return (
    <form action={action} className="space-y-4">
      {errors.form ? (
        <p
          role="alert"
          className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {errors.form}
        </p>
      ) : null}

      <div>
        <label className="label" htmlFor="name">
          Your name
        </label>
        <input
          id="name"
          name="name"
          required
          autoComplete="name"
          placeholder="Chidi Okafor"
          className={`field ${errors.name ? "field-error" : ""}`}
        />
        {errors.name ? <p className="mt-1 text-xs text-danger">{errors.name}</p> : null}
      </div>

      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          className={`field ${errors.email ? "field-error" : ""}`}
        />
        {errors.email ? <p className="mt-1 text-xs text-danger">{errors.email}</p> : null}
      </div>

      <div>
        <label className="label" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="new-password"
          placeholder="At least 8 characters"
          className={`field ${errors.password ? "field-error" : ""}`}
        />
        {errors.password ? (
          <p className="mt-1 text-xs text-danger">{errors.password}</p>
        ) : (
          <p className="mt-1 text-xs text-ash">
            8+ characters, with at least one letter and one number.
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="country">
            Country
          </label>
          <input
            id="country"
            name="country"
            autoComplete="country-name"
            placeholder="Nigeria"
            className="field"
          />
        </div>
        <div>
          <label className="label" htmlFor="audienceSize">
            Audience size
          </label>
          <select id="audienceSize" name="audienceSize" className="field" defaultValue="">
            <option value="">Select…</option>
            {AUDIENCE_SIZES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="label" htmlFor="promotionMethod">
          Where will you promote esnaked?
        </label>
        <select
          id="promotionMethod"
          name="promotionMethod"
          className="field"
          defaultValue=""
        >
          <option value="">Select…</option>
          {CHANNELS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="label" htmlFor="website">
          Channel or website link <span className="font-normal text-ash">(optional)</span>
        </label>
        <input
          id="website"
          name="website"
          placeholder="tiktok.com/@yourhandle"
          className="field"
        />
      </div>

      <SubmitButton className="btn-venom w-full py-2.5" pendingLabel="Creating account…">
        Create my partner account
      </SubmitButton>

      <p className="text-center text-xs leading-relaxed text-ash">
        By joining you agree to the partner terms: no spam, no paid search on our
        brand name, no incentivised fake signups. Break those and commissions get
        reversed.
      </p>
    </form>
  );
}
