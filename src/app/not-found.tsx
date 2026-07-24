import Link from "next/link";

import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-5 text-center">
      <Logo />
      <p className="mt-10 font-mono text-6xl font-extrabold text-venom glow-text">404</p>
      <h1 className="mt-3 text-2xl font-extrabold text-chalk">
        This one got away.
      </h1>
      <p className="mt-2 max-w-sm text-sm text-ash">
        The page you're after doesn't exist — or it moved while you weren't looking.
      </p>
      <div className="mt-7 flex gap-3">
        <Link href="/dashboard" className="btn-venom">
          Go to dashboard
        </Link>
        <Link href="/" className="btn-ghost">
          Home
        </Link>
      </div>
    </div>
  );
}
