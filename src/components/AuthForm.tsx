"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";

export default function AuthForm({ mode, next }: { mode: "login" | "register"; next: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const isLogin = mode === "login";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim();
    const password = String(f.get("password") ?? "");
    const fullName = String(f.get("full_name") ?? "").trim();
    const phone = String(f.get("phone") ?? "").trim();

    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (!isLogin && fullName.length < 2) return setError("Please enter your full name.");

    setBusy(true);
    const supabase = createClient();

    if (isLogin) {
      const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError) {
        setError(
          authError.message.toLowerCase().includes("confirm")
            ? "Please confirm your email first. Check your inbox for the link."
            : "Incorrect email or password.",
        );
        setBusy(false);
        return;
      }
      router.push(next);
      router.refresh();
      return;
    }

    const { data, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, phone },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    if (authError) {
      setError(authError.message);
      setBusy(false);
      return;
    }
    if (data.session) {
      router.push(next);
      router.refresh();
      return;
    }
    setSent(true);
    setBusy(false);
  }

  if (sent) {
    return (
      <div className="rounded-2xl bg-surface p-6 text-center">
        <MailCheck className="mx-auto h-8 w-8 text-brand-600" aria-hidden="true" />
        <p className="mt-3 text-base font-semibold">Check your email</p>
        <p className="mt-1 text-sm text-muted">We sent a confirmation link. Open it to finish creating your account.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {!isLogin && (
        <>
          <div>
            <label htmlFor="full_name" className="mb-1.5 block text-sm font-medium">Full name</label>
            <input id="full_name" name="full_name" autoComplete="name" className="field" required />
          </div>
          <div>
            <label htmlFor="phone" className="mb-1.5 block text-sm font-medium">Phone number</label>
            <input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="07XX XXX XXX" className="field" />
          </div>
        </>
      )}
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-medium">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" className="field" required />
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-medium">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={isLogin ? "current-password" : "new-password"}
          className="field"
          required
        />
      </div>
      {error && <p role="alert" className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-700">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary w-full">
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {isLogin ? "Log in" : "Create account"}
      </button>
      <p className="text-center text-sm text-muted">
        {isLogin ? "New here? " : "Already have an account? "}
        <Link
          href={`${isLogin ? "/register" : "/login"}?next=${encodeURIComponent(next)}`}
          className="font-semibold text-brand-600"
        >
          {isLogin ? "Create an account" : "Log in"}
        </Link>
      </p>
    </form>
  );
}
