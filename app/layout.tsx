import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Providers } from "@/components/providers";
import "leaflet/dist/leaflet.css";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: { default: "RouteGo", template: "%s · EVOQ RouteGo" },
  description: "EVOQ RouteGo — route planning, live tracking, fleet and field operations.",
};

export const viewport: Viewport = { themeColor: "#14213d" };

/** Applies the stored theme before the first paint, so dark mode never flashes light. */
const themeScript = `try{if(localStorage.getItem("evoq-routego:theme")==='"dark"')document.documentElement.classList.add("dark")}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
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
