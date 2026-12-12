"use client";

import AppNavigation from "../components/app-navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, ArrowRight, BadgeCheck, Bell, CalendarDays, Check, ChevronRight,
  CircleHelp, Download, FileSpreadsheet, Globe2, LockKeyhole, LogOut, Moon,
  Palette, ShieldCheck, Sparkles, Sun, UserRound, Wallet, X,
} from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import PageLoader from "../components/page-loader";
import { useCurrency, type CurrencyCode } from "@/lib/currency-context";
import { useThemePreference, type ThemePreference } from "@/lib/theme-context";

const currencies = [
  { code: "BDT", label: "BDT (৳) · Bangladeshi Taka" },
  { code: "USD", label: "USD ($) · US Dollar" },
  { code: "INR", label: "INR (₹) · Indian Rupee" },
  { code: "EUR", label: "EUR (€) · Euro" },
  { code: "GBP", label: "GBP (£) · British Pound" },
] as const;

type ToggleProps = { checked: boolean; onChange: (v: boolean) => void; label: string };
function Toggle({ checked, onChange, label }: ToggleProps) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-emerald-500" : "bg-slate-200"}`}>
    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${checked ? "translate-x-[22px]" : "translate-x-0.5"}`} />
  </button>;
}
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="mb-5">
    <h2 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-[.16em] text-slate-400">{title}</h2>
    <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_3px_18px_rgba(15,23,42,.035)]">{children}</div>
  </section>;
}
function Row({ icon: Icon, title, subtitle, right, onClick, danger = false }: {
  icon: React.ElementType; title: string; subtitle?: string; right?: React.ReactNode; onClick?: () => void; danger?: boolean;
}) {
  const body = <><span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${danger ? "bg-rose-50 text-rose-500" : "bg-slate-50 text-slate-500"}`}><Icon size={17}/></span>
    <span className="min-w-0 flex-1 text-left"><span className={`block text-[13px] font-semibold ${danger ? "text-rose-600" : "text-slate-800"}`}>{title}</span>{subtitle && <span className="mt-0.5 block text-[11px] leading-4 text-slate-400">{subtitle}</span>}</span>
    {right ?? (onClick ? <ChevronRight size={17} className="shrink-0 text-slate-300"/> : null)}</>;
  return <div className="border-b border-slate-100 last:border-b-0">{onClick ? <button type="button" onClick={onClick} className="flex min-h-[64px] w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-50/80">{body}</button> : <div className="flex min-h-[64px] items-center gap-3 px-4 py-3">{body}</div>}</div>;
}

export default function SettingsPage() {
  const router = useRouter();
  const { setCurrency: setGlobalCurrency, currency: globalCurrency, rateDate, rateLoading, rateError } = useCurrency();
  const { theme, setTheme } = useThemePreference();
  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [editName, setEditName] = useState(false);
  const [currency, setCurrency] = useState<CurrencyCode>(globalCurrency);
  const [createdAt, setCreatedAt] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [notifications, setNotifications] = useState({ alerts: true, digest: false, reports: true });
  const [aiInsights, setAiInsights] = useState(true);
  const [rollover, setRollover] = useState(false);
  const [cycleDay, setCycleDay] = useState("1");
  const [showSecurityInfo, setShowSecurityInfo] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const supabase = getSupabase();
      const { data, error: authError } = await supabase.auth.getUser();
      if (authError || !data.user) { router.replace("/login"); return; }
      if (!active) return;
      const user = data.user;
      setUserId(user.id); setEmail(user.email ?? "");
      setUsername(String(user.user_metadata?.username || ""));
      setFullName(String(user.user_metadata?.full_name || ""));
      setCreatedAt(user.created_at || "");
      const { data: profile, error: profileError } = await supabase.from("profiles").select("full_name,currency").eq("id", user.id).maybeSingle();
      if (profileError) console.error("FABLE profile load:", profileError.message);
      else if (profile) { setFullName(profile.full_name || String(user.user_metadata?.full_name || "")); setCurrency((profile.currency || "BDT") as CurrencyCode); }
      try {
        const n = localStorage.getItem("fable-notification-preferences");
        if (n) setNotifications({ alerts: true, digest: false, reports: true, ...JSON.parse(n) });
        const a = localStorage.getItem("fable-ai-insights");
        if (a !== null) setAiInsights(a === "true");
        const b = localStorage.getItem("fable-budget-preferences");
        if (b) { const p = JSON.parse(b); setRollover(Boolean(p.rollover)); setCycleDay(String(p.cycleDay || "1")); }
      } catch {}
      if (active) setReady(true);
    }
    load().catch((e) => { if (active) { setError(e instanceof Error ? e.message : "Could not load account settings."); setReady(true); } });
    return () => { active = false; };
  }, [router]);

  async function saveProfile() {
    if (!userId || !fullName.trim()) return;
    setBusy(true); setError(""); setMessage("");
    const supabase = getSupabase();
    const { data: updatedProfile, error: profileError } = await supabase.from("profiles")
      .update({ full_name: fullName.trim(), currency }).eq("id", userId).select("id").maybeSingle();
    if (profileError || !updatedProfile) {
      setError(profileError?.message || "Profile record not found. Please sign out and sign in again, then retry.");
      setBusy(false); return;
    }
    setGlobalCurrency(currency);
    const { error: authError } = await supabase.auth.updateUser({ data: { full_name: fullName.trim(), username } });
    if (authError) setError("Profile saved, but account display details could not be refreshed: " + authError.message);
    else { setMessage("Profile and currency preferences saved."); setEditName(false); }
    setBusy(false);
  }

  function updateNotifications(next: typeof notifications) {
    setNotifications(next);
    try { localStorage.setItem("fable-notification-preferences", JSON.stringify(next)); } catch {}
  }
  function updateBudget(next: { rollover: boolean; cycleDay: string }) {
    setRollover(next.rollover); setCycleDay(next.cycleDay);
    try { localStorage.setItem("fable-budget-preferences", JSON.stringify(next)); } catch {}
  }

  async function exportCsv() {
    setError(""); setMessage("");
    const { data, error: exportError } = await getSupabase().from("transactions")
      .select("id,type,amount,description,transaction_date,deleted_at").eq("user_id", userId)
      .is("deleted_at", null).order("transaction_date", { ascending: false });
    if (exportError) { setError("Could not export transactions: " + exportError.message); return; }
    const rows = [["Date", "Type", "Amount (BDT)", "Description"], ...(data || []).map((r: any) => [
      r.transaction_date || "", r.type || "", String(r.amount ?? ""),
      String(r.description || "").replaceAll(String.fromCharCode(13), " ").replaceAll(String.fromCharCode(10), " "),
    ])];
    const csv = rows.map(row => row.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\\r\\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a");
    a.href = url; a.download = "fable-financial-data.csv"; a.click(); URL.revokeObjectURL(url);
    setMessage("Your CSV export has been prepared.");
  }

  async function resetPassword() {
    if (!email) return;
    const { error: resetError } = await getSupabase().auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + "/login" });
    if (resetError) setError(resetError.message); else setMessage("Password reset link sent to your email.");
  }
  async function logout() {
    setBusy(true);
    const { error: signOutError } = await getSupabase().auth.signOut();
    if (signOutError) { setError(signOutError.message); setBusy(false); return; }
    router.replace("/login");
  }

  const initials = (fullName || username || email || "F").trim().slice(0, 1).toUpperCase();
  const memberSince = createdAt ? new Date(createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "—";
  const themeLabel = theme === "system" ? "Light Mode (Auto)" : theme === "light" ? "Light Mode" : "Dark Mode";

  return <main className="fable-settings-page min-h-screen bg-[#f6f7f8] px-3 pb-28 pt-4 text-slate-800 sm:px-6 sm:pt-7 lg:pl-24">
    <AppNavigation/>
    {!ready && <PageLoader/>}
    <div className="mx-auto max-w-2xl">
      <header className="mb-5 flex items-center gap-3">
        <Link href="/" aria-label="Back to dashboard" className="grid h-9 w-9 place-items-center rounded-xl bg-white text-slate-600 shadow-sm"><ArrowLeft size={18}/></Link>
        <div className="min-w-0 flex-1"><h1 className="text-[20px] font-bold tracking-tight text-slate-900">Settings &amp; Profile</h1><p className="text-[10px] font-semibold tracking-[.15em] text-slate-400">FABLE SMART MONEY MANAGER</p></div>
        <button type="button" onClick={() => setEditName(v => !v)} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm">{editName ? "Cancel" : "Edit"}</button>
      </header>

      {error && <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</div>}
      {message && <div role="status" className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs text-emerald-700"><Check size={15}/>{message}</div>}

      <section className="mb-5 rounded-2xl border border-slate-100 bg-white p-4 shadow-[0_3px_18px_rgba(15,23,42,.04)] sm:p-5">
        <div className="flex items-center gap-3">
          <div className="relative grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-emerald-100 to-cyan-100 text-xl font-bold text-emerald-800">{initials}
            <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full border-2 border-white bg-emerald-500 text-white"><BadgeCheck size={11}/></span>
          </div>
          <div className="min-w-0 flex-1"><h2 className="truncate text-base font-bold text-slate-900">{fullName || username || "FABLE Member"}</h2><p className="truncate text-xs text-slate-500">{email}</p><span className="mt-1 inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">FABLE Member</span></div>
        </div>
        {editName && <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
          <label className="block text-[11px] font-semibold text-slate-500">Display name<input value={fullName} onChange={e=>setFullName(e.target.value)} maxLength={80} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-emerald-400"/></label>
          <div className="rounded-xl bg-slate-50 px-3 py-2.5 text-xs text-slate-500">Username · @{username || "not set"} <span className="float-right">Email verified by sign-in</span></div>
          <button type="button" onClick={saveProfile} disabled={busy || !fullName.trim()} className="w-full rounded-xl bg-emerald-600 py-3 text-xs font-bold text-white disabled:opacity-50">{busy ? "Saving…" : "Save profile"}</button>
        </div>}
        <div className="mt-4 grid grid-cols-3 divide-x divide-slate-100 border-t border-slate-100 pt-4">
          <div className="px-1"><p className="text-[9px] uppercase tracking-wide text-slate-400">Member since</p><p className="mt-1 text-xs font-bold text-slate-700">{memberSince}</p></div>
          <div className="px-2"><p className="text-[9px] uppercase tracking-wide text-slate-400">Account tier</p><p className="mt-1 text-xs font-bold text-slate-700">Standard</p></div>
          <div className="px-2"><p className="text-[9px] uppercase tracking-wide text-slate-400">Linked accounts</p><p className="mt-1 text-xs font-bold text-slate-700">0 linked</p></div>
        </div>
      </section>

      <Section title="Account & Security">
        <Row icon={UserRound} title="Personal information" subtitle="Update your display name and account identity" onClick={() => setEditName(v => !v)}/>
        <Row icon={LockKeyhole} title="Password & sign-in security" subtitle="Send a secure password reset link" onClick={resetPassword}/>
        <Row icon={ShieldCheck} title="Biometric ID & two-factor authentication" subtitle="Additional sign-in protection · Not available yet" right={<span className="rounded-full bg-slate-100 px-2 py-1 text-[9px] font-semibold text-slate-400">Coming soon</span>}/>
        <Row icon={Bell} title="Notification preferences" subtitle="Alerts, daily digest and monthly reports"/>
        <div className="space-y-0 border-t border-slate-100 bg-slate-50/60 px-4">
          {([["alerts","Transaction alerts"],["digest","Daily digest"],["reports","Monthly reports"]] as const).map(([key,label])=><div key={key} className="flex min-h-11 items-center justify-between gap-3 border-b border-slate-100 last:border-0"><span className="text-xs text-slate-600">{label}</span><Toggle label={label} checked={notifications[key]} onChange={v=>updateNotifications({...notifications,[key]:v})}/></div>)}
          <p className="py-2 text-[10px] text-slate-400">Preferences are saved on this device. Push/email delivery controls are not connected yet.</p>
        </div>
      </Section>

      <Section title="Preferences">
        <Row icon={Globe2} title="Currency & language" subtitle="English · App language" right={<select aria-label="Currency" value={currency} onChange={e=>{setCurrency(e.target.value as CurrencyCode);}} className="max-w-[145px] rounded-lg border-0 bg-slate-50 py-2 pl-2 pr-1 text-right text-[11px] font-semibold text-slate-600 outline-none">{currencies.map(c=><option key={c.code} value={c.code}>{c.code} ({c.code==="BDT"?"৳":c.code==="USD"?"$":c.code==="INR"?"₹":c.code==="EUR"?"€":"£"})</option>)}</select>}/>
        <div className="px-4 pb-3"><p className="text-[10px] leading-4 text-slate-400">{rateLoading ? "Loading exchange rates…" : rateError || (rateDate ? "Daily reference exchange rates loaded." : "Currency display preference.")} {rateDate ? "Rate date: " + rateDate : ""}</p><button type="button" onClick={saveProfile} disabled={busy || currency===globalCurrency && !editName} className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-700 disabled:opacity-40">{busy ? "Saving…" : "Save currency"}</button></div>
        <Row icon={Palette} title="Appearance" subtitle="Choose your preferred app theme" right={<select aria-label="Theme" value={theme} onChange={e=>setTheme(e.target.value as ThemePreference)} className="max-w-[135px] rounded-lg border-0 bg-slate-50 py-2 pl-2 pr-1 text-right text-[11px] font-semibold text-slate-600 outline-none"><option value="system">Light (Auto)</option><option value="light">Light Mode</option><option value="dark">Dark Mode</option></select>}/>
        <Row icon={CalendarDays} title="Budget cycle & rollover" subtitle="Monthly budget start and unused balance"/>
        <div className="bg-slate-50/60 px-4 py-3"><label className="flex items-center justify-between gap-3 text-xs text-slate-600">Budget starts on<select value={cycleDay} onChange={e=>updateBudget({rollover,cycleDay:e.target.value})} className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs font-semibold"><option value="1">1st of every month</option><option value="5">5th of every month</option><option value="15">15th of every month</option><option value="25">25th of every month</option></select></label><div className="mt-3 flex items-center justify-between gap-3"><span className="text-xs text-slate-600">Roll over unused budget</span><Toggle label="Roll over unused budget" checked={rollover} onChange={v=>updateBudget({rollover:v,cycleDay})}/></div><p className="mt-2 text-[10px] text-slate-400">Saved as a preference on this device; budget calculations currently remain calendar-month based.</p></div>
        <Row icon={Sparkles} title="FABLE AI Insights" subtitle="Personalized saving recommendations" right={<Toggle label="FABLE AI Insights" checked={aiInsights} onChange={v=>{setAiInsights(v);try{localStorage.setItem("fable-ai-insights",String(v));}catch{}}}/>}/>
      </Section>

      <Section title="Data & Support">
        <Row icon={Download} title="Export financial data" subtitle="Download your transactions as a CSV file" onClick={exportCsv}/>
        <Row icon={FileSpreadsheet} title="Excel & PDF reports" subtitle="Additional export formats are not available yet" right={<span className="rounded-full bg-slate-100 px-2 py-1 text-[9px] font-semibold text-slate-400">Coming soon</span>}/>
        <Row icon={CircleHelp} title="Help & support" subtitle="Support options and common questions" onClick={() => setShowSecurityInfo(v=>!v)}/>
        {showSecurityInfo && <div className="bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-500">For account access issues, use the password reset option above. More help resources will be added here.</div>}
        <Row icon={ShieldCheck} title="Terms & privacy" subtitle="Privacy and account data information" onClick={() => setShowSecurityInfo(v=>!v)}/>
      </Section>

      <button type="button" onClick={logout} disabled={busy} className="mb-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-rose-100 bg-rose-50 text-sm font-bold text-rose-600 transition hover:bg-rose-100 disabled:opacity-50"><LogOut size={17}/>{busy ? "Signing out…" : "Log Out"}</button>
      <p className="pb-5 text-center text-[10px] text-slate-400">FABLE SMART MONEY MANAGER · Your finances, clearly.</p>
    </div>
  </main>;
}
