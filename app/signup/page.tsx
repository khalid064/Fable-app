"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import { Capacitor } from "@capacitor/core";
import FableLogo from "../components/fable-logo";
import { ArrowRight, Check, Download, Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react";

export default function SignupPage() {
  const router = useRouter();
  const [name,setName] = useState("");
  const [username,setUsername] = useState("");
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [confirm,setConfirm] = useState("");
  const [showPassword,setShowPassword] = useState(false);
  const [showConfirm,setShowConfirm] = useState(false);
  const [accepted,setAccepted] = useState(false);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [errorMessage,setErrorMessage] = useState(false);
  const [showAppDownload,setShowAppDownload] = useState<boolean | null>(null);

  useEffect(() => {
    setShowAppDownload(!Capacitor.isNativePlatform());
  }, []);
  const strength = useMemo(() => {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  },[password]);
  const strengthLabel = ["খুব ছোট","দুর্বল","মোটামুটি","ভালো","শক্তিশালী"][strength];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage(""); setErrorMessage(false);
    const cleanUsername = username.trim().replace(/^@/,"");
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(cleanUsername)) { setMessage("Username ৩–২০ অক্ষরের হতে হবে; ইংরেজি অক্ষর, সংখ্যা বা আন্ডারস্কোর ব্যবহার করুন।"); setErrorMessage(true); return; }
    if (password.length < 8) { setMessage("পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।"); setErrorMessage(true); return; }
    if (password !== confirm) { setMessage("পাসওয়ার্ড দুটি মিলছে না।"); setErrorMessage(true); return; }
    if (!accepted) { setMessage("চালিয়ে যেতে ব্যবহারের Terms & Privacy মেনে নিন।"); setErrorMessage(true); return; }
    setBusy(true);
    try {
      const { data,error } = await getSupabase().auth.signUp({
        email:email.trim(), password,
        options:{ data:{ full_name:name.trim(), username:cleanUsername, preferred_language:"bn", currency:"BDT" } },
      });
      if (error) throw error;
      if (data.session) router.replace("/");
      else setMessage("আপনার Account তৈরি হয়েছে। ইমেইল যাচাই করে সাইন ইন করুন।");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "অ্যাকাউন্ট তৈরি করা যায়নি। আবার চেষ্টা করুন।");
      setErrorMessage(true);
    } finally { setBusy(false); }
  }

  return (
    <main className="fable-auth-page fable-signup-page">
      <div className="fable-auth-glow fable-auth-glow-a"/><div className="fable-auth-glow fable-auth-glow-b"/>
      <section className="fable-auth-shell fable-auth-shell-signup">
        <Link href="/login" className="fable-auth-brand"><span className="fable-auth-mark"><FableLogo size={30}/></span><span><strong>FABLE</strong><small>SMART MONEY MANAGER</small></span></Link>
        <div className="fable-auth-heading"><span className="fable-auth-kicker">আর্থিক ব্যবস্থাপনায় নতুন শুরু</span><h1>অ্যাকাউন্ট তৈরি করুন <span>✨</span></h1><p>আয়-ব্যয় হিসাব, Savings ও আর্থিক অগ্রগতি পরিচালনা করুন FABLE-এর সঙ্গে।</p></div>
        <form onSubmit={submit} className="fable-auth-form">
          <label className="fable-auth-label">Full Name<span className="fable-auth-input-wrap"><UserRound size={18}/><input required autoComplete="name" value={name} onChange={e=>setName(e.target.value)} placeholder="আপনার পুরো নাম"/></span></label>
          <label className="fable-auth-label">Username<span className="fable-auth-input-wrap"><span className="fable-auth-at">@</span><input required minLength={3} maxLength={20} autoComplete="username" value={username} onChange={e=>setUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g,""))} placeholder="একটি Username বেছে নিন"/></span><small className="fable-auth-hint">৩–২০ অক্ষর · ইংরেজি অক্ষর, সংখ্যা ও আন্ডারস্কোর</small></label>
          <label className="fable-auth-label">Email address<span className="fable-auth-input-wrap"><Mail size={18}/><input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></span></label>
          <label className="fable-auth-label">Password<span className="fable-auth-input-wrap"><LockKeyhole size={18}/><input type={showPassword?"text":"password"} required autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="শক্তিশালী পাসওয়ার্ড তৈরি করুন"/><button type="button" className="fable-auth-eye" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword?"Hide password":"Show password"}>{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></span></label>
          <div className="fable-password-meter"><div className="fable-password-bars">{[1,2,3,4].map(n=><i key={n} className={strength>=n?"is-filled":""}/>)}</div><span className={strength>=3?"is-strong":""}>{password ? strengthLabel : "Password Strength"}</span></div>
          <label className="fable-auth-label">Confirm Password<span className="fable-auth-input-wrap"><LockKeyhole size={18}/><input type={showConfirm?"text":"password"} required autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="পাসওয়ার্ড আবার লিখুন"/><button type="button" className="fable-auth-eye" onClick={()=>setShowConfirm(v=>!v)} aria-label={showConfirm?"Hide password":"Show password"}>{showConfirm?<EyeOff size={18}/>:<Eye size={18}/>}</button></span></label>
          {confirm && <p className={confirm===password?"fable-password-match":"fable-password-mismatch"}>{confirm===password?"✓ Passwords match":"Passwords do not match"}</p>}
          <label className="fable-auth-legal"><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)}/><span className="fable-auth-legal-box">{accepted && <Check size={13}/>}</span><span>আমি সম্মত হচ্ছি <Link href="/terms">ব্যবহারের শর্তাবলি</Link> ও <Link href="/privacy">গোপনীয়তা নীতি</Link>.</span></label>
          {message && <p role="status" className={errorMessage?"fable-auth-message is-error":"fable-auth-message"}>{message}</p>}
          <button disabled={busy} className="fable-auth-primary">{busy?"অ্যাকাউন্ট তৈরি হচ্ছে…":"অ্যাকাউন্ট তৈরি করুন"} <ArrowRight size={18}/></button>
        </form>
        <p className="fable-auth-switch">আগে থেকেই Account আছে? <Link href="/login">সাইন ইন</Link></p>
        {showAppDownload && <a href="https://github.com/khalid064/Fable-app/releases/download/latest-apk/app-debug.apk" className="fable-auth-download"><Download size={17}/> <span><strong>Download FABLE App</strong><small>Get the Android app · APK</small></span><ArrowRight size={17}/></a>}
        <p className="fable-auth-footnote"><Check size={13}/> আপনার Account নিরাপদ Sign-in ব্যবস্থায় সুরক্ষিত।</p>
      </section>
    </main>
  );
}
