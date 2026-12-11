"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getSupabase } from "@/lib/supabase";

export type CurrencyCode = "BDT" | "USD" | "INR" | "EUR" | "GBP";
type RatePayload = { result: string; base_code: string; time_last_update_utc: string; time_next_update_unix: number; rates: Record<string, number> };
type CurrencyContextValue = {
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  formatMoney: (amountInBDT: number) => string;
  fromBase: (amountInBDT: number) => number;
  toBase: (amountInSelectedCurrency: number) => number;
  symbol: string;
  rateDate: string;
  rateLoading: boolean;
  rateError: string;
};

const CurrencyContext = createContext<CurrencyContextValue | null>(null);
const CACHE_KEY = "fable-fx-rates-bdt-v1";
const symbols: Record<CurrencyCode, string> = { BDT: "৳", USD: "$", INR: "₹", EUR: "€", GBP: "£" };
const locales: Record<CurrencyCode, string> = { BDT: "en-BD", USD: "en-US", INR: "en-IN", EUR: "en-IE", GBP: "en-GB" };

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>("BDT");
  const [rates, setRates] = useState<Record<string, number>>({ BDT: 1 });
  const [rateDate, setRateDate] = useState("");
  const [rateLoading, setRateLoading] = useState(true);
  const [rateError, setRateError] = useState("");

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        const supabase = getSupabase();
        const { data: auth } = await supabase.auth.getUser();
        if (auth.user) {
          const { data: profile } = await supabase.from("profiles").select("currency").eq("id", auth.user.id).maybeSingle();
          const saved = profile?.currency as CurrencyCode | undefined;
          if (active && saved && saved in symbols) setCurrencyState(saved);
        }

        let cached: RatePayload | null = null;
        try {
          const raw = window.localStorage.getItem(CACHE_KEY);
          if (raw) cached = JSON.parse(raw) as RatePayload;
        } catch { /* Ignore invalid browser cache. */ }

        if (cached?.result === "success" && cached.base_code === "BDT" && cached.rates) {
          if (active) {
            setRates({ ...cached.rates, BDT: 1 });
            setRateDate(cached.time_last_update_utc || "");
          }
        }

        const cacheFresh = Boolean(cached?.time_next_update_unix && cached.time_next_update_unix * 1000 > Date.now());
        if (!cacheFresh) {
          const response = await fetch("https://open.er-api.com/v6/latest/BDT");
          if (!response.ok) throw new Error("Exchange-rate service is temporarily unavailable.");
          const payload = await response.json() as RatePayload;
          if (payload.result !== "success" || payload.base_code !== "BDT" || !payload.rates) throw new Error("A valid BDT exchange-rate response was not received.");
          if (active) {
            setRates({ ...payload.rates, BDT: 1 });
            setRateDate(payload.time_last_update_utc || "");
            setRateError("");
          }
          try { window.localStorage.setItem(CACHE_KEY, JSON.stringify(payload)); } catch { /* Cache is optional. */ }
        }
      } catch (error) {
        if (active) {
          setRateError(error instanceof Error ? error.message : "Exchange rates could not be loaded.");
          if (!rateDate) setRates({ BDT: 1 });
        }
      } finally {
        if (active) setRateLoading(false);
      }
    }
    initialize();
    return () => { active = false; };
  }, []);

  const value = useMemo<CurrencyContextValue>(() => {
    const rate = rates[currency];
    const fromBase = (amount: number) => currency === "BDT" ? amount : typeof rate === "number" && rate > 0 ? amount * rate : Number.NaN;
    const toBase = (amount: number) => currency === "BDT" ? amount : typeof rate === "number" && rate > 0 ? amount / rate : Number.NaN;
    const formatMoney = (amount: number) => {
      const converted = fromBase(amount);
      if (!Number.isFinite(converted)) return "Rate unavailable";
      return new Intl.NumberFormat(locales[currency], {
        style: "currency", currency, maximumFractionDigits: currency === "BDT" ? 0 : 2,
      }).format(converted);
    };
    return { currency, setCurrency: setCurrencyState, formatMoney, fromBase, toBase, symbol: symbols[currency], rateDate, rateLoading, rateError };
  }, [currency, rates, rateDate, rateLoading, rateError]);

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error("useCurrency must be used inside CurrencyProvider.");
  return context;
}
