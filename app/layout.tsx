import type React from "react";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { ClerkProvider } from "@clerk/nextjs";
import { CacheSchedulerInit } from "@/components/CacheSchedulerInit";
import SchedulerTrigger from "@/components/SchedulerTrigger";
import { FarcasterAuthProvider } from "@/components/FarcasterAuthProvider";
import CreditManager from "./CreditManager";
import { getCreditDetail } from "@/action/getCreditDetail";

export const dynamic = "force-dynamic";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Grovio Ai",
  description: "Your agent-native AI marketing and growth platform",
  icons: {
    icon: "/favicon.png",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const creditDetail = await getCreditDetail();
  return (
    <ClerkProvider
      publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY!}
    >
      <html lang="en" suppressHydrationWarning>
        <head>
          {/* Prevent layout shift by setting initial CSS custom property */}
          <script
            dangerouslySetInnerHTML={{
              __html: `
                (function() {
                  // Set initial sidebar width immediately to prevent layout shift
                  const isMobile = window.innerWidth < 1024;
                  const initialWidth = isMobile ? '0px' : '256px';
                  document.documentElement.style.setProperty('--sidebar-width', initialWidth);
                })();
              `,
            }}
          />
        </head>
        <body className={inter.className}>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
          >
            <FarcasterAuthProvider>
              <CreditManager initialCreditDetail={creditDetail}>
                <CacheSchedulerInit />
                <SchedulerTrigger />
                {children}
              </CreditManager>
            </FarcasterAuthProvider>
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
