import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { MapPin, Star } from "lucide-react";
import ServiceCard from "@/components/ServiceCard";
import { getSupabase } from "@/lib/supabase";
import type { ServiceItem } from "@/lib/queries";
import { weekdays } from "@/lib/labels";

export const metadata: Metadata = { title: "Professional profile" };
export const dynamic = "force-dynamic";

type Pro = {
  id: string;
  display_name: string;
  headline: string | null;
  bio: string | null;
  avatar_url: string | null;
  specialties: string[];
  rating_avg: number;
  rating_count: number;
  locations: { name: string; city: string; address: string | null } | null;
  professional_portfolio: { image_url: string; caption: string | null; sort_order: number }[];
  working_hours: { weekday: number; start_time: string; end_time: string }[];
  services: Omit<ServiceItem, "professionals">[];
};

export default async function ProfessionalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const sb = getSupabase();
  if (!sb || !/^[a-z0-9-]+$/.test(slug)) notFound();

  const { data } = await sb
    .from("professionals")
    .select(
      "id,display_name,headline,bio,avatar_url,specialties,rating_avg,rating_count,locations(name,city,address)," +
        "professional_portfolio(image_url,caption,sort_order),working_hours(weekday,start_time,end_time)," +
        "services(id,name,description,price_kes,duration_minutes,categories(name,slug))",
    )
    .eq("slug", slug)
    .maybeSingle();
  const p = data as unknown as Pro | null;
  if (!p) notFound();

  const { data: reviewData } = await sb
    .from("reviews")
    .select("id,rating,comment,created_at")
    .eq("professional_id", p.id)
    .order("created_at", { ascending: false })
    .limit(5);
  const reviews = (reviewData ?? []) as unknown as { id: string; rating: number; comment: string | null; created_at: string }[];

  const loc = p.locations ? [p.locations.address, p.locations.name, p.locations.city].filter(Boolean).join(", ") : null;
  const portfolio = [...p.professional_portfolio].sort((a, b) => a.sort_order - b.sort_order);
  const hours = [...p.working_hours].sort((a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time));

  return (
    <div className="mx-auto max-w-4xl px-5 py-6 md:px-6 md:py-10">
      <div className="flex items-center gap-4">
        <span className="relative grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-100 text-2xl font-semibold text-brand-600 md:h-24 md:w-24">
          {p.avatar_url ? <Image src={p.avatar_url} alt={p.display_name} fill sizes="96px" className="object-cover" /> : p.display_name.charAt(0)}
        </span>
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold md:text-3xl">{p.display_name}</h1>
          {p.headline && <p className="text-sm text-muted">{p.headline}</p>}
          <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-muted">
            {p.rating_count > 0 && (
              <span className="inline-flex items-center gap-1 font-semibold text-ink">
                <Star className="h-4 w-4 fill-brand-500 text-brand-500" aria-hidden="true" />
                {Number(p.rating_avg).toFixed(1)} <span className="font-normal text-muted">({p.rating_count})</span>
              </span>
            )}
            {loc && <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" aria-hidden="true" />{loc}</span>}
          </p>
        </div>
      </div>

      {p.specialties.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-2">
          {p.specialties.map((sp) => (
            <li key={sp} className="rounded-full bg-brand-100 px-3 py-1 text-xs font-medium text-brand-600">{sp}</li>
          ))}
        </ul>
      )}

      {p.bio && <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-muted">{p.bio}</p>}

      <section className="mt-10">
        <h2 className="text-lg font-semibold">Services</h2>
        {p.services.length > 0 ? (
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {p.services.map((s) => (
              <ServiceCard key={s.id} s={{ ...s, professionals: { display_name: p.display_name, slug } }} />
            ))}
          </div>
        ) : (
          <p className="mt-3 rounded-2xl bg-surface p-4 text-sm text-muted">No services listed yet.</p>
        )}
      </section>

      {portfolio.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-semibold">Portfolio</h2>
          {/* Natural aspect ratios, so images are never stretched or cropped */}
          <div className="mt-3 columns-2 gap-3 md:columns-3">
            {portfolio.map((img) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={img.image_url} src={img.image_url} alt={img.caption ?? `${p.display_name} portfolio`} loading="lazy" className="mb-3 w-full rounded-xl" />
            ))}
          </div>
        </section>
      )}

      {hours.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-semibold">Working hours</h2>
          <ul className="mt-3 max-w-xs space-y-1 text-sm">
            {hours.map((h) => (
              <li key={`${h.weekday}-${h.start_time}`} className="flex justify-between">
                <span className="text-muted">{weekdays[h.weekday]}</span>
                <span>{h.start_time.slice(0, 5)} - {h.end_time.slice(0, 5)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {reviews.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-semibold">Reviews</h2>
          <ul className="mt-3 space-y-3">
            {reviews.map((r) => (
              <li key={r.id} className="rounded-2xl border border-line p-4">
                <p className="flex items-center gap-1 text-sm font-semibold">
                  <Star className="h-4 w-4 fill-brand-500 text-brand-500" aria-hidden="true" />{r.rating}
                </p>
                {r.comment && <p className="mt-1 text-sm text-muted">{r.comment}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
