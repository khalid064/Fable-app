"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CirclePlus, Pencil, Trash2, Wallet, Target, TrendingUp, AlertCircle, X, LogOut } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import PageLoader from "../components/page-loader";

type Category = { id: string; name: string };
type Budget = { id: string; category_id: string | null; amount: number; budget_month: string; deleted_at: string | null };
type Expense = { category_id: string | null; amount: number; transaction_date: string };
const money = (amount: number) => new Intl.NumberFormat("en-BD", { style: "currency", currency: "BDT", maximumFractionDigits: 0 }).format(amount);
const monthStart = (value: string) => value + "-01";
const currentMonth = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`; };

export default function BudgetsPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [month, setMonth] = useState(currentMonth());
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [showTrash, setShowTrash] = useState(false);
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
    const endDate = new Date(Number(selectedMonth.slice(0,4)), Number(selectedMonth.slice(5,7)), 1);
    const end = `${endDate.getFullYear()}-${String(endDate.getMonth()+1).padStart(2,"0")}-01`;
    const [catResult, budgetResult, expenseResult] = await Promise.all([
      supabase.from("categories").select("id,name").eq("type","expense").order("name"),
      supabase.from("budgets").select("id,category_id,amount,budget_month,deleted_at").eq("budget_month",start).order("created_at"),
      supabase.from("transactions").select("category_id,amount,transaction_date").eq("type","expense").is("deleted_at",null).gte("transaction_date",start).lt("transaction_date",end),
    ]);
    if (catResult.error) throw catResult.error;
    if (budgetResult.error) throw budgetResult.error;
    if (expenseResult.error) throw expenseResult.error;
    setCategories((catResult.data ?? []) as Category[]);
    setBudgets((budgetResult.data ?? []).filter((b:any)=>showTrash ? !!b.deleted_at : !b.deleted_at).map((b:any)=>({...b,amount:Number(b.amount)})) as Budget[]);
    setExpenses((expenseResult.data ?? []).map((e:any)=>({...e,amount:Number(e.amount)})) as Expense[]);
    setReady(true);
  }

  useEffect(() => {
    loadData().catch(e=>{setError(e instanceof Error ? e.message : "Could not load budgets.");setReady(true);});
    const supabase=getSupabase();
    const {data:listener}=supabase.auth.onAuthStateChange((_event,session)=>{if(!session)router.replace("/login");});
    return ()=>listener.subscription.unsubscribe();
  }, [router, showTrash]);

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

  function openNew(){setEditingId(null);setCategoryId(categories.find(c=>!budgets.some(b=>b.category_id===c.id))?.id??categories[0]?.id??"");setAmount("");setShowForm(true);}
  function openEdit(b:Budget){setEditingId(b.id);setCategoryId(b.category_id??"");setAmount(String(b.amount));setShowForm(true);}
  function closeForm(){setShowForm(false);setEditingId(null);setAmount("");}
  async function saveBudget(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setError("");
    const value=Number(amount);
    if(!userId||!categoryId||!Number.isFinite(value)||value<=0)return;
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
  async function signOut(){await getSupabase().auth.signOut();router.replace("/login");}

  return <main className="min-h-screen px-4 py-5 sm:px-7 lg:px-10 lg:py-8">{!ready && <PageLoader />}<div className="mx-auto max-w-6xl">
    <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <div><Link href="/" className="mb-4 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-[#72edc5]"><ArrowLeft size={16}/> Dashboard</Link><div className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-[#52e0b5] text-[#07151a]"><Target size={22}/></div><div><p className="text-xs font-semibold tracking-[0.2em] text-[#72edc5]">FINORA</p><h1 className="text-2xl font-semibold sm:text-3xl">Budget Planner</h1></div></div><p className="mt-3 text-sm text-slate-400">Set monthly limits and track spending by category.</p></div>
      <div className="flex gap-2"><button onClick={()=>setShowTrash(v=>!v)} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-3 text-sm text-slate-300">{showTrash?"Back to budgets":"View trash"}</button><button onClick={signOut} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-3 text-sm text-slate-300"><LogOut size={16}/> Sign out</button>{!showTrash&&<button onClick={openNew} disabled={!categories.some(c=>!budgets.some(b=>b.category_id===c.id))} className="inline-flex items-center gap-2 rounded-xl bg-[#52e0b5] px-4 py-3 text-sm font-bold text-[#07151a] disabled:cursor-not-allowed disabled:opacity-50"><CirclePlus size={18}/> Add budget</button>}</div>
    </header>
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">{monthLabel}</h2><p className="mt-1 text-xs text-slate-500">Your category budgets for this month</p></div><label className="text-xs text-slate-400">Select month<input type="month" value={month} onChange={e=>setMonth(e.target.value)} className="ml-3 rounded-xl border border-white/10 bg-[#0b1222] px-3 py-2.5 text-sm text-white"/></label></div>
    <div className="mb-6 grid gap-4 sm:grid-cols-3"><div className="finora-card rounded-2xl p-5"><div className="flex items-center gap-2 text-sm text-slate-400"><Wallet size={17}/> Planned budget</div><p className="mt-3 text-2xl font-semibold text-[#72edc5]">{money(totalBudget)}</p></div><div className="finora-card rounded-2xl p-5"><div className="flex items-center gap-2 text-sm text-slate-400"><TrendingUp size={17}/> Spent in budgeted categories</div><p className="mt-3 text-2xl font-semibold">{money(totalSpent)}</p></div><div className="finora-card rounded-2xl p-5"><div className="flex items-center gap-2 text-sm text-slate-400"><Target size={17}/> Budget remaining</div><p className="mt-3 text-2xl font-semibold">{money(Math.max(0,totalBudget-totalSpent))}</p></div></div>
    {error&&<p role="alert" className="mb-5 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
    {showForm&&<div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)closeForm();}}><form onSubmit={saveBudget} onMouseDown={e=>e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="budget-form-title" className="finora-card my-auto w-full max-w-2xl max-h-[85dvh] overflow-y-auto rounded-2xl border border-white/10 p-5 shadow-2xl sm:p-6" style={{animation:"budgetModalIn 220ms ease-out both"}}><div className="mb-5 flex items-center justify-between"><div><h2 id="budget-form-title" className="font-semibold">{editingId?"Edit budget":"Create monthly budget"}</h2><p className="mt-1 text-xs text-slate-500">Budget for {monthLabel}</p></div><button type="button" onClick={closeForm} aria-label="Close" className="rounded-lg p-2 text-slate-400"><X size={18}/></button></div><div className="grid gap-4 sm:grid-cols-2"><label className="text-xs text-slate-400">Expense category<select required value={categoryId} onChange={e=>setCategoryId(e.target.value)} disabled={!!editingId} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"><option value="">Choose category</option>{categories.filter(c=>editingId?c.id===categoryId:!budgets.some(b=>b.category_id===c.id)).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label className="text-xs text-slate-400">Monthly limit (৳)<input required type="number" min="0.01" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="e.g. 5000" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label></div><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={closeForm} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">Cancel</button><button disabled={!ready||!categoryId||!amount} className="rounded-xl bg-[#52e0b5] px-5 py-2.5 text-sm font-bold text-[#07151a]">Save budget</button></div></form><style jsx global>{`@keyframes budgetModalIn { from { opacity: 0; transform: translateY(14px) scale(.98); } to { opacity: 1; transform: translateY(0) scale(1); } }`}</style></div>}
    {!ready?<div className="finora-card rounded-2xl p-12 text-center text-sm text-slate-400">Loading your budgets…</div>:rows.length===0?<div className="finora-card rounded-2xl px-5 py-16 text-center"><Target className="mx-auto text-slate-500" size={30}/><h3 className="mt-4 font-semibold">{showTrash?"Your budget trash is empty": "No budgets for " + monthLabel}</h3><p className="mt-2 text-sm text-slate-500">{showTrash?"Budgets you move to Trash will appear here.":"Create a spending limit for a category to start tracking your monthly plan."}</p>{!showTrash&&<button onClick={openNew} disabled={categories.length===0} className="mt-5 rounded-xl bg-[#52e0b5] px-4 py-2.5 text-sm font-bold text-[#07151a] disabled:opacity-50">Create your first budget</button>}</div>:<section className="finora-card overflow-hidden rounded-2xl"><div className="border-b border-white/[0.07] p-5"><h2 className="font-semibold">{showTrash?"Budget trash":"Category budgets"}</h2><p className="mt-1 text-xs text-slate-500">{rows.length} budget{rows.length===1?"":"s"} · spending is calculated from your saved expense transactions</p></div><div className="divide-y divide-white/[0.06]">{rows.map(b=><div key={b.id} className="p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold">{b.categoryName}</p><p className="mt-1 text-xs text-slate-500">{money(b.spent)} spent of {money(b.amount)}</p></div><div className="flex items-center gap-3"><span className={`text-sm font-semibold ${b.over?"text-orange-300":"text-[#72edc5]"}`}>{b.over?"Over budget":money(b.remaining)+" left"}</span>{!showTrash&&<button onClick={()=>openEdit(b)} aria-label="Edit budget" className="rounded-lg p-2 text-slate-400 hover:text-[#72edc5]"><Pencil size={16}/></button>} {showTrash?<button onClick={()=>restoreBudget(b.id)} className="rounded-lg border border-[#52e0b5]/20 px-3 py-2 text-xs font-semibold text-[#72edc5]">Restore</button>:<button onClick={()=>{setDeleteTarget(b);setDeletePhrase("");}} aria-label="Move budget to trash" className="rounded-lg p-2 text-slate-400 hover:text-red-300"><Trash2 size={16}/></button>}</div></div><div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10"><div className={`h-full rounded-full ${b.over?"bg-orange-400":"bg-[#52e0b5]"}`} style={{width:`${b.percent}%`}}/></div><div className="mt-2 flex justify-between text-[11px] text-slate-500"><span>{Math.round(b.spent/b.amount*100)}% used</span><span>Limit {money(b.amount)}</span></div>{!showTrash&&b.over&&<p className="mt-3 flex items-center gap-2 text-xs text-orange-300"><AlertCircle size={14}/> You have exceeded this category's monthly limit.</p>}</div>)}</div></section>}
    {pendingEdit&&<div className="fixed inset-0 z-[125] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"><div role="dialog" aria-modal="true" className="finora-card w-full max-w-md rounded-2xl border border-amber-300/20 p-6"><h2 className="font-semibold">Review budget changes</h2><p className="mt-1 text-xs text-slate-400">Check the old and new values before saving.</p><div className="my-5 grid grid-cols-2 gap-3 text-sm"><div className="rounded-xl bg-white/[0.04] p-3"><p className="mb-2 text-xs text-slate-500">Before</p><p>{money(pendingEdit.before.amount)}</p></div><div className="rounded-xl bg-white/[0.04] p-3"><p className="mb-2 text-xs text-slate-500">After</p><p>{money(pendingEdit.payload.amount)}</p></div></div><label className="block text-xs text-slate-400">Type <strong className="text-amber-200">CONFIRM</strong> to save<input value={editPhrase} onChange={e=>setEditPhrase(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white" placeholder="CONFIRM"/></label><div className="mt-5 flex justify-end gap-2"><button onClick={()=>{setPendingEdit(null);setEditPhrase("");}} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">Cancel</button><button disabled={editPhrase!=="CONFIRM"} onClick={confirmBudgetEdit} className="rounded-xl bg-amber-300 px-4 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-40">Confirm changes</button></div></div></div>}{deleteTarget&&<div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"><div role="dialog" aria-modal="true" className="finora-card w-full max-w-md rounded-2xl border border-red-400/20 p-6"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-red-400/10 text-red-300"><Trash2 size={19}/></div><div><h2 className="font-semibold">Move budget to Trash?</h2><p className="text-xs text-slate-500">You can restore it later.</p></div></div><div className="my-5 rounded-xl bg-white/[0.04] p-3 text-sm"><p className="font-medium">{categories.find(c=>c.id===deleteTarget.category_id)?.name??"Budget"}</p><p className="mt-1 text-slate-400">{money(deleteTarget.amount)} · {deleteTarget.budget_month.slice(0,7)}</p></div><label className="block text-xs text-slate-400">Type <strong className="text-red-300">DELETE</strong> to confirm<input value={deletePhrase} onChange={e=>setDeletePhrase(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white" placeholder="DELETE"/></label><div className="mt-5 flex justify-end gap-2"><button onClick={()=>{setDeleteTarget(null);setDeletePhrase("");}} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">Cancel</button><button disabled={deletePhrase!=="DELETE"} onClick={moveBudgetToTrash} className="rounded-xl bg-red-500 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40">Move to Trash</button></div></div></div>}<p className="py-6 text-center text-[11px] text-slate-600">FINORA · Budgets are private to your account and protected by Supabase row-level security.</p>
  </div></main>;
}
