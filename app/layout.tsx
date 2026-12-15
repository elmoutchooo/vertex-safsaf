import type { Metadata } from "next";
import { SITE_ORIGIN } from "@/lib/site-origin";
import { Suspense } from "react";
import { SiteMotion } from "@/components/SiteMotion";
import { DeferredAIChatWidget } from "@/components/DeferredAIChatWidget";
import "@fontsource-variable/manrope/wght.css";
import "@fontsource/cormorant-garamond/300.css";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/300-italic.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "./globals.css";
import "./home-responsive.css";
import "./pano-controls.css";
import "./admin-dashboard.css";
import "./unit-finder.css";
import "./ai-concierge.css";
import "./motion.css";
import "./immersive-home.css";
import "./admin-noir.css";
import "./client-premium.css";
import "./collection-folio.css";
import "./digital-showcase.css";
import "./model-premium.css";
import "./review-fixes.css";
import "./admin-refinement.css";
import "./miraya-exterior.css";
import "./navigation-feedback.css";
import "./signature.css";
import "./viewer.css";
import "./status-colors.css";
import "./admin-signature.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: { default: "ALTARYS GROUP — Exceptional living in Marrakech", template: "%s | ALTARYS GROUP" },
  description: "Discover premium residences, available properties and immersive 360° virtual tours by Altarys Group.",
  openGraph: { title: "ALTARYS GROUP", description: "Living, elevated.", images: ["/og.png"] },
  twitter: { card: "summary_large_image", title: "ALTARYS GROUP", description: "Living, elevated.", images: ["/og.png"] },
  icons: {
    icon: [
      { url: "/favicon.ico?v=5", type: "image/x-icon", sizes: "any" },
      { url: "/favicon-32x32.png?v=5", type: "image/png", sizes: "32x32" },
      { url: "/favicon-16x16.png?v=5", type: "image/png", sizes: "16x16" },
    ],
    shortcut: "/favicon.ico?v=5",
    apple: "/apple-touch-icon.png?v=5",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{__html:`(()=>{try{const saved=localStorage.getItem("altarys-theme");const night=saved==="night"||(saved===null&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=night?"night":"day";document.documentElement.style.colorScheme=night?"dark":"light"}catch{}})()`}} />
        <link rel="icon" href="/favicon.ico?v=5" type="image/x-icon" sizes="any" />
        <link rel="icon" href="/favicon-32x32.png?v=5" type="image/png" sizes="32x32" />
        <link rel="icon" href="/favicon-16x16.png?v=5" type="image/png" sizes="16x16" />
      </head>
      <body className="antialiased"><Suspense fallback={null}><SiteMotion/></Suspense>{children}<Suspense fallback={null}><DeferredAIChatWidget/></Suspense></body>
    </html>
  );
}
