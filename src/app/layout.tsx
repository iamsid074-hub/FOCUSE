import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { AppDataProvider } from "@/components/providers/AppDataProvider";
import { SoundProvider } from "@/components/providers/SoundProvider";
import { TimerProvider } from "@/components/providers/TimerProvider";
import { AppLaunchSplash } from "@/components/layout/AppLaunchSplash";
import { AppShell } from "@/components/layout/AppShell";
import { PwaRegistrar } from "@/components/pwa/PwaRegistrar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7f8" },
    { media: "(prefers-color-scheme: dark)", color: "#070709" },
  ],
};

export const metadata: Metadata = {
  applicationName: "FOCUS OS",
  title: "FOCUS OS — Personal Productivity & Study Environment",
  description:
    "A calm, Apple-inspired study environment with precision focus timers, ambient soundscapes, tasks, notes, analytics, and AI study coaching.",
  appleWebApp: {
    capable: true,
    title: "FOCUS OS",
    statusBarStyle: "black-translucent",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-canvas text-text-primary">
        <AppLaunchSplash />
        <PwaRegistrar />
        <Suspense fallback={<div className="min-h-screen bg-canvas" />}>
          <ThemeProvider>
            <AppDataProvider>
              <SoundProvider>
                <TimerProvider>
                  <AppShell>{children}</AppShell>
                </TimerProvider>
              </SoundProvider>
            </AppDataProvider>
          </ThemeProvider>
        </Suspense>
      </body>
    </html>
  );
}
