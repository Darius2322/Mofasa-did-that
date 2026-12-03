import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";

const font = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Mofasa Did That | Book beauty professionals", template: "%s | Mofasa Did That" },
  description:
    "Find trusted hair stylists, braiders, makeup artists, nail technicians and more, and book your appointment online.",
};

export const viewport: Viewport = {
  themeColor: "#E8595C",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Runs before first paint so the page never flashes the wrong theme.
const themeScript = `try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={font.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Nav />
        <main className="pb-24 md:pb-0">{children}</main>
        <div className="hidden md:block"><Footer /></div>
        <div className="pb-24 md:hidden"><Footer /></div>
      </body>
    </html>
  );
}
