"use client";

import AppNavigation from "../../components/app-navigation";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownLeft, ArrowLeft, ArrowLeftRight, ArrowUpRight, CirclePlus, Pencil, ReceiptText, Search, Trash2, Wallet, X, LogOut, TrendingDown, TrendingUp } from "lucide-react";
import PageLoader from "../../components/page-loader";

type Kind = "income" | "expense" | "transfer";
type বিভাগ = { id: string; name: string; type: Kind };
type Transaction = { id: string; title: string; amount: number; kind: Kind; category: string; category_id: string | null; date: string; note: string; deleted_at: string | null };
const defaults: Record<Kind, string[]> = {
  income: ["Salary", "Freelance", "Business", "Gift", "Other income"],
  expense: ["Food", "Transport", "Shopping", "Bills", "Health", "Education", "Entertainment", "Other expense"],
  transfer: ["Account transfer"],
};
const money = (amount: number) => new Intl.NumberFormat("bn-BD", { style: "currency", currency: "BDT", maximumFractionDigits: 0 }).format(amount);
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const blank = () => ({ title: "", amount: "", kind: "expense" as Kind, category: "Food", date: today(), note: "" });

export default function TransactionsPage() {
  const router = useRouter();
  const [items, setItems] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<বিভাগ[]>([]);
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
    const sampleCategories: বিভাগ[] = [
      ...defaults.income.map((name, i) => ({ id: "demo-income-" + i, name, type: "income" as const })),
      ...defaults.expense.map((name, i) => ({ id: "demo-expense-" + i, name, type: "expense" as const })),
    ];
    setCategories(sampleCategories);
    const today = new Date();
    const date = (days: number) => { const d = new Date(today); d.setDate(d.getDate() - days); return d.toISOString().slice(0, 10); };
    setItems([
      { id: "demo-tx-1", title: "Monthly salary", amount: 45000, kind: "income", category: "Salary", category_id: "demo-income-0", date: date(1), note: "", deleted_at: null },
      { id: "demo-tx-2", title: "Grocery shopping", amount: 4200, kind: "expense", category: "Food", category_id: "demo-expense-0", date: date(2), note: "", deleted_at: null },
      { id: "demo-tx-3", title: "Freelance project", amount: 8500, kind: "income", category: "Freelance", category_id: "demo-income-1", date: date(3), note: "", deleted_at: null },
      { id: "demo-tx-4", title: "Internet bill", amount: 1200, kind: "expense", category: "Bills", category_id: "demo-expense-3", date: date(4), note: "", deleted_at: null },
      { id: "demo-tx-5", title: "Transport", amount: 900, kind: "expense", category: "Transport", category_id: "demo-expense-1", date: date(5), note: "", deleted_at: null },
    ]);
    setReady(true);
  }

  useEffect(() => { loadData(); }, []);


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
    setForm({ title: item.title, amount: String(item.amount), kind: item.kind, category: item.category, date: item.date, note: item.note });
    setEditingId(item.id); setShowForm(true);
  }
  function changeKind(kind: Kind) { setForm(v => ({ ...v, kind, category: defaults[kind][0] })); }
  function closeForm() { setShowForm(false); setEditingId(null); setForm(blank()); }

  async function saveItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(form.amount);
    if (!form.title.trim() || !Number.isFinite(amount) || amount <= 0) return;
    const category = form.category;
    if (editingId) {
      const before = items.find(item => item.id === editingId);
      if (!before) return;
      setPendingEdit({ id: editingId, payload: { user_id: "demo", category_id: categories.find(c => c.name === category && c.type === form.kind)?.id ?? "", type: form.kind, amount, description: form.title.trim(), transaction_date: form.date }, before });
      setEditText("");
      closeForm();
      return;
    }
    setItems(v => [{ id: "demo-" + Date.now(), title: form.title.trim(), amount, kind: form.kind, category, category_id: categories.find(c => c.name === category && c.type === form.kind)?.id ?? null, date: form.date, note: form.note, deleted_at: null }, ...v]);
    closeForm();
  }
  async function confirmEdit() {
    if (!pendingEdit || editText !== "CONFIRM") return;
    setItems(v => v.map(item => item.id === pendingEdit.id ? { ...item, title: pendingEdit.payload.description, amount: pendingEdit.payload.amount, kind: pendingEdit.payload.type, date: pendingEdit.payload.transaction_date } : item));
    setPendingEdit(null); setEditText("");
  }
  async function confirmDelete() {
    if (!pendingDelete || deleteText !== "DELETE") return;
    setItems(v => v.map(item => item.id === pendingDelete.id ? { ...item, deleted_at: new Date().toISOString() } : item));
    setPendingDelete(null); setDeleteText("");
  }
  async function restoreItem(id: string) {
    setItems(v => v.map(item => item.id === id ? { ...item, deleted_at: null } : item));
  }
  async function signOut() { router.push("/login"); }

  return (
    <main className="min-h-screen px-4 py-5 sm:px-7 lg:px-10 lg:py-8 lg:pl-24">
      <AppNavigation />{!ready && <PageLoader />}<div className="mx-auto max-w-6xl">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4"><div><Link href="/demo" aria-label="Back" title="Back" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-400/40 dark:hover:bg-emerald-400/10 dark:hover:text-emerald-300"><ArrowLeft size={18}/></Link><div className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-[#52e0b5] text-[#07151a]"><ReceiptText size={22}/></div><div><p className="text-xs font-semibold tracking-[0.2em] text-[#72edc5]">FABLE</p><h1 className="text-2xl font-semibold sm:text-3xl">Transactions</h1></div></div><p className="mt-3 text-sm text-slate-400">আপনার ব্যক্তিগত আয় ও ব্যয়ের হিসাব।</p></div><div className="flex gap-2"><button onClick={signOut} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-3 text-sm text-slate-300"><LogOut size={16}/> Sign Out</button><button onClick={openNew} className="inline-flex items-center gap-2 rounded-xl bg-[#52e0b5] px-4 py-3 text-sm font-bold text-[#07151a]"><CirclePlus size={18}/> Add Transaction</button></div></header>

      <div className="mb-6 grid gap-4 sm:grid-cols-3"><div className="finora-card rounded-2xl p-5"><div className="flex items-center gap-2 text-sm text-slate-400"><ArrowDownLeft className="text-[#52e0b5]" size={18}/> মোট Income</div><p className="mt-3 text-2xl font-semibold text-[#72edc5]">{money(totals.income)}</p></div><div className="finora-card rounded-2xl p-5"><div className="flex items-center gap-2 text-sm text-slate-400"><ArrowUpRight className="text-orange-300" size={18}/> মোট Expense</div><p className="mt-3 text-2xl font-semibold">{money(totals.expense)}</p></div><div className="finora-card rounded-2xl p-5"><div className="flex items-center gap-2 text-sm text-slate-400"><Wallet className="text-blue-300" size={18}/> নিট নগদ প্রবাহ</div><p className="mt-3 text-2xl font-semibold">{money(totals.income-totals.expense)}</p></div></div>

      {error && <p role="alert" className="mb-5 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
      {showForm && <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)closeForm();}}><form onSubmit={saveItem} onMouseDown={e=>e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="transaction-form-title" className="finora-card my-auto w-full max-w-2xl max-h-[85dvh] overflow-y-auto rounded-2xl border border-white/10 p-5 shadow-2xl sm:p-6" style={{animation:"transactionModalIn 220ms ease-out both"}}><div className="mb-5 flex items-center justify-between"><div><h2 id="transaction-form-title" className="text-lg font-semibold">{editingId ? "Edit transaction" : "নতুন Transactions"}</h2><p className="mt-1 text-xs text-slate-500">Demo workspace only · Nothing is saved to a real account.</p></div><button type="button" onClick={closeForm} aria-label="Close" className="rounded-lg p-2 text-slate-400"><X size={19}/></button></div>
        <div className="mb-5 grid grid-cols-3 gap-2 rounded-xl bg-black/20 p-1"><button type="button" onClick={() => changeKind("expense")} className={`rounded-lg py-2.5 text-sm font-semibold ${form.kind === "expense" ? "bg-orange-400/15 text-orange-200" : "text-slate-400"}`}>Expense</button><button type="button" onClick={() => changeKind("income")} className={`rounded-lg py-2.5 text-sm font-semibold ${form.kind === "income" ? "bg-[#52e0b5]/15 text-[#72edc5]" : "text-slate-400"}`}>Income</button><button type="button" onClick={() => changeKind("transfer")} className={`rounded-lg py-2.5 text-sm font-semibold ${form.kind === "transfer" ? "bg-blue-400/15 text-blue-200" : "text-slate-400"}`}>ট্রান্সফার</button></div>
        <div className="grid gap-4 sm:grid-cols-2"><label className="text-xs text-slate-400">শিরোনাম<input required maxLength={120} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. Grocery shopping" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label><label className="text-xs text-slate-400">পরিমাণ (৳)<input required type="number" min="0.01" step="0.01" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} placeholder="0.00" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label><label className="text-xs text-slate-400">বিভাগ<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white">{defaults[form.kind].map(c=><option key={c}>{c}</option>)}</select></label><label className="text-xs text-slate-400">তারিখ<input required type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label></div>
        <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={closeForm} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">বাতিল</button><button disabled={!ready} className="rounded-xl bg-[#52e0b5] px-5 py-2.5 text-sm font-bold text-[#07151a]">সংরক্ষণ transaction</button></div></form><style jsx global>{`@keyframes transactionModalIn { from { opacity: 0; transform: translateY(14px) scale(.98); } to { opacity: 1; transform: translateY(0) scale(1); } }`}</style></div>}

      <section className="finora-card overflow-hidden rounded-2xl"><div className="border-b border-white/[0.07] p-5 sm:p-6"><div className="mb-4"><div><h2 className="font-semibold">সব Transactions</h2><p className="mt-1 text-xs text-slate-500">{ready ? visible.length + " records" : "Loading your records…"}</p></div></div><div className="grid gap-3 sm:grid-cols-3"><label className="relative sm:col-span-2"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search transactions..." className="w-full rounded-xl border border-white/10 bg-[#0b1222] py-3 pl-10 pr-3 text-sm outline-none"/></label><select value={kindFilter} onChange={e=>setKindFilter(e.target.value)} className="rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-slate-300"><option value="all">সব ধরন</option><option value="income">Income</option><option value="expense">Expense</option><option value="transfer">ট্রান্সফার</option></select></div></div>
      {!ready ? <p className="p-12 text-center text-sm text-slate-400">Loading…</p> : visible.length === 0 ? <div className="px-5 py-16 text-center"><Wallet className="mx-auto text-slate-500" size={28}/><h3 className="mt-4 font-semibold">এখনো কোনো Transactions নেই</h3><p className="mt-2 text-sm text-slate-500">Add your first income, expense or transfer to begin.</p><button onClick={openNew} className="mt-5 rounded-xl bg-[#52e0b5] px-4 py-2.5 text-sm font-bold text-[#07151a]">Add Transaction</button></div> : <div className="divide-y divide-white/[0.06]">{visible.map(item=><div key={item.id} className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-6"><div className={`grid h-10 w-10 place-items-center rounded-xl ${item.kind === "income" ? "bg-[#52e0b5]/10 text-[#72edc5]" : item.kind === "expense" ? "bg-red-400/10 text-red-300" : "bg-blue-400/10 text-blue-300"}`}>{item.kind === "income" ? <TrendingUp size={19}/> : item.kind === "expense" ? <TrendingDown size={19}/> : <ArrowLeftRight size={19}/>}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{item.title}</p><p className="mt-1 text-xs text-slate-500">{item.category} · {new Date(item.date+"T00:00:00").toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"})}</p></div><strong className={`whitespace-nowrap text-sm ${item.kind === "income" ? "text-[#72edc5]" : item.kind === "expense" ? "text-slate-200" : "text-blue-300"}`}>{item.kind === "income" ? "+" : item.kind === "expense" ? "−" : "↔"} {money(item.amount)}</strong><div className="flex gap-1"><><button onClick={()=>editItem(item)} aria-label="Edit" className="rounded-lg p-2 text-slate-400 hover:text-[#72edc5]"><Pencil size={16}/></button><button onClick={()=>{setPendingDelete(item);setDeleteText("");}} aria-label="Delete" className="rounded-lg p-2 text-slate-400 hover:text-red-300"><Trash2 size={16}/></button></></div></div>)}</div>}</section>
      {pendingEdit && <div className="fixed inset-0 z-[115] flex items-center justify-center overflow-y-auto bg-slate-950/80 p-4 backdrop-blur-sm"><section role="dialog" aria-modal="true" className="finora-card my-auto w-full max-w-lg rounded-2xl border border-amber-300/20 p-5 shadow-2xl sm:p-6"><h2 className="font-semibold">Transaction পরিবর্তন পর্যালোচনা</h2><p className="mt-1 text-xs text-slate-400">Compare the saved record with your new details.</p><div className="my-5 grid grid-cols-2 gap-3 text-sm"><div className="rounded-xl bg-white/[0.04] p-3"><p className="mb-2 text-xs text-slate-500">আগে</p><p className="font-medium">{pendingEdit.before.title}</p><p className="mt-1 text-slate-400">{money(pendingEdit.before.amount)}</p><p className="mt-1 text-xs text-slate-500">{pendingEdit.before.category} · {pendingEdit.before.date}</p></div><div className="rounded-xl bg-white/[0.04] p-3"><p className="mb-2 text-xs text-slate-500">পরে</p><p className="font-medium">{pendingEdit.payload.description}</p><p className="mt-1 text-slate-400">{money(pendingEdit.payload.amount)}</p><p className="mt-1 text-xs text-slate-500">{categories.find(cat=>cat.id===pendingEdit.payload.category_id)?.name??"বিভাগ"} · {pendingEdit.payload.transaction_date}</p></div></div><label className="block text-xs text-slate-400">লিখুন <strong className="text-amber-200">CONFIRM</strong> সংরক্ষণ করতে<input autoComplete="off" value={editText} onChange={e=>setEditText(e.target.value)} placeholder="CONFIRM" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label><div className="mt-5 flex justify-end gap-2"><button onClick={()=>{setPendingEdit(null);setEditText("");}} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">বাতিল</button><button disabled={editText!=="CONFIRM"} onClick={confirmEdit} className="rounded-xl bg-amber-300 px-4 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-40">পরিবর্তন নিশ্চিত করুন</button></div></section></div>}
      {pendingDelete && <div className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-slate-950/80 p-4 backdrop-blur-sm" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget){setPendingDelete(null);setDeleteText("");}}}><section role="dialog" aria-modal="true" aria-labelledby="delete-transaction-title" onMouseDown={e=>e.stopPropagation()} className="finora-card my-auto w-full max-w-md rounded-2xl border border-red-400/20 p-5 shadow-2xl sm:p-6"><div className="mb-4 flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-red-400/10 text-red-300"><Trash2 size={20}/></div><div><h2 id="delete-transaction-title" className="font-semibold">এই Transaction-টি Trash-এ সরাবেন?</h2><p className="text-xs text-slate-500">আপনি পরে এটি পুনরুদ্ধার করতে পারবেন।</p></div></div><div className="rounded-xl bg-black/20 p-3 text-sm"><p className="font-medium">{pendingDelete.title}</p><p className="mt-1 text-slate-400">{money(pendingDelete.amount)} · {pendingDelete.category}</p></div><label className="mt-4 block text-xs text-slate-400">লিখুন DELETE to confirm<input autoComplete="off" value={deleteText} onChange={e=>setDeleteText(e.target.value)} placeholder="DELETE" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={()=>{setPendingDelete(null);setDeleteText("");}} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">বাতিল</button><button type="button" disabled={deleteText!=="DELETE"} onClick={confirmDelete} className="rounded-xl bg-red-500 px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">ট্র্যাশে সরান</button></div></section></div>}
      <p className="py-6 text-center text-[11px] text-slate-600">FABLE · Your data is protected by Supabase account authentication and row-level security.</p>
    </div></main>
  );
}
