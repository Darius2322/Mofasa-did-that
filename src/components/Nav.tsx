"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Home, Search, UserRound } from "lucide-react";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";
import NotificationBell from "./NotificationBell";

const items = [
  { href: "/", label: "Home", Icon: Home },
  { href: "/explore", label: "Explore", Icon: Search },
  { href: "/bookings", label: "Bookings", Icon: CalendarDays },
  { href: "/account", label: "Account", Icon: UserRound },
];

export default function Nav() {
  const path = usePathname();
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <>
      <header className="flex items-center justify-between px-5 pt-5 md:hidden">
        <Link href="/" aria-label="Mofasa Did That home"><Logo /></Link>
        <div className="flex items-center gap-2"><NotificationBell /><ThemeToggle /></div>
      </header>

      <header className="sticky top-0 z-30 hidden border-b border-line bg-page md:block">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" aria-label="Mofasa Did That home"><Logo /></Link>
          <div className="flex items-center gap-8">
            <nav aria-label="Primary" className="flex items-center gap-8">
              {items.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  className={`text-sm font-medium transition-colors ${isActive(href) ? "text-brand-600" : "text-ink/70 hover:text-ink"}`}
                >
                  {label}
                </Link>
              ))}
            </nav>
            <div className="flex items-center gap-2"><NotificationBell /><ThemeToggle /></div>
          </div>
        </div>
      </header>

      <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-page pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="mx-auto flex max-w-md">
          {items.map(({ href, label, Icon }) => (
            <li key={href} className="flex-1">
              <Link
                href={href}
                className={`flex flex-col items-center gap-1 py-3 text-xs font-medium ${isActive(href) ? "text-brand-600" : "text-muted"}`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
