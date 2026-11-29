import type { Metadata, Viewport } from "next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Chotu Runner – Endless Runner",
  description: "Help Chotu dash through Baby City, Toy World, Candy Land, Baby Park and Karachi. Jump, slide, collect and unlock outfits!",
  applicationName: "Chotu Runner",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Chotu Runner", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/icon-192.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#7ed0ff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      {/* suppressHydrationWarning: browser extensions inject attributes into <body> before hydration */}
      <body className="h-full" suppressHydrationWarning>
        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
