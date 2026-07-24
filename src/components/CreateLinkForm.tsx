"use client";

import { useActionState, useEffect, useRef } from "react";

import { createLinkAction } from "@/lib/actions/links";
import { SubmitButton } from "@/components/ui";

export function CreateLinkForm() {
  const [state, action] = useActionState(createLinkAction, { ok: false });
  const formRef = useRef<HTMLFormElement>(null);

  // Clear the inputs once a link is created so you can add several in a row.
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state.ok]);

  const errors = state.errors ?? {};

  return (
    <form ref={formRef} action={action} className="space-y-3">
      {errors.form ? (
        <p role="alert" className="text-sm text-danger">
          {errors.form}
        </p>
      ) : null}
      {state.ok && state.message ? (
        <p role="status" className="text-sm text-venom">
          {state.message}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-[1.4fr_1fr_auto]">
        <div>
          <label className="label" htmlFor="label">
            Campaign name
          </label>
          <input
            id="label"
            name="label"
            required
            placeholder="TikTok bio"
            className={`field ${errors.label ? "field-error" : ""}`}
          />
          {errors.label ? (
            <p className="mt-1 text-xs text-danger">{errors.label}</p>
          ) : null}
        </div>

        <div>
          <label className="label" htmlFor="destination">
            Landing page
          </label>
          <input
            id="destination"
            name="destination"
            defaultValue="/"
            placeholder="/"
            className={`field ${errors.destination ? "field-error" : ""}`}
          />
          {errors.destination ? (
            <p className="mt-1 text-xs text-danger">{errors.destination}</p>
          ) : (
            <p className="mt-1 text-xs text-ash">Path on esnaked.com</p>
          )}
        </div>

        <div className="flex items-end">
          <SubmitButton className="btn-venom h-[42px] w-full sm:w-auto">
            Create link
          </SubmitButton>
        </div>
      </div>
    </form>
  );
}
