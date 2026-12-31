import type { Metadata, Viewport } from "next";
import "@fontsource/fredoka/600.css";
import "@fontsource/fredoka/700.css";
import "@fontsource/nunito/600.css";
import "@fontsource/nunito/800.css";
import "./globals.css";
import { getDictionary } from "@/lang";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.metaTitle, description: t.metaDescription };
}

export const viewport: Viewport = { themeColor: "#BFE8E0" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang } = await getDictionary();
  return (
    <html lang={lang} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
