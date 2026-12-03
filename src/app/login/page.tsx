import type { Metadata } from "next";
import AuthForm from "@/components/AuthForm";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Log in" };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  return (
    <div className="mx-auto max-w-md px-5 py-10">
      <h1 className="text-2xl font-semibold">Welcome back</h1>
      <p className="mt-1 text-sm text-muted">Log in to manage your bookings.</p>
      {error === "confirm" && (
        <p role="alert" className="mt-4 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-700">
          That confirmation link is invalid or has expired. Try logging in, or register again.
        </p>
      )}
      <div className="mt-6"><AuthForm mode="login" next={safeNext(next)} /></div>
    </div>
  );
}
