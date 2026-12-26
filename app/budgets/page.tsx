"use client";

import AppNavigation from "../components/app-navigation";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CirclePlus, Pencil, Trash2, Wallet, Target, AlertCircle, X, ChartNoAxesCombined } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import PageLoader from "../components/page-loader";
import { useCurrency } from "@/lib/currency-context";
import { sendFableNotification } from "@/lib/push-notifications";

type বিভাগ = { id: string; name: string };
type Budget = { id: string; category_id: string | null; amount: number; budget_month: string; deleted_at: string | null };
type ব্যয় = { category_id: string | null; amount: number; transaction_date: string };
const monthStart = (value: string) => value + "-01";
const currentMonth = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`; };

export default function BudgetsPage() {
  const router = useRouter();
  const { formatMoney, toBase, fromBase, symbol, rateLoading, rateReady } = useCurrency();
  const [userId, setUserId] = useState("");
  const [categories, setCategories] = useState<বিভাগ[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [expenses, setব্যয়s] = useState<ব্যয়[]>([]);
  const [month, setMonth] = useState(currentMonth());
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [categoryId, setবিভাগId] = useState("");
  const [amount, setAmount] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Budget | null>(null);
  const [deletePhrase, setDeletePhrase] = useState("");
  const [pendingEdit, setPendingEdit] = useState<{id:string;payload:{user_id:string;category_id:string;amount:number;budget_month:string};before:Budget}|null>(null);
  const [editPhrase, setEditPhrase] = useState("");

  async function loadData(selectedMonth = month) {
    const supabase = getSupabase();
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) { router.replace("/login"); return; }
    setUserId(auth.user.id);
    const start = monthStart(selectedMonth);
    const endতারিখ = new Date(Number(selectedMonth.slice(0,4)), Number(selectedMonth.slice(5,7)), 1);
    const end = `${endতারিখ.getFullYear()}-${String(endতারিখ.getMonth()+1).padStart(2,"0")}-01`;
    const [catResult, budgetResult, expenseResult] = await Promise.all([
      supabase.from("categories").select("id,name").eq("type","expense").order("name"),
      supabase.from("budgets").select("id,category_id,amount,budget_month,deleted_at").eq("budget_month",start).is("deleted_at",null).order("created_at"),
      supabase.from("transactions").select("category_id,amount,transaction_date").eq("type","expense").is("deleted_at",null).gte("transaction_date",start).lt("transaction_date",end),
    ]);
    if (catResult.error) throw catResult.error;
    if (budgetResult.error) throw budgetResult.error;
    if (expenseResult.error) throw expenseResult.error;
    setCategories((catResult.data ?? []) as বিভাগ[]);
    setBudgets((budgetResult.data ?? []).map((b:any)=>({...b,amount:Number(b.amount)})) as Budget[]);
    setব্যয়s((expenseResult.data ?? []).map((e:any)=>({...e,amount:Number(e.amount)})) as ব্যয়[]);
    setReady(true);
  }

  useEffect(() => {
    loadData().catch(e=>{setError(e instanceof Error ? e.message : "Could not load budgets.");setReady(true);});
    const supabase=getSupabase();
    const {data:listener}=supabase.auth.onAuthStateChange((_event,session)=>{if(!session)router.replace("/login");});
    return ()=>listener.subscription.unsubscribe();
  }, [router]);

  useEffect(() => {
    if (!showForm) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [showForm]);

  useEffect(() => {
    if (!userId) return;
    setReady(false);
    loadData(month).catch(e=>{setError(e instanceof Error ? e.message : "Could not load this month.");setReady(true);});
  }, [month]);

  const rows = useMemo(()=>budgets.map(b=>{
    const category=categories.find(c=>c.id===b.category_id);
    const spent=expenses.filter(e=>e.category_id===b.category_id).reduce((sum,e)=>sum+e.amount,0);
    const percent=b.amount>0?Math.min(100,spent/b.amount*100):0;
    return {...b,categoryName:category?.name??"Uncategorized",spent,remaining:Math.max(0,b.amount-spent),percent,over:spent>b.amount};
  }),[budgets,categories,expenses]);
  const totalBudget=rows.reduce((s,b)=>s+b.amount,0);
  const totalSpent=rows.reduce((s,b)=>s+b.spent,0);
  const monthLabel=new Date(Number(month.slice(0,4)),Number(month.slice(5,7))-1,1).toLocaleDateString("en",{month:"long",year:"numeric"});

  function openNew(){setEditingId(null);setবিভাগId(categories.find(c=>!budgets.some(b=>b.category_id===c.id))?.id??categories[0]?.id??"");setAmount("");setShowForm(true);}
  function openEdit(b:Budget){if(!rateReady)return;setEditingId(b.id);setবিভাগId(b.category_id??"");setAmount(String(fromBase(b.amount)));setShowForm(true);}
  function closeForm(){setShowForm(false);setEditingId(null);setAmount("");}
  async function saveBudget(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setError("");
    const enteredValue=Number(amount);
    const value=toBase(enteredValue);
    if(!userId||!categoryId||!Number.isFinite(enteredValue)||enteredValue<=0||!Number.isFinite(value)||value<=0)return;
    try{
      const supabase=getSupabase();
      const duplicate=budgets.find(b=>b.category_id===categoryId&&b.id!==editingId);
      if(duplicate){setError("A budget for this category already exists this month. Edit the existing budget instead.");return;}
      const payload={user_id:userId,category_id:categoryId,amount:value,budget_month:monthStart(month)};
      if(editingId){
        const before=budgets.find(b=>b.id===editingId);
        if(!before)throw new Error("Budget not found. Please refresh and try again.");
        setPendingEdit({id:editingId,payload,before});setEditPhrase("");closeForm();return;
      }
      const result=await supabase.from("budgets").insert(payload);
      if(result.error)throw result.error;
      const categoryName = categories.find(c=>c.id===categoryId)?.name ?? "Your category";
      void sendFableNotification(
        "Budget created",
        `${categoryName} · ${formatMoney(value)}`,
        "/budgets",
      );
      closeForm();await loadData(month);
    }catch(e){setError(e instanceof Error?e.message:"Could not save this budget.");}
  }
  async function confirmBudgetEdit(){
    if(!pendingEdit || editPhrase!=="CONFIRM") return;
    const {error}=await getSupabase().from("budgets").update(pendingEdit.payload).eq("id",pendingEdit.id).eq("user_id",userId);
    if(error)setError(error.message);else{setPendingEdit(null);setEditPhrase("");await loadData(month);}
  }
  async function moveBudgetToTrash(){
    if(!deleteTarget || deletePhrase !== "DELETE") return;
    const {error}=await getSupabase().from("budgets").update({deleted_at:new Date().toISOString()}).eq("id",deleteTarget.id).eq("user_id",userId);
    if(error)setError(error.message);else {setDeleteTarget(null);setDeletePhrase("");await loadData(month);}
  }
  async function restoreBudget(id:string){
    const {error}=await getSupabase().from("budgets").update({deleted_at:null}).eq("id",id).eq("user_id",userId);
    if(error)setError(error.message);else await loadData(month);
  }

  return <main className="budget-planner-page min-h-screen px-4 py-5 sm:px-7 lg:px-10 lg:py-8 lg:pl-24">
      <AppNavigation />{!ready && <PageLoader />}<div className="mx-auto max-w-6xl">
    <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <div><Link href="/" aria-label="Back" title="Back" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-400/40 dark:hover:bg-emerald-400/10 dark:hover:text-emerald-300"><ArrowLeft size={18}/></Link><div className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-[#52e0b5] text-[#07151a]"><ChartNoAxesCombined size={23} strokeWidth={2.2}/></div><div><p className="text-xs font-semibold tracking-[0.2em] text-[#72edc5]">FABLE</p><h1 className="text-2xl font-semibold sm:text-3xl">Budget Planner</h1></div></div><p className="mt-3 text-sm text-slate-400">মাসিক সীমা নির্ধারণ করুন এবং বিভাগ অনুযায়ী ব্যয় দেখুন।</p></div>
      <button onClick={openNew} disabled={!categories.some(c=>!budgets.some(b=>b.category_id===c.id))} className="inline-flex items-center gap-2 rounded-xl bg-[#52e0b5] px-4 py-3 text-sm font-bold text-[#07151a] disabled:cursor-not-allowed disabled:opacity-50"><CirclePlus size={18}/> + নতুন বাজেট</button>
    </header>
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">{monthLabel}</h2><p className="mt-1 text-xs text-slate-500">এই মাসের বিভাগভিত্তিক বাজেট</p></div><label className="text-xs text-slate-400">মাস নির্বাচন করুন<input type="month" value={month} onChange={e=>setMonth(e.target.value)} className="ml-3 rounded-xl border border-white/10 bg-[#0b1222] px-3 py-2.5 text-sm text-white"/></label></div>
    <section className="budget-summary-card mb-6 overflow-hidden rounded-3xl border border-[#52e0b5]/20 bg-gradient-to-br from-[#123b43] via-[#102b3b] to-[#101b31] p-5 text-white shadow-[0_18px_48px_rgba(3,15,28,.22)] sm:p-7"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="flex items-center gap-2 text-sm font-medium text-[#a7d9d0]"><Wallet size={17}/> মোট মাসিক বাজেট</p><p className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{formatMoney(totalBudget)}</p></div><span className="rounded-full border border-white/10 bg-white/[0.07] px-3 py-1.5 text-xs text-[#c3d9dc]">{monthLabel}</span></div><div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3"><div><p className="text-xs text-[#a7c2c7]">এখন পর্যন্ত খরচ</p><p className="mt-1 text-lg font-semibold sm:text-xl">{formatMoney(totalSpent)}</p></div><div><p className="text-xs text-[#a7c2c7]">বাকি আছে</p><p className="mt-1 text-lg font-semibold text-[#72edc5] sm:text-xl">{formatMoney(Math.max(0,totalBudget-totalSpent))}</p></div><div className="col-span-2 sm:col-span-1"><div className="flex items-center justify-between text-xs text-[#a7c2c7]"><span>ব্যবহৃত বাজেট</span><strong className="text-white">{totalBudget>0?Math.round(totalSpent/totalBudget*100):0}%</strong></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-[#72edc5] transition-all" style={{width:(totalBudget>0?Math.min(100,totalSpent/totalBudget*100):0)+"%"}}/></div></div></div></section>{error&&<p role="alert" className="mb-5 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
    {showForm&&<div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)closeForm();}}><form onSubmit={saveBudget} onMouseDown={e=>e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="budget-form-title" className="finora-card my-auto w-full max-w-2xl max-h-[85dvh] overflow-y-auto rounded-2xl border border-white/10 p-5 shadow-2xl sm:p-6" style={{animation:"budgetModalIn 220ms ease-out both"}}><div className="mb-5 flex items-center justify-between"><div><h2 id="budget-form-title" className="font-semibold">{editingId?"Edit Budget":"মাসিক Budget তৈরি করুন"}</h2><p className="mt-1 text-xs text-slate-500">Budget for {monthLabel}</p></div><button type="button" onClick={closeForm} aria-label="Close" className="rounded-lg p-2 text-slate-400"><X size={18}/></button></div><div className="grid gap-4 sm:grid-cols-2"><label className="text-xs text-slate-400">Expense Category<select required value={categoryId} onChange={e=>setবিভাগId(e.target.value)} disabled={!!editingId} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"><option value="">Category নির্বাচন করুন</option>{categories.filter(c=>editingId?c.id===categoryId:!budgets.some(b=>b.category_id===c.id)).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label className="text-xs text-slate-400">Monthly limit ({symbol})<input required type="number" min="0.01" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="e.g. 5000" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label></div><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={closeForm} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">Cancel</button><button disabled={!ready||rateLoading||!rateReady||!categoryId||!amount} className="rounded-xl bg-[#52e0b5] px-5 py-2.5 text-sm font-bold text-[#07151a]">Save Budget</button></div></form><style jsx global>{`@keyframes budgetModalIn { from { opacity: 0; transform: translateY(14px) scale(.98); } to { opacity: 1; transform: translateY(0) scale(1); } }`}</style></div>}
    {!ready?<div className="finora-card rounded-2xl p-12 text-center text-sm text-slate-400">Loading your budgets…</div>:rows.length===0?<div className="finora-card rounded-2xl px-5 py-16 text-center"><Target className="mx-auto text-slate-500" size={30}/><h3 className="mt-4 font-semibold">No budgets for {monthLabel}</h3><p className="mt-2 text-sm text-slate-500">Create a spending limit for a category to start tracking your monthly plan.</p><button onClick={openNew} disabled={categories.length===0} className="mt-5 rounded-xl bg-[#52e0b5] px-4 py-2.5 text-sm font-bold text-[#07151a] disabled:opacity-50">Create your first budget</button></div>:<section><div className="mb-4 flex items-end justify-between gap-3"><div><h2 className="font-semibold">ক্যাটাগরি অনুযায়ী বাজেট</h2><p className="mt-1 text-xs text-slate-500">প্রতিটি খাতের খরচ, সীমা ও অবশিষ্ট টাকা</p></div><span className="text-xs text-slate-500">{rows.length} টি বাজেট</span></div><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{rows.map(b=><article key={b.id} className="finora-card rounded-2xl p-5"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="font-semibold">{b.categoryName}</p><p className="mt-1 text-xs text-slate-500">এখন পর্যন্ত খরচ</p><p className="mt-1 text-xl font-semibold">{formatMoney(b.spent)}</p></div><div className="flex shrink-0 items-center gap-1"><button onClick={()=>openEdit(b)} aria-label="Edit Budget" className="rounded-lg p-2 text-slate-400 hover:text-[#72edc5]"><Pencil size={16}/></button><button onClick={()=>{setDeleteTarget(b);setDeletePhrase("");}} aria-label="Move budget to trash" className="rounded-lg p-2 text-slate-400 hover:text-red-300"><Trash2 size={16}/></button></div></div><div className="mt-4 flex items-center justify-between text-xs"><span className="text-slate-400">ব্যবহৃত {Math.round(b.spent/b.amount*100)}%</span><span className={b.over?"font-semibold text-orange-300":"font-semibold text-[#72edc5]"}>{b.over?"সীমা অতিক্রম":formatMoney(b.remaining)+" বাকি"}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className={b.over?"h-full rounded-full bg-orange-400":"h-full rounded-full bg-[#52e0b5]"} style={{width:b.percent+"%"}}/></div><div className="mt-3 flex items-center justify-between border-t border-white/[0.07] pt-3 text-xs"><span className="text-slate-500">নির্ধারিত বাজেট</span><strong>{formatMoney(b.amount)}</strong></div>{b.over&&<p className="mt-3 flex items-center gap-2 text-xs text-orange-300"><AlertCircle size={14}/> এই ক্যাটাগরির বাজেট সীমা অতিক্রম হয়েছে।</p>}</article>)}</div></section>}
    {pendingEdit&&<div className="fixed inset-0 z-[125] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"><div role="dialog" aria-modal="true" className="finora-card w-full max-w-md rounded-2xl border border-amber-300/20 p-6"><h2 className="font-semibold">বাজেটের পরিবর্তন পর্যালোচনা</h2><p className="mt-1 text-xs text-slate-400">Check the old and new values before saving.</p><div className="my-5 grid grid-cols-2 gap-3 text-sm"><div className="rounded-xl bg-white/[0.04] p-3"><p className="mb-2 text-xs text-slate-500">আগে</p><p>{formatMoney(pendingEdit.before.amount)}</p></div><div className="rounded-xl bg-white/[0.04] p-3"><p className="mb-2 text-xs text-slate-500">পরে</p><p>{formatMoney(pendingEdit.payload.amount)}</p></div></div><label className="block text-xs text-slate-400">লিখুন <strong className="text-amber-200">CONFIRM</strong> সংরক্ষণ করতে<input value={editPhrase} onChange={e=>setEditPhrase(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white" placeholder="CONFIRM"/></label><div className="mt-5 flex justify-end gap-2"><button onClick={()=>{setPendingEdit(null);setEditPhrase("");}} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">Cancel</button><button disabled={editPhrase!=="CONFIRM"} onClick={confirmBudgetEdit} className="rounded-xl bg-amber-300 px-4 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-40">পরিবর্তন নিশ্চিত করুন</button></div></div></div>}{deleteTarget&&<div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"><div role="dialog" aria-modal="true" className="finora-card w-full max-w-md rounded-2xl border border-red-400/20 p-6"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-red-400/10 text-red-300"><Trash2 size={19}/></div><div><h2 className="font-semibold">বাজেটটি ট্র্যাশে সরাবেন?</h2><p className="text-xs text-slate-500">আপনি পরে এটি পুনরুদ্ধার করতে পারবেন।</p></div></div><div className="my-5 rounded-xl bg-white/[0.04] p-3 text-sm"><p className="font-medium">{categories.find(c=>c.id===deleteTarget.category_id)?.name??"Budget"}</p><p className="mt-1 text-slate-400">{formatMoney(deleteTarget.amount)} · {deleteTarget.budget_month.slice(0,7)}</p></div><label className="block text-xs text-slate-400">লিখুন <strong className="text-red-300">DELETE</strong> to confirm<input value={deletePhrase} onChange={e=>setDeletePhrase(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white" placeholder="DELETE"/></label><div className="mt-5 flex justify-end gap-2"><button onClick={()=>{setDeleteTarget(null);setDeletePhrase("");}} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">Cancel</button><button disabled={deletePhrase!=="DELETE"} onClick={moveBudgetToTrash} className="rounded-xl bg-red-500 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40">ট্র্যাশে সরান</button></div></div></div>}
  </div></main>;
}
