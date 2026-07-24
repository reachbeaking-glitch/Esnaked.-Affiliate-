import type { Metadata, Viewport } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "esnaked Partners — earn from every duel",
    template: "%s · esnaked Partners",
  },
  description:
    "Refer players to esnaked, the skill-based Snake duel arena. Earn 20% of the platform fee on every duel they play — for life.",
  openGraph: {
    title: "esnaked Partners",
    description:
      "Earn 20% of the platform fee on every duel your referred players take. Lifetime revenue share.",
    type: "website",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#050706",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
