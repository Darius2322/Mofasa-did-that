import Link from "next/link";
import { formatDuration, formatKes } from "@/lib/format";
import type { ServiceItem } from "@/lib/queries";

export default function ServiceCard({ s }: { s: ServiceItem }) {
  return (
    <Link
      href={`/services/${s.id}`}
      className="flex items-start justify-between gap-4 rounded-2xl border border-line p-4 transition-colors hover:border-brand-500"
    >
      <div className="min-w-0">
        {s.categories && <p className="text-xs font-medium text-brand-600">{s.categories.name}</p>}
        <h3 className="mt-1 text-base font-semibold">{s.name}</h3>
        {s.description && <p className="mt-1 line-clamp-2 text-sm text-muted">{s.description}</p>}
        <p className="mt-2 text-xs text-muted">
          {s.professionals?.display_name} &middot; {formatDuration(s.duration_minutes)}
        </p>
      </div>
      <p className="shrink-0 text-sm font-semibold">{formatKes(s.price_kes)}</p>
    </Link>
  );
}
