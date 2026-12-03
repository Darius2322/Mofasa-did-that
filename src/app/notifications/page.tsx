import type { Metadata } from "next";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { BellOff } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/time-ago";

export const metadata: Metadata = { title: "Notifications" };
export const dynamic = "force-dynamic";

type N = { id: string; title: string; message: string; link: string | null; is_read: boolean; created_at: string };

export default async function Notifications() {
  const sb = await createClient();
  const { data } = await sb
    .from("notifications")
    .select("id,title,message,link,is_read,created_at")
    .eq("channel", "in_app")
    .order("created_at", { ascending: false })
    .limit(50);
  const items = (data ?? []) as N[];
  const hasUnread = items.some((n) => !n.is_read);

  async function markAll() {
    "use server";
    const c = await createClient();
    await c.from("notifications").update({ is_read: true, read_at: new Date().toISOString() }).eq("channel", "in_app").eq("is_read", false);
    revalidatePath("/notifications");
  }

  return (
    <div className="mx-auto max-w-2xl px-5 py-8 md:py-12">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Notifications</h1>
        {hasUnread && (
          <form action={markAll}>
            <button type="submit" className="text-sm font-medium text-brand-600">Mark all as read</button>
          </form>
        )}
      </div>

      {items.length === 0 ? (
        <div className="mt-8 flex flex-col items-center gap-3 rounded-2xl bg-surface px-6 py-14 text-center">
          <BellOff className="h-8 w-8 text-muted" aria-hidden="true" />
          <p className="text-base font-semibold">No notifications yet</p>
          <p className="max-w-sm text-sm text-muted">Updates about your bookings and payments will appear here.</p>
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-line rounded-2xl border border-line">
          {items.map((n) => {
            const body = (
              <span className="flex items-start gap-3">
                <span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${n.is_read ? "bg-transparent" : "bg-brand-500"}`} />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{n.title}</span>
                  <span className="block text-sm text-muted">{n.message}</span>
                  <span className="mt-1 block text-xs text-muted">{timeAgo(n.created_at)}</span>
                </span>
              </span>
            );
            return (
              <li key={n.id}>
                {n.link ? <Link href={n.link} className="block px-4 py-4 hover:bg-surface">{body}</Link> : <div className="px-4 py-4">{body}</div>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
