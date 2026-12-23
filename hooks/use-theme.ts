"use client";

import { useEffect } from "react";
import { useStoredState } from "./use-stored-state";

export type Theme = "light" | "dark";
export const THEME_KEY = "evoq-routego:theme";

/** Stored theme preference, applied as the `dark` class on <html>. */
export function useTheme() {
  const [theme, setTheme] = useStoredState<Theme>(THEME_KEY, "light");
  useEffect(() => {
    // Read storage directly: during hydration `theme` is still the server default.
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(THEME_KEY);
    } catch {}
    document.documentElement.classList.toggle("dark", stored ? stored === '"dark"' : theme === "dark");
  }, [theme]);
  return { theme, setTheme, toggle: () => setTheme(theme === "dark" ? "light" : "dark") };
}
