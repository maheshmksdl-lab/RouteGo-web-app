"use client";

import { Fragment, type ReactNode } from "react";
import { useSettings } from "@/hooks/use-db";
import { PREFS } from "@/lib/format";

/** Applies display settings before the page renders, and re-renders it when they change. */
export function Preferences({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const next = Object.fromEntries(Object.keys(PREFS).map((k) => [k, settings[k as keyof typeof PREFS]]));
  Object.assign(PREFS, next);
  return <Fragment key={JSON.stringify(next)}>{children}</Fragment>;
}
