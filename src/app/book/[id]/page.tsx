import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { UUID_RE, depositFor, formatDateTime, formatDuration, formatKes, nairobiDate } from "@/lib/format";

export const metadata: Metadata = { title: "Review your booking" };
export const dynamic = "force-dynamic";

const errors: Record<string, string> = {
  slot: "Sorry, that time was just taken. Please choose another time.",
  details: "Please check your name and phone number.",
  deposit: "A deposit is not available for this service.",
  venue: "Pay at venue is not available right now.",
  option: "Please choose a payment option.",
  failed: "Something went wrong. Please try again.",
};

type Svc = {
  id: string;
  name: string;
  price_kes: number;
  duration_minutes: number;
  deposit_type: string;
  deposit_value: number;
  professionals: { display_name: string; locations: { name: string; city: string } | null } | null;
};

export default async function Book({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ start?: string; error?: string }>;
}) {
  const { id } = await params;
  const { start, error } = await searchParams;
  if (!UUID_RE.test(id) || !start || Number.isNaN(Date.parse(start))) notFound();
  const startIso = new Date(start).toISOString();
  const back = `/book/${id}?start=${encodeURIComponent(startIso)}`;

  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(back)}`);

  const [{ data: svcData }, { data: profile }, { data: slotData }, { data: venueSetting }] = await Promise.all([
    sb
      .from("services")
      .select("id,name,price_kes,duration_minutes,deposit_type,deposit_value,professionals(display_name,locations(name,city))")
      .eq("id", id)
      .maybeSingle(),
    sb.from("profiles").select("full_name,phone").eq("id", user.id).maybeSingle(),
    sb.rpc("get_available_slots", { p_service_id: id, p_date: nairobiDate(startIso) }),
    sb.from("system_settings").select("value").eq("key", "pay_at_venue_enabled").maybeSingle(),
  ]);
  const s = svcData as unknown as Svc | null;
  if (!s) notFound();

  const stillFree = ((slotData ?? []) as { slot_start: string }[]).some(
    (r) => new Date(r.slot_start).getTime() === new Date(startIso).getTime(),
  );
  const venueEnabled = venueSetting?.value === true;
  const price = Number(s.price_kes);
  const deposit = depositFor(price, s.deposit_type, Number(s.deposit_value));

  async function submit(formData: FormData) {
    "use server";
    const client = await createClient();
    const {
      data: { user: current },
    } = await client.auth.getUser();
    if (!current) redirect(`/login?next=${encodeURIComponent(back)}`);

    const option = String(formData.get("payment_option") ?? "");
    if (!["full", "deposit", "pay_at_venue"].includes(option)) redirect(`${back}&error=option`);

    const { data, error: rpcError } = await client.rpc("create_booking", {
      p_service_id: id,
      p_starts_at: startIso,
      p_payment_option: option,
      p_customer_name: String(formData.get("full_name") ?? "").slice(0, 100),
      p_customer_phone: String(formData.get("phone") ?? "").slice(0, 20),
      p_notes: String(formData.get("notes") ?? "").slice(0, 500) || null,
    });

    if (rpcError) {
      const m = rpcError.message;
      const code = m.includes("slot_unavailable")
        ? "slot"
        : m.includes("invalid_customer")
          ? "details"
          : m.includes("deposit_not_available")
            ? "deposit"
            : m.includes("pay_at_venue")
              ? "venue"
              : "failed";
      redirect(`${back}&error=${code}`);
    }
    redirect(`/bookings/${data}`);
  }

  const option = "flex cursor-pointer items-start gap-3 rounded-2xl border border-line p-4 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50";
  const loc = s.professionals?.locations ? `${s.professionals.locations.name}, ${s.professionals.locations.city}` : null;

  return (
    <div className="mx-auto max-w-xl px-5 py-6 md:py-10">
      <h1 className="text-2xl font-semibold">Review your booking</h1>

      <dl className="mt-5 divide-y divide-line rounded-2xl border border-line text-sm">
        {[
          ["Service", s.name],
          ["Professional", s.professionals?.display_name ?? ""],
          ["When", formatDateTime(startIso)],
          ["Duration", formatDuration(s.duration_minutes)],
          ...(loc ? [["Where", loc]] : []),
          ["Price", formatKes(price)],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 px-4 py-3">
            <dt className="text-muted">{k}</dt>
            <dd className="text-right font-medium">{v}</dd>
          </div>
        ))}
      </dl>

      {error && (
        <p role="alert" className="mt-4 flex gap-2 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {errors[error] ?? errors.failed}
        </p>
      )}

      {!stillFree ? (
        <div className="mt-6 rounded-2xl bg-surface p-5 text-center">
          <p className="text-sm font-semibold">This time is no longer available</p>
          <p className="mt-1 text-sm text-muted">Someone else may have just booked it.</p>
          <Link href={`/services/${id}`} className="btn-primary mt-4">Choose another time</Link>
        </div>
      ) : (
        <form action={submit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="full_name" className="mb-1.5 block text-sm font-medium">Full name</label>
            <input id="full_name" name="full_name" defaultValue={profile?.full_name ?? ""} autoComplete="name" className="field" required />
          </div>
          <div>
            <label htmlFor="phone" className="mb-1.5 block text-sm font-medium">Phone number</label>
            <input id="phone" name="phone" type="tel" defaultValue={profile?.phone ?? ""} autoComplete="tel" placeholder="07XX XXX XXX" className="field" required />
          </div>
          <div>
            <label htmlFor="notes" className="mb-1.5 block text-sm font-medium">Notes for the professional (optional)</label>
            <textarea id="notes" name="notes" rows={3} maxLength={500} className="field h-auto py-3" />
          </div>

          <fieldset className="space-y-2">
            <legend className="mb-1.5 text-sm font-medium">How would you like to pay?</legend>
            <label className={option}>
              <input type="radio" name="payment_option" value="full" defaultChecked className="mt-1 accent-brand-500" />
              <span><span className="block text-sm font-semibold">Pay in full</span><span className="text-xs text-muted">{formatKes(price)}</span></span>
            </label>
            {deposit > 0 && (
              <label className={option}>
                <input type="radio" name="payment_option" value="deposit" className="mt-1 accent-brand-500" />
                <span>
                  <span className="block text-sm font-semibold">Pay a deposit</span>
                  <span className="text-xs text-muted">{formatKes(deposit)} now, {formatKes(price - deposit)} at your appointment</span>
                </span>
              </label>
            )}
            {venueEnabled && (
              <label className={option}>
                <input type="radio" name="payment_option" value="pay_at_venue" className="mt-1 accent-brand-500" />
                <span><span className="block text-sm font-semibold">Pay at the venue</span><span className="text-xs text-muted">The professional confirms your booking</span></span>
              </label>
            )}
          </fieldset>

          <p className="text-xs text-muted">The final total, including any booking fee, is confirmed when your booking is created.</p>
          <button type="submit" className="btn-primary w-full">Confirm booking</button>
        </form>
      )}
    </div>
  );
}
