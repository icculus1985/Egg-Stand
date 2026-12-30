import type { Metadata } from "next";
import Link from "next/link";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Porch N Pasture",
    template: "%s | Porch N Pasture",
  },
  description:
    "Reserve local eggs, baked goods, and produce from neighborhood stands on Porch N Pasture.",
  openGraph: {
    title: "Porch N Pasture",
    description:
      "Reserve local eggs, baked goods, and produce from neighborhood stands on Porch N Pasture.",
    url: "https://www.porchnpasture.com",
    siteName: "Porch N Pasture",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${fraunces.variable} ${jakarta.variable}`}>
      <body className="flex min-h-screen flex-col antialiased">
        <div className="flex-1">{children}</div>
        <footer className="border-t border-amber-900/10 bg-[#FAF7F2] px-4 py-6 text-xs text-stone-500">
          <div className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-3 sm:flex-row">
            <p>&copy; 2026 Porch N Pasture &bull; Northern Illinois</p>
            <nav className="flex flex-wrap items-center gap-4 font-medium text-stone-600">
              <Link href="/" className="hover:text-[#2F5233] hover:underline">
                Browse Stands
              </Link>
              <Link href="/who-we-are" className="hover:text-[#2F5233] hover:underline">
                Who We Are
              </Link>
              <Link href="/mission" className="hover:text-[#2F5233] hover:underline">
                Our Mission
              </Link>
              <Link href="/seller" className="hover:text-[#2F5233] hover:underline">
                Seller Dashboard
              </Link>
              <Link href="/terms" className="hover:text-[#2F5233] hover:underline">
                Terms
              </Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
