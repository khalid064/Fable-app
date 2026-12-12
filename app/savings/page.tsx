"use client";

import AppNavigation from "../components/app-navigation";
import SavingsJarIcon from "../components/savings-jar-icon";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownLeft, ArrowLeft, ArrowUpRight, CirclePlus, Pencil, Trash2, Wallet, Target, X, LogOut, TrendingUp, CalendarDays, Sparkles, Settings2 } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import PageLoader from "../components/page-loader";
import { useCurrency } from "@/lib/currency-context";

type Goal = { id: string; name: string; target_amount: number; notes: string | null; created_at: string; deleted_at: string | null };
type Entry = { id: string; goal_id: string; entry_type: "deposit" | "withdrawal"; amount: number; note: string | null; entry_date: string; created_at: string };
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0,10); };
const blankGoal = () => ({ name: "", target: "", notes: "" });

export default function SavingsPage() {
  const router = useRouter();
  const { formatMoney, toBase, fromBase, symbol, rateLoading, rateReady } = useCurrency();
  const [userId, setUserId] = useState("");
  const [goals, setGoals] = useState<Goal[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [goalForm, setGoalForm] = useState(blankGoal());
  const [entryGoal, setEntryGoal] = useState<Goal | null>(null);
  const [entryলিখুন, setEntryলিখুন] = useState<"deposit" | "withdrawal">("deposit");
  const [entryAmount, setEntryAmount] = useState("");
  const [entryNote, setEntryNote] = useState("");
  const [entryDate, setEntryDate] = useState(today());
  const [deleteTarget, setDeleteTarget] = useState<Goal | null>(null);
  const [deletePhrase, setDeletePhrase] = useState("");
  const [pendingGoalEdit, setPendingGoalEdit] = useState<{id:string;payload:{user_id:string;name:string;target_amount:number;notes:string|null};before:Goal}|null>(null);
  const [editPhrase, setEditPhrase] = useState("");

  async function loadData() {
    const supabase = getSupabase();
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) { router.replace("/login"); return; }
    setUserId(auth.user.id);
    const [goalResult, entryResult] = await Promise.all([
      supabase.from("savings_goals").select("id,name,target_amount,notes,created_at,deleted_at").is("deleted_at",null).order("created_at", { ascending: false }),
      supabase.from("savings_entries").select("id,goal_id,entry_type,amount,note,entry_date,created_at").order("entry_date", { ascending: false }).order("created_at", { ascending: false }),
    ]);
    if (goalResult.error) throw goalResult.error;
    if (entryResult.error) throw entryResult.error;
    setGoals((goalResult.data ?? []).map((g:any) => ({ ...g, target_amount: Number(g.target_amount) })));
    setEntries((entryResult.data ?? []).map((e:any) => ({ ...e, amount: Number(e.amount) })));
    setReady(true);
  }

  useEffect(() => {
    loadData().catch(e => { setError(e instanceof Error ? e.message : "Could not load savings data."); setReady(true); });
    const supabase = getSupabase();
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => { if (!session) router.replace("/login"); });
    return () => listener.subscription.unsubscribe();
  }, [router]);

  const summaries = useMemo(() => goals.map(goal => {
    const related = entries.filter(entry => entry.goal_id === goal.id);
    const saved = related.reduce((sum, entry) => sum + (entry.entry_type === "deposit" ? entry.amount : -entry.amount), 0);
    return { ...goal, saved, remaining: Math.max(0, goal.target_amount - saved), percent: Math.min(100, Math.max(0, saved / goal.target_amount * 100)), history: related };
  }), [goals, entries]);
  const totalSavings = summaries.reduce((sum, goal) => sum + goal.saved, 0);
  const totalTarget = goals.reduce((sum, goal) => sum + goal.target_amount, 0);
  const monthKey = today().slice(0,7);
  const monthlyGrowth = entries.filter(entry => entry.entry_date.startsWith(monthKey)).reduce((sum, entry) => sum + (entry.entry_type === "deposit" ? entry.amount : -entry.amount), 0);
  const overallPercent = totalTarget > 0 ? Math.min(100, Math.max(0, totalSavings / totalTarget * 100)) : 0;
  const goalColors = ["#22d3ee", "#a78bfa", "#34d399", "#fb923c"];
  const goalবিভাগ = (name:string) => {
    const value=name.toLowerCase();
    if(/travel|trip|tour|holiday/.test(value))return "Travel";
    if(/emergency|security|reserve|safety/.test(value))return "Security";
    if(/phone|laptop|gadget|device|tech/.test(value))return "Gadgets";
    if(/invest|wealth|future|retire/.test(value))return "Wealth";
    return "Personal";
  };

  function openNewGoal() { setGoalForm(blankGoal()); setEditingId(null); setShowGoalForm(true); }
  function openEditGoal(goal: Goal) { if (!rateReady) return; setGoalForm({ name: goal.name, target: String(fromBase(goal.target_amount)), notes: goal.notes ?? "" }); setEditingId(goal.id); setShowGoalForm(true); }
  function closeGoalForm() { setShowGoalForm(false); setEditingId(null); setGoalForm(blankGoal()); }

  async function saveGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    const enteredTarget = Number(goalForm.target);
    const target = toBase(enteredTarget);
    if (!goalForm.name.trim() || !Number.isFinite(enteredTarget) || enteredTarget <= 0 || !Number.isFinite(target) || target <= 0 || !userId) return;
    try {
      const payload = { user_id: userId, name: goalForm.name.trim(), target_amount: target, notes: goalForm.notes.trim() || null };
      if(editingId){
        const before=goals.find(g=>g.id===editingId);
        if(!before)throw new Error("Savings goal not found. Please refresh and try again.");
        setPendingGoalEdit({id:editingId,payload,before});setEditPhrase("");closeGoalForm();return;
      }
      const result=await getSupabase().from("savings_goals").insert(payload);
      if(result.error)throw result.error;
      closeGoalForm(); await loadData();
    } catch (e) { const detail = e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : String(e); setError(detail || "Could not save this goal."); }
  }

  function openEntry(goal: Goal, type: "deposit" | "withdrawal") { if (!rateReady) return;
    setEntryGoal(goal); setEntryলিখুন(type); setEntryAmount(""); setEntryNote(""); setEntryDate(today());
  }

  async function saveEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    const enteredAmount = Number(entryAmount);
    const amount = toBase(enteredAmount);
    if (!entryGoal || !Number.isFinite(enteredAmount) || enteredAmount <= 0 || !Number.isFinite(amount) || amount <= 0 || !userId) return;
    const summary = summaries.find(g => g.id === entryGoal.id);
    if (entryলিখুন === "withdrawal" && amount > (summary?.saved ?? 0)) {
      setError("You cannot withdraw more than the amount এই Goal-এ বর্তমানে জমা থাকা অর্থের."); return;
    }
    try {
      const { error } = await getSupabase().from("savings_entries").insert({
        user_id: userId, goal_id: entryGoal.id, entry_type: entryলিখুন, amount,
        note: entryNote.trim() || null, entry_date: entryDate,
      });
      if (error) throw error;
      setEntryGoal(null); await loadData();
    } catch (e) { const detail = e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : String(e); setError(detail || "Could not save this savings entry."); }
  }

  async function confirmGoalEdit(){
    if(!pendingGoalEdit || editPhrase!=="CONFIRM")return;
    const {error}=await getSupabase().from("savings_goals").update(pendingGoalEdit.payload).eq("id",pendingGoalEdit.id).eq("user_id",userId);
    if(error)setError(error.message);else{setPendingGoalEdit(null);setEditPhrase("");await loadData();}
  }
  async function moveGoalToTrash(){
    if(!deleteTarget || deletePhrase!=="DELETE") return;
    const {error}=await getSupabase().from("savings_goals").update({deleted_at:new Date().toISOString()}).eq("id",deleteTarget.id).eq("user_id",userId);
    if(error)setError(error.message);else{setDeleteTarget(null);setDeletePhrase("");await loadData();}
  }
  async function restoreGoal(id:string){
    const {error}=await getSupabase().from("savings_goals").update({deleted_at:null}).eq("id",id).eq("user_id",userId);
    if(error)setError(error.message);else await loadData();
  }
  async function signOut() { await getSupabase().auth.signOut(); router.replace("/login"); }

  return (
    <main className="min-h-screen px-4 py-5 sm:px-7 lg:px-10 lg:py-8 lg:pl-24">
      <AppNavigation />{!ready && <PageLoader />}<div className="mx-auto max-w-6xl">
      <header className="mb-6 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/" aria-label="Back" title="Back" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-400/40 dark:hover:bg-emerald-400/10 dark:hover:text-emerald-300"><ArrowLeft size={18}/></Link>
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#52e0b5]/15 text-[#20b98b]"><SavingsJarIcon size={23}/></div><div className="min-w-0"><h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl">Savings ও লক্ষ্য</h1><p className="mt-0.5 text-[11px] font-semibold tracking-[.16em] text-[#72edc5]">FABLE SMART MONEY MANAGER</p></div>
        </div>
        <button onClick={openNewGoal} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#22c99a] to-[#0faeaa] px-3 text-xs font-extrabold text-[#06251c] shadow-lg shadow-emerald-500/15 sm:px-4 sm:text-sm"><CirclePlus size={17}/> Create Goal</button>
      </header>

      <section className="fable-savings-summary mb-5 overflow-hidden rounded-[26px] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div><p className="text-xs font-semibold tracking-wide text-slate-400">মোট Savings</p><p className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{ready ? formatMoney(totalSavings) : "—"}</p><div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-400/10 px-2.5 py-1 text-xs font-bold text-emerald-300"><TrendingUp size={13}/>{monthlyGrowth >= 0 ? "+" : "−"}{formatMoney(Math.abs(monthlyGrowth))} এই মাসে</div></div>
          <div className="fable-savings-ring" style={{background: `conic-gradient(#52e0b5 ${overallPercent}%,rgba(255,255,255,.10) 0)`}}><div><strong>{Math.round(overallPercent)}%</strong><span>OVERALL<br/>লক্ষ্য MET</span></div></div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
          <div><p className="text-[11px] text-slate-400">সক্রিয় লক্ষ্য</p><p className="mt-1 text-lg font-bold text-white">{ready ? goals.length : "—"} <span className="text-xs font-medium text-slate-400">goals</span></p></div>
          <div><p className="text-[11px] text-slate-400">মোট লক্ষ্য</p><p className="mt-1 text-lg font-bold text-white">{ready ? formatMoney(totalTarget) : "—"}</p></div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button onClick={()=>summaries[0] ? openEntry(summaries[0],"deposit") : openNewGoal()} className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#52e0b5] px-3 text-xs font-extrabold text-[#06251c]"><ArrowDownLeft size={16}/> টাকা জমা দিন</button>
          <button onClick={()=>document.getElementById("fable-auto-save")?.scrollIntoView({behavior:"smooth",block:"center"})} className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-3 text-xs font-bold text-slate-100"><Settings2 size={16}/> Auto-সংরক্ষণ Settings</button>
        </div>
      </section>

      {error && <p role="alert" className="mb-5 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
      <div className="mb-4 flex items-center justify-between"><div><h2 className="text-lg font-bold">Savings Goals</h2><p className="mt-0.5 text-xs text-slate-500">ধাপে ধাপে আপনার অগ্রগতি দেখুন।</p></div><span className="rounded-full bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-slate-400">{ready ? goals.length : "—"} active</span></div>
      {!ready ? <div className="finora-card rounded-2xl p-12 text-center text-sm text-slate-400">Savings লোড হচ্ছে…</div> : summaries.length === 0 ? <div className="finora-card rounded-2xl px-5 py-14 text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-400/10 text-[#72edc5]"><Target size={28}/></div><h2 className="mt-4 font-semibold">আপনার প্রথম Savings Goal তৈরি করুন</h2><p className="mt-2 text-sm text-slate-500">একটি লক্ষ্য বেছে নিন, Target নির্ধারণ করুন এবং প্রতিটি Deposit-এর হিসাব রাখুন।</p><button onClick={openNewGoal} className="mt-5 rounded-xl bg-[#52e0b5] px-4 py-2.5 text-sm font-bold text-[#07151a]">Create your first goal</button></div> : <section className="grid gap-3 lg:grid-cols-2">
        {summaries.map((goal,index) => <article key={goal.id} className="fable-savings-goal rounded-[22px] p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3"><div className="min-w-0"><div className="mb-2 flex flex-wrap items-center gap-2"><span className="rounded-full px-2.5 py-1 text-[10px] font-bold" style={{backgroundColor:goalColors[index%4]+"20",color:goalColors[index%4]}}>{goalবিভাগ(goal.name)}</span><span className="text-[10px] font-bold" style={{color:goalColors[index%4]}}>{Math.round(goal.percent)}% জমা হয়েছে</span></div><h3 className="truncate text-base font-bold text-white">{goal.name}</h3>{goal.notes && <p className="mt-1 line-clamp-2 text-xs text-slate-400">{goal.notes}</p>}</div><div className="flex shrink-0 gap-1"><button onClick={() => openEditGoal(goal)} aria-label="Edit goal" className="rounded-lg p-2 text-slate-400 hover:text-[#72edc5]"><Pencil size={15}/></button><button onClick={()=>{setDeleteTarget(goal);setDeletePhrase("");}} aria-label="Move goal to trash" className="rounded-lg p-2 text-slate-400 hover:text-red-300"><Trash2 size={15}/></button></div></div>
          <div className="mt-5 flex items-end justify-between gap-2"><div><p className="text-[10px] font-medium text-slate-500">এ পর্যন্ত সঞ্চিত</p><p className="mt-1 text-xl font-extrabold text-white">{formatMoney(goal.saved)}</p></div><div className="text-right"><p className="text-[10px] font-medium text-slate-500">লক্ষ্য</p><p className="mt-1 text-sm font-bold text-slate-200">{formatMoney(goal.target_amount)}</p></div></div>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/[0.08]"><div className="h-full rounded-full transition-all duration-700" style={{width:goal.percent+"%",background:goalColors[index%4],boxShadow:`0 0 14px ${goalColors[index%4]}88`}}/></div>
          <div className="mt-2 flex items-center justify-between text-[11px]"><span className="font-semibold" style={{color:goalColors[index%4]}}>{Math.round(goal.percent)}% complete</span><span className="text-slate-400">{formatMoney(goal.remaining)} left</span></div>
          <div className="mt-4 flex items-center gap-1.5 text-[10px] text-slate-500"><CalendarDays size={13}/> Target date not set</div>
          <div className="mt-4 grid grid-cols-2 gap-2"><button onClick={() => openEntry(goal, "deposit")} className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#52e0b5] px-2 text-xs font-extrabold text-[#06251c]"><ArrowDownLeft size={15}/> Deposit</button><button onClick={() => openEntry(goal, "withdrawal")} disabled={goal.saved <= 0} className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.035] px-2 text-xs font-semibold text-slate-300 disabled:opacity-40"><ArrowUpRight size={15}/> Withdraw</button></div>
          {goal.history.length > 0 && <div className="mt-4 border-t border-white/[0.08] pt-3"><p className="mb-2 text-[10px] font-bold tracking-wide text-slate-400">সাম্প্রতিক কার্যক্রম</p><div className="space-y-2">{goal.history.slice(0,3).map(entry => <div key={entry.id} className="flex items-center justify-between gap-3 text-[11px]"><span className="min-w-0 truncate text-slate-400">{entry.entry_type === "deposit" ? "Deposit" : "Withdrawal"} · {new Date(entry.entry_date+"T00:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short"})}{entry.note ? " · "+entry.note : ""}</span><strong className={entry.entry_type === "deposit" ? "text-emerald-300" : "text-orange-300"}>{entry.entry_type === "deposit" ? "+" : "−"}{formatMoney(entry.amount)}</strong></div>)}</div></div>}
        </article>)}
      </section>}

      <section id="fable-auto-save" className="fable-savings-goal mt-5 rounded-[22px] p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-violet-400/10 text-violet-300"><Sparkles size={19}/></div><div><h2 className="text-base font-bold text-white">স্মার্ট স্বয়ংক্রিয় Savings</h2><p className="text-xs text-slate-400">Build consistent saving habits automatically.</p></div></div>
        <div className="space-y-3">
          {[{name:"Spare Change Round-ups",desc:"Round up purchases and save the difference."},{name:"Payday Auto-সংরক্ষণ",desc:"Set aside a chosen amount on payday."},{name:"52-Week Challenge",desc:"সংরক্ষণ a little more each week."}].map(item=><div key={item.name} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3"><div className="min-w-0"><p className="text-sm font-semibold text-slate-200">{item.name}</p><p className="mt-0.5 text-[11px] text-slate-500">{item.desc}</p></div><span className="shrink-0 rounded-full bg-amber-400/10 px-2.5 py-1 text-[10px] font-bold text-amber-300">Coming soon</span></div>)}
        </div>
        <p className="mt-3 text-[10px] leading-relaxed text-slate-500">Automatic transfers and round-ups are not active yet. Your savings are only changed when you manually add a deposit or withdrawal.</p>
      </section>
      {pendingGoalEdit&&<div className="fixed inset-0 z-[125] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"><div role="dialog" aria-modal="true" className="finora-card w-full max-w-md rounded-2xl border border-amber-300/20 p-6"><h2 className="font-semibold">Savings Goal-এর পরিবর্তন পর্যালোচনা</h2><p className="mt-1 text-xs text-slate-400">Save করার আগে আগের ও নতুন তথ্য মিলিয়ে নিন।</p><div className="my-5 space-y-3 text-sm"><div className="rounded-xl bg-white/[0.04] p-3"><p className="mb-1 text-xs text-slate-500">আগে</p><p className="font-medium">{pendingGoalEdit.before.name}</p><p className="text-slate-400">Target: {formatMoney(pendingGoalEdit.before.target_amount)}</p></div><div className="rounded-xl bg-white/[0.04] p-3"><p className="mb-1 text-xs text-slate-500">পরে</p><p className="font-medium">{pendingGoalEdit.payload.name}</p><p className="text-slate-400">Target: {formatMoney(pendingGoalEdit.payload.target_amount)}</p></div></div><label className="block text-xs text-slate-400">লিখুন <strong className="text-amber-200">CONFIRM</strong> সংরক্ষণ করতে<input value={editPhrase} onChange={e=>setEditPhrase(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white" placeholder="CONFIRM"/></label><div className="mt-5 flex justify-end gap-2"><button onClick={()=>{setPendingGoalEdit(null);setEditPhrase("");}} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">Cancel</button><button disabled={editPhrase!=="CONFIRM"} onClick={confirmGoalEdit} className="rounded-xl bg-amber-300 px-4 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-40">পরিবর্তন নিশ্চিত করুন</button></div></div></div>}{deleteTarget&&<div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"><div role="dialog" aria-modal="true" className="finora-card w-full max-w-md rounded-2xl border border-red-400/20 p-6"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-red-400/10 text-red-300"><Trash2 size={19}/></div><div><h2 className="font-semibold">এই Savings Goal-টি Trash-এ সরাবেন?</h2><p className="text-xs text-slate-500">আপনার Savings history সংরক্ষিত থাকবে এবং Goal-এর সঙ্গে Restore হবে।</p></div></div><div className="my-5 rounded-xl bg-white/[0.04] p-3 text-sm"><p className="font-medium">{deleteTarget.name}</p><p className="mt-1 text-slate-400">Target: {formatMoney(deleteTarget.target_amount)}</p></div><label className="block text-xs text-slate-400">লিখুন <strong className="text-red-300">DELETE</strong> to confirm<input value={deletePhrase} onChange={e=>setDeletePhrase(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white" placeholder="DELETE"/></label><div className="mt-5 flex justify-end gap-2"><button onClick={()=>{setDeleteTarget(null);setDeletePhrase("");}} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">Cancel</button><button disabled={deletePhrase!=="DELETE"} onClick={moveGoalToTrash} className="rounded-xl bg-red-500 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40">ট্র্যাশে সরান</button></div></div></div>}<p className="py-6 text-center text-[11px] text-slate-600">FABLE · Savings entries are separate from income and expense transactions.</p>

      {showGoalForm && <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm" onMouseDown={e=>{if(e.target===e.currentTarget)closeGoalForm();}}><form onSubmit={saveGoal} onMouseDown={e=>e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="goal-title" className="finora-card my-auto w-full max-w-xl rounded-2xl border border-white/10 p-5 shadow-2xl sm:p-6"><div className="mb-5 flex items-center justify-between"><div><h2 id="goal-title" className="font-semibold">{editingId ? "Edit savings goal" : "Create savings goal"}</h2><p className="mt-1 text-xs text-slate-500">Set a clear target for your future plans.</p></div><button type="button" onClick={closeGoalForm} aria-label="Close" className="rounded-lg p-2 text-slate-400"><X size={18}/></button></div><div className="space-y-4"><label className="block text-xs text-slate-400">লক্ষ্যের নাম<input required maxLength={100} value={goalForm.name} onChange={e=>setGoalForm({...goalForm,name:e.target.value})} placeholder="e.g. Emergency fund" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label><label className="block text-xs text-slate-400">Target amount ({symbol})<input required type="number" min="0.01" step="0.01" value={goalForm.target} onChange={e=>setGoalForm({...goalForm,target:e.target.value})} placeholder="e.g. 20000" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label><label className="block text-xs text-slate-400">নোট (ঐচ্ছিক)<textarea maxLength={500} value={goalForm.notes} onChange={e=>setGoalForm({...goalForm,notes:e.target.value})} placeholder="What are you saving for?" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label></div><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={closeGoalForm} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">Cancel</button><button disabled={!ready || rateLoading || !rateReady} className="rounded-xl bg-[#52e0b5] px-5 py-2.5 text-sm font-bold text-[#07151a]">সংরক্ষণ goal</button></div></form></div>}

      {entryGoal && <div className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm" onMouseDown={e=>{if(e.target===e.currentTarget)setEntryGoal(null);}}><form onSubmit={saveEntry} onMouseDown={e=>e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="entry-title" className="finora-card my-auto w-full max-w-lg rounded-2xl border border-white/10 p-5 shadow-2xl sm:p-6"><div className="mb-5 flex items-center justify-between"><div><h2 id="entry-title" className="font-semibold">{entryলিখুন === "deposit" ? "Savings যোগ করুন" : "Savings থেকে উত্তোলন"}</h2><p className="mt-1 text-xs text-slate-500">{entryGoal.name}</p></div><button type="button" onClick={()=>setEntryGoal(null)} aria-label="Close" className="rounded-lg p-2 text-slate-400"><X size={18}/></button></div><label className="block text-xs text-slate-400">Amount ({symbol})<input required type="number" min="0.01" step="0.01" value={entryAmount} onChange={e=>setEntryAmount(e.target.value)} placeholder="0.00" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label><label className="mt-4 block text-xs text-slate-400">Date<input required type="date" value={entryDate} onChange={e=>setEntryDate(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label><label className="mt-4 block text-xs text-slate-400">Note (optional)<input maxLength={200} value={entryNote} onChange={e=>setEntryNote(e.target.value)} placeholder="Short note" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={()=>setEntryGoal(null)} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">Cancel</button><button disabled={rateLoading || !rateReady} className="rounded-xl bg-[#52e0b5] px-5 py-2.5 text-sm font-bold text-[#07151a] disabled:opacity-50">Save entry</button></div></form></div>}
    </div></main>
  );
}
