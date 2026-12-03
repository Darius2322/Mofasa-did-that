import type { Metadata } from "next";
import Link from "next/link";
import { Search, SearchX } from "lucide-react";
import ServiceCard from "@/components/ServiceCard";
import { getCategories, getServices } from "@/lib/queries";

export const metadata: Metadata = { title: "Explore services" };
export const dynamic = "force-dynamic";

export default async function Explore({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const { category, q } = await searchParams;
  const [categories, services] = await Promise.all([getCategories(), getServices({ category, q })]);

  const chip = (active: boolean) =>
    `shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
      active ? "border-brand-500 bg-brand-500 text-white" : "border-line bg-white text-ink hover:bg-surface"
    }`;

  return (
    <div className="mx-auto max-w-6xl px-5 py-6 md:px-6 md:py-10">
      <h1 className="text-2xl font-semibold md:text-3xl">Explore services</h1>

      <form action="/explore" className="mt-4 flex max-w-xl gap-2">
        {category && <input type="hidden" name="category" value={category} />}
        <label htmlFor="explore-search" className="sr-only">Search services</label>
        <input id="explore-search" name="q" type="search" defaultValue={q ?? ""} placeholder="Search services" className="field" />
        <button type="submit" className="btn-primary shrink-0 px-5" aria-label="Search">
          <Search className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>

      <nav aria-label="Categories" className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
        <Link href={q ? `/explore?q=${encodeURIComponent(q)}` : "/explore"} className={chip(!category)}>All</Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/explore?category=${c.slug}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            className={chip(category === c.slug)}
          >
            {c.name}
          </Link>
        ))}
      </nav>

      {services.length > 0 ? (
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          {services.map((s) => <ServiceCard key={s.id} s={s} />)}
        </div>
      ) : (
        <div className="mt-10 flex flex-col items-center gap-3 rounded-2xl bg-surface px-6 py-14 text-center">
          <SearchX className="h-8 w-8 text-muted" aria-hidden="true" />
          <p className="text-base font-semibold">No services found</p>
          <p className="max-w-sm text-sm text-muted">
            Try a different search or category. New services are added regularly.
          </p>
        </div>
      )}
    </div>
  );
}
