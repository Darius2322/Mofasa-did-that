import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { UUID_RE, formatDateTime, formatKes, formatTime } from "@/lib/format";
import { paymentLabel, statusLabel } from "@/lib/labels";
import { mpesaConfigured } from "@/lib/mpesa";
import PayWithMpesa from "@/components/PayWithMpesa";

export const metadata: Metadata = { title: "Booking details" };
export const dynamic = "force-dynamic";

type B = {
  id: string;
  reference: string;
  service_name: string;
  starts_at: string;
  status: string;
  payment_status: string;
  price_kes: number;
  booking_fee_kes: number;
  deposit_kes: number;
  total_kes: number;
  amount_due_now_kes: number;
  amount_paid_kes: number;
  hold_expires_at: string | null;
  notes: string | null;
  professionals: { display_name: string } | null;
  locations: { name: string; city: string; address: string | null } | null;
};

export default async function BookingDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const sb = await createClient();
  const { data } = await sb
    .from("bookings")
    .select(
      "id,reference,service_name,starts_at,status,payment_status,price_kes,booking_fee_kes,deposit_kes,total_kes,amount_due_now_kes,amount_paid_kes,hold_expires_at,notes,professionals(display_name),locations(name,city,address)",
    )
    .eq("id", id)
    .maybeSingle();
  const b = data as unknown as B | null;
  if (!b) notFound();
  const { data: { user: me } } = await sb.auth.getUser();
  const { data: prof } = await sb.from("profiles").select("phone").eq("id", me?.id ?? "00000000-0000-0000-0000-000000000000").maybeSingle();
  const phone = prof?.phone ?? "";

  const holding = b.status === "awaiting_payment" && b.hold_expires_at && new Date(b.hold_expires_at).getTime() > Date.now();
  const loc = b.locations ? [b.locations.address, b.locations.name, b.locations.city].filter(Boolean).join(", ") : null;
  const rows: [string, string][] = [
    ["Professional", b.professionals?.display_name ?? ""],
    ["When", formatDateTime(b.starts_at)],
    ...(loc ? ([["Where", loc]] as [string, string][]) : []),
    ["Status", statusLabel[b.status] ?? b.status],
    ["Payment", paymentLabel[b.payment_status] ?? b.payment_status],
  ];

  return (
    <div className="mx-auto max-w-xl px-5 py-6 md:py-10">
      <div className="text-center">
        {holding ? (
          <Clock className="mx-auto h-10 w-10 text-brand-600" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="mx-auto h-10 w-10 text-brand-600" aria-hidden="true" />
        )}
        <h1 className="mt-3 text-2xl font-semibold">{holding ? "Time held for you" : "Booking received"}</h1>
        <p className="mt-1 text-sm text-muted">Reference</p>
        <p className="text-lg font-semibold tracking-wide">{b.reference}</p>
      </div>

      {holding && b.hold_expires_at && (
        <p className="mt-5 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-700">
          We are holding this time until {formatTime(b.hold_expires_at)}.{mpesaConfigured() ? "" : " Online payment with M-Pesa is coming soon."}
        </p>
      )}

      {holding && mpesaConfigured() && (
        <PayWithMpesa bookingId={b.id} amount={Number(b.amount_due_now_kes) - Number(b.amount_paid_kes)} waiting={b.payment_status === "pending"} defaultPhone={phone} />
      )}

      <div className="mt-6 rounded-2xl border border-line">
        <p className="px-4 pt-4 text-base font-semibold">{b.service_name}</p>
        <dl className="mt-2 divide-y divide-line text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 px-4 py-3">
              <dt className="text-muted">{k}</dt>
              <dd className="text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-4 rounded-2xl border border-line">
        <dl className="divide-y divide-line text-sm">
          <div className="flex justify-between px-4 py-3"><dt className="text-muted">Service price</dt><dd>{formatKes(b.price_kes)}</dd></div>
          {Number(b.booking_fee_kes) > 0 && (
            <div className="flex justify-between px-4 py-3"><dt className="text-muted">Booking fee</dt><dd>{formatKes(b.booking_fee_kes)}</dd></div>
          )}
          <div className="flex justify-between px-4 py-3 font-semibold"><dt>Total</dt><dd>{formatKes(b.total_kes)}</dd></div>
          {Number(b.amount_due_now_kes) > 0 && (
            <div className="flex justify-between px-4 py-3"><dt className="text-muted">Due now</dt><dd>{formatKes(b.amount_due_now_kes)}</dd></div>
          )}
          <div className="flex justify-between px-4 py-3"><dt className="text-muted">Paid so far</dt><dd>{formatKes(b.amount_paid_kes)}</dd></div>
        </dl>
      </div>

      {b.notes && <p className="mt-4 text-sm text-muted">Your notes: {b.notes}</p>}

      <div className="mt-6 flex gap-3">
        <Link href="/bookings" className="btn-secondary flex-1">All bookings</Link>
        <Link href="/explore" className="btn-primary flex-1">Book another</Link>
      </div>
    </div>
  );
}
