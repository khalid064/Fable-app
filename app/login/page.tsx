"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import { ArrowRight, Eye, EyeOff, Fingerprint, LockKeyhole, Mail, ShieldCheck, Wallet } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [resetMode, setResetMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [messageError, setMessageError] = useState(false);

  useEffect(() => {
    getSupabase().auth.getSession().then(({ data }) => { if (data.session) router.replace("/"); });
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(""); setMessageError(false);
    try {
      const supabase = getSupabase();
      if (resetMode) {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin + "/login" });
        if (error) throw error;
        setMessage("Password reset link sent. Check your email inbox.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        router.replace("/");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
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
      setMessage(error instanceof Error ? error.message : "Social sign-in is not available right now.");
      setMessageError(true); setBusy(false);
    }
  }

  return (
    <main className="fable-auth-page">
      <div className="fable-auth-glow fable-auth-glow-a"/><div className="fable-auth-glow fable-auth-glow-b"/>
      <section className="fable-auth-shell">
        <Link href="/" className="fable-auth-brand">
          <span className="fable-auth-mark"><Wallet size={23}/></span>
          <span><strong>FABLE</strong><small>SMART MONEY MANAGER</small></span>
        </Link>
        <div className="fable-auth-heading">
          <span className="fable-auth-kicker">YOUR MONEY, IN HARMONY</span>
          <h1>{resetMode ? "Reset your password" : "Welcome Back"} {!resetMode && <span>👋</span>}</h1>
          <p>{resetMode ? "Enter your account email and we’ll send you a secure reset link." : "Good to see you again. Sign in to pick up where you left off."}</p>
        </div>
        <form onSubmit={submit} className="fable-auth-form">
          <label className="fable-auth-label">Email address
            <span className="fable-auth-input-wrap"><Mail size={18}/><input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></span>
          </label>
          {!resetMode && <label className="fable-auth-label">Password
            <span className="fable-auth-input-wrap"><LockKeyhole size={18}/><input type={showPassword?"text":"password"} required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password"/><button type="button" className="fable-auth-eye" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword?"Hide password":"Show password"}>{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></span>
          </label>}
          {!resetMode && <div className="fable-auth-options"><label className="fable-auth-check"><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)}/><span/>Remember me</label><button type="button" className="fable-auth-text-link" onClick={()=>{setResetMode(true);setMessage("");}}>Forgot Password?</button></div>}
          {message && <p role="status" className={messageError?"fable-auth-message is-error":"fable-auth-message"}>{message}</p>}
          <button disabled={busy} className="fable-auth-primary">{busy ? "Please wait…" : resetMode ? "Send reset link" : "Sign In"} <ArrowRight size={18}/></button>
          {resetMode && <button type="button" className="fable-auth-back" onClick={()=>{setResetMode(false);setMessage("");}}>Back to sign in</button>}
        </form>
        {!resetMode && <>
          <div className="fable-auth-biometric"><span className="fable-auth-bio-icon"><Fingerprint size={21}/></span><span><strong>Quick sign in</strong><small>Face ID & fingerprint <b>Coming soon</b></small></span><ShieldCheck size={17} className="fable-auth-bio-shield"/></div>
          <div className="fable-auth-divider"><span/>or continue with<span/></div>
          <div className="fable-auth-social"><button type="button" disabled={busy} onClick={()=>social("google")}><b className="fable-google-g">G</b>Google</button><button type="button" disabled={busy} onClick={()=>social("apple")}><b className="fable-apple">●</b>Apple</button></div>
          <p className="fable-auth-switch">Don’t have an account? <Link href="/signup">Sign Up</Link></p>
          <Link href="/demo" className="fable-auth-demo">Explore FABLE in Demo Mode <ArrowRight size={14}/></Link>
        </>}
        <p className="fable-auth-footnote"><ShieldCheck size={13}/> Your financial data stays private to your account.</p>
      </section>
    </main>
  );
}
