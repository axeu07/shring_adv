import type { Metadata, Viewport } from "next";
import { Manrope, DM_Sans } from "next/font/google";
import "./globals.css";
import { SITE } from "@/data/site";
import { Navbar } from "@/components/ui/Navbar";
import { getSearchIndex } from "@/lib/content/search";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { PageTransitionListener } from "@/components/providers/PageTransitions";
import { StoryDirector } from "@/components/story/StoryDirector";

// Variable fonts: one file each instead of one per weight.
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "Shring Adventures | Uttarakhand, Himachal & Kashmir Treks", template: `%s · ${SITE.name}` },
  description: SITE.description,
  keywords: ["Shring Adventures", "treks in Uttarakhand", "Kedarkantha trek", "Valley of Flowers trek", "Brahmatal trek", "Kauri Pass trek", "Har Ki Dun trek", "Dayara Bugyal trek", "Chopta Chandrashila", "Rajasthan tour", "group trips India"],
  openGraph: {
    type: "website",
    siteName: SITE.name,
    title: "Shring Adventures | Uttarakhand, Himachal & Kashmir Treks",
    description: SITE.description,
    images: [{ url: "/images/brand/og.jpg", width: 1200, height: 630, alt: "Shring Adventures" }],
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "Shring Adventures | Uttarakhand, Himachal & Kashmir Treks",
    description: SITE.description,
    images: ["/images/brand/og.jpg"],
  },
  // Icons come from Next.js file conventions in src/app (favicon.ico, icon.png, icon1.png, apple-icon.png;
  // regenerate with `node scripts/build-favicons.mjs`). Setting `icons` here would silently override them.
  robots: { index: true, follow: true },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: "#20332d",
  width: "device-width",
  initialScale: 1,
};

const orgJsonLd = {
  "@context": "https://schema.org",
  "@type": "TravelAgency",
  name: SITE.name,
  description: SITE.description,
  slogan: SITE.philosophy,
  url: SITE.url,
  logo: `${SITE.url}/images/brand/badge.png`,
  sameAs: [SITE.instagram],
  areaServed: ["Uttarakhand", "Himachal Pradesh", "Kashmir", "Rajasthan"],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN" className={`${manrope.variable} ${dmSans.variable}`}>
      <head>
        {/* mark JS early so below-the-fold word masks start hidden (no flash), never above-the-fold content */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js-story')" }} />
      </head>
      <body className="antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-orange focus:px-4 focus:py-2 focus:text-white">
          Skip to content
        </a>
        <Navbar searchItems={getSearchIndex()} />
        <SmoothScroll />
        <PageTransitionListener />
        <main id="main">{children}</main>
        <StoryDirector />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }} />
      </body>
    </html>
  );
}
