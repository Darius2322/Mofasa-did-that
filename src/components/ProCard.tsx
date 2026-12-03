import Image from "next/image";
import Link from "next/link";
import { MapPin, Star } from "lucide-react";
import type { Professional } from "@/lib/queries";

export default function ProCard({ pro }: { pro: Professional }) {
  const loc = pro.locations ? [pro.locations.name, pro.locations.city].filter(Boolean).join(", ") : null;
  return (
    <Link href={`/professionals/${pro.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-brand-50">
        {pro.avatar_url ? (
          <Image
            src={pro.avatar_url}
            alt={pro.display_name}
            fill
            sizes="(min-width: 768px) 25vw, 50vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <span className="absolute inset-0 grid place-items-center text-3xl font-semibold text-brand-600">
            {pro.display_name.charAt(0)}
          </span>
        )}
        {pro.rating_count > 0 && (
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-xs font-semibold">
            <Star className="h-3 w-3 fill-brand-500 text-brand-500" aria-hidden="true" />
            {Number(pro.rating_avg).toFixed(1)}
          </span>
        )}
      </div>
      <p className="mt-3 text-sm font-semibold">{pro.display_name}</p>
      {pro.headline && <p className="text-xs text-muted">{pro.headline}</p>}
      {loc && (
        <p className="mt-1 flex items-center gap-1 text-xs text-muted">
          <MapPin className="h-3 w-3" aria-hidden="true" />
          {loc}
        </p>
      )}
    </Link>
  );
}
