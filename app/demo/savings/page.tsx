"use client";

import AppNavigation from "../../components/app-navigation";
import SavingsJarIcon from "../../components/savings-jar-icon";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownLeft, ArrowLeft, ArrowUpRight, CirclePlus, Pencil, Trash2, Wallet, Target, X, LogOut } from "lucide-react";
import PageLoader from "../../components/page-loader";

type Goal = { id: string; name: string; target_amount: number; notes: string | null; created_at: string; deleted_at: string | null };
type Entry = { id: string; goal_id: string; entry_type: "deposit" | "withdrawal"; amount: number; note: string | null; entry_date: string; created_at: string };
const money = (amount: number) => new Intl.NumberFormat("bn-BD", { style: "currency", currency: "BDT", maximumFractionDigits: 0 }).format(amount);
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0,10); };
const blankGoal = () => ({ name: "", target: "", notes: "" });

export default function SavingsPage() {
  const router = useRouter();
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
  const [deleteGoal, setDeleteGoal] = useState<Goal | null>(null);
  const [deletePhrase, setDeletePhrase] = useState("");
  const [pendingGoalEdit, setPendingGoalEdit] = useState<{id:string;payload:{user_id:string;name:string;target_amount:number;notes:string|null};before:Goal}|null>(null);
  const [editPhrase, setEditPhrase] = useState("");

  async function loadData() {
    setUserId("demo");
    const created = new Date().toISOString();
    setGoals([
      {id:"demo-goal-1",name:"Emergency fund",target_amount:50000,notes:"Build a safety net",created_at:created,deleted_at:null},
      {id:"demo-goal-2",name:"New laptop",target_amount:80000,notes:"For study and projects",created_at:created,deleted_at:null},
    ]);
    const now=new Date();
    const date=(days:number)=>{const d=new Date(now);d.setDate(d.getDate()-days);return d.toISOString().slice(0,10);};
    setEntries([
      {id:"demo-entry-1",goal_id:"demo-goal-1",entry_type:"deposit",amount:18500,note:"Monthly saving",entry_date:date(1),created_at:created},
      {id:"demo-entry-2",goal_id:"demo-goal-2",entry_type:"deposit",amount:22000,note:"First deposit",entry_date:date(3),created_at:created},
      {id:"demo-entry-3",goal_id:"demo-goal-1",entry_type:"deposit",amount:2500,note:"Extra saving",entry_date:date(5),created_at:created},
    ]);
    setReady(true);
  }

  useEffect(() => { loadData(); }, []);

  const summaries = useMemo(() => goals.map(goal => {
    const related = entries.filter(entry => entry.goal_id === goal.id);
    const saved = related.reduce((sum, entry) => sum + (entry.entry_type === "deposit" ? entry.amount : -entry.amount), 0);
    return { ...goal, saved, remaining: Math.max(0, goal.target_amount - saved), percent: Math.min(100, Math.max(0, saved / goal.target_amount * 100)), history: related };
  }), [goals, entries]);
  const totalসংরক্ষণd = summaries.reduce((sum, goal) => sum + goal.saved, 0);
  const totalGoal = goals.reduce((sum, goal) => sum + goal.target_amount, 0);

  function openNewGoal() { setGoalForm(blankGoal()); setEditingId(null); setShowGoalForm(true); }
  function openEditGoal(goal: Goal) { setGoalForm({ name: goal.name, target: String(goal.target_amount), notes: goal.notes ?? "" }); setEditingId(goal.id); setShowGoalForm(true); }
  function closeGoalForm() { setShowGoalForm(false); setEditingId(null); setGoalForm(blankGoal()); }

  async function saveGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    const target=Number(goalForm.target);
    if(!goalForm.name.trim()||!Number.isFinite(target)||target<=0)return;
    if(editingId){
      const before=goals.find(g=>g.id===editingId);
      if(before){setPendingGoalEdit({id:editingId,payload:{user_id:"demo",name:goalForm.name.trim(),target_amount:target,notes:goalForm.notes.trim()||null},before});setEditPhrase("");closeGoalForm();}
      return;
    }
    setGoals(v=>[{id:"demo-goal-"+Date.now(),name:goalForm.name.trim(),target_amount:target,notes:goalForm.notes.trim()||null,created_at:new Date().toISOString(),deleted_at:null},...v]);
    closeGoalForm();
  }
  function openEntry(goal: Goal, type: "deposit" | "withdrawal") {
    setEntryGoal(goal); setEntryলিখুন(type); setEntryAmount(""); setEntryNote(""); setEntryDate(today());
  }
  async function saveEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    const amount=Number(entryAmount);
    if(!entryGoal||!Number.isFinite(amount)||amount<=0)return;
    const summary=summaries.find(g=>g.id===entryGoal.id);
    if(entryলিখুন==="withdrawal"&&amount>(summary?.saved??0)){setError("এই Goal-এ যত টাকা জমা আছে, তার বেশি Withdraw করা যাবে না।");return;}
    setEntries(v=>[{id:"demo-entry-"+Date.now(),goal_id:entryGoal.id,entry_type:entryলিখুন,amount,note:entryNote.trim()||null,entry_date:entryDate,created_at:new Date().toISOString()},...v]);
    setEntryGoal(null);
  }
  async function confirmGoalEdit(){
    if(!pendingGoalEdit||editPhrase!=="CONFIRM")return;
    setGoals(v=>v.map(g=>g.id===pendingGoalEdit.id?{...g,name:pendingGoalEdit.payload.name,target_amount:pendingGoalEdit.payload.target_amount,notes:pendingGoalEdit.payload.notes}:g));
    setPendingGoalEdit(null);setEditPhrase("");
  }
  async function moveGoalToTrash(){
    if(!deleteGoal||deletePhrase!=="DELETE")return;
    setGoals(v=>v.map(g=>g.id===deleteGoal.id?{...g,deleted_at:new Date().toISOString()}:g));
    setDeleteGoal(null);setDeletePhrase("");
  }
  async function restoreGoal(id:string){setGoals(v=>v.map(g=>g.id===id?{...g,deleted_at:null}:g));}
  async function signOut(){router.push("/login");}

  return (
    <main className="min-h-screen px-4 py-5 sm:px-7 lg:px-10 lg:py-8 lg:pl-24">
      <AppNavigation />{!ready && <PageLoader />}<div className="mx-auto max-w-6xl">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div><Link href="/demo" aria-label="Back" title="Back" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-400/40 dark:hover:bg-emerald-400/10 dark:hover:text-emerald-300"><ArrowLeft size={18}/></Link><div className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-[#52e0b5] text-[#07151a]"><SavingsJarIcon size={22}/></div><div><p className="text-xs font-semibold tracking-[0.2em] text-[#72edc5]">FABLE</p><h1 className="text-2xl font-semibold sm:text-3xl">সঞ্চয়ের Goal</h1></div></div><p className="mt-3 text-sm text-slate-400">পরিষ্কার Goal ও নিরাপদ হিসাবের মাধ্যমে সঞ্চয় গড়ে তুলুন।</p></div>
        <div className="flex gap-2"><button onClick={signOut} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-3 text-sm text-slate-300"><LogOut size={16}/> Sign out</button><button onClick={openNewGoal} className="inline-flex items-center gap-2 rounded-xl bg-[#52e0b5] px-4 py-3 text-sm font-bold text-[#07151a]"><CirclePlus size={18}/> Goal তৈরি করুন</button></div>
      </header>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="finora-card rounded-2xl p-5"><div className="flex items-center gap-2 text-sm text-slate-400"><SavingsJarIcon size={17}/> Total Savings</div><p className="mt-3 text-2xl font-semibold text-[#72edc5]">{ready ? money(totalসংরক্ষণd) : "—"}</p></div>
        <div className="finora-card rounded-2xl p-5"><div className="flex items-center gap-2 text-sm text-slate-400"><Target size={17}/> Total Goals</div><p className="mt-3 text-2xl font-semibold">{ready ? money(totalGoal) : "—"}</p></div>
        <div className="finora-card rounded-2xl p-5"><div className="flex items-center gap-2 text-sm text-slate-400"><Wallet size={17}/> সক্রিয় Goal</div><p className="mt-3 text-2xl font-semibold">{ready ? goals.length : "—"}</p></div>
      </div>

      {error && <p role="alert" className="mb-5 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
      {!ready ? <div className="finora-card rounded-2xl p-12 text-center text-sm text-slate-400">Loading your savings…</div> : summaries.length === 0 ? <div className="finora-card rounded-2xl px-5 py-16 text-center"><Target className="mx-auto text-slate-500" size={32}/><h2 className="mt-4 font-semibold">Start your first savings goal</h2><p className="mt-2 text-sm text-slate-500">Choose something meaningful, set a target, and track each deposit.</p><button onClick={openNewGoal} className="mt-5 rounded-xl bg-[#52e0b5] px-4 py-2.5 text-sm font-bold text-[#07151a]">Create your first goal</button></div> : <section className="grid gap-4 lg:grid-cols-2">
        {summaries.map(goal => <article key={goal.id} className="finora-card rounded-2xl p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h2 className="truncate text-lg font-semibold">{goal.name}</h2>{goal.notes && <p className="mt-1 text-xs text-slate-500">{goal.notes}</p>}</div><div className="flex shrink-0 gap-1"><button onClick={() => openEditGoal(goal)} aria-label="Edit goal" className="rounded-lg p-2 text-slate-400 hover:text-[#72edc5]"><Pencil size={16}/></button><button onClick={()=>{setDeleteGoal(goal);setDeletePhrase("");}} aria-label="Move goal to trash" className="rounded-lg p-2 text-slate-400 hover:text-red-300"><Trash2 size={16}/></button></div></div>
          <div className="mt-6 flex items-end justify-between gap-3"><div><p className="text-xs text-slate-500">Savings so far</p><p className="mt-1 text-2xl font-semibold text-[#72edc5]">{money(goal.saved)}</p></div><div className="text-right"><p className="text-xs text-slate-500">Goal</p><p className="mt-1 font-semibold">{money(goal.target_amount)}</p></div></div>
          <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#52e0b5] transition-all" style={{width: goal.percent + "%"}}/></div>
          <div className="mt-2 flex justify-between text-xs text-slate-500"><span>{Math.round(goal.percent)}% completed</span><span>{money(goal.remaining)} to go</span></div>
          <div className="mt-5 flex gap-2"><button onClick={() => openEntry(goal, "deposit")} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#52e0b5] px-3 py-2.5 text-sm font-bold text-[#07151a]"><ArrowDownLeft size={16}/> Add Savings</button><button onClick={() => openEntry(goal, "withdrawal")} disabled={goal.saved <= 0} className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-sm font-semibold text-slate-300 disabled:opacity-40"><ArrowUpRight size={16}/> Withdraw</button></div>
          {goal.history.length > 0 && <div className="mt-5 border-t border-white/[0.07] pt-4"><p className="mb-2 text-xs font-semibold text-slate-400">সাম্প্রতিক কার্যক্রম</p><div className="space-y-2">{goal.history.slice(0,4).map(entry => <div key={entry.id} className="flex items-center justify-between gap-3 text-xs"><span className="text-slate-400">{entry.entry_type === "deposit" ? "Deposit" : "Withdrawal"} · {new Date(entry.entry_date+"T00:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short"})}{entry.note ? " · "+entry.note : ""}</span><strong className={entry.entry_type === "deposit" ? "text-[#72edc5]" : "text-orange-200"}>{entry.entry_type === "deposit" ? "+" : "−"}{money(entry.amount)}</strong></div>)}</div></div>}
        </article>)}
      </section>}
      {pendingGoalEdit&&<div className="fixed inset-0 z-[125] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"><div role="dialog" aria-modal="true" className="finora-card w-full max-w-md rounded-2xl border border-amber-300/20 p-6"><h2 className="font-semibold">Review savings goal changes</h2><p className="mt-1 text-xs text-slate-400">Check the old and new details before saving.</p><div className="my-5 space-y-3 text-sm"><div className="rounded-xl bg-white/[0.04] p-3"><p className="mb-1 text-xs text-slate-500">আগে</p><p className="font-medium">{pendingGoalEdit.before.name}</p><p className="text-slate-400">Goal: {money(pendingGoalEdit.before.target_amount)}</p></div><div className="rounded-xl bg-white/[0.04] p-3"><p className="mb-1 text-xs text-slate-500">পরে</p><p className="font-medium">{pendingGoalEdit.payload.name}</p><p className="text-slate-400">Goal: {money(pendingGoalEdit.payload.target_amount)}</p></div></div><label className="block text-xs text-slate-400">লিখুন <strong className="text-amber-200">CONFIRM</strong> to save<input value={editPhrase} onChange={e=>setEditPhrase(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white" placeholder="CONFIRM"/></label><div className="mt-5 flex justify-end gap-2"><button onClick={()=>{setPendingGoalEdit(null);setEditPhrase("");}} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">Cancel</button><button disabled={editPhrase!=="CONFIRM"} onClick={confirmGoalEdit} className="rounded-xl bg-amber-300 px-4 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-40">পরিবর্তন নিশ্চিত করুন</button></div></div></div>}{deleteGoal&&<div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"><div role="dialog" aria-modal="true" className="finora-card w-full max-w-md rounded-2xl border border-red-400/20 p-6"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-red-400/10 text-red-300"><Trash2 size={19}/></div><div><h2 className="font-semibold">Move savings goal to Trash?</h2><p className="text-xs text-slate-500">Your savings history will be kept and restored with the goal.</p></div></div><div className="my-5 rounded-xl bg-white/[0.04] p-3 text-sm"><p className="font-medium">{deleteGoal.name}</p><p className="mt-1 text-slate-400">Goal: {money(deleteGoal.target_amount)}</p></div><label className="block text-xs text-slate-400">লিখুন <strong className="text-red-300">DELETE</strong> to confirm<input value={deletePhrase} onChange={e=>setDeletePhrase(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white" placeholder="DELETE"/></label><div className="mt-5 flex justify-end gap-2"><button onClick={()=>{setDeleteGoal(null);setDeletePhrase("");}} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">Cancel</button><button disabled={deletePhrase!=="DELETE"} onClick={moveGoalToTrash} className="rounded-xl bg-red-500 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40">ট্র্যাশে সরান</button></div></div></div>}<p className="py-6 text-center text-[11px] text-slate-600">FABLE · Savings entries are separate from income and expense transactions.</p>

      {showGoalForm && <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm" onMouseDown={e=>{if(e.target===e.currentTarget)closeGoalForm();}}><form onSubmit={saveGoal} onMouseDown={e=>e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="goal-title" className="finora-card my-auto w-full max-w-xl rounded-2xl border border-white/10 p-5 shadow-2xl sm:p-6"><div className="mb-5 flex items-center justify-between"><div><h2 id="goal-title" className="font-semibold">{editingId ? "Edit savings goal" : "Create savings goal"}</h2><p className="mt-1 text-xs text-slate-500">Set a clear target for your future plans.</p></div><button type="button" onClick={closeGoalForm} aria-label="Close" className="rounded-lg p-2 text-slate-400"><X size={18}/></button></div><div className="space-y-4"><label className="block text-xs text-slate-400">Goal-এর নাম<input required maxLength={100} value={goalForm.name} onChange={e=>setGoalForm({...goalForm,name:e.target.value})} placeholder="e.g. Emergency fund" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label><label className="block text-xs text-slate-400">Goal Amount (৳)<input required type="number" min="0.01" step="0.01" value={goalForm.target} onChange={e=>setGoalForm({...goalForm,target:e.target.value})} placeholder="e.g. 20000" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label><label className="block text-xs text-slate-400">নোট (ঐচ্ছিক)<textarea maxLength={500} value={goalForm.notes} onChange={e=>setGoalForm({...goalForm,notes:e.target.value})} placeholder="What are you saving for?" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label></div><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={closeGoalForm} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">Cancel</button><button disabled={!ready} className="rounded-xl bg-[#52e0b5] px-5 py-2.5 text-sm font-bold text-[#07151a]">Save Goal</button></div></form></div>}

      {entryGoal && <div className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm" onMouseDown={e=>{if(e.target===e.currentTarget)setEntryGoal(null);}}><form onSubmit={saveEntry} onMouseDown={e=>e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="entry-title" className="finora-card my-auto w-full max-w-lg rounded-2xl border border-white/10 p-5 shadow-2xl sm:p-6"><div className="mb-5 flex items-center justify-between"><div><h2 id="entry-title" className="font-semibold">{entryলিখুন === "deposit" ? "Add Savings" : "Withdraw Savings"}</h2><p className="mt-1 text-xs text-slate-500">{entryGoal.name}</p></div><button type="button" onClick={()=>setEntryGoal(null)} aria-label="Close" className="rounded-lg p-2 text-slate-400"><X size={18}/></button></div><label className="block text-xs text-slate-400">Amount (৳)<input required type="number" min="0.01" step="0.01" value={entryAmount} onChange={e=>setEntryAmount(e.target.value)} placeholder="0.00" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label><label className="mt-4 block text-xs text-slate-400">Date<input required type="date" value={entryDate} onChange={e=>setEntryDate(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label><label className="mt-4 block text-xs text-slate-400">Note (optional)<input maxLength={200} value={entryNote} onChange={e=>setEntryNote(e.target.value)} placeholder="Short note" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={()=>setEntryGoal(null)} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">Cancel</button><button className="rounded-xl bg-[#52e0b5] px-5 py-2.5 text-sm font-bold text-[#07151a]">Save Entry</button></div></form></div>}
    </div></main>
  );
}
