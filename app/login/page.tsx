"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabase, setRememberMe } from "@/lib/supabase";
import { Preferences } from "@capacitor/preferences";
import { Capacitor } from "@capacitor/core";
import FableLogo from "../components/fable-logo";
import { ArrowRight, Download, Eye, EyeOff, Fingerprint, LockKeyhole, Mail, ShieldCheck } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setপাসওয়ার্ড] = useState("");
  const [showপাসওয়ার্ড, setShowপাসওয়ার্ড] = useState(false);
  const [remember, setRemember] = useState(true);
  const [resetMode, setResetMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [messageError, setMessageError] = useState(false);
  const [showAppDownload, setShowAppDownload] = useState<boolean | null>(null);

  useEffect(() => {
    setShowAppDownload(!Capacitor.isNativePlatform());
    getSupabase().auth.getSession().then(({ data }) => { if (data.session) router.replace("/"); });
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(""); setMessageError(false);
    try {
      const supabase = getSupabase();
      if (resetMode) {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin + "/login" });
        if (error) throw error;
        setMessage("পাসওয়ার্ড পরিবর্তনের লিংক আপনার ইমেইলে পাঠানো হয়েছে।");
      } else {
        await setRememberMe(remember);
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        router.replace("/");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "সমস্যা হয়েছে। আবার চেষ্টা করুন।");
      setMessageError(true);
    } finally { setBusy(false); }
  }

  async function social(provider: "google" | "apple") {
    setBusy(true); setMessage(""); setMessageError(false);
    try {
      const { error } = await getSupabase().auth.signInWithOAuth({
        provider,
        options: { redirectTo: window.location.origin + "/" },
      });
      if (error) throw error;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "এই মুহূর্তে সোশ্যাল সাইন-ইন পাওয়া যাচ্ছে না।");
      setMessageError(true); setBusy(false);
    }
  }

  return (
    <main className="fable-auth-page">
      <div className="fable-auth-glow fable-auth-glow-a"/><div className="fable-auth-glow fable-auth-glow-b"/>
      <section className="fable-auth-shell">
        <Link href="/" className="fable-auth-brand">
          <span className="fable-auth-mark"><FableLogo size={30}/></span>
          <span><strong>FABLE</strong><small>SMART MONEY MANAGER</small></span>
        </Link>
        <div className="fable-auth-heading">
          <span className="fable-auth-kicker">আপনার অর্থ, আপনার নিয়ন্ত্রণে</span>
          <h1>{resetMode ? "পাসওয়ার্ড রিসেট করুন" : "আবার স্বাগতম"} {!resetMode && <span>👋</span>}</h1>
          <p>{resetMode ? "আপনার Account-এর ইমেইল দিন, আমরা নিরাপদ রিসেট লিংক পাঠাব।" : "আবার আপনাকে পেয়ে ভালো লাগছে। আপনার Account-এ প্রবেশ করুন।"}</p>
        </div>
        <form onSubmit={submit} className="fable-auth-form">
          <label className="fable-auth-label">ইমেইল ঠিকানা
            <span className="fable-auth-input-wrap"><Mail size={18}/><input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></span>
          </label>
          {!resetMode && <label className="fable-auth-label">পাসওয়ার্ড
            <span className="fable-auth-input-wrap"><LockKeyhole size={18}/><input type={showপাসওয়ার্ড?"text":"password"} required autoComplete="current-password" value={password} onChange={e=>setপাসওয়ার্ড(e.target.value)} placeholder="পাসওয়ার্ড লিখুন"/><button type="button" className="fable-auth-eye" onClick={()=>setShowপাসওয়ার্ড(v=>!v)} aria-label={showপাসওয়ার্ড?"পাসওয়ার্ড লুকান":"পাসওয়ার্ড দেখুন"}>{showপাসওয়ার্ড?<EyeOff size={18}/>:<Eye size={18}/>}</button></span>
          </label>}
          {!resetMode && <div className="fable-auth-options"><label className="fable-auth-check"><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)}/><span/>Remember me <small className="fable-auth-hint">এই ডিভাইসে লগইন রাখা হবে</small></label><button type="button" className="fable-auth-text-link" onClick={()=>{setResetMode(true);setMessage("");}}>Forgot Password?</button></div>}
          {message && <p role="status" className={messageError?"fable-auth-message is-error":"fable-auth-message"}>{message}</p>}
          <button disabled={busy} className="fable-auth-primary">{busy ? "অপেক্ষা করুন…" : resetMode ? "রিসেট লিংক পাঠান" : "Sign In"} <ArrowRight size={18}/></button>
          {resetMode && <button type="button" className="fable-auth-back" onClick={()=>{setResetMode(false);setMessage("");}}>Sign In-এ ফিরে যান</button>}
        </form>
        {!resetMode && <>
          <div className="fable-auth-biometric"><span className="fable-auth-bio-icon"><Fingerprint size={21}/></span><span><strong>দ্রুত Sign In</strong><small>ফেস আইডি ও ফিঙ্গারপ্রিন্ট <b>শীঘ্রই আসছে</b></small></span><ShieldCheck size={17} className="fable-auth-bio-shield"/></div>
          <div className="fable-auth-divider"><span/>অথবা এভাবে চালিয়ে যান<span/></div>
          <div className="fable-auth-social"><button type="button" disabled={busy} onClick={()=>social("google")}><b className="fable-google-g">G</b>Google</button><button type="button" disabled={busy} onClick={()=>social("apple")}><b className="fable-apple">●</b>Apple</button></div>
          <p className="fable-auth-switch">অ্যাকাউন্ট নেই? <Link href="/signup">Sign Up</Link></p>
          <div className="flex flex-wrap items-center justify-center gap-4"><Link href="/demo" className="fable-auth-demo">Demo Mode-এ FABLE দেখুন <ArrowRight size={14}/></Link>{showAppDownload && <a href="https://github.com/khalid064/Fable-app/releases/download/latest-apk/app-debug.apk" className="fable-auth-download"><Download size={17}/> <span><strong>Download FABLE App</strong><small>Get the Android app · APK</small></span><ArrowRight size={17}/></a>}</div>
        </>}
        <p className="fable-auth-footnote"><ShieldCheck size={13}/> আপনার আর্থিক তথ্য Account-এ সুরক্ষিত থাকে।</p>
      </section>
    </main>
  );
}
