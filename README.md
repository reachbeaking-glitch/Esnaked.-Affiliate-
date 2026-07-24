# esnaked Partners

The affiliate platform for **esnaked.com** — the skill-based Snake duel arena where
players get matched head-to-head, eFootball style, and duel for a pot.

Affiliates sign up, get a permanent referral code and unlimited tracked links, and
earn a **lifetime revenue share** on every duel their referred players ever play.

---

## The economics

Spelled out once, because everything else follows from it:

| Step | Example |
| --- | --- |
| Two players duel for a pot | **$10.00** ($5 each) |
| esnaked takes a **10%** platform fee on each player's stake | **$0.50** per player |
| The affiliate keeps **20% of that fee** | **$0.10** per player |
| Effective rate on wagered volume | **2%** |

Both numbers are configurable — `PLATFORM_FEE_BPS` and `DEFAULT_COMMISSION_BPS`
in the environment, plus a per-affiliate `commissionBps` override so you can put a
star promoter on 25% or 30% without touching anyone else.

**The fee is charged against each player's own stake, not the whole pot.** If two
different affiliates referred the two duellists, each is paid on their own player.
Nobody's commission is diluted and the platform fee is never paid out twice.

Money is stored in **integer cents** throughout. Rates are stored in **basis
points** (10000 bps = 100%). No floats touch a balance.

---

## What's in here

**For affiliates**
- Sign up / log in, session-cookie auth (HS256 JWT, bcrypt password hashing)
- A permanent affiliate code, issued instantly at signup
- Unlimited named campaign links, each with its own sub-ID and its own stats
- Downloadable QR code for the referral link
- Overview dashboard: earnings, clicks, signups, duels, EPC, conversion rate, LTV
- Interactive 90-day performance chart (hand-rolled SVG, no charting dependency)
- Referred players table — duels, volume wagered, what each one earned you
- Commission ledger, one row per duel, filterable by status
- Payouts: request withdrawals, track history, four payout methods
- Creatives: five banner sizes generated on the fly with the affiliate's own code
  baked in, plus embed snippets and ready-to-post copy
- Leaderboard (anonymised to first name + last initial)
- Settings: profile, payout details, password change

**For you (admin)**
- Programme-wide overview: volume, fees generated, what's owed to affiliates
- Approve / suspend / reject affiliates, and set individual commission rates
- Process payouts through their lifecycle, recording the transaction reference
- One-click approval of matured commissions
- Ban a player and reverse everything they ever generated

**Integration surface**
- `GET /r/:code` — the referral link. Records the click, drops the attribution
  cookie, redirects to the platform.
- `POST /api/v1/postback/registration` — a player signed up.
- `POST /api/v1/postback/duel` — a duel settled; this is what pays affiliates.
- `GET /api/banner/:code/:size` — cacheable SVG banner.

---

## Getting it running

Requires Node 20+ and PostgreSQL.

```bash
npm install
cp .env.example .env        # then fill in DATABASE_URL, SESSION_SECRET, POSTBACK_SECRET
npm run db:push             # create the schema
npm run db:seed             # optional: 90 days of realistic demo data
npm run dev
```

Generate the two secrets with:

```bash
openssl rand -base64 48     # SESSION_SECRET
openssl rand -hex 32        # POSTBACK_SECRET
```

### Seeded logins

`npm run db:seed` creates a working programme with ~1,200 settled duels:

| Email | Password | Notes |
| --- | --- | --- |
| `admin@esnaked.com` | `password123` | Admin panel |
| `chidi@example.com` | `password123` | Busiest affiliate, has a completed payout |
| `amara@example.com` | `password123` | On a boosted 25% rate |
| `tunde@example.com` | `password123` | Brand new, almost no data |

Change these before anything goes near production.

---

## Wiring esnaked.com up to it

Two integration points on the game platform's side.

### 1. Capture the referral on landing

A visitor arriving from an affiliate link hits the platform as:

```
https://esnaked.com/?ref=CHIDI7K&vid=a1b2c3d4e5f6&sid=tiktok-bio
```

Persist `ref` and `vid` (a cookie or the pending-registration record is fine) and
pass them through to the registration postback.

### 2. Fire the postbacks

Both endpoints authenticate with an HMAC-SHA256 of the **raw request body**, keyed
with `POSTBACK_SECRET`:

```
X-Esnaked-Signature: sha256=<hex hmac of the raw body>
X-Esnaked-Idempotency-Key: <unique per logical event>
```

**On registration:**

```http
POST /api/v1/postback/registration
{
  "ref": "CHIDI7K",
  "visitorId": "a1b2c3d4e5f6",
  "platformUserId": "usr_88213",
  "username": "viperking42",
  "country": "Nigeria",
  "subId": "tiktok-bio"
}
```

If `ref` is missing, the visitor is matched back to their most recent click inside
the attribution window (last-click attribution, 30 days by default). If neither
resolves, the response is `{"status":"unattributed"}` — an organic signup, not an
error.

**On every settled duel:**

```http
POST /api/v1/postback/duel
{
  "platformUserId": "usr_88213",
  "platformDuelId": "duel_99120",
  "potCents": 1000,
  "playerStakeCents": 500,
  "won": true,
  "settledAt": "2026-07-24T18:20:00Z"
}
```

`playerStakeCents` defaults to half the pot for a standard 1v1. If your platform
computes the fee itself, send `rakeCents` and it will be used verbatim instead of
being derived from `PLATFORM_FEE_BPS`.

Fire this for **every** duel — the endpoint returns `{"status":"not_referred"}` for
players nobody referred, so there's no need to check first.

Signing example:

```js
const body = JSON.stringify(payload);
const sig = crypto.createHmac("sha256", process.env.POSTBACK_SECRET)
                  .update(body, "utf8").digest("hex");

await fetch("https://partners.esnaked.com/api/v1/postback/duel", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-Esnaked-Signature": `sha256=${sig}`,
    "X-Esnaked-Idempotency-Key": `duel:${userId}:${duelId}`,
  },
  body,
});
```

### Retries are safe

Every postback is idempotent twice over — once on the idempotency key, and again on
a unique `(player, duel)` constraint in the database. Retry as aggressively as you
like; an affiliate can never be paid twice for one duel.

---

## Commission lifecycle

```
duel settles → PENDING → (7-day hold) → APPROVED → payout requested → PAID
                                     ↘ REVERSED (fraud / banned player)
```

Only `APPROVED` commissions count toward a withdrawable balance, and anything
already tied to an open payout is excluded so a balance can't be spent twice.

The hold window is `COMMISSION_HOLD_DAYS`. Promote matured commissions with the
button in the admin panel, or on a schedule:

```ts
import { approveMaturedCommissions } from "@/lib/commissions";
await approveMaturedCommissions();
```

A daily cron (Vercel Cron, GitHub Actions, whatever you use) is the intended home
for that call.

---

## Layout

```
prisma/schema.prisma          Data model — affiliates, links, clicks, players,
                              duels, commissions, payouts, audit trail
prisma/seed.ts                Demo data generator

src/lib/config.ts             Programme economics in one place
src/lib/commissions.ts        Fee/commission maths, ledger writes, reversals
src/lib/stats.ts              Dashboard aggregations
src/lib/postback.ts           HMAC verification + idempotency
src/lib/banners.ts            SVG creative generator
src/lib/actions/              Server actions (auth, links, payouts, settings, admin)

src/app/r/[code]/             Click tracking + redirect
src/app/api/v1/postback/      Platform → portal integration
src/app/dashboard/            Affiliate area
src/app/admin/                Admin area
```

---

## Notes before production

- **Set real secrets.** `SESSION_SECRET` must be 32+ characters; the app refuses to
  start a session without it and the middleware fails closed.
- **Password reset is not wired up.** `/forgot-password` currently tells the user to
  email support, because sending mail needs a provider (Resend, Postmark, SES)
  connected first. The page says so plainly rather than pretending a mail was sent.
- **Signup auto-approves.** New affiliates land as `ACTIVE` so they can promote
  immediately. If you'd rather vet applications, change `status` to `PENDING` in
  `src/lib/actions/auth.ts` — the admin approval flow is already built.
- **Rate-limit the auth routes** at the edge (or with an in-app limiter) before
  launch. Login is timing-safe and doesn't leak which emails exist, but it isn't
  throttled.
- **IP addresses are hashed** before storage, never kept raw.
- Add a `Payout` → accounting export when volume justifies it; the ledger already
  records which commissions each payout covered.
