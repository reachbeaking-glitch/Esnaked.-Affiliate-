import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

import { LoginForm } from "@/components/LoginForm";
import { currentAffiliate } from "@/lib/auth";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage() {
  if (await currentAffiliate()) redirect("/dashboard");

  return (
    <div className="w-full max-w-md">
      <div className="panel p-7 sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-chalk">
          Welcome back
        </h1>
        <p className="mt-1.5 text-sm text-ash">
          Log in to check your clicks, players and earnings.
        </p>

        <div className="mt-6">
          <LoginForm />
        </div>
      </div>

      <p className="mt-5 text-center text-sm text-ash">
        Not a partner yet?{" "}
        <Link href="/signup" className="font-semibold text-venom hover:underline">
          Sign up free
        </Link>
      </p>
    </div>
  );
}
