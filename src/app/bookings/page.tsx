import type { Metadata } from "next";
import Link from "next/link";
import { CalendarX } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, formatKes } from "@/lib/format";

export const metadata: Metadata = { title: "My bookings" };
export const dynamic = "force-dynamic";

const statusLabel: Record<string, string> = {
  pending: "Pending",
  awaiting_payment: "Awaiting payment",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
  rejected: "Rejected",
  no_show: "No-show",
};
const paymentLabel: Record<string, string> = {
  unpaid: "Unpaid",
  pending: "Payment pending",
  partially_paid: "Deposit paid",
  paid: "Paid",
  failed: "Payment failed",
  refunded: "Refunded",
  partially_refunded: "Partially refunded",
};

type Row = {
  id: string;
  reference: string;
  service_name: string;
  starts_at: string;
  status: string;
  payment_status: string;
  total_kes: number;
  professionals: { display_name: string } | null;
};

function List({ title, items }: { title: string; items: Row[] }) {
  if (items.length === 0) return null;
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">{title}</h2>
      <ul className="mt-3 space-y-3">
        {items.map((b) => (
          <li key={b.id} className="relative rounded-2xl border border-line p-4 transition-colors hover:border-brand-500">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link href={`/bookings/${b.id}`} className="text-base font-semibold after:absolute after:inset-0">{b.service_name}</Link>
                <p className="text-sm text-muted">{b.professionals?.display_name}</p>
              </div>
              <span className="shrink-0 rounded-full bg-brand-100 px-2.5 py-1 text-xs font-semibold text-brand-600">
                {statusLabel[b.status] ?? b.status}
              </span>
            </div>
            <p className="mt-3 text-sm">{formatDateTime(b.starts_at)}</p>
            <p className="mt-1 text-xs text-muted">
              {b.reference} &middot; {formatKes(b.total_kes)} &middot; {paymentLabel[b.payment_status] ?? b.payment_status}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function Bookings() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("bookings")
    .select("id,reference,service_name,starts_at,status,payment_status,total_kes,professionals(display_name)")
    .order("starts_at", { ascending: false });
  const rows = (data ?? []) as unknown as Row[];

  const now = Date.now();
  const upcoming = rows
    .filter((r) => new Date(r.starts_at).getTime() >= now && !["cancelled", "rejected"].includes(r.status))
    .reverse();
  const past = rows.filter((r) => !upcoming.includes(r));

  return (
    <div className="mx-auto max-w-2xl px-5 py-8 md:py-12">
      <h1 className="text-2xl font-semibold">My bookings</h1>
      {rows.length === 0 ? (
        <div className="mt-8 flex flex-col items-center gap-3 rounded-2xl bg-surface px-6 py-14 text-center">
          <CalendarX className="h-8 w-8 text-muted" aria-hidden="true" />
          <p className="text-base font-semibold">No bookings yet</p>
          <p className="max-w-sm text-sm text-muted">When you book an appointment, it will show up here.</p>
          <Link href="/explore" className="btn-primary mt-2">Explore services</Link>
        </div>
      ) : (
        <>
          <List title="Upcoming" items={upcoming} />
          <List title="Past and cancelled" items={past} />
        </>
      )}
    </div>
  );
}
