"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/browser";
import { timeAgo } from "@/lib/time-ago";

type N = { id: string; title: string; message: string; link: string | null; is_read: boolean; created_at: string };

export default function NotificationBell() {
  const [uid, setUid] = useState<string | null>(null);
  const [items, setItems] = useState<N[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    const sb = createClient();
    const [list, count] = await Promise.all([
      sb.from("notifications").select("id,title,message,link,is_read,created_at").eq("channel", "in_app").order("created_at", { ascending: false }).limit(8),
      sb.from("notifications").select("id", { count: "exact", head: true }).eq("channel", "in_app").eq("is_read", false),
    ]);
    setItems((list.data ?? []) as N[]);
    setUnread(count.count ?? 0);
  }, []);

  // Track who is logged in
  useEffect(() => {
    const sb = createClient();
    sb.auth.getUser().then(({ data }) => setUid(data.user?.id ?? null));
    const { data } = sb.auth.onAuthStateChange((_e, session) => {
      setUid(session?.user?.id ?? null);
      if (!session) {
        setItems([]);
        setUnread(0);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Load and listen for new notifications in real time
  useEffect(() => {
    if (!uid) return;
    const sb = createClient();
    load();
    const channel: RealtimeChannel = sb
      .channel(`notifications:${uid}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `recipient_id=eq.${uid}` },
        () => load(),
      )
      .subscribe();
    return () => {
      sb.removeChannel(channel);
    };
  }, [uid, load]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  async function markRead(id: string) {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    setUnread((u) => Math.max(0, u - 1));
    await createClient().from("notifications").update({ is_read: true, read_at: new Date().toISOString() }).eq("id", id);
  }

  async function markAll() {
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnread(0);
    await createClient()
      .from("notifications")
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq("channel", "in_app")
      .eq("is_read", false);
  }

  if (!uid) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        className="relative grid h-10 w-10 place-items-center rounded-full border border-line text-ink transition-colors hover:bg-surface"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-brand-500 px-1 text-[11px] font-semibold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <button type="button" aria-label="Close notifications" onClick={() => setOpen(false)} className="fixed inset-0 z-40 cursor-default" />
          <div className="fixed inset-x-3 top-16 z-50 max-h-[70vh] overflow-y-auto rounded-2xl border border-line bg-page shadow-lg md:absolute md:inset-x-auto md:right-0 md:top-12 md:w-96">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <p className="text-sm font-semibold">Notifications</p>
              {unread > 0 && (
                <button type="button" onClick={markAll} className="text-xs font-medium text-brand-600">Mark all as read</button>
              )}
            </div>
            {items.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted">You are all caught up.</p>
            ) : (
              <ul className="divide-y divide-line">
                {items.map((n) => {
                  const inner = (
                    <>
                      <span className="flex items-start gap-2">
                        {!n.is_read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500" aria-label="Unread" />}
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold">{n.title}</span>
                          <span className="block text-sm text-muted">{n.message}</span>
                          <span className="mt-1 block text-xs text-muted">{timeAgo(n.created_at)}</span>
                        </span>
                      </span>
                    </>
                  );
                  return (
                    <li key={n.id}>
                      {n.link ? (
                        <Link href={n.link} onClick={() => { markRead(n.id); setOpen(false); }} className="block px-4 py-3 hover:bg-surface">{inner}</Link>
                      ) : (
                        <button type="button" onClick={() => markRead(n.id)} className="block w-full px-4 py-3 text-left hover:bg-surface">{inner}</button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <Link href="/notifications" onClick={() => setOpen(false)} className="block border-t border-line px-4 py-3 text-center text-sm font-medium text-brand-600">
              View all
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
