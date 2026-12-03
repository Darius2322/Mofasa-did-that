import Link from "next/link";
import { CalendarCheck, Search, UserRound, Clock } from "lucide-react";
import CategoryIcon from "@/components/CategoryIcon";
import ProCard from "@/components/ProCard";
import { getCategories, getPromotions, getTopProfessionals } from "@/lib/queries";

export const revalidate = 60;

const steps = [
  { Icon: Search, title: "Find a service", text: "Browse by category and compare prices and durations." },
  { Icon: Clock, title: "Pick a time", text: "See real availability and choose a slot that suits you." },
  { Icon: CalendarCheck, title: "Book and pay", text: "Confirm your booking and pay securely with M-Pesa." },
];

export default async function Home() {
  const [categories, pros, promos] = await Promise.all([getCategories(), getTopProfessionals(8), getPromotions()]);

  return (
    <div className="mx-auto max-w-6xl px-5 md:px-6">
      <section className="pb-8 pt-6 md:py-16">
        <h1 className="max-w-xl text-3xl font-semibold leading-tight tracking-tight md:text-5xl">
          Book trusted beauty professionals, on your schedule.
        </h1>
        <p className="mt-3 max-w-lg text-base text-muted">
          Hair, braids, makeup, nails and more. Compare professionals, see real availability and book in minutes.
        </p>
        <form action="/explore" className="mt-6 flex max-w-xl gap-2">
          <label htmlFor="home-search" className="sr-only">Search services</label>
          <input id="home-search" name="q" type="search" placeholder="Search braids, makeup, nails..." className="field" />
          <button type="submit" className="btn-primary shrink-0 px-5" aria-label="Search">
            <Search className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Search</span>
          </button>
        </form>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/explore" className="btn-primary">Book an appointment</Link>
          <a href="#services" className="btn-secondary">Explore services</a>
        </div>
      </section>

      {promos.length > 0 && (
        <section aria-label="Offers" className="pb-8">
          <div className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 md:mx-0 md:px-0">
            {promos.map((p) => {
              const body = (
                <>
                  {p.badge && (
                    <span className="inline-block rounded-full bg-page px-2.5 py-1 text-xs font-semibold text-neutral-900">{p.badge}</span>
                  )}
                  <p className="mt-3 text-xl font-semibold">{p.title}</p>
                  {p.subtitle && <p className="mt-1 text-sm text-white/80">{p.subtitle}</p>}
                </>
              );
              const cls = "min-w-[85%] snap-start rounded-2xl bg-neutral-900 p-5 text-white md:min-w-[380px]";
              return p.link ? (
                <Link key={p.id} href={p.link} className={cls}>{body}</Link>
              ) : (
                <div key={p.id} className={cls}>{body}</div>
              );
            })}
          </div>
        </section>
      )}

      <section id="services" className="scroll-mt-20 pb-10">
        <h2 className="text-xl font-semibold">Services</h2>
        <div className="-mx-5 mt-4 flex gap-4 overflow-x-auto px-5 md:mx-0 md:grid md:grid-cols-8 md:overflow-visible md:px-0">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/explore?category=${c.slug}`}
              className="flex w-20 shrink-0 flex-col items-center gap-2 text-center md:w-auto"
            >
              <span className="grid h-16 w-16 place-items-center rounded-full bg-brand-100 text-brand-600">
                <CategoryIcon name={c.icon} className="h-6 w-6" />
              </span>
              <span className="text-xs font-medium">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="pb-10">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-semibold">Top rated professionals</h2>
          <Link href="/explore" className="text-sm font-medium text-brand-600">See all</Link>
        </div>
        {pros.length > 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
            {pros.map((p) => <ProCard key={p.id} pro={p} />)}
          </div>
        ) : (
          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-surface p-5 text-sm text-muted">
            <UserRound className="h-5 w-5 shrink-0" aria-hidden="true" />
            New professionals are joining soon. Check back shortly.
          </div>
        )}
      </section>

      <section className="pb-14">
        <h2 className="text-xl font-semibold">How it works</h2>
        <ol className="mt-4 grid gap-4 md:grid-cols-3">
          {steps.map(({ Icon, title, text }, i) => (
            <li key={title} className="rounded-2xl border border-line p-5">
              <span className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-100 text-brand-600">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold text-muted">Step {i + 1}</span>
              </span>
              <p className="mt-3 text-base font-semibold">{title}</p>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
