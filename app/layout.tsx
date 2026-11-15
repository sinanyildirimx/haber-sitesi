import type { Metadata, Viewport } from "next";
import Ust from "@/components/Ust";
import Alt from "@/components/Alt";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Polomp — Bilim, Teknoloji, Tarih ve Küresel Gündem",
    template: "%s · Polomp",
  },
  description:
    "Bilim, teknoloji, yapay zeka, tarih ve küresel gündemden özenle seçilmiş, merak uyandıran ve öğretici haber özetleri.",
};

export const viewport: Viewport = {
  themeColor: "#121212",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr">
      <body className="flex min-h-screen flex-col">
        <Ust />
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 pt-8 pb-16">{children}</main>
        <Alt />
      </body>
    </html>
  );
}
