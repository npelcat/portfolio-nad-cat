import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AVAILABILITY } from "@/lib/availability";
import { BASE_OPEN_GRAPH, SITE_URL } from "@/lib/site";
import { PROFILE } from "@/content/profile";

const geistSans = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});

const title = `${PROFILE.name} · ${PROFILE.role}`;
const description = `${PROFILE.role} : React, TypeScript, Python, NestJS. ${PROFILE.tagline} ${AVAILABILITY.next}.`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // The template only applies to child pages, so the home page keeps the full title.
  title: { default: title, template: `%s · ${PROFILE.name}` },
  description,
  keywords: [
    "développeuse",
    "fullstack",
    "React",
    "TypeScript",
    "Python",
    "NestJS",
    "Next.js",
    "portfolio",
  ],
  authors: [{ name: PROFILE.name }],
  openGraph: {
    ...BASE_OPEN_GRAPH,
    title,
    description,
    url: "/",
  },
  // Next.js fills the Twitter title, description and image from openGraph,
  // for every page, so only the card type is set here.
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased">
        <ThemeProvider>
          {/* Lets keyboard users skip the navigation: hidden until it gets focus. */}
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:border focus:border-line focus:bg-bg focus:px-4 focus:py-2 focus:text-sm"
          >
            Aller au contenu
          </a>
          <Header />
          <main id="main">{children}</main>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
