import type { Metadata, Viewport } from "next";
import { DM_Sans, Figtree, Geist_Mono } from "next/font/google";
import { Providers } from "@/components/providers";
import "leaflet/dist/leaflet.css";
import "./globals.css";

const body = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", display: "swap" });
const heading = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "RouteGo", template: "%s · EVOQ RouteGo" },
  description: "EVOQ RouteGo — route planning, live tracking, fleet and field operations.",
};

export const viewport: Viewport = { themeColor: "#174ea6" };

/** Applies the stored theme before the first paint, so dark mode never flashes light. */
const themeScript = `try{if(localStorage.getItem("evoq-routego:theme")==='"dark"')document.documentElement.classList.add("dark")}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} ${heading.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body suppressHydrationWarning>
        <a href="#main" className="sr-only z-[2000] rounded-md bg-card px-3 py-2 text-sm font-medium text-ink shadow focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
