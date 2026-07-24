"use client";

import { useState } from "react";

/** Click-to-copy row used for referral links, codes and embed snippets. */
export function CopyField({
  value,
  label,
  mono = true,
  compact = false,
}: {
  value: string;
  label?: string;
  mono?: boolean;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Older browsers / insecure origins: fall back to a hidden textarea.
      const ta = document.createElement("textarea");
      ta.value = value;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div>
      {label ? <p className="label">{label}</p> : null}
      <div className="flex items-stretch gap-2">
        <div
          className={`min-w-0 flex-1 truncate rounded-lg border border-edge bg-void px-3 ${
            compact ? "py-2 text-xs" : "py-2.5 text-sm"
          } ${mono ? "font-mono" : ""} text-bone`}
          title={value}
        >
          {value}
        </div>
        <button
          onClick={copy}
          aria-label={copied ? "Copied" : `Copy ${label ?? "value"}`}
          className={`shrink-0 rounded-lg border px-3 text-xs font-bold transition ${
            copied
              ? "border-venom bg-venom/15 text-venom"
              : "border-edge-bright text-bone hover:border-venom hover:text-venom"
          }`}
        >
          {copied ? "COPIED" : "COPY"}
        </button>
      </div>
    </div>
  );
}
