export function SnakeMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#0a0e0c" />
      <rect width="32" height="32" rx="8" stroke="#1e2b24" />
      {/* Snake body, drawn on a grid like the game board */}
      <rect x="6" y="20" width="5" height="5" rx="1.2" fill="#067a45" />
      <rect x="11" y="20" width="5" height="5" rx="1.2" fill="#00c46a" />
      <rect x="16" y="20" width="5" height="5" rx="1.2" fill="#00c46a" />
      <rect x="16" y="15" width="5" height="5" rx="1.2" fill="#00ff88" />
      <rect x="16" y="10" width="5" height="5" rx="1.2" fill="#00ff88" />
      <rect x="21" y="10" width="5" height="5" rx="1.2" fill="#00ff88" />
      {/* The pellet */}
      <circle cx="9" cy="9.5" r="2.4" fill="#b4ff3a" />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <SnakeMark className="h-8 w-8 shrink-0" />
      <span className="text-lg font-extrabold tracking-tight text-chalk">
        esnaked
        {/* The chip is the first thing to go when space is tight. */}
        <span className="ml-1.5 hidden rounded bg-venom/15 px-1.5 py-0.5 align-middle text-[10px] font-bold uppercase tracking-widest text-venom sm:inline">
          Partners
        </span>
      </span>
    </span>
  );
}
