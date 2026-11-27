import type { Metadata, Viewport } from "next";
import "./globals.css";
import { activeAccent, getSettings } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
    title: { default: `${s.siteName} — დღის პროგნოზები და ბილეთები`, template: `%s · ${s.siteName}` },
    description: "ყოველდღიური საფეხბურთო პროგნოზები, კოეფიციენტები, დაჯდომის ალბათობები, დღის ბილეთი და მატჩების დეტალური განხილვა.",
    openGraph: { type: "website", locale: "ka_GE", siteName: s.siteName, images: ["/brand/og.jpg"] },
  };
}

export const viewport: Viewport = { themeColor: "#0a0a0b", colorScheme: "dark" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  const { accent, ink } = activeAccent(s);
  return (
    <html lang="ka">
      <head>
        <link rel="preload" href="/fonts/FiraGO-Regular.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/Mtavruli-ExtraBold.woff2" as="font" type="font/woff2" crossOrigin="" />
        {/* აქცენტი ადმინიდან: სპონსორის ფერი ან საბაზისო ლურჯი (ვალიდირებული #RRGGBB) */}
        <style>{`:root{--accent:${accent};--accent-ink:${ink}}`}</style>
      </head>
      <body>{children}</body>
    </html>
  );
}
