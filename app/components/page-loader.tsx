"use client";

import { useEffect, useState } from "react";

const stages = [
  "Fetching latest transactions...",
  "Calculating monthly budgets...",
  "Generating smart insights...",
];
const details = [
  "Syncing transactions & updating your overview",
  "Reviewing budgets and spending patterns",
  "Preparing your financial dashboard",
];

export default function PageLoader() {
  const [stage, setStage] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setStage((current) => (current + 1) % stages.length), 2200);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="finora-loading-screen fable-sync-screen" role="status" aria-live="polite" aria-label="Analyzing your finances">
      <div className="finora-loading-wrap fable-sync-wrap">
        <header className="fable-sync-brand">
          <div className="fable-sync-wordmark">FABLE</div>
          <div className="fable-sync-brand-status"><span className="fable-sync-live-dot"/> ANALYZING YOUR FINANCES...</div>
        </header>

        <section className="fable-sync-hero" aria-hidden="true">
          <div className="fable-orbit fable-orbit-one"/>
          <div className="fable-orbit fable-orbit-two"/>
          <div className="fable-orbit fable-orbit-three"/>
          <span className="fable-particle fable-particle-one">✦</span>
          <span className="fable-particle fable-particle-two">$</span>
          <span className="fable-particle fable-particle-three">✧</span>
          <span className="fable-particle fable-particle-four">✦</span>
          <span className="fable-orbit-coin fable-orbit-coin-one">¢</span>
          <span className="fable-orbit-coin fable-orbit-coin-two">$</span>
          <div className="fable-piggy-glow"/>
          <div className="fable-piggy">
            <svg viewBox="0 0 220 170" role="img" aria-label="Piggy bank with a growing plant">
              <defs>
                <linearGradient id="fablePig" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f8fffd"/><stop offset=".52" stopColor="#b8f5e4"/><stop offset="1" stopColor="#55cfa9"/></linearGradient>
                <linearGradient id="fableCoin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff0a6"/><stop offset="1" stopColor="#d99a28"/></linearGradient>
                <filter id="fableShadow"><feDropShadow dx="0" dy="9" stdDeviation="7" floodColor="#020817" floodOpacity=".3"/></filter>
              </defs>
              <ellipse cx="108" cy="146" rx="65" ry="9" fill="#020817" opacity=".22"/>
              <g filter="url(#fableShadow)">
                <path d="M61 49 48 29Q45 23 52 25L82 40M139 41l23-18q7-4 7 4l-7 29" fill="url(#fablePig)" stroke="#8ce6c9" strokeWidth="3"/>
                <path d="M54 76Q48 55 69 48Q106 31 146 48Q171 59 171 91Q171 124 143 136Q110 150 75 133Q48 120 54 76Z" fill="url(#fablePig)" stroke="#e4fff6" strokeWidth="3"/>
                <path d="M74 133 70 146Q68 152 80 152L91 151 94 137M135 137 139 149Q140 154 151 152L160 150 153 130" fill="#64c9a8"/>
                <ellipse cx="164" cy="91" rx="24" ry="17" fill="#d7fff1" stroke="#8ce6c9" strokeWidth="3"/>
                <ellipse cx="171" cy="92" rx="4" ry="3" fill="#58b996"/>
                <circle cx="133" cy="73" r="4" fill="#173d3a"/>
                <path d="M101 43h30" stroke="#238c70" strokeWidth="5" strokeLinecap="round"/>
                <path d="M96 42v-8" stroke="#238c70" strokeWidth="3" strokeLinecap="round"/>
                <path d="M113 43V32" stroke="#238c70" strokeWidth="3" strokeLinecap="round"/>
              </g>
              <g transform="translate(111 27)">
                <path d="M0 0v-18" stroke="#168b63" strokeWidth="4" strokeLinecap="round"/>
                <path d="M0-9Q-22-27-26-10Q-18 0 0-5" fill="#43c98c"/>
                <path d="M0-13Q18-34 27-18Q25-5 0-7" fill="#75e0a6"/>
                <path d="M0-1Q-4-13-13-12" fill="none" stroke="#b7f5d0" strokeWidth="2"/>
              </g>
              <g transform="translate(37 64) rotate(-18)"><ellipse cx="0" cy="0" rx="12" ry="15" fill="url(#fableCoin)" stroke="#ffdf75" strokeWidth="2"/><path d="M0-8v16M-4-4h7q4 0 2 4h-8q-3 4 2 4h6" fill="none" stroke="#a86c16" strokeWidth="2" strokeLinecap="round"/></g>
            </svg>
          </div>
        </section>

        <section className="fable-sync-progress">
          <div className="fable-sync-progress-label"><span>Preparing your workspace</span><span className="fable-sync-indicator">SYNCING</span></div>
          <div className="fable-sync-progress-track"><span/></div>
          <p className="fable-sync-stage">{stages[stage]}</p>
          <p className="fable-sync-detail">{details[stage]} <span className="fable-sync-rotate">↻</span></p>
        </section>

        <section className="fable-sync-preview" aria-hidden="true">
          <div className="fable-sync-preview-heading"><span/><i/></div>
          <div className="fable-sync-preview-cards"><div/><div/><div/></div>
          <div className="fable-sync-preview-chart"><span/><i/><i/><i/><i/><i/><i/><i/><i/></div>
        </section>

        <footer className="fable-sync-trust"><span className="fable-sync-lock">◇</span><span>Secure connection</span><i/> <span>Loading financial data safely</span></footer>
      </div>
    </div>
  );
}
