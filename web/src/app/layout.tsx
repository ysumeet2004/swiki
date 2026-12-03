import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { SiteNav, NavFallback, PublicFooter } from "@/components/site-nav";

const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], weight: ["600", "700"], display: "swap" });
const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"], weight: ["400", "600"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Swiki: resume scores and mock interviews for students", template: "%s | Swiki" },
  description: "Upload your resume for a free score with ranked fixes, then book a mock interview with someone who hires in your field.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${bricolage.variable} ${figtree.variable}`}>
      <head>
        <noscript>
          {/* Animated text and figures render their final state when scripts are off (Hallmark 62). */}
          <style>{`.blur-text [aria-hidden="true"]{opacity:1!important;filter:none!important;transform:none!important}.js-only{display:none!important}.no-js-only{display:inline!important}`}</style>
        </noscript>
      </head>
      {/* Becomes a two-column grid when the signed-in sidebar is present (see .app-body in globals.css). */}
      <body className="app-body">
        <a href="#main" className="visually-hidden focus:not-sr-only">Skip to content</a>
        <Suspense fallback={<NavFallback />}>
          <SiteNav />
        </Suspense>
        <main id="main" className="app-main">{children}</main>
        <Suspense fallback={null}>
          <PublicFooter />
        </Suspense>
      </body>
    </html>
  );
}
