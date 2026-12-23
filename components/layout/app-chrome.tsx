"use client";

import type { ReactNode } from "react";
import { AppHeader } from "./app-header";
import { AppSidebar } from "./app-sidebar";
import { ShellProvider } from "./shell-context";

export function AppChrome({ children }: { children: ReactNode }) {
  return (
    <ShellProvider>
      <AppSidebar />
      <AppHeader />
      <div className="app-content flex min-h-dvh flex-col transition-[margin] duration-200">
        <main id="main" className="flex min-w-0 flex-1 flex-col">
          {children}
        </main>
      </div>
    </ShellProvider>
  );
}
