import type { Metadata } from "next";

import { requireAffiliate } from "@/lib/auth";
import { getLeaderboard } from "@/lib/stats";
import { formatCents, formatNumber } from "@/lib/money";

export const metadata: Metadata = { title: "Leaderboard" };

export default async function LeaderboardPage() {
  const affiliate = await requireAffiliate();
  const rows = await getLeaderboard(25);

  const you = rows.find((r) => r.affiliateId === affiliate.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-chalk">Leaderboard</h1>
        <p className="mt-1 text-sm text-ash">
          Top partners by cleared earnings. Names are shortened — nobody sees your
          full details.
        </p>
      </div>

      {you ? (
        <div className="panel border-venom/35 bg-venom/[0.05] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-ash">
            Your position
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-venom">
            #{you.rank}{" "}
            <span className="text-base font-semibold text-bone">
              · {formatCents(you.earnedCents)} cleared
            </span>
          </p>
        </div>
      ) : (
        <div className="panel p-5">
          <p className="text-sm text-ash">
            You&apos;re not on the board yet — it ranks by{" "}
            <span className="text-bone">approved and paid</span> commissions, so
            your first cleared earnings will put you on it.
          </p>
        </div>
      )}

      <div className="panel overflow-hidden">
        {rows.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-ash">
            No cleared earnings across the programme yet. Be the first.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] text-sm">
              <thead>
                <tr className="border-b border-edge text-left">
                  {["#", "Partner", "Players", "Earned"].map((h, i) => (
                    <th
                      key={h}
                      className={`px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-ash ${
                        i >= 2 ? "text-right" : ""
                      }`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-edge">
                {rows.map((row) => {
                  const isYou = row.affiliateId === affiliate.id;
                  const medal =
                    row.rank === 1 ? "🥇" : row.rank === 2 ? "🥈" : row.rank === 3 ? "🥉" : null;

                  return (
                    <tr
                      key={row.affiliateId}
                      className={`transition ${
                        isYou ? "bg-venom/[0.07]" : "hover:bg-raised/50"
                      }`}
                    >
                      <td className="tabular px-4 py-3 font-bold text-ash">
                        {medal ?? row.rank}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-semibold ${isYou ? "text-venom" : "text-chalk"}`}
                        >
                          {row.display}
                          {isYou ? " (you)" : ""}
                        </span>
                        {row.country ? (
                          <span className="ml-2 text-xs text-ash">{row.country}</span>
                        ) : null}
                      </td>
                      <td className="tabular px-4 py-3 text-right text-bone">
                        {formatNumber(row.players)}
                      </td>
                      <td className="tabular px-4 py-3 text-right font-bold text-venom">
                        {formatCents(row.earnedCents)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
