"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getSupabase } from "@/lib/supabase";

export type CurrencyCode = "BDT" | "USD" | "INR" | "EUR" | "GBP";
type DailyRates = { date: string; bdt: Record<string, number>; cachedAt?: number };
type CurrencyContextValue = {
  currency: CurrencyCode;
  numberLocale: "bn-BD" | "en-BD";
  setNumberLocale: (locale: "bn-BD" | "en-BD") => void;
  setCurrency: (code: CurrencyCode) => void;
  formatMoney: (amountInBDT: number) => string;
  fromBase: (amountInBDT: number) => number;
  toBase: (amountInSelectedCurrency: number) => number;
  symbol: string;
  rateDate: string;
  rateLoading: boolean;
  rateReady: boolean;
  rateError: string;
};

const CurrencyContext = createContext<CurrencyContextValue | null>(null);
const CACHE_KEY = "fable-fx-rates-bdt-v2";
const symbols: Record<CurrencyCode, string> = { BDT: "৳", USD: "$", INR: "₹", EUR: "€", GBP: "£" };
const locales: Record<CurrencyCode, string> = { BDT: "bn-BD", USD: "bn-BD", INR: "bn-BD", EUR: "bn-BD", GBP: "bn-BD" };

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>("BDT");
  const [numberLocale, setNumberLocaleState] = useState<"bn-BD" | "en-BD">("bn-BD");
  const [rates, setRates] = useState<Record<string, number>>({ BDT: 1 });
  const [rateDate, setRateDate] = useState("");
  const [rateLoading, setRateLoading] = useState(true);
  const [rateError, setRateError] = useState("");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("fable-number-format");
      if (saved === "bn-BD" || saved === "en-BD") setNumberLocaleState(saved);
    } catch {}
    const onNumberFormatChange = (event: Event) => {
      const next = (event as CustomEvent).detail;
      if (next === "bn-BD" || next === "en-BD") setNumberLocaleState(next);
    };
    window.addEventListener("fable-number-format-change", onNumberFormatChange);
    return () => window.removeEventListener("fable-number-format-change", onNumberFormatChange);
  }, []);

  useEffect(() => {
    let active = true;
    async function initialize() {
      let cached: DailyRates | null = null;
      try {
        const supabase = getSupabase();
        const { data: auth } = await supabase.auth.getUser();
        if (auth.user) {
          const { data: profile } = await supabase.from("profiles").select("currency").eq("id", auth.user.id).maybeSingle();
          const saved = profile?.currency as CurrencyCode | undefined;
          if (active && saved && saved in symbols) setCurrencyState(saved);
        }

        try {
          const raw = window.localStorage.getItem(CACHE_KEY);
          if (raw) cached = JSON.parse(raw) as DailyRates;
        } catch { /* Ignore invalid browser cache. */ }

        if (cached?.bdt && cached.date) {
          const cachedRates = Object.fromEntries(Object.entries(cached.bdt).map(([code, value]) => [code.toUpperCase(), value]));
          if (active) {
            setRates({ ...cachedRates, BDT: 1 });
            setRateDate(cached.date);
          }
        }

        const cacheFresh = Boolean(cached?.cachedAt && Date.now() - cached.cachedAt < 24 * 60 * 60 * 1000);
        if (!cacheFresh) {
          const urls = [
            "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/bdt.min.json",
            "https://latest.currency-api.pages.dev/v1/currencies/bdt.min.json",
          ];
          let latest: DailyRates | null = null;
          for (const url of urls) {
            try {
              const response = await fetch(url);
              if (!response.ok) continue;
              const payload = await response.json() as DailyRates;
              if (payload.date && payload.bdt && typeof payload.bdt.usd === "number") {
                latest = payload;
                break;
              }
            } catch { /* Try the fallback mirror. */ }
          }
          if (!latest) throw new Error("Exchange rates are temporarily unavailable. Please try again later.");
          const fresh: DailyRates = { ...latest, cachedAt: Date.now() };
          const freshRates = Object.fromEntries(Object.entries(fresh.bdt).map(([code, value]) => [code.toUpperCase(), value]));
          if (active) {
            setRates({ ...freshRates, BDT: 1 });
            setRateDate(fresh.date);
            setRateError("");
          }
          try { window.localStorage.setItem(CACHE_KEY, JSON.stringify(fresh)); } catch { /* Cache is optional. */ }
        }
      } catch (error) {
        if (active) setRateError(error instanceof Error ? error.message : "Exchange rates could not be loaded.");
      } finally {
        if (active) setRateLoading(false);
      }
    }
    initialize();
    return () => { active = false; };
  }, []);

  const value = useMemo<CurrencyContextValue>(() => {
    const rate = rates[currency];
    const rateReady = currency === "BDT" || (typeof rate === "number" && rate > 0);
    const fromBase = (amount: number) => currency === "BDT" ? amount : rateReady ? amount * rate : Number.NaN;
    const toBase = (amount: number) => currency === "BDT" ? amount : rateReady ? amount / rate : Number.NaN;
    const formatMoney = (amount: number) => {
      const converted = fromBase(amount);
      if (!Number.isFinite(converted)) return "Rate unavailable";
      return new Intl.NumberFormat(numberLocale, {
        style: "currency", currency, maximumFractionDigits: currency === "BDT" ? 0 : 2,
      }).format(converted);
    };
    return { currency, setCurrency: setCurrencyState, numberLocale, setNumberLocale: setNumberLocaleState, formatMoney, fromBase, toBase, symbol: symbols[currency], rateDate, rateLoading, rateReady, rateError };
  }, [currency, numberLocale, rates, rateDate, rateLoading, rateError]);

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error("useCurrency must be used inside CurrencyProvider.");
  return context;
}
