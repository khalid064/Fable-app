"use client";

import AppNavigation from "../components/app-navigation";
import PageLoader from "../components/page-loader";
import { getSupabase } from "@/lib/supabase";
import { useCurrency } from "@/lib/currency-context";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, ArrowLeft, Plus, Search, CheckCircle2, Wallet, X, Pencil } from "lucide-react";

type Debt = { id: string; record_type: "receivable" | "payable"; person_name: string; amount: number; due_date: string | null; notes: string | null; created_at: string };
type Payment = { id: string; debt_id: string; amount: number; payment_date: string; note: string | null };
type DebtView = Debt & { paid: number; remaining: number; status: "open" | "settled" };

const today = () => new Date().toISOString().slice(0, 10);
const demoDebts: Debt[] = [
  { id: "demo-r1", record_type: "receivable", person_name: "রাকিব হাসান", amount: 85000, due_date: "2026-12-22", notes: "", created_at: "2026-12-12T10:00:00Z" },
  { id: "demo-p1", record_type: "payable", person_name: "নাদিম ভাই", amount: 63500, due_date: "2026-12-20", notes: "", created_at: "2026-12-10T10:00:00Z" },
  { id: "demo-r2", record_type: "receivable", person_name: "সুমন আহমেদ", amount: 48000, due_date: "2026-12-18", notes: "", created_at: "2026-12-08T10:00:00Z" },
];
const demoPayments: Payment[] = [{ id: "demo-pay1", debt_id: "demo-r1", amount: 15000, payment_date: today(), note: "আংশিক আদায়" }];

export default function DebtsPage() {
  const router = useRouter();
  const { formatMoney } = useCurrency();
  const [debts, setDebts] = useState<Debt[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [userId, setUserId] = useState("");
  const [ready, setReady] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [tab, setTab] = useState<"all" | "receivable" | "payable" | "settled">("all");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingDebt, setEditingDebt] = useState<DebtView | null>(null);
  const [showPayment, setShowPayment] = useState<DebtView | null>(null);
  const [formType, setFormType] = useState<"receivable" | "payable">("receivable");
  const [person, setPerson] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(today());
  const [paymentNote, setPaymentNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadData() {
    const supabase = getSupabase();
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) { router.replace("/login"); return; }
    setUserId(auth.user.id);
    const [debtResult, paymentResult] = await Promise.all([
      supabase.from("fable_debts").select("id,record_type,person_name,amount,due_date,notes,created_at").order("created_at", { ascending: false }),
      supabase.from("fable_debt_payments").select("id,debt_id,amount,payment_date,note").order("payment_date", { ascending: false }),
    ]);
    if (debtResult.error) throw debtResult.error;
    if (paymentResult.error) throw paymentResult.error;
    setDebts((debtResult.data ?? []).map((row: any) => ({ ...row, amount: Number(row.amount) })));
    setPayments((paymentResult.data ?? []).map((row: any) => ({ ...row, amount: Number(row.amount) })));
    setReady(true);
  }

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("demo") === "1") {
      setDemoMode(true); setDebts(demoDebts); setPayments(demoPayments); setReady(true); return;
    }
    loadData().catch((e) => { setError(e instanceof Error ? e.message : "হিসাব লোড করা যায়নি। Supabase migration চালানো হয়েছে কি না দেখুন।"); setReady(true); });
    const supabase = getSupabase();
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => { if (!session) router.replace("/login"); });
    return () => listener.subscription.unsubscribe();
  }, [router]);

  const items = useMemo<DebtView[]>(() => debts.map((debt) => {
    const paid = payments.filter((payment) => payment.debt_id === debt.id).reduce((sum, payment) => sum + payment.amount, 0);
    const remaining = Math.max(0, debt.amount - paid);
    return { ...debt, paid, remaining, status: remaining <= 0 ? "settled" : "open" };
  }), [debts, payments]);
  const totalReceivable = items.filter((item) => item.record_type === "receivable").reduce((sum, item) => sum + item.remaining, 0);
  const totalPayable = items.filter((item) => item.record_type === "payable").reduce((sum, item) => sum + item.remaining, 0);
  const filtered = items.filter((item) => {
    const matchesTab = tab === "all" || (tab === "settled" ? item.status === "settled" : item.record_type === tab);
    return matchesTab && item.person_name.toLowerCase().includes(search.toLowerCase());
  });

  function openAdd(type: "receivable" | "payable" = "receivable") {
    setFormType(type); setPerson(""); setAmount(""); setDueDate(""); setNotes(""); setError(""); setShowForm(true);
  }

  async function saveDebt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    const value = Number(amount);
    if (!person.trim() || !Number.isFinite(value) || value <= 0) { setError("নাম ও সঠিক টাকার পরিমাণ দিন।"); return; }
    setSaving(true);
    try {
      if (demoMode) {
        setDebts((current) => [{ id: "demo-" + Date.now(), record_type: formType, person_name: person.trim(), amount: value, due_date: dueDate || null, notes, created_at: new Date().toISOString() }, ...current]);
      } else {
        const { error: insertError } = await getSupabase().from("fable_debts").insert({ user_id: userId, record_type: formType, person_name: person.trim(), amount: value, due_date: dueDate || null, notes: notes.trim() || null });
        if (insertError) throw insertError;
        await loadData();
      }
      setShowForm(false);
    } catch (e) { setError(e instanceof Error ? e.message : "তথ্য সংরক্ষণ করা যায়নি।"); }
    finally { setSaving(false); }
  }

  function openEdit(item: DebtView) {
    setEditingDebt(item); setPerson(item.person_name); setFormType(item.record_type); setError("");
  }

  async function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingDebt || !person.trim()) { setError("ব্যক্তির নাম লিখুন।"); return; }
    setSaving(true); setError("");
    try {
      if (demoMode) {
        setDebts((current) => current.map((item) => item.id === editingDebt.id ? { ...item, person_name: person.trim(), record_type: formType } : item));
      } else {
        const { error: updateError } = await getSupabase().from("fable_debts").update({ person_name: person.trim(), record_type: formType }).eq("id", editingDebt.id).eq("user_id", userId);
        if (updateError) throw updateError;
        await loadData();
      }
      setEditingDebt(null);
    } catch (e) { setError(e instanceof Error ? e.message : "তথ্য আপডেট করা যায়নি।"); }
    finally { setSaving(false); }
  }

  async function savePayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!showPayment) return; setError("");
    const value = Number(paymentAmount);
    if (!Number.isFinite(value) || value <= 0 || value > showPayment.remaining) { setError("সঠিক পরিমাণ দিন। বাকি টাকার বেশি দেওয়া যাবে না।"); return; }
    setSaving(true);
    try {
      const payment: Payment = { id: "demo-pay-" + Date.now(), debt_id: showPayment.id, amount: value, payment_date: paymentDate || today(), note: paymentNote.trim() || null };
      if (demoMode) setPayments((current) => [payment, ...current]);
      else {
        const { error: insertError } = await getSupabase().from("fable_debt_payments").insert({ user_id: userId, debt_id: showPayment.id, amount: value, payment_date: payment.payment_date, note: payment.note });
        if (insertError) throw insertError;
        await loadData();
      }
      setShowPayment(null); setPaymentAmount(""); setPaymentNote("");
    } catch (e) { setError(e instanceof Error ? e.message : "পরিশোধের তথ্য সংরক্ষণ করা যায়নি।"); }
    finally { setSaving(false); }
  }

  return (
    <main className="min-h-screen px-4 py-5 pb-28 sm:px-7 lg:px-10 lg:py-8 lg:pl-24">
      <AppNavigation />
      {!ready && <PageLoader />}
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link href={demoMode ? "/demo" : "/"} className="fable-icon-button grid h-10 w-10 shrink-0 place-items-center rounded-full" aria-label="Back"><ArrowLeft size={19}/></Link>
            <div><h1 className="fable-primary text-xl font-bold sm:text-2xl">ঋণ ও পাওনা</h1><p className="fable-muted mt-0.5 text-[11px]">FABLE স্মার্ট মানি ম্যানেজার</p></div>
          </div>
          <button onClick={() => openAdd()} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#2697ad] px-3 text-xs font-bold text-white shadow-md shadow-cyan-900/15 sm:px-4 sm:text-sm"><Plus size={17}/> নতুন যোগ</button>
        </header>

        <section className="mb-5 grid grid-cols-2 gap-3">
          <div className="rounded-[22px] border border-emerald-500/20 bg-emerald-500/[0.08] p-4 sm:p-5"><div className="flex items-center justify-between gap-2"><p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">মোট পাওনা</p><span className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"><ArrowDownLeft size={17}/></span></div><p className="mt-3 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">{ready ? formatMoney(totalReceivable) : "—"}</p><p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">আদায় করতে হবে</p></div>
          <div className="rounded-[22px] border border-orange-500/20 bg-orange-500/[0.08] p-4 sm:p-5"><div className="flex items-center justify-between gap-2"><p className="text-xs font-semibold text-orange-700 dark:text-orange-300">মোট ঋণ</p><span className="grid h-8 w-8 place-items-center rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-300"><ArrowUpRight size={17}/></span></div><p className="mt-3 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">{ready ? formatMoney(totalPayable) : "—"}</p><p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">পরিশোধ করতে হবে</p></div>
        </section>

        <button onClick={() => openAdd()} className="mb-5 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#258fa8] text-sm font-bold text-white shadow-lg shadow-cyan-900/15 transition hover:bg-[#207f96]"><Plus size={20}/> নতুন ঋণ / পাওনা যোগ</button>

        <div className="mb-5 flex flex-wrap gap-2">
          {([{key:"all",label:"সব"},{key:"receivable",label:"পাওনা"},{key:"payable",label:"ঋণ"},{key:"settled",label:"পরিশোধিত"}] as const).map((item) => <button key={item.key} onClick={() => setTab(item.key)} className={"rounded-full border px-4 py-2 text-xs font-semibold transition " + (tab === item.key ? "border-[#258fa8] bg-[#258fa8] text-white" : "fable-panel fable-muted")}>{item.label}</button>)}
        </div>

        <section className="fable-panel rounded-[22px] p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="fable-primary text-base font-bold">সকল লেনদেন ও হিসাব</h2><p className="fable-muted mt-0.5 text-[11px]">ঋণ ও পাওনার বিস্তারিত তালিকা</p></div><label className="fable-icon-button flex h-9 min-w-0 items-center gap-2 rounded-xl px-3"><Search size={15}/><input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="নাম খুঁজুন" className="w-28 bg-transparent text-xs fable-primary outline-none placeholder:text-slate-500 sm:w-40"/></label></div>
          {error && <p role="alert" className="mb-4 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-500">{error}</p>}
          {!ready ? <div className="py-10 text-center text-sm text-slate-500">লোড হচ্ছে…</div> : filtered.length === 0 ? <div className="py-12 text-center"><Wallet className="mx-auto text-slate-400" size={28}/><p className="fable-primary mt-3 text-sm font-semibold">এখনো কোনো হিসাব যোগ করা হয়নি</p><p className="fable-muted mt-1 text-xs">নতুন ঋণ বা পাওনা যোগ করে শুরু করুন।</p></div> : <div className="space-y-3">{filtered.map((item) => <article key={item.id} className="rounded-2xl border border-[var(--fable-line)] bg-white/[0.025] p-4">
            <div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-500/10 text-sm font-bold text-slate-500">{item.person_name.trim().slice(0,1)}</span><div className="min-w-0"><h3 className="fable-primary truncate text-sm font-bold">{item.person_name}</h3><p className="fable-muted mt-0.5 text-[10px]">{item.record_type === "receivable" ? "পাওনা" : "ঋণ"} · {item.due_date ? new Date(item.due_date + "T00:00:00").toLocaleDateString("bn-BD",{day:"numeric",month:"long",year:"numeric"}) : new Date(item.created_at).toLocaleDateString("bn-BD",{day:"numeric",month:"long",year:"numeric"})} {item.status === "settled" ? "· সম্পূর্ণ পরিশোধিত" : "· বাকি আছে"}</p></div></div><strong className="fable-primary shrink-0 text-sm font-extrabold">{formatMoney(item.remaining)}</strong></div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><span className={"rounded-full px-3 py-1.5 text-[10px] font-bold " + (item.record_type === "receivable" ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-amber-500/10 text-amber-700 dark:text-amber-300")}>{item.record_type === "receivable" ? "পাওনা" : "ঋণ"} · {formatMoney(item.paid)} পরিশোধিত</span><div className="flex items-center gap-2"><button onClick={() => openEdit(item)} className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--fable-line)] bg-white/5 px-3 py-2 text-[11px] font-bold fable-primary"><Pencil size={13}/> Edit</button>{item.status === "open" ? <button onClick={() => {setShowPayment(item);setPaymentAmount("");setPaymentDate(today());setPaymentNote("");setError("");}} className="rounded-xl border border-[var(--fable-line)] bg-white/5 px-3 py-2 text-[11px] font-bold fable-primary">{item.record_type === "receivable" ? "টাকা আদায় করুন" : "পরিশোধ করুন"}</button> : <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-300"><CheckCircle2 size={14}/> সম্পূর্ণ পরিশোধিত</span>}</div></div>
          </article>)}</div>}
        </section>
      </div>

      {showForm && <div className="fixed inset-0 z-[140] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm" onClick={()=>setShowForm(false)}><form onSubmit={saveDebt} onClick={(e)=>e.stopPropagation()} className="fable-panel w-full max-w-md rounded-[24px] p-5 shadow-2xl sm:p-6"><div className="mb-5 flex items-center justify-between"><h2 className="fable-primary text-lg font-bold">নতুন ঋণ / পাওনা</h2><button type="button" onClick={()=>setShowForm(false)} className="fable-muted"><X size={19}/></button></div><div className="mb-4 grid grid-cols-2 gap-2">{([{key:"receivable",label:"পাওনা"},{key:"payable",label:"ঋণ"}] as const).map(x=><button type="button" key={x.key} onClick={()=>setFormType(x.key)} className={"rounded-xl border py-2.5 text-sm font-semibold " + (formType===x.key?"border-[#258fa8] bg-[#258fa8] text-white":"border-[var(--fable-line)] fable-muted")}>{x.label}</button>)}</div><label className="mb-3 block text-xs font-semibold fable-muted">ব্যক্তির নাম<input required maxLength={100} value={person} onChange={e=>setPerson(e.target.value)} className="mt-1.5 w-full rounded-xl border border-[var(--fable-line)] bg-transparent px-3 py-3 text-sm fable-primary" placeholder="নাম লিখুন"/></label><label className="mb-3 block text-xs font-semibold fable-muted">টাকার পরিমাণ<input required type="number" min="0.01" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)} className="mt-1.5 w-full rounded-xl border border-[var(--fable-line)] bg-transparent px-3 py-3 text-sm fable-primary" placeholder="যেমন ৫০০০"/></label><label className="mb-3 block text-xs font-semibold fable-muted">তারিখ<input type="date" value={dueDate} onChange={e=>setDueDate(e.target.value)} className="mt-1.5 w-full rounded-xl border border-[var(--fable-line)] bg-transparent px-3 py-3 text-sm fable-primary"/></label><label className="mb-4 block text-xs font-semibold fable-muted">নোট (ঐচ্ছিক)<textarea value={notes} onChange={e=>setNotes(e.target.value)} rows={2} className="mt-1.5 w-full rounded-xl border border-[var(--fable-line)] bg-transparent px-3 py-3 text-sm fable-primary"/></label>{error&&<p className="mb-3 text-xs text-red-500">{error}</p>}<button disabled={saving} className="w-full rounded-xl bg-[#258fa8] py-3 text-sm font-bold text-white disabled:opacity-50">{saving?"সংরক্ষণ হচ্ছে…":"সংরক্ষণ করুন"}</button></form></div>}

      {editingDebt && <div className="fixed inset-0 z-[145] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm" onClick={()=>setEditingDebt(null)}><form onSubmit={saveEdit} onClick={(e)=>e.stopPropagation()} className="fable-panel w-full max-w-md rounded-[24px] p-5 shadow-2xl sm:p-6"><div className="mb-5 flex items-center justify-between"><div><h2 className="fable-primary text-lg font-bold">হিসাব Edit করুন</h2><p className="fable-muted mt-1 text-xs">শুধু নাম ও হিসাবের ধরন পরিবর্তন হবে</p></div><button type="button" onClick={()=>setEditingDebt(null)} className="fable-muted"><X size={19}/></button></div><div className="mb-4 grid grid-cols-2 gap-2">{([{key:"receivable",label:"পাওনা"},{key:"payable",label:"ঋণ"}] as const).map(x=><button type="button" key={x.key} onClick={()=>setFormType(x.key)} className={"rounded-xl border py-2.5 text-sm font-semibold " + (formType===x.key?"border-[#258fa8] bg-[#258fa8] text-white":"border-[var(--fable-line)] fable-muted")}>{x.label}</button>)}</div><label className="mb-4 block text-xs font-semibold fable-muted">ব্যক্তির নাম<input required maxLength={100} value={person} onChange={e=>setPerson(e.target.value)} className="mt-1.5 w-full rounded-xl border border-[var(--fable-line)] bg-transparent px-3 py-3 text-sm fable-primary" placeholder="নাম লিখুন"/></label>{error&&<p className="mb-3 text-xs text-red-500">{error}</p>}<button disabled={saving} className="w-full rounded-xl bg-[#258fa8] py-3 text-sm font-bold text-white disabled:opacity-50">{saving?"আপডেট হচ্ছে…":"পরিবর্তন সংরক্ষণ করুন"}</button></form></div>}

      {showPayment && <div className="fixed inset-0 z-[140] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm" onClick={()=>setShowPayment(null)}><form onSubmit={savePayment} onClick={(e)=>e.stopPropagation()} className="fable-panel w-full max-w-md rounded-[24px] p-5 shadow-2xl sm:p-6"><div className="mb-4 flex items-center justify-between"><div><h2 className="fable-primary text-lg font-bold">{showPayment.record_type === "receivable" ? "টাকা আদায়" : "ঋণ পরিশোধ"}</h2><p className="fable-muted mt-1 text-xs">{showPayment.person_name} · বাকি {formatMoney(showPayment.remaining)}</p></div><button type="button" onClick={()=>setShowPayment(null)} className="fable-muted"><X size={19}/></button></div><label className="mb-3 block text-xs font-semibold fable-muted">{showPayment.record_type === "receivable" ? "কত টাকা আদায় হয়েছে?" : "কত টাকা পরিশোধ হয়েছে?"}<input required type="number" min="0.01" max={showPayment.remaining} step="0.01" value={paymentAmount} onChange={e=>setPaymentAmount(e.target.value)} placeholder="টাকার পরিমাণ লিখুন" className="mt-1.5 w-full rounded-xl border border-[var(--fable-line)] bg-transparent px-3 py-3 text-sm fable-primary"/></label><label className="mb-3 block text-xs font-semibold fable-muted">তারিখ<input type="date" value={paymentDate} onChange={e=>setPaymentDate(e.target.value)} className="mt-1.5 w-full rounded-xl border border-[var(--fable-line)] bg-transparent px-3 py-3 text-sm fable-primary"/></label><label className="mb-4 block text-xs font-semibold fable-muted">নোট (ঐচ্ছিক)<input value={paymentNote} onChange={e=>setPaymentNote(e.target.value)} className="mt-1.5 w-full rounded-xl border border-[var(--fable-line)] bg-transparent px-3 py-3 text-sm fable-primary"/></label>{error&&<p className="mb-3 text-xs text-red-500">{error}</p>}<button disabled={saving} className="w-full rounded-xl bg-[#258fa8] py-3 text-sm font-bold text-white disabled:opacity-50">{saving?"সংরক্ষণ হচ্ছে…":"পরিশোধ সংরক্ষণ করুন"}</button></form></div>}
    </main>
  );
}
