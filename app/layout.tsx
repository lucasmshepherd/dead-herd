import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dead Herd — Singles",
  description:
    "Listen to Dead Herd’s industrial dance singles, read the lyrics and enter the interactive concert.",
  icons: { icon: "/images/emblem.webp" },
};
export const viewport: Viewport = { themeColor: "#0a0a0a" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/images/hero.webp" as="image" />
        <link
          rel="preload"
          href="/fonts/barlow.ttf"
          as="font"
          type="font/ttf"
          crossOrigin="anonymous"
        />
      </head>
      <body id="top">{children}</body>
    </html>
  );
}
