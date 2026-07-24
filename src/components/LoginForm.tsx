"use client";

import { useActionState } from "react";
import Link from "next/link";

import { loginAction } from "@/lib/actions/auth";
import { SubmitButton } from "@/components/ui";

export function LoginForm() {
  const [state, action] = useActionState(loginAction, { ok: false });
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
        <label className="label" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          className={`field ${errors.email ? "field-error" : ""}`}
        />
        {errors.email ? (
          <p className="mt-1 text-xs text-danger">{errors.email}</p>
        ) : null}
      </div>

      <div>
        <div className="flex items-baseline justify-between">
          <label className="label" htmlFor="password">
            Password
          </label>
          <Link href="/forgot-password" className="text-xs text-ash hover:text-venom">
            Forgot?
          </Link>
        </div>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
          className={`field ${errors.password ? "field-error" : ""}`}
        />
        {errors.password ? (
          <p className="mt-1 text-xs text-danger">{errors.password}</p>
        ) : null}
      </div>

      <SubmitButton className="btn-venom w-full py-2.5" pendingLabel="Signing in…">
        Log in
      </SubmitButton>
    </form>
  );
}
