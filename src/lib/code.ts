import { prisma } from "@/lib/db";

// No 0/O/1/I/L — affiliates read these codes aloud on streams and podcasts.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function randomCode(len: number): string {
  let out = "";
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  for (let i = 0; i < len; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

/**
 * Build a memorable code seeded from the affiliate's name where possible
 * ("Chidi Okafor" -> "CHIDI7K2"), falling back to pure random.
 */
export async function generateAffiliateCode(name: string): Promise<string> {
  const stem = name
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 5);

  const candidates: string[] = [];
  if (stem.length >= 3) {
    for (let i = 0; i < 6; i++) candidates.push(stem + randomCode(3));
  }
  for (let i = 0; i < 6; i++) candidates.push(randomCode(8));

  for (const candidate of candidates) {
    const taken = await prisma.affiliate.findUnique({
      where: { code: candidate },
      select: { id: true },
    });
    if (!taken) return candidate;
  }

  // Astronomically unlikely, but never hand back a colliding code.
  return randomCode(12);
}

/** Slugify a campaign label into a sub-id: "TikTok bio" -> "tiktok-bio". */
export function slugifySubId(label: string): string {
  const slug = label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
  return slug || `link-${randomCode(4).toLowerCase()}`;
}
