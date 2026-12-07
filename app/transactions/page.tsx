"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownLeft, ArrowLeft, ArrowUpRight, CalendarDays, ChevronDown,
  CirclePlus, Pencil, Search, Trash2, Wallet, X,
} from "lucide-react";

type Kind = "income" | "expense";
type Transaction = {
  id: string;
  title: string;
  amount: number;
  kind: Kind;
  category: string;
  date: string;
  note: string;
};

const categories: Record<Kind, string[]> = {
  income: ["Salary", "Freelance", "Business", "Gift", "Other income"],
  expense: ["Food", "Transport", "Shopping", "Bills", "Health", "Education", "Entertainment", "Other expense"],
};

const money = (amount: number) =>
  new Intl.NumberFormat("en-BD", { style: "currency", currency: "BDT", maximumFractionDigits: 0 }).format(amount);

const today = () => {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

const emptyForm = {
  title: "",
  amount: "",
  kind: "expense" as Kind,
  category: "Food",
  date: today(),
  note: "",
};

export default function TransactionsPage() {
  const [items, setItems] = useState<Transaction[]>([]);
  const [ready, setReady] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [monthFilter, setMonthFilter] = useState("all");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("finora-transactions-v1");
      if (saved) setItems(JSON.parse(saved) as Transaction[]);
    } catch {
      setItems([]);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem("finora-transactions-v1", JSON.stringify(items));
  }, [items, ready]);

  const visibleItems = useMemo(() => {
    return items.filter((item) => {
      const matchesQuery = [item.title, item.category, item.note].join(" ").toLowerCase().includes(query.toLowerCase());
      const matchesKind = kindFilter === "all" || item.kind === kindFilter;
      const matchesCategory = categoryFilter === "all" || item.category === categoryFilter;
      const matchesMonth = monthFilter === "all" || item.date.slice(0, 7) === monthFilter;
      return matchesQuery && matchesKind && matchesCategory && matchesMonth;
    }).sort((a, b) => b.date.localeCompare(a.date));
  }, [items, query, kindFilter, categoryFilter, monthFilter]);

  const totals = useMemo(() => ({
    income: items.filter((item) => item.kind === "income").reduce((sum, item) => sum + item.amount, 0),
    expense: items.filter((item) => item.kind === "expense").reduce((sum, item) => sum + item.amount, 0),
  }), [items]);

  const resetForm = () => {
    setForm({ ...emptyForm, date: today() });
    setEditingId(null);
    setShowForm(false);
  };

  const openNew = () => {
    setForm({ ...emptyForm, date: today() });
    setEditingId(null);
    setShowForm(true);
  };

  const editItem = (item: Transaction) => {
    setForm({
      title: item.title,
      amount: String(item.amount),
      kind: item.kind,
      category: item.category,
      date: item.date,
      note: item.note,
    });
    setEditingId(item.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const changeKind = (kind: Kind) => {
    setForm((current) => ({ ...current, kind, category: categories[kind][0] }));
  };

  const saveItem = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const amount = Number(form.amount);
    if (!form.title.trim() || !Number.isFinite(amount) || amount <= 0) return;

    const next: Transaction = {
      id: editingId ?? (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now())),
      title: form.title.trim(),
      amount,
      kind: form.kind,
      category: form.category,
      date: form.date,
      note: form.note.trim(),
    };

    setItems((current) => editingId
      ? current.map((item) => item.id === editingId ? next : item)
      : [next, ...current]);
    resetForm();
  };

  const deleteItem = (id: string) => {
    if (window.confirm("Delete this transaction? This cannot be undone.")) {
      setItems((current) => current.filter((item) => item.id !== id));
    }
  };

  const availableCategories = Array.from(new Set(items.map((item) => item.category)));

  return (
    <main className="min-h-screen px-4 py-5 sm:px-7 lg:px-10 lg:py-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link href="/" className="mb-4 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-[#72edc5]"><ArrowLeft size={16} /> Back to dashboard</Link>
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-[#52e0b5] text-[#07151a]"><Wallet size={22} /></div>
              <div><p className="text-xs font-semibold tracking-[0.2em] text-[#72edc5]">FINORA</p><h1 className="text-2xl font-semibold sm:text-3xl">Transactions</h1></div>
            </div>
            <p className="mt-3 text-sm text-slate-400">Keep track of every taka coming in and going out.</p>
          </div>
          <button onClick={openNew} className="inline-flex items-center gap-2 rounded-xl bg-[#52e0b5] px-4 py-3 text-sm font-bold text-[#07151a] shadow-lg shadow-[#52e0b5]/10"><CirclePlus size={18} /> Add transaction</button>
        </header>

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="finora-card rounded-2xl p-5"><div className="flex items-center gap-2 text-sm text-slate-400"><ArrowDownLeft className="text-[#52e0b5]" size={18} /> Total income</div><p className="mt-3 text-2xl font-semibold text-[#72edc5]">{money(totals.income)}</p></div>
          <div className="finora-card rounded-2xl p-5"><div className="flex items-center gap-2 text-sm text-slate-400"><ArrowUpRight className="text-orange-300" size={18} /> Total expenses</div><p className="mt-3 text-2xl font-semibold">{money(totals.expense)}</p></div>
          <div className="finora-card rounded-2xl p-5"><div className="flex items-center gap-2 text-sm text-slate-400"><Wallet className="text-blue-300" size={18} /> Net cash flow</div><p className="mt-3 text-2xl font-semibold">{money(totals.income - totals.expense)}</p></div>
        </div>

        {showForm && (
          <form onSubmit={saveItem} className="finora-card mb-6 rounded-2xl p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between"><div><h2 className="text-lg font-semibold">{editingId ? "Edit transaction" : "New transaction"}</h2><p className="mt-1 text-xs text-slate-500">Enter the details below.</p></div><button type="button" onClick={resetForm} aria-label="Close form" className="rounded-lg p-2 text-slate-400 hover:bg-white/5"><X size={19} /></button></div>
            <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-black/20 p-1">
              <button type="button" onClick={() => changeKind("expense")} className={`rounded-lg py-2.5 text-sm font-semibold transition ${form.kind === "expense" ? "bg-orange-400/15 text-orange-200" : "text-slate-400"}`}>Expense</button>
              <button type="button" onClick={() => changeKind("income")} className={`rounded-lg py-2.5 text-sm font-semibold transition ${form.kind === "income" ? "bg-[#52e0b5]/15 text-[#72edc5]" : "text-slate-400"}`}>Income</button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="text-xs font-medium text-slate-400">Title<input required maxLength={70} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Grocery shopping" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white outline-none focus:border-[#52e0b5]/60" /></label>
              <label className="text-xs font-medium text-slate-400">Amount (৳)<input required type="number" min="0.01" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0.00" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white outline-none focus:border-[#52e0b5]/60" /></label>
              <label className="text-xs font-medium text-slate-400">Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white outline-none focus:border-[#52e0b5]/60">{categories[form.kind].map((category) => <option key={category}>{category}</option>)}</select></label>
              <label className="text-xs font-medium text-slate-400">Date<input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white outline-none focus:border-[#52e0b5]/60" /></label>
              <label className="text-xs font-medium text-slate-400 sm:col-span-2">Note (optional)<input maxLength={140} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Add a short note" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white outline-none focus:border-[#52e0b5]/60" /></label>
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-2"><button type="button" onClick={resetForm} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300">Cancel</button><button type="submit" className="rounded-xl bg-[#52e0b5] px-5 py-2.5 text-sm font-bold text-[#07151a]">{editingId ? "Save changes" : "Save transaction"}</button></div>
          </form>
        )}

        <section className="finora-card overflow-hidden rounded-2xl">
          <div className="border-b border-white/[0.07] p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">All transactions</h2><p className="mt-1 text-xs text-slate-500">{visibleItems.length} {visibleItems.length === 1 ? "record" : "records"} found</p></div></div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="relative sm:col-span-2"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={17} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search transactions..." className="w-full rounded-xl border border-white/10 bg-[#0b1222] py-3 pl-10 pr-3 text-sm outline-none focus:border-[#52e0b5]/60" /></label>
              <select value={kindFilter} onChange={(e) => setKindFilter(e.target.value)} className="rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-slate-300 outline-none"><option value="all">All types</option><option value="income">Income</option><option value="expense">Expense</option></select>
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-slate-300 outline-none"><option value="all">All categories</option>{availableCategories.map((category) => <option key={category}>{category}</option>)}</select>
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-slate-500"><CalendarDays size={15} /><input aria-label="Filter by month" type="month" value={monthFilter === "all" ? "" : monthFilter} onChange={(e) => setMonthFilter(e.target.value || "all")} className="rounded-lg border border-white/10 bg-[#0b1222] px-3 py-2 text-slate-300" />{monthFilter !== "all" && <button onClick={() => setMonthFilter("all")} className="text-[#72edc5]">Clear month</button>}</div>
          </div>

          {visibleItems.length === 0 ? (
            <div className="px-5 py-16 text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#52e0b5]/10 text-[#72edc5]"><Wallet size={25} /></div><h3 className="mt-4 font-semibold">{items.length === 0 ? "No transactions yet" : "No matching transactions"}</h3><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">{items.length === 0 ? "Add your first income or expense to start building your money history." : "Try changing your search or filters."}</p>{items.length === 0 && <button onClick={openNew} className="mt-5 rounded-xl bg-[#52e0b5] px-4 py-2.5 text-sm font-bold text-[#07151a]">Add your first transaction</button>}</div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {visibleItems.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center gap-3 px-5 py-4 transition hover:bg-white/[0.02] sm:px-6">
                  <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${item.kind === "income" ? "bg-[#52e0b5]/10 text-[#72edc5]" : "bg-orange-400/10 text-orange-200"}`}>{item.kind === "income" ? <ArrowDownLeft size={19} /> : <ArrowUpRight size={19} />}</div>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{item.title}</p><p className="mt-1 text-xs text-slate-500">{item.category} · {new Date(item.date + "T00:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}{item.note ? " · " + item.note : ""}</p></div>
                  <strong className={`whitespace-nowrap text-sm ${item.kind === "income" ? "text-[#72edc5]" : "text-slate-200"}`}>{item.kind === "income" ? "+" : "−"} {money(item.amount)}</strong>
                  <div className="flex gap-1"><button onClick={() => editItem(item)} aria-label={`Edit ${item.title}`} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-[#72edc5]"><Pencil size={16} /></button><button onClick={() => deleteItem(item.id)} aria-label={`Delete ${item.title}`} className="rounded-lg p-2 text-slate-400 hover:bg-red-400/10 hover:text-red-300"><Trash2 size={16} /></button></div>
                </div>
              ))}
            </div>
          )}
        </section>
        <p className="py-6 text-center text-[11px] leading-5 text-slate-600">Your entries are currently saved in this browser only. Cloud sync and account security will be added in a later phase.</p>
      </div>
    </main>
  );
}
