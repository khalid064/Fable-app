"use client";

export default function PageLoader() {
  return (
    <main className="fable-dots-loader" role="status" aria-live="polite" aria-label="FABLE is loading">
      <div className="fable-dots-brand">
        <span className="fable-dots-wordmark">FABLE</span>
      </div>
      <p className="fable-dots-message">লোড হচ্ছে</p>
      <span className="fable-loading-dots" aria-hidden="true"><i /><i /><i /></span>
    </main>
  );
}
