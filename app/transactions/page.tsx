"use client";

import AppNavigation from "../components/app-navigation";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownLeft, ArrowLeft, ArrowLeftRight, ArrowUpRight, CirclePlus, Pencil, ReceiptText, Search, Trash2, Wallet, X, LogOut, TrendingDown, TrendingUp } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import PageLoader from "../components/page-loader";
import { useCurrency } from "@/lib/currency-context";
import { sendFableNotification } from "@/lib/push-notifications";

type Kind = "income" | "expense" | "transfer";
type Category = { id: string; name: string; type: Kind };
type Transaction = { id: string; title: string; amount: number; kind: Kind; category: string; category_id: string | null; date: string; note: string; tags: string[]; deleted_at: string | null };
type SavingsActivity = { id: string; title: string; amount: number; date: string; note: string; goalId: string; entryType: "deposit" | "withdrawal" };
type Activity = { id: string; title: string; amount: number; category: string; date: string; kind: "income" | "expense" | "transfer" | "savings"; note: string; source: "transaction" | "savings"; entryType?: "deposit" | "withdrawal" };
const defaults: Record<Kind, string[]> = {
  income: ["Salary", "Freelance", "Business", "Gift", "Other income"],
  expense: ["Food", "Transport", "Shopping", "Bills", "Health", "Education", "Entertainment", "Other expense"],
  transfer: ["Account transfer"],
};
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const blank = () => ({ title: "", amount: "", kind: "expense" as Kind, category: "Food", date: today(), note: "", tags: [] as string[] });
const encodeDescription = (value: {title:string;note:string;tags:string[]}) =>
  [value.title.trim(), value.note.trim() ? "[[FABLE_NOTE]]"+value.note.trim() : "", value.tags.length ? "[[FABLE_TAGS]]"+value.tags.join("|") : ""].filter(Boolean).join("\\n");
const decodeDescription = (raw:string) => {
  const lines=raw.split("\\n"); const title=lines.shift() || "Transaction";
  return {title,note:lines.find(x=>x.startsWith("[[FABLE_NOTE]]"))?.replace("[[FABLE_NOTE]]","") || "",
    tags:lines.find(x=>x.startsWith("[[FABLE_TAGS]]"))?.replace("[[FABLE_TAGS]]","").split("|").filter(Boolean) || []};
};

export default function লেনদেনPage() {
  const router = useRouter();
  const { formatMoney, toBase, fromBase, symbol, currency, rateLoading, rateReady } = useCurrency();
  const [items, setItems] = useState<Transaction[]>([]);
  const [savingsActivities, setSavingsActivities] = useState<SavingsActivity[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [userId, setUserId] = useState("");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState(blank());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [amountPadOpen, setAmountPadOpen] = useState(false);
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
    const [{ data: savingsRows, error: savingsError }, { data: goalRows, error: goalsError }] = await Promise.all([
      supabase.from("savings_entries").select("id,goal_id,entry_type,amount,note,entry_date,created_at").order("entry_date", { ascending: false }).order("created_at", { ascending: false }),
      supabase.from("savings_goals").select("id,name").is("deleted_at", null),
    ]);
    if (savingsError) throw savingsError;
    if (goalsError) throw goalsError;
    const goalNames = new Map((goalRows ?? []).map((g:any) => [g.id, g.name]));
    setSavingsActivities((savingsRows ?? []).map((entry:any) => ({ id: entry.id, title: goalNames.get(entry.goal_id) ?? "Savings", amount: Number(entry.amount), date: entry.entry_date, note: entry.note ?? "", goalId: entry.goal_id, entryType: entry.entry_type })));
    setItems((rows ?? []).map((row: any) => {
      const decoded = decodeDescription(row.description || "Transaction");
      return {
        id: row.id, title: decoded.title, amount: Number(row.amount),
        kind: row.type, category_id: row.category_id,
        category: catRows.find(c => c.id === row.category_id)?.name ?? "Uncategorized",
        date: row.transaction_date, note: decoded.note, tags: decoded.tags,
        deleted_at: row.deleted_at ?? null,
      };
    }));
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
  const visible = useMemo<Activity[]>(() => {
    const tx: Activity[] = items.filter(i => !i.deleted_at).map(i => ({ id:i.id,title:i.title,amount:i.amount,category:i.category,date:i.date,kind:i.kind,note:i.note,source:"transaction" }));
    const savings: Activity[] = savingsActivities.map(i => ({ id:i.id,title:i.title,amount:i.amount,category:"Savings activity",date:i.date,note:i.note,kind:"savings",source:"savings",entryType:i.entryType }));
    return [...tx,...savings].filter(i => (kindFilter === "all" || (kindFilter === "savings" ? i.kind === "savings" : i.kind === kindFilter)) && [i.title,i.category,i.note].join(" ").toLowerCase().includes(query.toLowerCase())).sort((a,b)=>b.date.localeCompare(a.date));
  }, [items, savingsActivities, kindFilter, query]);

  function openNew() { setForm(blank()); setEditingId(null); setShowForm(true); }
  function editItem(item: Transaction) {
    if (!rateReady) return;
    setForm({ ...blank(), title: item.title, amount: String(fromBase(item.amount)), kind: item.kind, category: item.category, date: item.date, note: item.note, tags: item.tags });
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
      const payload = { user_id: userId, category_id: category.id, type: form.kind, amount, description: encodeDescription(form), transaction_date: form.date };
      if (editingId) {
        const before=items.find(item=>item.id===editingId);
        if(!before)throw new Error("Transaction not found. Please refresh and try again.");
        setPendingEdit({id:editingId,payload,before});setEditText("");closeForm();return;
      } else {
        const { error } = await supabase.from("transactions").insert(payload);
        if (error) throw error;
        const transactionLabel = form.kind === "income" ? "Income added" : form.kind === "expense" ? "Expense added" : "Transfer recorded";
        void sendFableNotification(
          transactionLabel,
          `${form.title.trim()} · ${formatMoney(amount)}`,
          "/transactions",
        );
        if (form.kind === "expense") {
          const [year, monthNumber] = form.date.split("-").map(Number);
          const budgetMonth = `${form.date.slice(0, 7)}-01`;
          const nextMonth = new Date(year, monthNumber, 1).toISOString().slice(0, 10);
          const [{ data: budget }, { data: monthExpenses }] = await Promise.all([
            supabase.from("budgets").select("amount").eq("category_id", category.id).eq("budget_month", budgetMonth).is("deleted_at", null).maybeSingle(),
            supabase.from("transactions").select("amount").eq("category_id", category.id).eq("type", "expense").is("deleted_at", null).gte("transaction_date", budgetMonth).lt("transaction_date", nextMonth),
          ]);
          if (budget && monthExpenses) {
            const spent = monthExpenses.reduce((sum, item) => sum + Number(item.amount), 0);
            if (spent > Number(budget.amount) && spent - amount <= Number(budget.amount)) {
              void sendFableNotification(
                "Budget limit exceeded",
                `${form.category} budget has been exceeded.`,
                "/budgets",
              );
            }
          }
        }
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
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4"><div><Link href="/" aria-label="Back" title="Back" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-400/40 dark:hover:bg-emerald-400/10 dark:hover:text-emerald-300"><ArrowLeft size={18}/></Link><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#52e0b5]/15 text-[#72edc5]"><ReceiptText size={21}/></div><div><p className="text-[10px] font-semibold tracking-[0.2em] text-[#72edc5]">FABLE</p><h1 className="text-2xl font-bold sm:text-3xl">Transactions</h1></div></div><p className="mt-2 text-sm text-slate-400">আপনার সব আয়, ব্যয় ও সঞ্চয়ের হিসাব।</p></div></header>

      <div className="mb-5 grid grid-cols-2 gap-3"><div className="finora-card rounded-2xl p-4 sm:p-5"><div className="flex items-center gap-2 text-xs font-semibold text-slate-400"><ArrowDownLeft className="text-[#52e0b5]" size={17}/> মোট আয়</div><p className="mt-2 text-xl font-bold text-[#72edc5] sm:text-2xl">{ready ? formatMoney(totals.income) : "—"}</p></div><div className="finora-card rounded-2xl p-4 sm:p-5"><div className="flex items-center gap-2 text-xs font-semibold text-slate-400"><ArrowUpRight className="text-orange-300" size={17}/> মোট ব্যয়</div><p className="mt-2 text-xl font-bold text-orange-200 sm:text-2xl">{ready ? formatMoney(totals.expense) : "—"}</p></div></div>

      {error && <p role="alert" className="mb-5 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
      {showForm && <div className="fixed inset-0 z-[100] flex items-stretch justify-center bg-[#f4f7fb] text-slate-900 dark:bg-[#08111f] dark:text-white sm:items-center sm:bg-slate-950/80 sm:p-4 sm:backdrop-blur-sm" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)closeForm();}}>
        <form onSubmit={saveItem} role="dialog" aria-modal="true" aria-labelledby="transaction-form-title" className="relative flex h-[100dvh] w-full max-w-xl flex-col overflow-hidden bg-[#f4f7fb] dark:bg-[#08111f] sm:h-auto sm:max-h-[92dvh] sm:rounded-[28px] sm:border sm:border-white/10 sm:shadow-2xl" onPointerDown={e=>{if(!(e.target as HTMLElement).closest("[data-amount-entry]"))setAmountPadOpen(false);}}>
          <div className="flex items-center justify-between border-b border-slate-200/80 px-5 pb-3 pt-[max(14px,env(safe-area-inset-top))] dark:border-white/10 sm:px-6 sm:pt-5">
            <button type="button" onClick={closeForm} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-full bg-slate-200/70 text-slate-700 dark:bg-white/10 dark:text-slate-200"><X size={20}/></button>
            <div className="text-center"><h2 id="transaction-form-title" className="text-base font-bold">{editingId ? "লেনদেন Edit" : "Add Transaction"}</h2><p className="text-[10px] font-semibold tracking-[.22em] text-emerald-600 dark:text-[#72edc5]">FABLE</p></div>
            <button type="submit" disabled={!ready || rateLoading || !rateReady || !form.amount || Number(form.amount)<=0 || !form.title.trim()} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-600/20 disabled:opacity-40 dark:bg-[#52e0b5] dark:text-[#06251c]">সংরক্ষণ</button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 pb-4 pt-4 sm:px-6">
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-200/80 p-1 dark:bg-white/[0.06]">
              {(["income","expense"] as Kind[]).map(kind=><button key={kind} type="button" onClick={()=>changeKind(kind)} className={`rounded-xl py-3 text-sm font-bold transition-all ${form.kind===kind ? kind==="expense" ? "bg-white text-orange-600 shadow-sm dark:bg-[#263044] dark:text-orange-300" : "bg-white text-emerald-700 shadow-sm dark:bg-[#263044] dark:text-[#72edc5]" : "text-slate-500 dark:text-slate-400"}`}>{kind==="income"?"আয়":"ব্যয়"}</button>)}
            </div>
            <div className="py-7 text-center">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[.18em] text-slate-500 dark:text-slate-400">Enter amount · {currency} / {symbol}</p>
              <div data-amount-entry className="flex items-center justify-center gap-2"><span className="text-3xl font-medium text-emerald-600 dark:text-[#72edc5]">{symbol}</span><input aria-label="Transaction amount" inputMode="none" onFocus={()=>setAmountPadOpen(true)} value={form.amount} onChange={e=>setForm(v=>({...v,amount:e.target.value.replace(/[^0-9.]/g,"")}))} placeholder="0.00" className="w-[min(70vw,280px)] border-0 bg-transparent p-0 text-center text-5xl font-extrabold tracking-tight text-slate-900 outline-none placeholder:text-slate-300 focus:ring-0 dark:text-white dark:placeholder:text-slate-700"/></div>
              <div className="mt-5 flex flex-wrap justify-center gap-2">{[5,10,20,50,100].map(n=><button key={n} type="button" onClick={()=>setForm(v=>({...v,amount:String((Number(v.amount)||0)+n)}))} className="rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 active:scale-95 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300">+{symbol}{n}</button>)}<button type="button" onClick={()=>setForm(v=>({...v,amount:""}))} className="rounded-full border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-600 dark:border-rose-400/20 dark:bg-rose-400/10 dark:text-rose-300">মুছুন</button></div>
            </div>
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">লেনদেনের শিরোনাম<input required maxLength={100} value={form.title} onChange={e=>setForm(v=>({...v,title:e.target.value}))} placeholder="e.g. Lunch with friends" className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-white/[0.045] dark:text-white"/></label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">Category<select value={form.category} onChange={e=>setForm(v=>({...v,category:e.target.value}))} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 dark:border-white/10 dark:bg-[#142033] dark:text-white">{defaults[form.kind].map(c=><option key={c}>{c}</option>)}</select></label>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">Date<input required type="date" value={form.date} onChange={e=>setForm(v=>({...v,date:e.target.value}))} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 dark:border-white/10 dark:bg-white/[0.045] dark:text-white"/></label>
              </div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">নোট / বিবরণ যোগ করুন<textarea rows={2} maxLength={240} value={form.note} onChange={e=>setForm(v=>({...v,note:e.target.value}))} placeholder="Add a little context…" className="mt-1.5 w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 dark:border-white/10 dark:bg-white/[0.045] dark:text-white"/></label>
              <div><p className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">Tags</p><div className="flex flex-wrap items-center gap-2">{form.tags.map(tag=><button key={tag} type="button" onClick={()=>setForm(v=>({...v,tags:v.tags.filter(t=>t!==tag)}))} className="rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-400/10 dark:text-[#72edc5]">#{tag} ×</button>)}<button type="button" onClick={()=>{const tag=window.prompt("Enter a tag (without #)")?.trim().replace(/^#/,"").replace(/\s+/g,"");if(tag&&!form.tags.includes(tag))setForm(v=>({...v,tags:[...v.tags,tag].slice(0,8)}));}} className="rounded-full border border-dashed border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-500 dark:border-white/20 dark:text-slate-300">＋ ট্যাগ যোগ করুন</button></div></div>
            </div>
          </div>
          <div className="border-t border-slate-200/80 bg-white/90 px-5 pb-[max(14px,env(safe-area-inset-bottom))] pt-3 dark:border-white/10 dark:bg-[#0c1728]/95 sm:px-6">
            {amountPadOpen && <div data-amount-entry className="grid grid-cols-3 gap-2">{["1","2","3","4","5","6","7","8","9",".","0","⌫"].map(key=><button key={key} type="button" onPointerDown={e=>e.preventDefault()} onClick={()=>setForm(v=>({...v,amount:key==="⌫"?v.amount.slice(0,-1):key==="."?(v.amount.includes(".")?v.amount:v.amount+"."):(v.amount==="0"?key:v.amount+key)}))} className="h-10 rounded-xl bg-slate-100 text-lg font-semibold text-slate-700 active:bg-emerald-100 dark:bg-white/[0.055] dark:text-slate-100 dark:active:bg-emerald-400/20">{key}</button>)}</div>}
            <button type="submit" disabled={!ready || rateLoading || !rateReady || !form.title.trim() || !form.amount || !Number.isFinite(Number(form.amount)) || Number(form.amount)<=0} className="mt-3 flex min-h-12 w-full items-center justify-center rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-500 px-4 py-3 text-sm font-extrabold text-white shadow-lg shadow-emerald-700/20 disabled:opacity-40 dark:from-[#23c99a] dark:to-[#0b9878] dark:text-[#04271d]">{editingId ? "Save Changes" : `${form.kind==="expense"?"ব্যয় যোগ করুন":"আয় যোগ করুন"} · ${formatMoney(toBase(Number(form.amount)||0))}`}</button>
          </div>
        </form>
      </div>}<section className="finora-card overflow-hidden rounded-2xl"><div className="border-b border-white/[0.07] p-4 sm:p-5"><div className="mb-4 flex items-center justify-between"><div><h2 className="font-bold">লেনদেনের ইতিহাস</h2><p className="mt-1 text-xs text-slate-500">{ready ? visible.length + "টি রেকর্ড" : "রেকর্ড লোড হচ্ছে…"}</p></div></div><div className="mb-4 grid grid-cols-4 gap-1 rounded-xl bg-white/[0.04] p-1"><button onClick={()=>setKindFilter("all")} className={`rounded-lg py-2.5 text-xs font-bold ${kindFilter==="all"?"bg-[#52e0b5] text-[#06251c]":"text-slate-400"}`}>সব</button><button onClick={()=>setKindFilter("income")} className={`rounded-lg py-2.5 text-xs font-bold ${kindFilter==="income"?"bg-[#52e0b5] text-[#06251c]":"text-slate-400"}`}>আয়</button><button onClick={()=>setKindFilter("expense")} className={`rounded-lg py-2.5 text-xs font-bold ${kindFilter==="expense"?"bg-orange-400/15 text-orange-200":"text-slate-400"}`}>ব্যয়</button><button onClick={()=>setKindFilter("savings")} className={`rounded-lg py-2.5 text-xs font-bold ${kindFilter==="savings"?"bg-blue-400/15 text-blue-200":"text-slate-400"}`}>সঞ্চয়</button></div><label className="relative block"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="লেনদেন খুঁজুন..." className="w-full rounded-xl border border-white/10 bg-[#0b1222] py-3 pl-10 pr-3 text-sm outline-none"/></label></div>
      {!ready ? <p className="p-12 text-center text-sm text-slate-400">লোড হচ্ছে…</p> : visible.length === 0 ? <div className="px-5 py-16 text-center"><Wallet className="mx-auto text-slate-500" size={28}/><h3 className="mt-4 font-semibold">এখনো কোনো লেনদেন নেই</h3><p className="mt-2 text-sm text-slate-500">Add your first income, expense or transfer to begin.</p><button onClick={openNew} className="mt-5 rounded-xl bg-[#52e0b5] px-4 py-2.5 text-sm font-bold text-[#07151a]">Add Transaction</button></div> : <div className="divide-y divide-white/[0.06]">{visible.map(item=><div key={item.source+item.id} className="flex items-center gap-3 px-4 py-4 sm:px-5"><div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${item.kind==="income"?"bg-emerald-400/10 text-emerald-300":item.kind==="expense"?"bg-orange-400/10 text-orange-300":item.kind==="savings"?"bg-blue-400/10 text-blue-300":"bg-white/5 text-slate-300"}`}>{item.kind==="income"?<TrendingUp size={18}/>:item.kind==="expense"?<TrendingDown size={18}/>:item.kind==="savings"?<Wallet size={18}/>:<ArrowLeftRight size={18}/>}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{item.source==="savings"?(item.entryType==="deposit"?"Savings Deposit":"Savings Withdrawal"):item.title}</p><p className="mt-1 truncate text-xs text-slate-500">{item.source==="savings"?item.title+" · সঞ্চয়":item.category} · {new Date(item.date+"T00:00:00").toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"})}</p></div><strong className={`whitespace-nowrap text-sm font-bold ${item.kind==="income"||item.kind==="savings"&&item.entryType==="deposit"?"text-[#72edc5]":item.kind==="expense"||item.kind==="savings"?"text-orange-300":"text-blue-300"}`}>{item.kind==="income"||item.kind==="savings"&&item.entryType==="deposit"?"+":item.kind==="expense"||item.kind==="savings"?"−":"↔"} {formatMoney(item.amount)}</strong>{item.source==="transaction"&&item.kind!=="savings"&&<div className="flex shrink-0 gap-1"><button onClick={()=>editItem(items.find(t=>t.id===item.id)!)} aria-label="Edit" className="rounded-lg p-2 text-slate-400 hover:text-[#72edc5]"><Pencil size={15}/></button><button onClick={()=>{const target=items.find(t=>t.id===item.id);if(target){setPendingDelete(target);setDeleteText("");}}} aria-label="Delete" className="rounded-lg p-2 text-slate-400 hover:text-red-300"><Trash2 size={15}/></button></div>}</div>)}</div>}</section>
      {pendingEdit && <div className="fixed inset-0 z-[115] flex items-center justify-center overflow-y-auto bg-slate-950/80 p-4 backdrop-blur-sm"><section role="dialog" aria-modal="true" className="finora-card my-auto w-full max-w-lg rounded-2xl border border-amber-300/20 p-5 shadow-2xl sm:p-6"><h2 className="font-semibold">লেনদেনের পরিবর্তন পর্যালোচনা</h2><p className="mt-1 text-xs text-slate-400">সংরক্ষিত তথ্যের সঙ্গে নতুন তথ্য মিলিয়ে দেখুন।</p><div className="my-5 grid grid-cols-2 gap-3 text-sm"><div className="rounded-xl bg-white/[0.04] p-3"><p className="mb-2 text-xs text-slate-500">আগে</p><p className="font-medium">{pendingEdit.before.title}</p><p className="mt-1 text-slate-400">{formatMoney(pendingEdit.before.amount)}</p><p className="mt-1 text-xs text-slate-500">{pendingEdit.before.category} · {pendingEdit.before.date}</p></div><div className="rounded-xl bg-white/[0.04] p-3"><p className="mb-2 text-xs text-slate-500">পরে</p><p className="font-medium">{pendingEdit.payload.description}</p><p className="mt-1 text-slate-400">{formatMoney(pendingEdit.payload.amount)}</p><p className="mt-1 text-xs text-slate-500">{categories.find(cat=>cat.id===pendingEdit.payload.category_id)?.name??"Category"} · {pendingEdit.payload.transaction_date}</p></div></div><label className="block text-xs text-slate-400">লিখুন <strong className="text-amber-200">CONFIRM</strong> সংরক্ষণ করতে<input autoComplete="off" value={editText} onChange={e=>setEditText(e.target.value)} placeholder="CONFIRM" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label><div className="mt-5 flex justify-end gap-2"><button onClick={()=>{setPendingEdit(null);setEditText("");}} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">Cancel</button><button disabled={editText!=="CONFIRM"} onClick={confirmEdit} className="rounded-xl bg-amber-300 px-4 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-40">পরিবর্তন নিশ্চিত করুন</button></div></section></div>}
      {pendingDelete && <div className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-slate-950/80 p-4 backdrop-blur-sm" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget){setPendingDelete(null);setDeleteText("");}}}><section role="dialog" aria-modal="true" aria-labelledby="delete-transaction-title" onMouseDown={e=>e.stopPropagation()} className="finora-card my-auto w-full max-w-md rounded-2xl border border-red-400/20 p-5 shadow-2xl sm:p-6"><div className="mb-4 flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-red-400/10 text-red-300"><Trash2 size={20}/></div><div><h2 id="delete-transaction-title" className="font-semibold">লেনদেনটি ট্র্যাশে সরাবেন?</h2><p className="text-xs text-slate-500">আপনি পরে এটি পুনরুদ্ধার করতে পারবেন।</p></div></div><div className="rounded-xl bg-black/20 p-3 text-sm"><p className="font-medium">{pendingDelete.title}</p><p className="mt-1 text-slate-400">{formatMoney(pendingDelete.amount)} · {pendingDelete.category}</p></div><label className="mt-4 block text-xs text-slate-400">লিখুন DELETE to confirm<input autoComplete="off" value={deleteText} onChange={e=>setDeleteText(e.target.value)} placeholder="DELETE" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white"/></label><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={()=>{setPendingDelete(null);setDeleteText("");}} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">Cancel</button><button type="button" disabled={deleteText!=="DELETE"} onClick={confirmDelete} className="rounded-xl bg-red-500 px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">ট্র্যাশে সরান</button></div></section></div>}
      
    </div></main>
  );
}
