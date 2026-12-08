"use client";

import { Wallet, Sparkles } from "lucide-react";

export default function PageLoader() {
  return (
    <div className="finora-loading-screen" role="status" aria-live="polite" aria-label="Loading page">
      <div className="finora-loader-brand">
        <div className="finora-loader-icon"><Wallet size={25}/></div>
        <div><p className="text-lg font-bold tracking-[0.22em] text-white">FINORA</p><p className="text-[9px] tracking-[0.24em] text-slate-500">SMART MONEY MANAGER</p></div>
      </div>
      <div className="finora-loader-orbit"><div className="finora-loader-core"><Sparkles size={24}/></div></div>
      <h2 className="mt-7 text-lg font-semibold text-white">Preparing your workspace</h2>
      <p className="mt-2 text-xs text-slate-400">Securely loading your financial data…</p>
      <div className="mt-8 w-full max-w-sm space-y-3">
        <div className="finora-skeleton h-16 rounded-2xl"/>
        <div className="grid grid-cols-2 gap-3"><div className="finora-skeleton h-24 rounded-2xl"/><div className="finora-skeleton h-24 rounded-2xl"/></div>
        <div className="finora-skeleton h-32 rounded-2xl"/>
      </div>
      <div className="mt-7 h-1 w-36 overflow-hidden rounded-full bg-white/10"><div className="finora-loader-progress h-full rounded-full bg-[#52e0b5]"/></div>
    </div>
  );
}
