"use client";

import FableLogo from "./fable-logo";

export default function PageLoader() {
  return (
    <main className="fable-luxury-loader" role="status" aria-live="polite" aria-label="FABLE is loading">
      <div className="fable-luxury-loader-content">
        <div className="fable-luxury-logo-ring">
          <FableLogo size={76} />
        </div>
        <div className="fable-luxury-wordmark">FABLE</div>
        <p className="fable-luxury-tagline">SMART MONEY MANAGER</p>
        <div className="fable-luxury-loading-row">
          <span className="fable-luxury-spinner" aria-hidden="true" />
          <span>আপনার Workspace প্রস্তুত হচ্ছে</span>
        </div>
        <div className="fable-luxury-track"><span /></div>
      </div>
      <p className="fable-luxury-footer">YOUR MONEY. YOUR CONTROL.</p>
    </main>
  );
}
