"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Smartphone } from "lucide-react";
import { formatKes } from "@/lib/format";

export default function PayWithMpesa({
  bookingId,
  amount,
  waiting,
  defaultPhone,
}: {
  bookingId: string;
  amount: number;
  waiting: boolean;
  defaultPhone: string;
}) {
  const router = useRouter();
  const [phone, setPhone] = useState(defaultPhone);
  const [state, setState] = useState<"idle" | "sending" | "waiting">(waiting ? "waiting" : "idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (state !== "waiting") return;
    const poll = setInterval(() => router.refresh(), 4000);
    const stop = setTimeout(() => {
      clearInterval(poll);
      setState("idle");
    }, 120000);
    return () => {
      clearInterval(poll);
      clearTimeout(stop);
    };
  }, [state, router]);

  async function pay() {
    setError(null);
    setState("sending");
    try {
      const res = await fetch("/api/payments/mpesa/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId, phone }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? "Could not start the payment. Please try again.");
        setState("idle");
        return;
      }
      setState("waiting");
    } catch {
      setError("Network error. Please try again.");
      setState("idle");
    }
  }

  return (
    <div className="mt-6 rounded-2xl border border-line p-5">
      <h2 className="flex items-center gap-2 text-base font-semibold">
        <Smartphone className="h-5 w-5 text-brand-600" aria-hidden="true" />
        Pay with M-Pesa
      </h2>
      {state === "waiting" ? (
        <div className="mt-3 flex items-start gap-3 text-sm text-muted" role="status">
          <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
          Check your phone and enter your M-Pesa PIN to pay {formatKes(amount)}. This page updates automatically.
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <div>
            <label htmlFor="mpesa-phone" className="mb-1.5 block text-sm font-medium">M-Pesa phone number</label>
            <input
              id="mpesa-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="07XX XXX XXX"
              autoComplete="tel"
              className="field"
            />
          </div>
          {error && <p role="alert" className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-700">{error}</p>}
          <button type="button" onClick={pay} disabled={state === "sending"} className="btn-primary w-full">
            {state === "sending" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Pay {formatKes(amount)}
          </button>
          <p className="text-xs text-muted">You will get a prompt on your phone. We never see or store your PIN.</p>
        </div>
      )}
    </div>
  );
}
