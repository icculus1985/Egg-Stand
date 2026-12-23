import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "local Eggs N Produce",
  description: "Reserve local eggs, baked goods, and produce for pickup.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
