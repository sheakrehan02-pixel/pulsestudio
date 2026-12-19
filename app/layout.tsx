import type { Metadata, Viewport } from "next";
import "./globals.css";
import AppNavigation from "@/components/AppNavigation";
import ServiceWorkerRegistration from "@/components/ServiceWorkerRegistration";
import AudioLifecycle from "@/components/AudioLifecycle";
import PaperCrumbs from "@/components/PaperCrumbs";

export const metadata: Metadata = {
  title: "Music Lab",
  description: "A browser practice room for rhythm, pitch, harmony, and listening. Real piano samples, credited photographs, and twelve short labs.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Music Lab",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: "/icon-192.svg",
    apple: "/icon-192.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#c4a574",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=IM+Fell+English:ital@0;1&family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&display=swap"
          rel="stylesheet"
        />
        <link rel="manifest" href="/manifest.json" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Music Lab" />
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="apple-touch-icon" href="/icon-192.svg" />
      </head>
      <body className="overscroll-none">
        <AudioLifecycle />
        <PaperCrumbs />
        {children}
        <AppNavigation />
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
