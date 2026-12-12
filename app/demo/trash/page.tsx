"use client";

import AppNavigation from "../../components/app-navigation";
import SavingsJarIcon from "../../components/savings-jar-icon";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Trash2, RotateCcw, Wallet, ArrowDownLeft, ArrowUpRight, ShieldCheck } from "lucide-react";
import PageLoader from "../../components/page-loader";

type TrashKind = "transaction" | "budget" | "goal";
type TrashItem = {
  id: string;
  kind: TrashKind;
  title: string;
  subtitle: string;
  amount: number;
  deletedAt: string;
};

const money = (amount: number) => new Intl.NumberFormat("bn-BD", {
  style: "currency", currency: "BDT", maximumFractionDigits: 0,
}).format(amount);

export default function TrashPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [items, setItems] = useState<TrashItem[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | TrashKind>("all");
  const [pendingDelete, setPendingDelete] = useState<TrashItem | null>(null);
  const [deletePhrase, setDeletePhrase] = useState("");
  const [emptyOpen, setEmptyOpen] = useState(false);
  const [emptyPhrase, setEmptyPhrase] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadTrash() {
    setUserId("demo");
    const now=new Date().toISOString();
    setItems([
      {id:"demo-trash-tx",kind:"transaction",title:"Old subscription",subtitle:"ব্যয় · Bills · 2026-11-20",amount:499,deletedAt:now},
      {id:"demo-trash-budget",kind:"budget",title:"Shopping",subtitle:"Budget · 2026-11",amount:2500,deletedAt:now},
      {id:"demo-trash-goal",kind:"goal",title:"Travel fund",subtitle:"Savings goal",amount:30000,deletedAt:now},
    ]);
    setReady(true);
  }

  useEffect(() => { loadTrash(); }, []);

  const visible = useMemo(() => items.filter((item) => filter === "all" || item.kind === filter), [items, filter]);
  const counts = useMemo(() => ({
    transaction: items.filter((i) => i.kind === "transaction").length,
    budget: items.filter((i) => i.kind === "budget").length,
    goal: items.filter((i) => i.kind === "goal").length,
  }), [items]);

  async function restoreItem(item: TrashItem) {
    setItems(v=>v.filter(x=>!(x.id===item.id&&x.kind===item.kind)));
  }
  async function permanentlyDelete(item: TrashItem) {
    if(deletePhrase!=="DELETE")return;
    setItems(v=>v.filter(x=>!(x.id===item.id&&x.kind===item.kind)));
    setPendingDelete(null);setDeletePhrase("");
  }
  async function restoreAll() { setItems([]); }
  async function emptyTrash() {
    if(emptyPhrase!=="EMPTY TRASH")return;
    setItems([]);setEmptyOpen(false);setEmptyPhrase("");
  }

  const tabs = [
    { key: "all", label: "All items", count: items.length },
    { key: "transaction", label: "লেনদেন", count: counts.transaction },
    { key: "budget", label: "Budgets", count: counts.budget },
    { key: "goal", label: "সঞ্চয়ের লক্ষ্য", count: counts.goal },
  ] as const;

  return (
    <main className="min-h-screen px-4 py-5 sm:px-7 lg:px-10 lg:py-8 lg:pl-24">
      <AppNavigation />
      {!ready && <PageLoader />}
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link href="/demo" aria-label="Back" title="Back" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-400/40 dark:hover:bg-emerald-400/10 dark:hover:text-emerald-300"><ArrowLeft size={18}/></Link>
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-[#52e0b5] text-[#07151a]"><Trash2 size={22}/></div>
              <div><p className="text-xs font-semibold tracking-[0.2em] text-[#72edc5]">FABLE · ACCOUNT</p><h1 className="text-2xl font-semibold sm:text-3xl">কেন্দ্রীয় ট্র্যাশ</h1></div>
            </div>
            <p className="mt-3 text-sm text-slate-400">ডেমো ট্র্যাশ · দেখার জন্য নমুনা মুছে ফেলা তথ্য।</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={restoreAll} disabled={busy || items.length === 0} className="inline-flex items-center gap-2 rounded-xl border border-[#52e0b5]/20 px-3 py-3 text-sm font-semibold text-[#72edc5] disabled:opacity-40"><RotateCcw size={16}/> সব পুনরুদ্ধার করুন</button>
            <button onClick={() => { setEmptyOpen(true); setEmptyPhrase(""); }} disabled={busy || items.length === 0} className="inline-flex items-center gap-2 rounded-xl border border-red-400/20 px-3 py-3 text-sm text-red-300 disabled:opacity-40"><Trash2 size={16}/> Empty trash</button>
          </div>
        </header>

        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <div className="finora-card rounded-2xl p-4"><div className="flex items-center gap-2 text-sm text-slate-400"><ArrowDownLeft size={16}/> লেনদেন</div><p className="mt-2 text-2xl font-semibold">{counts.transaction}</p></div>
          <div className="finora-card rounded-2xl p-4"><div className="flex items-center gap-2 text-sm text-slate-400"><Wallet size={16}/> Budgets</div><p className="mt-2 text-2xl font-semibold">{counts.budget}</p></div>
          <div className="finora-card rounded-2xl p-4"><div className="flex items-center gap-2 text-sm text-slate-400"><SavingsJarIcon size={16}/> সঞ্চয়ের লক্ষ্য</div><p className="mt-2 text-2xl font-semibold">{counts.goal}</p></div>
        </div>

        {error && <p role="alert" className="mb-5 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
        <div className="mb-4 flex flex-wrap gap-2">
          {tabs.map((tab) => <button key={tab.key} onClick={() => setFilter(tab.key)} className={`rounded-xl border px-3 py-2 text-xs font-semibold ${filter === tab.key ? "border-[#52e0b5]/30 bg-[#52e0b5]/10 text-[#72edc5]" : "border-white/10 text-slate-400"}`}>{tab.label} <span className="ml-1 opacity-70">{tab.count}</span></button>)}
        </div>

        {!ready ? <div className="finora-card rounded-2xl p-12 text-center text-sm text-slate-400">ট্র্যাশ লোড হচ্ছে…</div> : visible.length === 0 ? <div className="finora-card rounded-2xl px-5 py-16 text-center"><ShieldCheck className="mx-auto text-[#52e0b5]" size={32}/><h2 className="mt-4 font-semibold">ট্র্যাশ খালি</h2><p className="mt-2 text-sm text-slate-500">Items you move to Trash will appear here for recovery.</p></div> : <section className="finora-card overflow-hidden rounded-2xl divide-y divide-white/[0.06]">
          {visible.map((item) => <article key={item.kind + item.id} className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
            <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${item.kind === "transaction" ? "bg-blue-400/10 text-blue-200" : item.kind === "budget" ? "bg-orange-400/10 text-orange-200" : "bg-[#52e0b5]/10 text-[#72edc5]"}`}>{item.kind === "transaction" ? <ArrowUpRight size={18}/> : item.kind === "budget" ? <Wallet size={18}/> : <SavingsJarIcon size={18}/>}</div>
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{item.title}</p><p className="mt-1 text-xs text-slate-500">{item.subtitle} · Deleted {new Date(item.deletedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p></div>
            <div className="text-right"><p className="text-sm font-semibold">{money(item.amount)}</p><p className="text-[10px] uppercase tracking-wider text-slate-500">{item.kind === "goal" ? "Target" : item.kind}</p></div>
            <div className="flex gap-2"><button disabled={busy} onClick={() => restoreItem(item)} className="rounded-xl border border-[#52e0b5]/20 px-3 py-2 text-xs font-semibold text-[#72edc5] disabled:opacity-40">Restore</button><button disabled={busy} onClick={() => { setPendingDelete(item); setDeletePhrase(""); }} className="rounded-xl border border-red-400/20 px-3 py-2 text-xs text-red-300 disabled:opacity-40">Delete permanently</button></div>
          </article>)}
        </section>}
        <p className="py-7 text-center text-[11px] text-slate-600">FABLE · Demo workspace only · These sample records are not connected to an account.</p>
      </div>

      {pendingDelete && <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"><section role="dialog" aria-modal="true" className="finora-card w-full max-w-md rounded-2xl border border-red-400/20 p-6"><h2 className="font-semibold">এই তথ্য স্থায়ীভাবে মুছে ফেলবেন?</h2><p className="mt-2 text-sm text-slate-400">This cannot be undone: {pendingDelete.title}</p><label className="mt-4 block text-xs text-slate-400">লিখুন <strong className="text-red-300">DELETE</strong> to confirm<input value={deletePhrase} onChange={(e) => setDeletePhrase(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white" placeholder="DELETE"/></label><div className="mt-5 flex justify-end gap-2"><button onClick={() => { setPendingDelete(null); setDeletePhrase(""); }} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">বাতিল</button><button disabled={busy || deletePhrase !== "DELETE"} onClick={() => permanentlyDelete(pendingDelete)} className="rounded-xl bg-red-500 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40">Delete permanently</button></div></section></div>}
      {emptyOpen && <div className="fixed inset-0 z-[125] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"><section role="dialog" aria-modal="true" className="finora-card w-full max-w-md rounded-2xl border border-red-400/20 p-6"><h2 className="font-semibold">Empty the entire Trash?</h2><p className="mt-2 text-sm text-slate-400">All currently trashed transactions, budgets, savings goals and their savings history will be permanently deleted.</p><label className="mt-4 block text-xs text-slate-400">লিখুন <strong className="text-red-300">EMPTY TRASH</strong> to confirm<input value={emptyPhrase} onChange={(e) => setEmptyPhrase(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] px-3 py-3 text-sm text-white" placeholder="EMPTY TRASH"/></label><div className="mt-5 flex justify-end gap-2"><button onClick={() => { setEmptyOpen(false); setEmptyPhrase(""); }} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm">বাতিল</button><button disabled={busy || emptyPhrase !== "EMPTY TRASH"} onClick={emptyTrash} className="rounded-xl bg-red-500 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40">Empty Trash</button></div></section></div>}
    </main>
  );
}
