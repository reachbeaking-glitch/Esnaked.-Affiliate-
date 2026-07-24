/**
 * Banner creatives, generated as SVG on the fly with the affiliate's own code
 * baked in. No design tool round-trip, no asset pipeline, and every partner
 * gets art that already carries their link.
 */

export type BannerSpec = {
  key: string;
  label: string;
  width: number;
  height: number;
  note: string;
};

export const BANNER_SIZES: BannerSpec[] = [
  { key: "leaderboard", label: "Leaderboard", width: 728, height: 90, note: "Forums, blogs" },
  { key: "rectangle", label: "Medium rectangle", width: 300, height: 250, note: "Sidebars" },
  { key: "square", label: "Square", width: 600, height: 600, note: "Instagram, X" },
  { key: "story", label: "Story / Reel", width: 540, height: 960, note: "TikTok, IG stories" },
  { key: "wide", label: "Wide banner", width: 1200, height: 400, note: "YouTube, Discord" },
];

const ESC: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ESC[c]);
}

export function buildBannerSvg(spec: BannerSpec, code: string): string {
  const { width: w, height: h } = spec;
  const tall = h > w * 1.2;
  const small = h < 120;

  // Scale type off the smaller dimension so nothing overflows at any size.
  const base = Math.min(w, h);
  const headline = small ? Math.round(h * 0.3) : Math.round(base * (tall ? 0.09 : 0.13));
  const sub = Math.max(9, Math.round(headline * 0.42));
  const codeSize = Math.max(11, Math.round(headline * 0.55));

  const cx = w / 2;
  const safeCode = esc(code);

  // Grid cell size that always divides cleanly into the canvas.
  const cell = Math.max(16, Math.round(base / 12));

  const layout = small
    ? // Horizontal strip: everything on one line.
      `
    <text x="${h * 0.9}" y="${h * 0.42}" font-size="${headline}" font-weight="800" fill="#e6f2ec" font-family="system-ui,sans-serif">Duel for real money.</text>
    <text x="${h * 0.9}" y="${h * 0.75}" font-size="${sub}" font-weight="600" fill="#6b7d74" font-family="system-ui,sans-serif">Skill-based Snake · esnaked.com</text>
    <rect x="${w - 200}" y="${h * 0.22}" width="176" height="${h * 0.56}" rx="8" fill="#00ff88"/>
    <text x="${w - 112}" y="${h * 0.58}" font-size="${Math.max(11, sub)}" font-weight="800" fill="#04120b" text-anchor="middle" font-family="system-ui,sans-serif">CODE ${safeCode}</text>`
    : // Stacked centre layout.
      `
    <text x="${cx}" y="${h * (tall ? 0.34 : 0.38)}" font-size="${headline}" font-weight="800" fill="#e6f2ec" text-anchor="middle" font-family="system-ui,sans-serif">Duel for</text>
    <text x="${cx}" y="${h * (tall ? 0.34 : 0.38) + headline * 1.1}" font-size="${headline}" font-weight="800" fill="#00ff88" text-anchor="middle" font-family="system-ui,sans-serif">real money.</text>
    <text x="${cx}" y="${h * (tall ? 0.34 : 0.38) + headline * 2.1}" font-size="${sub}" font-weight="600" fill="#a8bab0" text-anchor="middle" font-family="system-ui,sans-serif">Skill-based Snake, head to head.</text>
    <rect x="${cx - w * 0.34}" y="${h * (tall ? 0.66 : 0.7)}" width="${w * 0.68}" height="${Math.round(codeSize * 2.4)}" rx="10" fill="#00ff88"/>
    <text x="${cx}" y="${h * (tall ? 0.66 : 0.7) + codeSize * 1.6}" font-size="${codeSize}" font-weight="800" fill="#04120b" text-anchor="middle" font-family="system-ui,sans-serif">USE CODE ${safeCode}</text>
    <text x="${cx}" y="${h * (tall ? 0.66 : 0.7) + codeSize * 3.6}" font-size="${Math.max(9, sub * 0.8)}" font-weight="600" fill="#6b7d74" text-anchor="middle" font-family="system-ui,sans-serif">esnaked.com</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0a0e0c"/>
      <stop offset="100%" stop-color="#050706"/>
    </linearGradient>
    <pattern id="grid" width="${cell}" height="${cell}" patternUnits="userSpaceOnUse">
      <path d="M ${cell} 0 L 0 0 0 ${cell}" fill="none" stroke="#00ff88" stroke-opacity="0.07" stroke-width="1"/>
    </pattern>
    <radialGradient id="glow" cx="50%" cy="0%" r="70%">
      <stop offset="0%" stop-color="#00ff88" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#00ff88" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  <rect width="${w}" height="${h}" fill="url(#grid)"/>
  <rect width="${w}" height="${h}" fill="url(#glow)"/>
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" fill="none" stroke="#1e2b24"/>

  <!-- snake, drawn on the grid -->
  <g>
    <rect x="${cell * 0.5}" y="${h - cell * 1.6}" width="${cell * 0.8}" height="${cell * 0.8}" rx="3" fill="#067a45"/>
    <rect x="${cell * 1.4}" y="${h - cell * 1.6}" width="${cell * 0.8}" height="${cell * 0.8}" rx="3" fill="#00c46a"/>
    <rect x="${cell * 2.3}" y="${h - cell * 1.6}" width="${cell * 0.8}" height="${cell * 0.8}" rx="3" fill="#00ff88"/>
    <circle cx="${cell * 4}" cy="${h - cell * 1.2}" r="${cell * 0.3}" fill="#b4ff3a"/>
  </g>

  ${layout}
</svg>`;
}

/** Base64 data URI so the SVG can be used as an <img src>. */
export function svgToDataUri(svg: string): string {
  const b64 = Buffer.from(svg, "utf8").toString("base64");
  return `data:image/svg+xml;base64,${b64}`;
}

/** Copy-paste HTML an affiliate can drop straight into a site. */
export function embedSnippet(
  spec: BannerSpec,
  code: string,
  referralUrl: string,
  bannerUrl: string,
): string {
  return `<a href="${referralUrl}" target="_blank" rel="noopener sponsored">
  <img src="${bannerUrl}" width="${spec.width}" height="${spec.height}" alt="esnaked — duel for real money. Use code ${code}" style="max-width:100%;height:auto;border:0" />
</a>`;
}
