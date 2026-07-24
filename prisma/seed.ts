/**
 * Demo data so the dashboard has something to show before real traffic exists.
 *
 *   npm run db:seed
 *
 * Creates an admin, three affiliates, a few hundred clicks, referred players
 * and 90 days of settled duels with the commissions they generate.
 */

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const PLATFORM_FEE_BPS = Number(process.env.PLATFORM_FEE_BPS ?? 1000); // 10%
const DEFAULT_COMMISSION_BPS = Number(process.env.DEFAULT_COMMISSION_BPS ?? 2000); // 20%

const applyBps = (cents: number, bps: number) => Math.round((cents * bps) / 10_000);
const rand = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;
const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

const STAKES = [100, 200, 500, 500, 1000, 1000, 2000, 5000];
const COUNTRIES = ["Nigeria", "Ghana", "Kenya", "South Africa", "UK", "Brazil", "India"];
const HANDLES = [
  "viperking", "snakeeyes", "pixelfang", "coilzz", "mamba_x", "hisss", "greenrun",
  "tailwhip", "venom99", "slitherx", "fangz", "adderall", "python_dev", "cobrax",
  "boa_mode", "rattler", "serpentine", "asp", "krait", "taipan_", "sidewinder",
];

async function main() {
  console.log("Clearing existing data…");
  await prisma.$transaction([
    prisma.commission.deleteMany(),
    prisma.duelRecord.deleteMany(),
    prisma.payout.deleteMany(),
    prisma.referredPlayer.deleteMany(),
    prisma.click.deleteMany(),
    prisma.referralLink.deleteMany(),
    prisma.activityEvent.deleteMany(),
    prisma.postbackLog.deleteMany(),
    prisma.affiliate.deleteMany(),
  ]);

  const password = await bcrypt.hash("password123", 12);

  // --- Admin --------------------------------------------------------------
  await prisma.affiliate.create({
    data: {
      name: "Esnaked Admin",
      email: "admin@esnaked.com",
      passwordHash: password,
      code: "ADMIN01",
      role: "ADMIN",
      status: "ACTIVE",
      country: "Nigeria",
      commissionBps: DEFAULT_COMMISSION_BPS,
    },
  });

  // --- Affiliates ---------------------------------------------------------
  const specs = [
    {
      name: "Chidi Okafor",
      email: "chidi@example.com",
      code: "CHIDI7K",
      country: "Nigeria",
      promotionMethod: "TikTok",
      audienceSize: "10,000 – 100,000",
      commissionBps: DEFAULT_COMMISSION_BPS,
      players: 34,
      clicks: 620,
      payoutMethod: "BANK_TRANSFER" as const,
      payoutAddress: "GTBank 0123456789",
    },
    {
      name: "Amara Nwosu",
      email: "amara@example.com",
      code: "AMARA3X",
      country: "Ghana",
      promotionMethod: "Discord community",
      audienceSize: "1,000 – 10,000",
      commissionBps: 2500, // boosted rate
      players: 18,
      clicks: 310,
      payoutMethod: "CRYPTO_USDT" as const,
      payoutAddress: "TQn9Y2khE...8vXhP4",
    },
    {
      name: "Tunde Bello",
      email: "tunde@example.com",
      code: "TUNDE9Q",
      country: "Nigeria",
      promotionMethod: "YouTube",
      audienceSize: "Under 1,000",
      commissionBps: DEFAULT_COMMISSION_BPS,
      players: 5,
      clicks: 96,
      payoutMethod: null,
      payoutAddress: null,
    },
  ];

  const now = Date.now();
  const DAY = 24 * 60 * 60 * 1000;

  for (const spec of specs) {
    console.log(`Seeding ${spec.name}…`);

    const affiliate = await prisma.affiliate.create({
      data: {
        name: spec.name,
        email: spec.email,
        passwordHash: password,
        code: spec.code,
        status: "ACTIVE",
        country: spec.country,
        promotionMethod: spec.promotionMethod,
        audienceSize: spec.audienceSize,
        commissionBps: spec.commissionBps,
        payoutMethod: spec.payoutMethod,
        payoutAddress: spec.payoutAddress,
        createdAt: new Date(now - 95 * DAY),
      },
    });

    // Campaign links
    const linkSpecs = [
      { label: "Default link", subId: "default" },
      { label: "TikTok bio", subId: "tiktok-bio" },
      { label: "Discord pinned", subId: "discord-pinned" },
    ];
    const links: { id: string; subId: string }[] = [];
    for (const l of linkSpecs) {
      links.push(
        await prisma.referralLink.create({
          data: {
            affiliateId: affiliate.id,
            label: l.label,
            subId: l.subId,
            destination: "/",
            createdAt: new Date(now - 94 * DAY),
          },
          select: { id: true, subId: true },
        }),
      );
    }

    // Clicks spread over the last 90 days, weighted towards recent days.
    const clickRows = Array.from({ length: spec.clicks }, () => {
      const daysAgo = Math.floor(Math.pow(Math.random(), 1.6) * 90);
      return {
        affiliateId: affiliate.id,
        linkId: pick(links).id,
        visitorId: `vis_${Math.random().toString(36).slice(2, 14)}`,
        ipHash: Math.random().toString(36).slice(2, 18),
        userAgent: "Mozilla/5.0 (seed)",
        country: pick(COUNTRIES),
        device: pick(["mobile", "mobile", "mobile", "desktop", "tablet"]),
        createdAt: new Date(now - daysAgo * DAY - rand(0, DAY)),
      };
    });
    await prisma.click.createMany({ data: clickRows });

    // Referred players
    for (let i = 0; i < spec.players; i++) {
      const daysAgo = rand(1, 88);
      const registeredAt = new Date(now - daysAgo * DAY);
      const link = pick(links);

      const player = await prisma.referredPlayer.create({
        data: {
          affiliateId: affiliate.id,
          platformUserId: `usr_${affiliate.code.toLowerCase()}_${i}`,
          username: `${pick(HANDLES)}${rand(10, 99)}`,
          country: pick(COUNTRIES),
          subId: link.subId,
          registeredAt,
          status: "REGISTERED",
        },
      });

      // Most players duel; some register and never play.
      const duelCount = Math.random() < 0.22 ? 0 : rand(1, Math.min(60, daysAgo * 2));

      let duels = 0;
      let wagered = 0;
      let rakeTotal = 0;
      let commissionTotal = 0;
      let lastDuelAt: Date | null = null;

      for (let d = 0; d < duelCount; d++) {
        const settledAt = new Date(
          registeredAt.getTime() + rand(0, Math.max(1, daysAgo)) * DAY + rand(0, DAY),
        );
        if (settledAt.getTime() > now) continue;

        const stake = pick(STAKES);
        const pot = stake * 2;
        const rake = applyBps(stake, PLATFORM_FEE_BPS);
        const commission = applyBps(rake, spec.commissionBps);

        const duel = await prisma.duelRecord.create({
          data: {
            playerId: player.id,
            platformDuelId: `duel_${player.id.slice(-6)}_${d}`,
            potCents: pot,
            playerStakeCents: stake,
            rakeCents: rake,
            commissionCents: commission,
            won: Math.random() < 0.5,
            settledAt,
          },
        });

        // Older commissions have cleared; recent ones are still pending.
        const ageDays = (now - settledAt.getTime()) / DAY;
        const status = ageDays > 7 ? "APPROVED" : "PENDING";

        await prisma.commission.create({
          data: {
            affiliateId: affiliate.id,
            playerId: player.id,
            duelId: duel.id,
            amountCents: commission,
            rateBps: spec.commissionBps,
            rakeCents: rake,
            status,
            approvedAt: status === "APPROVED" ? settledAt : null,
            createdAt: settledAt,
          },
        });

        duels++;
        wagered += stake;
        rakeTotal += rake;
        commissionTotal += commission;
        if (!lastDuelAt || settledAt > lastDuelAt) lastDuelAt = settledAt;
      }

      const dormant =
        lastDuelAt && now - lastDuelAt.getTime() > 30 * DAY ? "DORMANT" : "ACTIVE";

      await prisma.referredPlayer.update({
        where: { id: player.id },
        data: {
          status: duels === 0 ? "REGISTERED" : dormant,
          duelsPlayed: duels,
          wageredCents: BigInt(wagered),
          rakeCents: BigInt(rakeTotal),
          commissionCents: BigInt(commissionTotal),
          lastDuelAt,
        },
      });
    }

    await prisma.activityEvent.createMany({
      data: [
        {
          affiliateId: affiliate.id,
          type: "signup",
          message: `Welcome aboard — your code is ${spec.code}`,
          createdAt: new Date(now - 95 * DAY),
        },
        {
          affiliateId: affiliate.id,
          type: "player.registered",
          message: "A new player signed up through your link",
          createdAt: new Date(now - 2 * DAY),
        },
      ],
    });
  }

  // A completed payout for the first affiliate, so history isn't empty.
  const chidi = await prisma.affiliate.findUnique({ where: { code: "CHIDI7K" } });
  if (chidi) {
    const oldest = await prisma.commission.findMany({
      where: { affiliateId: chidi.id, status: "APPROVED" },
      orderBy: { createdAt: "asc" },
      take: 40,
    });
    const total = oldest.reduce((s, c) => s + c.amountCents, 0);

    if (total > 0) {
      const payout = await prisma.payout.create({
        data: {
          affiliateId: chidi.id,
          amountCents: total,
          method: "BANK_TRANSFER",
          address: "GTBank 0123456789",
          status: "COMPLETED",
          reference: "TRF-2291043",
          requestedAt: new Date(now - 20 * DAY),
          processedAt: new Date(now - 17 * DAY),
        },
      });

      await prisma.commission.updateMany({
        where: { id: { in: oldest.map((c) => c.id) } },
        data: { status: "PAID", payoutId: payout.id },
      });
    }
  }

  const counts = {
    affiliates: await prisma.affiliate.count(),
    players: await prisma.referredPlayer.count(),
    duels: await prisma.duelRecord.count(),
    commissions: await prisma.commission.count(),
    clicks: await prisma.click.count(),
  };

  console.log("\nSeeded:", counts);
  console.log("\nLog in with:");
  console.log("  admin@esnaked.com / password123   (admin)");
  console.log("  chidi@example.com / password123   (affiliate, most data)");
  console.log("  amara@example.com / password123   (affiliate, boosted 25% rate)");
  console.log("  tunde@example.com / password123   (affiliate, brand new)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
