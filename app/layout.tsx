import type { Metadata, Viewport } from "next";
import "./globals.css";

const SITE_URL = "https://wrapped.koshik.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "ChatWrapped — Your WhatsApp. Wrapped.",
    template: "%s | ChatWrapped",
  },
  description:
    "Turn your exported WhatsApp individual or group chats into an animated, Spotify Wrapped-style story recap. 100% browser-only and private — your chats never leave your device.",
  keywords: [
    "ChatWrapped",
    "WhatsApp Wrapped",
    "WhatsApp chat analyzer",
    "privacy-first chat recap",
    "WhatsApp group wrapped",
    "koshik.ai",
  ],
  authors: [{ name: "Koshik Mehta", url: "https://www.instagram.com/koshik.ai/" }],
  creator: "Koshik Mehta (@koshik.ai)",
  openGraph: {
    type: "website",
    url: SITE_URL,
    title: "ChatWrapped — Your WhatsApp. Wrapped.",
    description:
      "Your Chats. Your Year. Your Device. Discover reply speeds, night-owl hours, top words, and funny chat awards completely offline in your browser.",
    siteName: "ChatWrapped",
    images: [
      {
        url: "/og-image.svg",
        width: 1200,
        height: 630,
        alt: "ChatWrapped — Your WhatsApp. Wrapped.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ChatWrapped — Your WhatsApp. Wrapped.",
    description:
      "Your Chats. Your Year. Your Device. Zero uploads, zero storage, 100% private WhatsApp Wrapped.",
    images: ["/og-image.svg"],
  },
  icons: {
    icon: "/icon.jpg",
    apple: "/icon.jpg",
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#efece6",
};

const isProd = process.env.NODE_ENV === "production";

const CSP_CONTENT =
  "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self'; worker-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self';";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        {isProd && (
          <meta httpEquiv="Content-Security-Policy" content={CSP_CONTENT} />
        )}
      </head>
      <body className="min-h-dvh flex flex-col bg-crumpled-paper text-[#18181a] selection:bg-[#53c619] selection:text-[#18181a]">
        {children}
      </body>
    </html>
  );
}
