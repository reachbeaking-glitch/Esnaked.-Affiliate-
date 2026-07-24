"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

const RANGES = [
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "90d", label: "90 days" },
  { key: "all", label: "All time" },
];

export function RangePicker({ current }: { current: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  function pick(range: string) {
    const next = new URLSearchParams(params.toString());
    next.set("range", range);
    router.push(`${pathname}?${next.toString()}`);
  }

  return (
    <div className="flex gap-1 rounded-lg border border-edge bg-void p-1">
      {RANGES.map((r) => (
        <button
          key={r.key}
          onClick={() => pick(r.key)}
          aria-pressed={current === r.key}
          className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
            current === r.key ? "bg-venom text-[#04120b]" : "text-ash hover:text-chalk"
          }`}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
}
