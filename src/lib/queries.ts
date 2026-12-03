import { getSupabase } from "./supabase";

export type Category = { id: string; slug: string; name: string; icon: string | null };
export type Professional = {
  id: string;
  slug: string;
  display_name: string;
  headline: string | null;
  avatar_url: string | null;
  rating_avg: number;
  rating_count: number;
  locations: { name: string; city: string } | null;
};
export type ServiceItem = {
  id: string;
  name: string;
  description: string | null;
  price_kes: number;
  duration_minutes: number;
  professionals: { display_name: string; slug: string } | null;
  categories: { name: string; slug: string } | null;
};
export type Promotion = { id: string; title: string; subtitle: string | null; badge: string | null; link: string | null };

export async function getCategories(): Promise<Category[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data } = await sb.from("categories").select("id,slug,name,icon").order("sort_order");
  return (data ?? []) as unknown as Category[];
}

export async function getTopProfessionals(limit = 6): Promise<Professional[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data } = await sb
    .from("professionals")
    .select("id,slug,display_name,headline,avatar_url,rating_avg,rating_count,locations(name,city)")
    .order("rating_avg", { ascending: false })
    .limit(limit);
  return (data ?? []) as unknown as Professional[];
}

export async function getPromotions(): Promise<Promotion[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data } = await sb.from("promotions").select("id,title,subtitle,badge,link").order("sort_order");
  return (data ?? []) as unknown as Promotion[];
}

export async function getServices(opts: { category?: string; q?: string }): Promise<ServiceItem[]> {
  const sb = getSupabase();
  if (!sb) return [];
  let query = sb
    .from("services")
    .select("id,name,description,price_kes,duration_minutes,professionals(display_name,slug),categories!inner(name,slug)")
    .order("created_at", { ascending: false })
    .limit(24);
  if (opts.category) query = query.eq("categories.slug", opts.category);
  const q = opts.q?.replace(/[%,()]/g, " ").trim();
  if (q) query = query.ilike("name", `%${q}%`);
  const { data } = await query;
  return (data ?? []) as unknown as ServiceItem[];
}
