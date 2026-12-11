"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
export type ThemePreference = "light" | "dark" | "system";
type ThemeContextValue = { theme: ThemePreference; setTheme: (theme: ThemePreference) => void };
const ThemeContext = createContext<ThemeContextValue | null>(null);
const KEY = "fable-theme-preference";
function applyTheme(p: ThemePreference) {
  const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const resolved = p === "system" ? (dark ? "dark" : "light") : p;
  document.documentElement.dataset.theme = resolved;
  document.documentElement.style.colorScheme = resolved;
}
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemePreference>("system");
  const setTheme = useCallback((next: ThemePreference) => {
    setThemeState(next);
    try { localStorage.setItem(KEY, next); } catch {}
    applyTheme(next);
  }, []);
  useEffect(() => {
    let saved: ThemePreference = "system";
    try { const v = localStorage.getItem(KEY); if (v === "light" || v === "dark" || v === "system") saved = v; } catch {}
    setThemeState(saved);
    applyTheme(saved);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => { if ((localStorage.getItem(KEY) || "system") === "system") applyTheme("system"); };
    media.addEventListener?.("change", listener);
    return () => media.removeEventListener?.("change", listener);
  }, []);
  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}
export function useThemePreference() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useThemePreference must be used inside ThemeProvider");
  return value;
}
