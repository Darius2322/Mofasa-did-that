import Link from "next/link";
import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 md:flex-row md:items-center md:justify-between md:px-6">
        <Logo />
        <nav aria-label="Footer" className="flex gap-6 text-sm text-muted">
          <Link href="/explore" className="hover:text-ink">Explore services</Link>
        </nav>
        <p className="text-xs text-muted">&copy; {new Date().getFullYear()} Mofasa Did That</p>
      </div>
    </footer>
  );
}
