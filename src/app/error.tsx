"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app] unhandled error", error);
  }, [error]);

  // requireAffiliate()/requireAdmin() throw these when a session is missing.
  const isAuth = error.message === "UNAUTHENTICATED" || error.message === "FORBIDDEN";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-5 text-center">
      <p className="font-mono text-5xl font-extrabold text-danger">
        {isAuth ? "401" : "500"}
      </p>
      <h1 className="mt-3 text-2xl font-extrabold text-chalk">
        {isAuth ? "You need to log in" : "Something broke"}
      </h1>
      <p className="mt-2 max-w-sm text-sm text-ash">
        {isAuth
          ? "Your session expired or you don't have access to that page."
          : "We've logged it. Try again — and if it keeps happening, email partners@esnaked.com."}
      </p>

      <div className="mt-7 flex gap-3">
        {isAuth ? (
          <Link href="/login" className="btn-venom">
            Log in
          </Link>
        ) : (
          <button onClick={reset} className="btn-venom">
            Try again
          </button>
        )}
        <Link href="/" className="btn-ghost">
          Home
        </Link>
      </div>

      {error.digest ? (
        <p className="mt-6 font-mono text-xs text-ash">ref: {error.digest}</p>
      ) : null}
    </div>
  );
}
