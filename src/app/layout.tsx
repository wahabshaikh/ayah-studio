import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { AppChrome } from "@/components/app-chrome";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Ayah Studio — Qur'an video generator",
    template: "%s · Ayah Studio",
  },
  description:
    "Generate branded, multilingual Qur'an videos with Arabic, transliteration, translation and verified human recitation — ready for TikTok, Reels, Shorts and YouTube.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Ayah Studio",
    statusBarStyle: "black-translucent",
  },
  applicationName: "Ayah Studio",
};

export const viewport: Viewport = {
  themeColor: "#07120f",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <head>
        {/*
          Loaded as plain stylesheet links rather than next/font because the
          canvas renderer needs stable, referenceable family names.
        */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- next/font hashes family names; the canvas renderer needs to reference them literally */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Amiri+Quran&family=Scheherazade+New:wght@400;700&family=Noto+Naskh+Arabic:wght@400;700&family=Reem+Kufi:wght@400;700&family=Aref+Ruqaa:wght@400;700&family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Marcellus&family=Space+Grotesk:wght@400;600&family=Inter:wght@400;600&display=swap"
        />
      </head>
      <body className="flex min-h-full flex-col">
        <AppChrome>{children}</AppChrome>
      </body>
    </html>
  );
}
