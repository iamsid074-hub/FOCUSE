import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { AppDataProvider } from "@/components/providers/AppDataProvider";
import { SoundProvider } from "@/components/providers/SoundProvider";
import { TimerProvider } from "@/components/providers/TimerProvider";
import { AppShell } from "@/components/layout/AppShell";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FOCUS OS — Personal Productivity & Study Environment",
  description:
    "A calm, Apple-inspired study environment with precision focus timers, ambient soundscapes, tasks, notes, analytics, and AI study coaching.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-canvas text-text-primary">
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
