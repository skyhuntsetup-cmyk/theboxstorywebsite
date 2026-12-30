import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Playfair_Display, Outfit } from "next/font/google";
import "./globals.css";
import { GiftProvider } from "./context/GiftContext";
import { SiteChrome } from "../components/SiteChrome";

// No-op until NEXT_PUBLIC_GA_MEASUREMENT_ID is set — the plumbing is ready,
// nothing loads or tracks anything until a real Measurement ID is provided.
const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  weight: ["400", "500", "600", "700", "800", "900"],
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  weight: ["300", "400", "500", "600", "700", "800", "900"],
});

const SITE_TITLE = "The Box Story | Premium Gifting & Celebration Hampers";
const SITE_DESCRIPTION = "Exquisite pre-curated collections, AI-powered gift matchers, and custom build-a-box hamper designs for weddings, corporate gifting, and celebrations.";

export const metadata: Metadata = {
  metadataBase: new URL("https://theboxstory.co.in"),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  keywords: "gifting, hampers, premium gifts, custom hampers, Diwali gifts, corporate gifting, The Box Story",
  // Site-wide fallback for pages that don't set their own openGraph/twitter —
  // no brand share image exists yet in /public, so this covers title/type
  // only; per-page metadata (products, blog posts) supplies its own image.
  openGraph: {
    type: "website",
    siteName: "The Box Story",
    locale: "en_IN",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

// No explicit viewport was ever set site-wide — on some mobile browsers that
// leaves them guessing a desktop-width layout and rendering it zoomed in
// rather than fit-to-screen.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${outfit.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-teal-deep selection:bg-rani-pink selection:text-white cultural-pattern">
        {GA_MEASUREMENT_ID && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`} strategy="afterInteractive" />
            <Script id="ga4-init" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${GA_MEASUREMENT_ID}');
              `}
            </Script>
          </>
        )}
        <GiftProvider>
          <SiteChrome>{children}</SiteChrome>
        </GiftProvider>
      </body>
    </html>
  );
}
