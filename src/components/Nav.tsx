"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search } from "lucide-react";
import Logo from "./Logo";

const items = [
  { href: "/", label: "Home", Icon: Home },
  { href: "/explore", label: "Explore", Icon: Search },
];

export default function Nav() {
  const path = usePathname();
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <>
      <header className="px-5 pt-5 md:hidden">
        <Link href="/" aria-label="Mofasa Did That home"><Logo /></Link>
      </header>

      <header className="sticky top-0 z-30 hidden border-b border-line bg-white md:block">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" aria-label="Mofasa Did That home"><Logo /></Link>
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
        </div>
      </header>

      <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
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
