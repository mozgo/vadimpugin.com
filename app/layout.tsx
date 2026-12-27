import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import "./globals.css";
import { site } from "@/lib/site";

// Inter Tight (SIL Open Font License, see app/fonts/OFL.txt), self-hosted so
// the build does not depend on fetching Google Fonts.
const interTight = localFont({
  src: "./fonts/InterTight-latin-wght.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-inter-tight",
  fallback: ["Helvetica Neue", "Helvetica", "Arial", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.vadimpugin.com"),
  title: "Vadim Pugin Art",
  description: site.artist.intro,
  openGraph: {
    title: "Vadim Pugin Art",
    description: site.artist.intro,
    url: "https://www.vadimpugin.com",
    siteName: "Vadim Pugin Art",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Vadim Pugin Art",
    description: site.artist.intro,
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // data-scroll-behavior: a new page opens at its top at once, only links
    // within a page scroll smoothly.
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${interTight.variable} h-full scroll-smooth`}
    >
      <body className="min-h-full bg-white font-sans text-black antialiased">
        {children}
        {/* Counts visits, see lib/analytics.ts. The address exists once Web Analytics is on in Vercel. */}
        {process.env.NODE_ENV === "production" && <Script src="/_vercel/insights/script.js" />}
      </body>
    </html>
  );
}
