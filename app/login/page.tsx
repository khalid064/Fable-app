"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
import { Wallet, Mail, Lock, UserRound, Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const supabase = getSupabase();
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) router.replace("/");
    });
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const supabase = getSupabase();
      if (mode === "signup") {
        const cleanUsername = username.trim().replace(/^@/, "");
        if (!/^[a-zA-Z0-9_]{3,20}$/.test(cleanUsername)) {
          throw new Error("Username must be 3–20 characters and use only letters, numbers or underscore.");
        }
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: name.trim(), username: cleanUsername } },
        });
        if (error) throw error;
        if (data.session) router.replace("/");
        else setMessage("Account created. Check your email to confirm, then sign in.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        router.replace("/");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <section className="finora-card w-full max-w-md rounded-3xl p-6 sm:p-8">
        <Link href="/" className="mb-8 inline-flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#52e0b5] text-[#07151a]"><Wallet size={22} /></span>
          <span><strong className="block text-xl tracking-[0.16em]">FINORA</strong><small className="text-[10px] tracking-[0.2em] text-slate-500">SMART MONEY MANAGER</small></span>
        </Link>
        <h1 className="text-2xl font-semibold">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        <p className="mt-2 text-sm text-slate-400">{mode === "login" ? "Sign in to access your personal money dashboard." : "Create a secure account to keep your finances in sync."}</p>

        <form onSubmit={submit} className="mt-7 space-y-4">
          {mode === "signup" && (
            <>
              <label className="block text-xs font-medium text-slate-400">Username
                <span className="relative mt-2 block"><UserRound className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={17} /><input required minLength={3} maxLength={20} pattern="[A-Za-z0-9_]{3,20}" value={username} onChange={e => setUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, ""))} autoComplete="username" placeholder="e.g. khalid_01" className="w-full rounded-xl border border-white/10 bg-[#0b1222] py-3 pl-10 pr-3 text-sm text-white outline-none focus:border-[#52e0b5]/60" /></span>
                <span className="mt-1 block text-[10px] text-slate-500">3–20 characters · letters, numbers and underscore</span>
              </label>
              <label className="block text-xs font-medium text-slate-400">Full name
                <span className="relative mt-2 block"><UserRound className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={17} /><input required value={name} onChange={e => setName(e.target.value)} autoComplete="name" placeholder="Your name" className="w-full rounded-xl border border-white/10 bg-[#0b1222] py-3 pl-10 pr-3 text-sm text-white outline-none focus:border-[#52e0b5]/60" /></span>
              </label>
            </>
          )}
          <label className="block text-xs font-medium text-slate-400">Email address
            <span className="relative mt-2 block"><Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={17} /><input required type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" className="w-full rounded-xl border border-white/10 bg-[#0b1222] py-3 pl-10 pr-3 text-sm text-white outline-none focus:border-[#52e0b5]/60" /></span>
          </label>
          <label className="block text-xs font-medium text-slate-400">Password
            <span className="relative mt-2 block"><Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={17} /><input required minLength={6} type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder="At least 6 characters" className="w-full rounded-xl border border-white/10 bg-[#0b1222] py-3 pl-10 pr-11 text-sm text-white outline-none focus:border-[#52e0b5]/60" /><button type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-[#72edc5] focus:outline-none focus:ring-2 focus:ring-[#52e0b5]/50">{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span>
          </label>
          {message && <p role="status" className="rounded-xl border border-white/10 bg-white/[0.04] p-3 text-sm text-slate-300">{message}</p>}
          <button disabled={busy} className="w-full rounded-xl bg-[#52e0b5] px-4 py-3 font-bold text-[#07151a] disabled:opacity-60">{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}</button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-400">
          {mode === "login" ? "New to FINORA? " : "Already have an account? "}
          <button onClick={() => { setMode(mode === "login" ? "signup" : "login"); setMessage(""); }} className="font-semibold text-[#72edc5]">{mode === "login" ? "Create account" : "Sign in"}</button>
        </p>
        <p className="mt-6 text-center text-[11px] leading-5 text-slate-600">Your financial records are private to your account. Keep your password secure.</p>
      </section>
    </main>
  );
}
