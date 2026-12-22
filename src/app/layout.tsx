import type { Metadata, Viewport } from "next";
import {
  Amiri,
  Noto_Naskh_Arabic,
  Scheherazade_New,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";
import PwaRegister from "@/components/PwaRegister";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
});

const scheherazade = Scheherazade_New({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-scheherazade",
});

const notoArabic = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-arabic",
});

const amiri = Amiri({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-amiri",
});

export const metadata: Metadata = {
  title: "OustazCoran — Récitation & Hifz par lien",
  description:
    "Plateforme simple et directe pour enseigner le Coran : créez un lien, vos élèves écoutent le récitateur, mémorisent et récitent.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "OustazCoran",
  },
  icons: {
    icon: "/icon-192.png",
    apple: "/icon-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#047857",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${jakarta.variable} ${scheherazade.variable} ${notoArabic.variable} ${amiri.variable}`}
    >
      <body className="min-h-screen font-sans antialiased bg-[#faf7f2] text-stone-900">
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
