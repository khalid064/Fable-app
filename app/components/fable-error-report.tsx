"use client";

import { useEffect, useMemo, useState } from "react";

type Props = {
  error: Error & { digest?: string };
  reset?: () => void;
  global?: boolean;
};

export default function FableErrorReport({ error, reset, global = false }: Props) {
  const [runtimeError, setRuntimeError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      const detail = event.error instanceof Error
        ? event.error.stack || event.error.message
        : event.message || "Unknown window error";
      setRuntimeError((current) => current || detail);
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const detail = reason instanceof Error
        ? reason.stack || reason.message
        : String(reason ?? "Unknown promise rejection");
      setRuntimeError((current) => current || detail);
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  const report = useMemo(() => [
    "FABLE Android Runtime Error Report",
    "Time: " + new Date().toISOString(),
    "URL: " + (typeof window !== "undefined" ? window.location.href : "unavailable"),
    "User agent: " + (typeof navigator !== "undefined" ? navigator.userAgent : "unavailable"),
    "Error message: " + (error?.message || "No message"),
    "Digest: " + (error?.digest || "none"),
    "Error stack:",
    error?.stack || "No stack available",
    "Additional browser error:",
    runtimeError || "None captured",
  ].join("\n"), [error, runtimeError]);

  async function copyReport() {
    try {
      await navigator.clipboard.writeText(report);
      setCopied(true);
    } catch {
      const area = document.createElement("textarea");
      area.value = report;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(area);
      setCopied(ok);
    }
  }

  return (
    <main style={{ minHeight: "100vh", background: "#0b1020", color: "#f4f6fb", display: "grid", placeItems: "center", padding: "24px", fontFamily: "Arial, sans-serif" }}>
      <section style={{ width: "100%", maxWidth: 560, border: "1px solid #29334b", borderRadius: 20, padding: 24, background: "#121a2d", boxSizing: "border-box" }}>
        <div style={{ color: "#8da7ff", fontSize: 13, fontWeight: 700, letterSpacing: 3 }}>FABLE</div>
        <h1 style={{ fontSize: 23, margin: "12px 0 8px" }}>App চালু হতে সমস্যা হয়েছে</h1>
        <p style={{ color: "#aab5ca", lineHeight: 1.6, fontSize: 14 }}>
          আসল সমস্যাটি শনাক্ত করতে নিচের Error Report কপি করে আমাদের পাঠাও।
        </p>
        <div style={{ background: "#080d19", border: "1px solid #303b54", borderRadius: 12, padding: 14, margin: "18px 0", overflowWrap: "anywhere" }}>
          <div style={{ color: "#ffb4a8", fontSize: 12, marginBottom: 8 }}>ERROR MESSAGE</div>
          <code style={{ whiteSpace: "pre-wrap", color: "#e7ebf5", fontSize: 12 }}>{error?.message || "Unknown application error"}</code>
          {error?.digest ? <p style={{ color: "#9ba8bf", fontSize: 11, marginBottom: 0 }}>Code: {error.digest}</p> : null}
        </div>
        <button onClick={copyReport} style={{ width: "100%", border: 0, borderRadius: 11, padding: "13px 16px", background: "#6685ff", color: "white", fontWeight: 700, fontSize: 14 }}>
          {copied ? "Copied — এখন Report পাঠাও" : "Copy Error Details"}
        </button>
        {reset ? <button onClick={() => reset()} style={{ width: "100%", marginTop: 10, border: "1px solid #3b4965", borderRadius: 11, padding: "12px 16px", background: "transparent", color: "#e5eaf5", fontSize: 14 }}>আবার চেষ্টা করো</button> : <button onClick={() => window.location.reload()} style={{ width: "100%", marginTop: 10, border: "1px solid #3b4965", borderRadius: 11, padding: "12px 16px", background: "transparent", color: "#e5eaf5", fontSize: 14 }}>Reload FABLE</button>}
        <p style={{ color: "#74819a", fontSize: 11, lineHeight: 1.5, marginTop: 16 }}>Report-এ app URL, device/browser তথ্য ও error stack থাকবে। পাঠানোর আগে চাইলে দেখে নিতে পারো।</p>
        <details style={{ marginTop: 12, color: "#9eabc2" }}>
          <summary style={{ cursor: "pointer", fontSize: 12 }}>সম্পূর্ণ Error Report দেখো</summary>
          <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontSize: 10, maxHeight: 220, overflow: "auto", background: "#080d19", padding: 10, borderRadius: 8 }}>{report}</pre>
        </details>
      </section>
    </main>
  );
}
