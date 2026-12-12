"use client";

import AppNavigation from "../components/app-navigation";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownLeft, ArrowLeft, ArrowLeftRight, ArrowUpRight, CirclePlus, Pencil, ReceiptText, Search, Trash2, Wallet, X, LogOut, TrendingDown, TrendingUp } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import PageLoader from "../components/page-loader";
import { useCurrency } from "@/lib/currency-context";

type Kind = "income" | "expense" | "transfer";
type Category = { id: string; name: string; type: Kind };
type Transaction = { id: string; title: string; amount: number; kind: Kind; category: string; category_id: string | null; date: string; note: string; deleted_at: string | null };
const defaults: Record<Kind, string[]> = {
  income: ["Salary", "Freelance", "Business", "Gift", "Other income"],
  expense: ["Food", "Transport", "Shopping", "Bills", "Health", "Education", "Entertainment", "Other expense"],
  transfer: ["Account transfer"],
};
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const blank = () => ({ title: "", amount: "", kind: "expense" as Kind, category: "Food", date: today(), note: "" });

export default function TransactionsPage() {
  const router = useRouter();
  const { formatMoney, toBase, fromBase, symbol, rateLoading, rateReady } = useCurrency();
  const [items, setItems] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [userId, setUserId] = useState("");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState(blank());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState("all");
  const [pendingDelete, setPendingDelete] = useState<Transaction | null>(null);
  const [deleteText, setDeleteText] = useState("");
  const [pendingEdit, setPendingEdit] = useState<{id:string;payload:{user_id:string;category_id:string;type:Kind;amount:number;description:string;transaction_date:string};before:Transaction}|null>(null);
  const [editText, setEditText] = useState("");

  async function loadData() {
    const supabase = getSupabase();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { router.replace("/login"); return; }
    setUserId(auth.user.id);
    const { data: cats, error: catError } = await supabase.from("categories").select("id,name,type").order("name");
    if (catError) throw catError;
    let catRows = (cats ?? []) as Category[];
    for (const kind of ["income", "expense", "transfer"] as Kind[]) {
      for (const name of defaults[kind]) {
        if (!catRows.some(c => c.name === name && c.type === kind)) {
          const { data, error: insertError } = await supabase.from("categories").insert({ user_id: auth.user.id, name, type: kind }).select("id,name,type").single();
          if (insertError && insertError.code !== "23505") throw insertError;
          if (data) catRows = [...catRows, data as Category];
        }
      }
    }
    setCategories(catRows);
    const { data: rows, error: txError } = await supabase.from("transactions").select("id,category_id,type,amount,description,transaction_date,deleted_at").order("transaction_date", { ascending: false });
    if (txError) throw txError;
    setItems((rows ?? []).map((row: any) => ({
      id: row.id, title: row.description || "Transaction", amount: Number(row.amount),
      kind: row.type, category_id: row.category_id,
      category: catRows.find(c => c.id === row.category_id)?.name ?? "Uncategorized",
      date: row.transaction_date, note: "", deleted_at: row.deleted_at ?? null,
    })));
    setReady(true);
  }

  useEffect(() => {
    loadData().catch(e => { setError(e instanceof Error ? e.message : "Could not load your transactions."); setReady(true); });
    const supabase = getSupabase();
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) router.replace("/login");
    });
    return () => listener.subscription.unsubscribe();
  }, [router]);


  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("quickAdd") === "1") {
      setForm(blank());
      setEditingId(null);
      setShowForm(true);
      window.history.replaceState({}, "", "/transactions");
    }
  }, []);

  useEffect(() => {
    if (!showForm) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [showForm]);

  const totals = useMemo(() => ({
    income: items.filter(i => !i.deleted_at && i.kind === "income").reduce((s, i) => s + i.amount, 0),
    expense: items.filter(i => !i.deleted_at && i.kind === "expense").reduce((s, i) => s + i.amount, 0),
  }), [items]);
  const visible = useMemo(() => items.filter(i =>
    !i.deleted_at &&
    (kindFilter === "all" || i.kind === kindFilter) &&
    [i.title, i.category].join(" ").toLowerCase().includes(query.toLowerCase())
  ), [items, kindFilter, query]);

  function openNew() { setForm(blank()); setEditingId(null); setShowForm(true); }
  function editItem(item: Transaction) {
    if (!rateReady) return;
    setForm({ title: item.title, amount: String(fromBase(item.amount)), kind: item.kind, category: item.category, date: item.date, note: item.note });
    setEditingId(item.id); setShowForm(true);
  }
  function changeKind(kind: Kind) { setForm(v => ({ ...v, kind, category: defaults[kind][0] })); }
  function closeForm() { setShowForm(false); setEditingId(null); setForm(blank()); }

  async function saveItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    const enteredAmount = Number(form.amount);
    const amount = toBase(enteredAmount);
    if (!form.title.trim() || !Number.isFinite(enteredAmount) || enteredAmount <= 0 || !Number.isFinite(amount) || amount <= 0 || !userId) return;
    try {
      const supabase = getSupabase();
      let category = categories.find(c => c.name === form.category && c.type === form.kind);
      if (!category) {
        const { data, error } = await supabase.from("categories").insert({ user_id: userId, name: form.category, type: form.kind }).select("id,name,type").single();
        if (error) throw error;
        category = data as Category; setCategories(v => [...v, category!]);
      }
      const payload = { user_id: userId, category_id: category.id, type: form.kind, amount, description: form.title.trim(), transaction_date: form.date };
      if (editingId) {
        const before=items.find(item=>item.id===editingId);
        if(!before)throw new Error("Transaction not found. Please refresh and try again.");
        setPendingEdit({id:editingId,payload,before});setEditText("");closeForm();return;
      } else {
        const { error } = await supabase.from("transactions").insert(payload);
        if (error) throw error;
      }
      closeForm(); await loadData();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save this transaction."); }
  }

  async function confirmEdit(){
    if(!pendingEdit || editText!=="CONFIRM")return;
    const {error}=await getSupabase().from("transactions").update(pendingEdit.payload).eq("id",pendingEdit.id).eq("user_id",userId);
    if(error)setError(error.message);else{setPendingEdit(null);setEditText("");await loadData();}
  }
  async function confirmDelete() {
    if (!pendingDelete || deleteText !== "DELETE") return;
    setError("");
    const { error } = await getSupabase().from("transactions").update({ deleted_at: new Date().toISOString() }).eq("id", pendingDelete.id).eq("user_id", userId);
    if (error) setError(error.message);
    else { setPendingDelete(null); setDeleteText(""); await loadData(); }
  }
  async function restoreItem(id: string) {
    setError("");
    const { error } = await getSupabase().from("transactions").update({ deleted_at: null }).eq("id", id).eq("user_id", userId);
    if (error) setError(error.message); else await loadData();
  }
  async function signOut() { await getSupabase().auth.signOut(); router.replace("/login"); }

  return (
    <main className="min-h-screen px-4 py-5 sm:px-7 lg:px-10 lg:py-8 lg:pl-24">
      <AppNavigation />{!ready && <PageLoader />}<div className="mx-auto max-w-6xl">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4"><div><Link href="/" className="mb-4 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-[#72edc5]"><ArrowLeft size={16}/> Dashboard</Link><div className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-[#52e0b5] text-[#07151a]"><ReceiptText size={22}/></div><div><p className="text-xs font-semibold tracking-[0.2em] text-[#72edc5]">FABLE</p><h1 className="text-2xl font-semibold sm:text-3xl">Transactions</h1></div></div><p className="mt-3 text-sm text-slate-400">Your private income and expense records.</p></div><div className="flex gap-2"><button onClick={signOut} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-3 text-sm text-slate-300"><LogOut size={16}/> Sign out</button><button onClick={openNew} className="inline-flex items-center gap-2 rounded-xl bg-[#52e0b5] px-4 py-3 text-sm font-bold text-[#07151a]"><CirclePlus size={18}/> Add transaction</button></div></header>

      <div className="mb-6 grid gap-4 sm:grid-cols-3"><div className="finora-card rounded-2xl p-5"><div className="flex items-center gap-2 text-sm text-slate-400"><ArrowDownLeft className="text-[#52e0b5]" size={18}/> Total income</div><p className="mt-3 text-2xl font-semibold text-[#72edc5]">{formatMoney(totals.income)}</p></div><div className="finora-card rounded-2xl p-5"><div className="flex items-center gap-2 text-sm text-slate-400"><ArrowUpRight className="text-orange-300" size={18}/> Total expenses</div><p className="mt-3 text-2xl font-semibold">{formatMoney(totals.expense)}</p></div><div className="finora-card rounded-2xl p-5"><div className="flex items-center gap-2 text-sm text-slate-400"><Wallet className="text-blue-300" size={18}/> Net cash flow</div><p className="mt-3 text-2xl font-semibold">{formatMoney(totals.income-totals.expense)}</p></div></div>

      {error && <p role="alert" className="mb-5 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
      {showForm && <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)closeForm();}}><form onSubmit={saveItem} onMouseDown={e=>e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="transaction-form-title" className="finora-card my-auto w-full max-w-2xl max-h-[85dvh] overflow-y-auto rounded-2xl border border-white/10 p-5 shadow-2xl sm:p-6" style={{animation:"transactionModalIn 220ms ease-out both"}}><div className="mb-5 flex items-center justify-between"><div><h2 id="transaction-form-title" className="text-lg font-semibold">{editingId ? "Edit transaction" : "New transaction"}</h2><p className="mt-1 text-xs text-slate-500">Saved securely to your account.</p></div><button type="button" onClick={closeForm} aria-label="Close" className="rounded-lg p-2 text-slate-400"><X size={19}/></button></div>
        <div className="mb-5 grid grid-cols-3 gap-2 rounded-xl bg-black/20 p-1"><button type="button" onClick={() => changeKind("expense")} className={`rounded-lg py-2.5 text-sm font-semibold ${form.kind === "expense" ? "bg-orange-400/15 text-orange-200" : "text-slate-400"}`}>Expense</button><button type="button" onClick={() => changeKind("income")} className={`rounded-lg py-2.5 text-sm font-semibold ${form.kind === "income" ? "bg-[#52e0b5]/15 text-[#72edc5]" : "text-slate-400"}`}>Income</button><button type="button" onClick={() => changeKind("transfer")} className={`rounded-lg py-2.5 text-sm font-semibold ${form.kind === "transfer" ? "bg-blue-400/15 text-blue-200" : "text-slate-400"}`}>Transfer</button></div>
        <div className="grid gap-4 sm:grid-cols-2"><label className="text-xs text-slate-400">Title<input required maxLength={120} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. Grocery shopping" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label><label className="text-xs text-slate-400">Amount ({symbol})<input required type="number" min="0.01" step="0.01" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} placeholder="0.00" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label><label className="text-xs text-slate-400">Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white">{defaults[form.kind].map(c=><option key={c}>{c}</option>)}</select></label><label className="text-xs text-slate-400">Date<input required type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label></div>
        <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={closeForm} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">Cancel</button><button disabled={!ready || rateLoading || !rateReady} className="rounded-xl bg-[#52e0b5] px-5 py-2.5 text-sm font-bold text-[#07151a]">Save transaction</button></div></form><style jsx global>{`@keyframes transactionModalIn { from { opacity: 0; transform: translateY(14px) scale(.98); } to { opacity: 1; transform: translateY(0) scale(1); } }`}</style></div>}

      <section className="finora-card overflow-hidden rounded-2xl"><div className="border-b border-white/[0.07] p-5 sm:p-6"><div className="mb-4"><div><h2 className="font-semibold">All transactions</h2><p className="mt-1 text-xs text-slate-500">{ready ? visible.length + " records" : "Loading your records…"}</p></div></div><div className="grid gap-3 sm:grid-cols-3"><label className="relative sm:col-span-2"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search transactions..." className="w-full rounded-xl border border-white/10 bg-[#0b1222] py-3 pl-10 pr-3 text-sm outline-none"/></label><select value={kindFilter} onChange={e=>setKindFilter(e.target.value)} className="rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-slate-300"><option value="all">All types</option><option value="income">Income</option><option value="expense">Expense</option><option value="transfer">Transfer</option></select></div></div>
      {!ready ? <p className="p-12 text-center text-sm text-slate-400">Loading…</p> : visible.length === 0 ? <div className="px-5 py-16 text-center"><Wallet className="mx-auto text-slate-500" size={28}/><h3 className="mt-4 font-semibold">No transactions yet</h3><p className="mt-2 text-sm text-slate-500">Add your first income, expense or transfer to begin.</p><button onClick={openNew} className="mt-5 rounded-xl bg-[#52e0b5] px-4 py-2.5 text-sm font-bold text-[#07151a]">Add transaction</button></div> : <div className="divide-y divide-white/[0.06]">{visible.map(item=><div key={item.id} className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-6"><div className={`grid h-10 w-10 place-items-center rounded-xl ${item.kind === "income" ? "bg-[#52e0b5]/10 text-[#72edc5]" : item.kind === "expense" ? "bg-red-400/10 text-red-300" : "bg-blue-400/10 text-blue-300"}`}>{item.kind === "income" ? <TrendingUp size={19}/> : item.kind === "expense" ? <TrendingDown size={19}/> : <ArrowLeftRight size={19}/>}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{item.title}</p><p className="mt-1 text-xs text-slate-500">{item.category} · {new Date(item.date+"T00:00:00").toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"})}</p></div><strong className={`whitespace-nowrap text-sm ${item.kind === "income" ? "text-[#72edc5]" : item.kind === "expense" ? "text-slate-200" : "text-blue-300"}`}>{item.kind === "income" ? "+" : item.kind === "expense" ? "−" : "↔"} {formatMoney(item.amount)}</strong><div className="flex gap-1"><><button onClick={()=>editItem(item)} aria-label="Edit" className="rounded-lg p-2 text-slate-400 hover:text-[#72edc5]"><Pencil size={16}/></button><button onClick={()=>{setPendingDelete(item);setDeleteText("");}} aria-label="Delete" className="rounded-lg p-2 text-slate-400 hover:text-red-300"><Trash2 size={16}/></button></></div></div>)}</div>}</section>
      {pendingEdit && <div className="fixed inset-0 z-[115] flex items-center justify-center overflow-y-auto bg-slate-950/80 p-4 backdrop-blur-sm"><section role="dialog" aria-modal="true" className="finora-card my-auto w-full max-w-lg rounded-2xl border border-amber-300/20 p-5 shadow-2xl sm:p-6"><h2 className="font-semibold">Review transaction changes</h2><p className="mt-1 text-xs text-slate-400">Compare the saved record with your new details.</p><div className="my-5 grid grid-cols-2 gap-3 text-sm"><div className="rounded-xl bg-white/[0.04] p-3"><p className="mb-2 text-xs text-slate-500">Before</p><p className="font-medium">{pendingEdit.before.title}</p><p className="mt-1 text-slate-400">{formatMoney(pendingEdit.before.amount)}</p><p className="mt-1 text-xs text-slate-500">{pendingEdit.before.category} · {pendingEdit.before.date}</p></div><div className="rounded-xl bg-white/[0.04] p-3"><p className="mb-2 text-xs text-slate-500">After</p><p className="font-medium">{pendingEdit.payload.description}</p><p className="mt-1 text-slate-400">{formatMoney(pendingEdit.payload.amount)}</p><p className="mt-1 text-xs text-slate-500">{categories.find(cat=>cat.id===pendingEdit.payload.category_id)?.name??"Category"} · {pendingEdit.payload.transaction_date}</p></div></div><label className="block text-xs text-slate-400">Type <strong className="text-amber-200">CONFIRM</strong> to save<input autoComplete="off" value={editText} onChange={e=>setEditText(e.target.value)} placeholder="CONFIRM" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label><div className="mt-5 flex justify-end gap-2"><button onClick={()=>{setPendingEdit(null);setEditText("");}} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">Cancel</button><button disabled={editText!=="CONFIRM"} onClick={confirmEdit} className="rounded-xl bg-amber-300 px-4 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-40">Confirm changes</button></div></section></div>}
      {pendingDelete && <div className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-slate-950/80 p-4 backdrop-blur-sm" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget){setPendingDelete(null);setDeleteText("");}}}><section role="dialog" aria-modal="true" aria-labelledby="delete-transaction-title" onMouseDown={e=>e.stopPropagation()} className="finora-card my-auto w-full max-w-md rounded-2xl border border-red-400/20 p-5 shadow-2xl sm:p-6"><div className="mb-4 flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-red-400/10 text-red-300"><Trash2 size={20}/></div><div><h2 id="delete-transaction-title" className="font-semibold">Move transaction to Trash?</h2><p className="text-xs text-slate-500">You can restore it later.</p></div></div><div className="rounded-xl bg-black/20 p-3 text-sm"><p className="font-medium">{pendingDelete.title}</p><p className="mt-1 text-slate-400">{formatMoney(pendingDelete.amount)} · {pendingDelete.category}</p></div><label className="mt-4 block text-xs text-slate-400">Type DELETE to confirm<input autoComplete="off" value={deleteText} onChange={e=>setDeleteText(e.target.value)} placeholder="DELETE" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={()=>{setPendingDelete(null);setDeleteText("");}} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">Cancel</button><button type="button" disabled={deleteText!=="DELETE"} onClick={confirmDelete} className="rounded-xl bg-red-500 px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">Move to Trash</button></div></section></div>}
      <p className="py-6 text-center text-[11px] text-slate-600">FABLE · Your data is protected by Supabase account authentication and row-level security.</p>
    </div></main>
  );
}
