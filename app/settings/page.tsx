"use client";

import AppNavigation from "../components/app-navigation";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, CircleUserRound, Coins, Save, ShieldCheck, Wallet } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import PageLoader from "../components/page-loader";
import { useCurrency, type CurrencyCode } from "@/lib/currency-context";
import { useThemePreference, type ThemePreference } from "@/lib/theme-context";
import { Sun } from "lucide-react";

const currencies = [
  { code: "BDT", label: "Bangladeshi Taka (৳)" },
  { code: "USD", label: "US Dollar ($)" },
  { code: "INR", label: "Indian Rupee (₹)" },
  { code: "EUR", label: "Euro (€)" },
  { code: "GBP", label: "British Pound (£)" },
];

export default function SettingsPage() {
  const router = useRouter();
  const { setCurrency: setGlobalCurrency, rateDate, rateLoading, rateError } = useCurrency();
  const { theme, setTheme } = useThemePreference();
  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [currency, setCurrency] = useState("BDT");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const supabase = getSupabase();
      const { data, error: authError } = await supabase.auth.getUser();
      if (authError || !data.user) { router.replace("/login"); return; }
      if (!active) return;
      const user = data.user;
      setUserId(user.id);
      setEmail(user.email ?? "");
      setUsername(String(user.user_metadata?.username || ""));
      setFullName(String(user.user_metadata?.full_name || ""));
      const { data: profile, error: profileError } = await supabase
        .from("profiles").select("full_name,currency").eq("id", user.id).maybeSingle();
      if (profileError) {
        console.error("FABLE profile load:", profileError.message);
      } else if (profile) {
        setFullName(profile.full_name || String(user.user_metadata?.full_name || ""));
        setCurrency(profile.currency || "BDT");
      }
      if (active) setReady(true);
    }
    load().catch((e) => { if (active) { setError(e instanceof Error ? e.message : "Could not load account settings."); setReady(true); } });
    return () => { active = false; };
  }, [router]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId || !fullName.trim()) return;
    setBusy(true); setError(""); setMessage("");
    const supabase = getSupabase();
    // The profile row is created during signup. Update the existing row rather
    // than upserting, because profiles intentionally has no client INSERT policy.
    const { data: updatedProfile, error: profileError } = await supabase
      .from("profiles")
      .update({ full_name: fullName.trim(), currency })
      .eq("id", userId)
      .select("id")
      .maybeSingle();
    if (profileError || !updatedProfile) {
      setError(profileError?.message || "Your profile record was not found. Please sign out and sign in again, then retry.");
      setBusy(false);
      return;
    }
    setGlobalCurrency(currency as CurrencyCode);
    const { error: authError } = await supabase.auth.updateUser({
      data: { full_name: fullName.trim(), username },
    });
    if (authError) {
      setError("Profile saved, but account display details could not be refreshed: " + authError.message);
    } else {
      setMessage("Your settings have been saved.");
    }
    setBusy(false);
  }

  return (
    <main className="min-h-screen px-4 py-5 sm:px-7 lg:px-10 lg:py-8 lg:pl-24">
      <AppNavigation />
      {!ready && <PageLoader />}
      <div className="mx-auto max-w-4xl">
        <header className="mb-8">
          <Link href="/" className="mb-4 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-[#72edc5]"><ArrowLeft size={16}/> Dashboard</Link>
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-[#52e0b5] text-[#07151a]"><Wallet size={22}/></div>
            <div><p className="text-xs font-semibold tracking-[0.2em] text-[#72edc5]">FABLE · ACCOUNT</p><h1 className="text-2xl font-semibold sm:text-3xl">Settings</h1></div>
          </div>
          <p className="mt-3 text-sm text-slate-400">Manage your profile and personal preferences.</p>
        </header>

        {error && <p role="alert" className="mb-5 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
        {message && <p role="status" className="mb-5 flex items-center gap-2 rounded-xl border border-[#52e0b5]/20 bg-[#52e0b5]/[0.07] p-3 text-sm text-[#72edc5]"><Check size={17}/>{message}</p>}

        <form onSubmit={save} className="space-y-5">
          <section className="finora-card rounded-2xl p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3"><CircleUserRound className="text-[#72edc5]" size={20}/><div><h2 className="font-semibold">Personal profile</h2><p className="mt-1 text-xs text-slate-500">Your account identity inside FABLE.</p></div></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs text-slate-400">Full name<input required maxLength={80} value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Your full name" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white outline-none focus:border-[#52e0b5]/60"/></label>
              <label className="block text-xs text-slate-400">Username<div className="mt-2 flex items-center rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-slate-400"><span className="mr-1 text-slate-600">@</span>{username || "Not set"}</div><span className="mt-1 block text-[10px] text-slate-600">Username is currently managed from account registration.</span></label>
              <label className="block text-xs text-slate-400 sm:col-span-2">Email address<input readOnly value={email} className="mt-2 w-full cursor-not-allowed rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3 text-sm text-slate-500"/></label>
            </div>
          </section>

          <section className="finora-card rounded-2xl p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3"><Sun className="text-[#72edc5]" size={20}/><div><h2 className="font-semibold">Appearance</h2><p className="mt-1 text-xs text-slate-500">Choose how FABLE looks on this device.</p></div></div>
            <label className="block max-w-md text-xs text-slate-400">Theme preference
              <select value={theme} onChange={e=>setTheme(e.target.value as ThemePreference)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white outline-none focus:border-[#52e0b5]/60">
                <option value="system">System default</option><option value="light">Light mode</option><option value="dark">Dark mode</option>
              </select>
            </label>
            <p className="mt-3 text-xs leading-5 text-slate-500">Your choice is saved on this device. System default follows your device appearance setting.</p>
          </section>

          <section className="finora-card rounded-2xl p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3"><Coins className="text-[#72edc5]" size={20}/><div><h2 className="font-semibold">Regional preferences</h2><p className="mt-1 text-xs text-slate-500">Choose the currency used for your money display.</p></div></div>
            <label className="block max-w-md text-xs text-slate-400">Display currency<select value={currency} onChange={e=>setCurrency(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white outline-none focus:border-[#52e0b5]/60">{currencies.map(item=><option key={item.code} value={item.code}>{item.label}</option>)}</select></label>
            <p className="mt-3 text-xs leading-5 text-slate-500">Your saved records remain stored in BDT. FABLE converts them using the latest daily reference rate (including older records). New amounts entered here are converted back to BDT before saving. These are indicative rates, not bank or payment quotes.</p>
          <p className="mt-2 text-[11px] leading-5 text-slate-500">{rateLoading ? "Loading exchange rates…" : rateError ? rateError : rateDate ? `Rate last updated: ${new Date(rateDate).toLocaleString()}` : "Using BDT as the base currency."} · Daily reference rates by <a href="https://github.com/fawazahmed0/exchange-api" target="_blank" rel="noreferrer" className="text-[#72edc5] underline">fawazahmed0 Exchange API</a>. Rates are indicative, not bank or payment quotes.</p>
          </section>

          <section className="finora-card flex items-start gap-3 rounded-2xl p-5 sm:p-6">
            <ShieldCheck className="mt-0.5 shrink-0 text-[#72edc5]" size={20}/>
            <div><h2 className="font-semibold">Account privacy</h2><p className="mt-1 text-xs leading-5 text-slate-500">Your financial records are associated with your signed-in account. Never share your password or verification links with anyone.</p></div>
          </section>

          <div className="flex justify-end"><button disabled={!ready || busy || !fullName.trim()} className="inline-flex items-center gap-2 rounded-xl bg-[#52e0b5] px-5 py-3 text-sm font-bold text-[#07151a] disabled:cursor-not-allowed disabled:opacity-50"><Save size={17}/>{busy ? "Saving…" : "Save settings"}</button></div>
        </form>
        <p className="py-7 text-center text-[11px] text-slate-600">FABLE · Personal account settings</p>
      </div>
    </main>
  );
}
