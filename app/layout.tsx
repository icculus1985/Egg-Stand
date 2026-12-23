import type { Metadata } from "next";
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
      <body className="antialiased">{children}</body>
    </html>
  );
}
