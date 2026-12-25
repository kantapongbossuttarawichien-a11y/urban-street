import type { Metadata, Viewport } from "next";
import "./globals.css";
import { PWAProvider } from "@/components/PWAProvider";
import { Providers } from "@/components/Providers";
import { NativeAppShell } from "@/components/NativeAppShell";
import { PrinterConnectionRestorer } from "@/components/PrinterConnectionRestorer";

export const metadata: Metadata = {
  title: "รินหลิวชา | POS & Analytics",
  description: "ขายสินค้า จัดการเมนู และดูรายงานยอดขายสำหรับร้านรินหลิวชา",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/brand/logo.svg", apple: "/pwa-icon-v6/180" },
  keywords: ["coffee", "pos", "sales tracker", "analytics", "urban street", "cafe"],
  authors: [{ name: "รินหลิวชา" }],
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "รินหลิวชา",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F8F3EB" },
    { media: "(prefers-color-scheme: dark)", color: "#F8F3EB" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="th"
      className="h-full antialiased font-sans selection:bg-stone-200"
    >
      <head><link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" /><link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@300;400;500;700;900&display=swap" rel="stylesheet" /></head>
      <body className="min-h-full flex flex-col bg-background">
        <Providers><PWAProvider><PrinterConnectionRestorer /><NativeAppShell>{children}</NativeAppShell></PWAProvider></Providers>
      </body>
    </html>
  );
}
