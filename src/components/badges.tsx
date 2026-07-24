const TONES = {
  green: "text-venom bg-venom/10",
  amber: "text-warn bg-warn/10",
  red: "text-danger bg-danger/10",
  blue: "text-info bg-info/10",
  grey: "text-ash bg-ash/10",
} as const;

type Tone = keyof typeof TONES;

export function Badge({ children, tone = "grey" }: { children: string; tone?: Tone }) {
  return <span className={`chip ${TONES[tone]}`}>{children}</span>;
}

const AFFILIATE_TONES: Record<string, Tone> = {
  ACTIVE: "green",
  PENDING: "amber",
  SUSPENDED: "red",
  REJECTED: "red",
};

const COMMISSION_TONES: Record<string, Tone> = {
  PENDING: "amber",
  APPROVED: "green",
  PAID: "blue",
  REVERSED: "red",
};

const PAYOUT_TONES: Record<string, Tone> = {
  REQUESTED: "amber",
  APPROVED: "blue",
  PROCESSING: "blue",
  COMPLETED: "green",
  REJECTED: "red",
};

const PLAYER_TONES: Record<string, Tone> = {
  REGISTERED: "blue",
  ACTIVE: "green",
  DORMANT: "grey",
  BANNED: "red",
};

export function StatusBadge({
  status,
  kind,
}: {
  status: string;
  kind: "affiliate" | "commission" | "payout" | "player";
}) {
  const map =
    kind === "affiliate"
      ? AFFILIATE_TONES
      : kind === "commission"
        ? COMMISSION_TONES
        : kind === "payout"
          ? PAYOUT_TONES
          : PLAYER_TONES;

  return <Badge tone={map[status] ?? "grey"}>{status}</Badge>;
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="panel flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-edge bg-void text-2xl">
        🐍
      </div>
      <p className="text-sm font-bold text-chalk">{title}</p>
      <p className="mt-1.5 max-w-sm text-sm text-ash">{body}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
