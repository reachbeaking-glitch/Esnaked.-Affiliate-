import Link from "next/link";

import { Logo } from "@/components/Logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <div
        className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-venom/10 blur-[110px]"
        aria-hidden="true"
      />
      <header className="relative z-10 mx-auto w-full max-w-6xl px-5 py-6">
        <Link href="/" aria-label="esnaked Partners home">
          <Logo />
        </Link>
      </header>
      <main className="relative z-10 flex flex-1 items-center justify-center px-5 py-8">
        {children}
      </main>
    </div>
  );
}
