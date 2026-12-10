"use client";

import { ArrowUpRight, Wallet } from "lucide-react";

export default function PageLoader() {
  return (
    <div className="finora-loading-screen" role="status" aria-live="polite" aria-label="Loading FINORA">
      <div className="finora-loading-wrap">
        <header className="finora-loading-header">
          <div className="finora-loader-icon"><Wallet size={23}/></div>
          <div>
            <p className="text-lg font-bold tracking-[0.22em] text-white">FINORA</p>
            <p className="text-[9px] tracking-[0.24em] text-slate-500">SMART MONEY MANAGER</p>
          </div>
          <span className="finora-secure-label"><span/> SECURE WORKSPACE</span>
        </header>

        <section className="finora-loading-copy">
          <p className="finora-loading-eyebrow">YOUR FINANCIAL SPACE</p>
          <h1>Getting everything<br className="sm:hidden"/> in order<span>...</span></h1>
          <p>Preparing your dashboard and syncing your latest information.</p>
        </section>

        <section className="finora-preview" aria-hidden="true">
          <div className="finora-preview-top">
            <div><div className="finora-skeleton finora-line-wide"/><div className="finora-skeleton finora-line-short"/></div>
            <div className="finora-preview-chip"><span/> LIVE DATA</div>
          </div>
          <div className="finora-preview-cards">
            <div className="finora-preview-card"><div className="finora-skeleton finora-line-short"/><div className="finora-skeleton finora-value-line"/><div className="finora-skeleton finora-line-tiny"/></div>
            <div className="finora-preview-card"><div className="finora-skeleton finora-line-short"/><div className="finora-skeleton finora-value-line"/><div className="finora-skeleton finora-line-tiny"/></div>
            <div className="finora-preview-card finora-preview-card-accent"><div className="finora-skeleton finora-line-short"/><div className="finora-skeleton finora-value-line"/><div className="finora-skeleton finora-line-tiny"/></div>
          </div>
          <div className="finora-preview-chart">
            <div className="finora-chart-heading"><div className="finora-skeleton finora-line-short"/><div className="finora-skeleton finora-line-tiny"/></div>
            <div className="finora-chart-bars">
              <i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/>
            </div>
          </div>
          <div className="finora-preview-bottom"><div className="finora-skeleton finora-line-short"/><div className="finora-skeleton finora-line-short"/></div>
        </section>

        <footer className="finora-loading-footer">
          <div className="finora-loading-status"><span className="finora-status-pulse"/> <span>Preparing your workspace</span></div>
          <div className="finora-loading-track"><div/></div>
          <div className="finora-loading-footnote">YOUR MONEY. CLEARER.</div>
        </footer>
      </div>
    </div>
  );
}
