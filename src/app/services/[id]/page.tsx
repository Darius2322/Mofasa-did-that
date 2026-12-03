import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, MapPin, ShieldCheck } from "lucide-react";
import ServiceCard from "@/components/ServiceCard";
import { getSupabase } from "@/lib/supabase";
import { UUID_RE, depositFor, formatDuration, formatKes, formatTime, nextDays } from "@/lib/format";
import type { ServiceItem } from "@/lib/queries";

export const metadata: Metadata = { title: "Service details" };
export const dynamic = "force-dynamic";

type Detail = {
  id: string;
  name: string;
  description: string | null;
  price_kes: number;
  duration_minutes: number;
  deposit_type: string;
  deposit_value: number;
  cancellation_policy: string | null;
  category_id: string;
  professionals: {
    display_name: string;
    slug: string;
    headline: string | null;
    avatar_url: string | null;
    locations: { name: string; city: string; address: string | null } | null;
  } | null;
  categories: { name: string; slug: string } | null;
  service_images: { image_url: string; alt_text: string | null; sort_order: number }[];
};

const SELECT =
  "id,name,description,price_kes,duration_minutes,deposit_type,deposit_value,cancellation_policy,category_id," +
  "professionals(display_name,slug,headline,avatar_url,locations(name,city,address))," +
  "categories(name,slug),service_images(image_url,alt_text,sort_order)";

export default async function ServicePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const { id } = await params;
  const { date } = await searchParams;
  if (!UUID_RE.test(id)) notFound();
  const sb = getSupabase();
  if (!sb) notFound();

  const { data } = await sb.from("services").select(SELECT).eq("id", id).maybeSingle();
  const s = data as unknown as Detail | null;
  if (!s) notFound();

  const days = nextDays(14);
  const selected = days.some((d) => d.value === date) ? (date as string) : days[0].value;

  const [{ data: slotData }, { data: relatedData }] = await Promise.all([
    sb.rpc("get_available_slots", { p_service_id: id, p_date: selected }),
    sb
      .from("services")
      .select("id,name,description,price_kes,duration_minutes,professionals(display_name,slug),categories(name,slug)")
      .eq("category_id", s.category_id)
      .neq("id", id)
      .limit(3),
  ]);
  const slots = (slotData ?? []) as unknown as { slot_start: string; slot_end: string }[];
  const related = (relatedData ?? []) as unknown as ServiceItem[];

  const images = [...s.service_images].sort((a, b) => a.sort_order - b.sort_order);
  const pro = s.professionals;
  const loc = pro?.locations ? [pro.locations.address, pro.locations.name, pro.locations.city].filter(Boolean).join(", ") : null;
  const deposit = depositFor(Number(s.price_kes), s.deposit_type, Number(s.deposit_value));

  return (
    <div className="mx-auto max-w-6xl px-5 py-6 md:px-6 md:py-10">
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div>
          {images.length > 0 && (
            <div className="grid gap-2 md:grid-cols-3">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface md:col-span-2">
                <Image src={images[0].image_url} alt={images[0].alt_text ?? s.name} fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
              </div>
              <div className="hidden gap-2 md:grid">
                {images.slice(1, 3).map((img) => (
                  <div key={img.image_url} className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface">
                    <Image src={img.image_url} alt={img.alt_text ?? s.name} fill sizes="20vw" className="object-cover" loading="lazy" />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className={images.length > 0 ? "mt-6" : ""}>
            {s.categories && <p className="text-sm font-medium text-brand-600">{s.categories.name}</p>}
            <h1 className="mt-1 text-2xl font-semibold md:text-3xl">{s.name}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
              <span className="font-semibold text-ink">{formatKes(s.price_kes)}</span>
              <span className="inline-flex items-center gap-1"><Clock className="h-4 w-4" aria-hidden="true" />{formatDuration(s.duration_minutes)}</span>
              {deposit > 0 && <span>Deposit {formatKes(deposit)}</span>}
            </p>
          </div>

          {pro && (
            <Link href={`/professionals/${pro.slug}`} className="mt-6 flex items-center gap-3 rounded-2xl border border-line p-4 transition-colors hover:border-brand-500">
              <span className="relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-100 text-lg font-semibold text-brand-600">
                {pro.avatar_url ? <Image src={pro.avatar_url} alt="" fill sizes="48px" className="object-cover" /> : pro.display_name.charAt(0)}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{pro.display_name}</span>
                {pro.headline && <span className="block text-xs text-muted">{pro.headline}</span>}
                {loc && (
                  <span className="mt-0.5 flex items-center gap-1 text-xs text-muted">
                    <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />{loc}
                  </span>
                )}
              </span>
            </Link>
          )}

          {s.description && (
            <section className="mt-6">
              <h2 className="text-lg font-semibold">About this service</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">{s.description}</p>
            </section>
          )}

          {s.cancellation_policy && (
            <section className="mt-6 flex gap-3 rounded-2xl bg-surface p-4">
              <ShieldCheck className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold">Cancellation policy</h2>
                <p className="mt-1 text-sm text-muted">{s.cancellation_policy}</p>
              </div>
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-line p-5">
            <h2 className="text-lg font-semibold">Choose a time</h2>
            <div className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1" role="list" aria-label="Dates">
              {days.map((d) => (
                <Link
                  key={d.value}
                  href={`?date=${d.value}`}
                  scroll={false}
                  role="listitem"
                  aria-current={d.value === selected ? "date" : undefined}
                  className={`flex w-14 shrink-0 flex-col items-center rounded-xl border py-2 text-xs transition-colors ${
                    d.value === selected ? "border-brand-500 bg-brand-500 text-white" : "border-line hover:bg-surface"
                  }`}
                >
                  <span>{d.weekday}</span>
                  <span className="text-base font-semibold">{d.day}</span>
                </Link>
              ))}
            </div>

            {slots.length > 0 ? (
              <div className="mt-4 grid grid-cols-3 gap-2">
                {slots.map((sl) => (
                  <Link
                    key={sl.slot_start}
                    href={`/book/${id}?start=${encodeURIComponent(sl.slot_start)}`}
                    className="rounded-xl border border-line py-2.5 text-center text-sm font-medium transition-colors hover:border-brand-500 hover:text-brand-600"
                  >
                    {formatTime(sl.slot_start)}
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mt-4 rounded-xl bg-surface p-4 text-sm text-muted">No times available on this day. Try another date.</p>
            )}
            <p className="mt-4 text-xs text-muted">Times are in Nairobi time. You will review everything before you pay.</p>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="text-lg font-semibold">Related services</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {related.map((r) => <ServiceCard key={r.id} s={r} />)}
          </div>
        </section>
      )}
    </div>
  );
}
