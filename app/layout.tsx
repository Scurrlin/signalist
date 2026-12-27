import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { Toaster } from "@/components/ui/sonner"
import AuthSuccessTransition from "@/components/AuthSuccessTransition";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Signalist",
  description: "Track real-time stock prices with personalized watchlists.",
  metadataBase: new URL(SITE_URL),
  keywords: ["stocks", "stock market", "watchlist", "real-time prices", "financial tracker", "trading"],
  icons: {
    icon: "/assets/icons/SClogo.png",
    shortcut: "/assets/icons/SClogo.png",
    apple: "/assets/icons/SClogo.png",
  },
  
  // OpenGraph tags (Facebook, LinkedIn, iMessage, WhatsApp, Slack, Discord, etc.)
  openGraph: {
    title: "Signalist",
    description: "Track real-time stock prices with personalized watchlists.",
    url: SITE_URL,
    siteName: "Signalist",
    images: [
      {
        url: "/assets/images/dashboard.jpg",
        width: 1200,
        height: 630,
        alt: "Signalist Dashboard - Real-time stock tracking interface",
        type: "image/jpeg",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  
  // Twitter/X tags
  twitter: {
    card: "summary_large_image",
    title: "Signalist",
    description: "Track real-time stock prices with personalized watchlists.",
    images: ["/assets/images/dashboard.jpg"],
    creator: "@signalist",
    site: "@signalist",
  },
  
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Focus boxes are for the Tab key: a click or tap hides them, Tab brings them back (see data-pointer in globals.css).
const focusModeScript = `(function(d){addEventListener("pointerdown",function(){d.pointer=""},true);addEventListener("keydown",function(e){if(e.key==="Tab"&&!e.ctrlKey&&!e.metaKey)delete d.pointer},true)})(document.documentElement.dataset)`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        {/* Warm the TradingView script and widget-frame hosts (from the sign-in page onward). */}
        <link rel="preconnect" href="https://widgets.tradingview-widget.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://www.tradingview-widget.com" />
      </head>
      <body
        className={`${geistSans.variable} font-sans antialiased`}
      >
        {/* Not in the head: there it holds up the page until the CSS loads, and TradingView's scripts crash if they run before the body exists. */}
        <script dangerouslySetInnerHTML={{ __html: focusModeScript }} />
        {children}
        <AuthSuccessTransition />
        <Toaster />
        <div className="toolbar-backing" aria-hidden="true" />
      </body>
    </html>
  );
}
