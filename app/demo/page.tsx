"use client";

import AppNavigation from "../components/app-navigation";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import PageLoader from "../components/page-loader";
import SavingsJarIcon from "../components/savings-jar-icon";
import {
  ArrowDownLeft, ArrowUpRight, Bell, ChartNoAxesCombined, ChevronDown,
  CircleHelp, LayoutDashboard, Plus, ReceiptText, Search, Settings2,
  ShieldCheck, Sparkles, Target, Wallet, Menu, X, Trash2, LogOut,
} from "lucide-react";

type SavingsGoal = { id: string; name: string; target_amount: number };
type SavingsEntry = { id: string; goal_id: string; entry_type: "deposit" | "withdrawal"; amount: number; entry_date: string; note: string | null };
type Transaction = {
  id: string;
  title: string;
  amount: number;
  kind: "income" | "expense";
  category: string;
  date: string;
  note: string;
};

const STORAGE_KEY = "finora-transactions-v1";
const money = (amount: number) => new Intl.NumberFormat("bn-BD", {
  style: "currency", currency: "BDT", maximumFractionDigits: 0,
}).format(amount);
const monthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;



export default function Home() {
  const router = useRouter();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [savingsEntries, setSavingsEntries] = useState<SavingsEntry[]>([]);
  const [savingsReady, setSavingsReady] = useState(false);
  const [ready, setReady] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [accountUsername, setAccountUsername] = useState("Your username");

  useEffect(() => {
    if (!sidebarOpen) return;
    const html = document.documentElement;
    const body = document.body;
    const previousHtmlOverflow = html.style.overflow;
    const previousBodyOverflow = body.style.overflow;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      html.style.overflow = previousHtmlOverflow;
      body.style.overflow = previousBodyOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [sidebarOpen]);

  useEffect(() => {
    const today = new Date();
    const day = (offset: number) => {
      const d = new Date(today);
      d.setDate(d.getDate() - offset);
      return d.toISOString().slice(0, 10);
    };
    setAccountUsername("Demo User");
    setTransactions([
      { id: "demo-1", title: "Monthly salary", amount: 45000, kind: "income", category: "Salary", date: day(1), note: "" },
      { id: "demo-2", title: "Grocery shopping", amount: 4200, kind: "expense", category: "Food", date: day(2), note: "" },
      { id: "demo-3", title: "Freelance project", amount: 8500, kind: "income", category: "Freelance", date: day(3), note: "" },
      { id: "demo-4", title: "Internet bill", amount: 1200, kind: "expense", category: "Bills", date: day(4), note: "" },
      { id: "demo-5", title: "Transport", amount: 900, kind: "expense", category: "Transport", date: day(5), note: "" },
      { id: "demo-6", title: "Dining out", amount: 1600, kind: "expense", category: "Food", date: day(6), note: "" },
      { id: "demo-7", title: "Side project", amount: 3500, kind: "income", category: "Freelance", date: day(8), note: "" },
    ]);
    setSavingsGoals([
      { id: "demo-goal-1", name: "Emergency fund", target_amount: 50000 },
      { id: "demo-goal-2", name: "New laptop", target_amount: 80000 },
    ]);
    setSavingsEntries([
      { id: "demo-entry-1", goal_id: "demo-goal-1", entry_type: "deposit", amount: 18500, entry_date: day(1), note: "Monthly saving" },
      { id: "demo-entry-2", goal_id: "demo-goal-2", entry_type: "deposit", amount: 22000, entry_date: day(3), note: "First deposit" },
      { id: "demo-entry-3", goal_id: "demo-goal-1", entry_type: "deposit", amount: 2500, entry_date: day(5), note: "Extra saving" },
    ]);
    setSavingsReady(true);
    setReady(true);
  }, []);

  const totals = useMemo(() => {
    const income = transactions.filter((item) => item.kind === "income").reduce((sum, item) => sum + item.amount, 0);
    const expense = transactions.filter((item) => item.kind === "expense").reduce((sum, item) => sum + item.amount, 0);
    return { income, expense, balance: income - expense };
  }, [transactions]);

  const savingsSummary = useMemo(() => {
    const goals = savingsGoals.map((goal) => {
      const history = savingsEntries.filter((entry) => entry.goal_id === goal.id);
      const saved = history.reduce((sum, entry) => sum + (entry.entry_type === "deposit" ? entry.amount : -entry.amount), 0);
      return { ...goal, saved, percent: goal.target_amount > 0 ? Math.min(100, Math.max(0, saved / goal.target_amount * 100)) : 0 };
    });
    return {
      goals,
      totalSavings: goals.reduce((sum, goal) => sum + goal.saved, 0),
      totalTarget: goals.reduce((sum, goal) => sum + goal.target_amount, 0),
      recent: savingsEntries.slice(0, 3),
    };
  }, [savingsGoals, savingsEntries]);
  const savingsGoalNames = useMemo(() => new Map(savingsGoals.map((goal) => [goal.id, goal.name])), [savingsGoals]);

  const monthlyFlow = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 6 + index, 1);
      const key = monthKey(date);
      const monthItems = transactions.filter((item) => item.date.slice(0, 7) === key);
      return {
        month: date.toLocaleDateString("en", { month: "short" }),
        income: monthItems.filter((item) => item.kind === "income").reduce((sum, item) => sum + item.amount, 0),
        expense: monthItems.filter((item) => item.kind === "expense").reduce((sum, item) => sum + item.amount, 0),
      };
    });
  }, [transactions]);

  const recentTransactions = useMemo(
    () => [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5),
    [transactions],
  );
  const maxFlow = Math.max(1, ...monthlyFlow.flatMap((item) => [item.income, item.expense]));
  const now = new Date();
  const currentMonth = monthKey(now);
  const previousMonth = monthKey(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  const monthlyব্যয়Summary = useMemo(() => {
    const currentExpenses = transactions.filter((item) => item.kind === "expense" && item.date.slice(0, 7) === currentMonth);
    const previousExpenses = transactions.filter((item) => item.kind === "expense" && item.date.slice(0, 7) === previousMonth);
    const total = currentExpenses.reduce((sum, item) => sum + item.amount, 0);
    const previousTotal = previousExpenses.reduce((sum, item) => sum + item.amount, 0);
    const byবিভাগ = new Map<string, number>();
    currentExpenses.forEach((item) => byবিভাগ.set(item.category, (byবিভাগ.get(item.category) ?? 0) + item.amount));
    return {
      total,
      previousTotal,
      change: previousTotal > 0 ? ((total - previousTotal) / previousTotal) * 100 : null,
      categories: [...byবিভাগ.entries()].map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount),
      recent: [...currentExpenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3),
    };
  }, [transactions, currentMonth, previousMonth]);
  const maxব্যয়বিভাগ = Math.max(1, ...monthlyব্যয়Summary.categories.map((item) => item.amount));
  const todayLabel = now.toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  const stats = [
    { label: "Total balance", value: money(totals.balance), icon: Wallet, tone: "mint" },
    { label: "Total Income", value: money(totals.income), icon: ArrowDownLeft, tone: "blue" },
    { label: "Total Expense", value: money(totals.expense), icon: ArrowUpRight, tone: "orange" },
    { label: "নিট নগদ প্রবাহ", value: money(totals.balance), icon: Target, tone: "purple" },
  ];

  return (
    <main className="min-h-screen lg:flex lg:pl-24">
      <AppNavigation />
      {(!ready || !savingsReady) && <PageLoader />}
      <div className={`fixed inset-0 z-[100] transition ${sidebarOpen ? "visible" : "invisible"}`} aria-hidden={!sidebarOpen}>
        <button aria-label="Close navigation" onClick={()=>setSidebarOpen(false)} className={`absolute inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity ${sidebarOpen ? "opacity-100" : "opacity-0"}`} />
        <aside aria-label="FABLE navigation menu" className={`absolute inset-y-0 left-0 flex h-[100dvh] w-[285px] max-w-[86vw] flex-col overflow-y-auto overscroll-contain border-r border-white/10 bg-[#0b1222] px-5 py-6 pb-8 shadow-2xl [touch-action:pan-y] [-webkit-overflow-scrolling:touch] transition-transform duration-300 ease-out ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="mb-8 flex items-center justify-between">
            <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#52e0b5] text-[#07151a]"><Wallet size={21}/></div><div><div className="text-xl font-bold tracking-[0.18em]">FABLE</div><div className="text-[10px] tracking-[0.2em] text-slate-500">স্মার্ট মানি</div></div></div>
            <button onClick={()=>setSidebarOpen(false)} aria-label="Close menu" className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 text-slate-400"><X size={18}/></button>
          </div>
          <div className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">ওয়ার্কস্পেস</div>
          <nav className="space-y-1">
            <Link onClick={()=>setSidebarOpen(false)} href="/demo" className="flex items-center gap-3 rounded-xl bg-[#52e0b5]/10 px-3 py-3 text-sm font-semibold text-[#72edc5]"><LayoutDashboard size={18}/> Dashboard</Link>
            <Link onClick={()=>setSidebarOpen(false)} href="/demo/transactions" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-300 hover:bg-white/[0.05]"><ReceiptText size={18}/> Transactions</Link>
            <Link onClick={()=>setSidebarOpen(false)} href="/demo/budgets" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-300 hover:bg-white/[0.05]"><ChartNoAxesCombined size={18}/> Budget পরিকল্পনা</Link>
            <Link onClick={()=>setSidebarOpen(false)} href="/demo/savings" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-300 hover:bg-white/[0.05]"><Target size={18}/> Savings Goals</Link>
            <Link onClick={()=>setSidebarOpen(false)} href="/demo/trash" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-300 hover:bg-white/[0.05]"><Trash2 size={18}/> Trash <span className="ml-auto rounded-md bg-white/[0.06] px-2 py-0.5 text-[10px] text-slate-500">পুনরুদ্ধার</span></Link>
          </nav>
          <div className="mt-8 rounded-2xl border border-[#52e0b5]/15 bg-[#52e0b5]/[0.06] p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#72edc5]"><Sparkles size={16}/> FABLE AI</div>
            <p className="text-xs leading-5 text-slate-400">আপনার আর্থিক হিসাব, আরও সহজভাবে।</p>
            <p className="mt-3 text-[10px] text-slate-500">AI পরামর্শ — শীঘ্রই আসছে</p>
          </div>
          <div className="mt-auto space-y-1 border-t border-white/[0.07] pt-5">
            <div className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-500"><Settings2 size={18}/> Settings · Coming soon</div>
            <div className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-500"><CircleHelp size={18}/> Help & Support</div>
            <button onClick={()=>{setSidebarOpen(false);router.push("/login");}} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-red-300 hover:bg-red-400/10"><LogOut size={18}/> Sign Out</button>
            <div className="flex items-center gap-3 px-3 pt-3"><div className="grid h-9 w-9 place-items-center rounded-full bg-indigo-400/20 text-sm font-bold text-indigo-200">F</div><div><div className="text-sm font-medium">{accountUsername}</div><div className="text-xs text-slate-500">Fable Account</div></div></div>
          </div>
        </aside>
      </div>

      <section className="min-w-0 flex-1 px-4 py-5 sm:px-7 lg:px-10 lg:py-8">
        <header className="mb-9 flex items-center justify-between gap-4">
          <button type="button" onClick={()=>setSidebarOpen(true)} aria-label="Open FABLE navigation" aria-expanded={sidebarOpen} className="flex items-center gap-3 rounded-xl px-1 py-1 text-left hover:opacity-90"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#52e0b5] text-[#07151a] shadow-lg shadow-[#52e0b5]/10"><Wallet size={21}/></span><span><span className="block font-bold tracking-[0.16em]">FABLE</span><span className="block text-[9px] tracking-[0.2em] text-slate-500">MENU</span></span><Menu size={17} className="ml-1 text-slate-400"/></button>
          <div className="hidden sm:block"><p className="text-sm text-slate-400">{todayLabel}</p><h1 className="mt-1 text-2xl font-semibold tracking-tight">আর্থিক Dashboard</h1></div>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <button aria-label="Search" className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 text-slate-300"><Search size={18} /></button>
            <button aria-label="Notifications" className="relative grid h-10 w-10 place-items-center rounded-xl border border-white/10 text-slate-300"><Bell size={18} /></button>
            <span className="rounded-xl border border-white/10 px-3 py-2 text-xs text-slate-400">সব সময় <ChevronDown className="ml-1 inline" size={15} /></span>
          </div>
        </header>

        <div className="mb-7 sm:hidden"><p className="text-xs text-slate-400">{todayLabel}</p><h1 className="mt-1 text-2xl font-semibold">আর্থিক Dashboard</h1></div>

        <div className="mb-5 rounded-2xl border border-amber-300/20 bg-amber-300/[.06] p-4 text-sm text-amber-100"><div className="font-semibold">ডেমো মোড · নমুনা ওয়ার্কস্পেস</div><p className="mt-1 text-xs text-amber-100/70">Explore the FABLE dashboard with sample data. Nothing here is saved to your real account.</p></div>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-sm text-slate-400">Here&apos;s what&apos;s happening with your money.</p><p className="mt-1 text-xs text-slate-600">{ready ? "Live totals from your saved transactions" : "Loading your transactions…"}</p></div>
          <div className="flex flex-wrap gap-2"><Link href="/budgets" className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-sm font-semibold text-[#72edc5]"><Target size={16} /> Budget</Link><Link href="/transactions" className="flex items-center gap-2 rounded-xl bg-[#52e0b5] px-4 py-2.5 text-sm font-bold text-[#07151a] shadow-lg shadow-[#52e0b5]/10"><Plus size={17} /> Add Transaction</Link></div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
          {stats.map(({ label, value, icon: Icon, tone }) => (
            <div key={label} className="finora-card rounded-2xl p-5">
              <div className="flex items-center justify-between"><span className="text-sm text-slate-400">{label}</span><span className={`grid h-9 w-9 place-items-center rounded-xl ${tone === "mint" ? "bg-[#52e0b5]/10 text-[#52e0b5]" : tone === "blue" ? "bg-blue-400/10 text-blue-300" : tone === "orange" ? "bg-orange-400/10 text-orange-300" : "bg-purple-400/10 text-purple-300"}`}><Icon size={18} /></span></div>
              <div className="mt-4"><strong className="text-2xl font-semibold tracking-tight">{ready ? value : "—"}</strong></div>
              <p className="mt-2 text-[11px] text-slate-500">Calculated from all saved entries</p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
          <div className="finora-card rounded-2xl p-5 sm:p-6">
            <div><h2 className="font-semibold">নগদ প্রবাহ</h2><p className="mt-1 text-xs text-slate-500">আয় vs expenses · Last 7 months</p></div>
            {transactions.length === 0 ? (
              <div className="grid h-48 place-items-center text-center"><div><ChartNoAxesCombined className="mx-auto text-slate-600" size={28} /><p className="mt-3 text-sm text-slate-400">আপনার Cash Flow Chart এখানে দেখা যাবে</p><p className="mt-1 text-xs text-slate-600">Add Transactions to see your monthly activity.</p></div></div>
            ) : (
              <div className="mt-7 flex h-48 items-end justify-between gap-2 sm:gap-4">
                {monthlyFlow.map((item) => (
                  <div key={item.month} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><div className="flex h-[85%] w-full items-end justify-center gap-1"><div title={`Income: ${money(item.income)}`} style={{ height: `${item.income / maxFlow * 100}%`, minHeight: item.income ? "3px" : "0" }} className="w-2/5 rounded-t-md bg-[#52e0b5]" /><div title={`Expenses: ${money(item.expense)}`} style={{ height: `${item.expense / maxFlow * 100}%`, minHeight: item.expense ? "3px" : "0" }} className="w-2/5 rounded-t-md bg-[#6c8cff]" /></div><span className="text-[10px] text-slate-500">{item.month}</span></div>
                ))}
              </div>
            )}
            <div className="mt-5 flex gap-5 border-t border-white/[0.07] pt-4 text-xs text-slate-400"><span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-[#52e0b5]" />Income</span><span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-[#6c8cff]" />Expenses</span></div>
          </div>

          <div className="finora-card rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between"><div><h2 className="font-semibold">এই মাসের ব্যয়</h2><p className="mt-1 text-xs text-slate-500">Monthly spending breakdown</p></div><span className="text-xs text-slate-500">{now.toLocaleDateString("en", { month: "long" })}</span></div>
            <div className="my-5"><strong className="text-3xl font-semibold">{ready ? money(monthlyব্যয়Summary.total) : "—"}</strong><p className="mt-1 text-xs text-slate-500">এই মাসে মোট Expense রেকর্ড হয়েছে</p>
              {ready && monthlyব্যয়Summary.change !== null && <p className={`mt-2 text-xs font-medium ${monthlyব্যয়Summary.change > 0 ? "text-orange-300" : monthlyব্যয়Summary.change < 0 ? "text-[#72edc5]" : "text-slate-400"}`}>{monthlyব্যয়Summary.change > 0 ? "↑" : monthlyব্যয়Summary.change < 0 ? "↓" : "→"} {Math.abs(monthlyব্যয়Summary.change).toFixed(1)}% {monthlyব্যয়Summary.change > 0 ? "more" : monthlyব্যয়Summary.change < 0 ? "less" : "same"} than last month</p>}
              {ready && monthlyব্যয়Summary.change === null && <p className="mt-2 text-xs text-slate-500">তুলনার জন্য আগের মাসের Expense নেই</p>}
            </div>
            <div className="border-t border-white/[0.07] pt-4">
              <div className="mb-3 flex items-center justify-between"><p className="text-xs font-semibold text-slate-400">বিভাগ অনুযায়ী ব্যয়</p><Link href="/transactions" className="text-[11px] font-semibold text-[#72edc5]">All expenses →</Link></div>
              {!ready ? <p className="py-4 text-xs text-slate-500">Expense-এর তথ্য লোড হচ্ছে…</p> : monthlyব্যয়Summary.categories.length === 0 ? <p className="py-4 text-xs text-slate-500">এই মাসে কোনো Expense রেকর্ড হয়নি।</p> : <div className="space-y-3">{monthlyব্যয়Summary.categories.slice(0, 4).map((item) => <div key={item.name}><div className="mb-1 flex items-center justify-between gap-2 text-xs"><span className="truncate text-slate-300">{item.name}</span><strong className="shrink-0">{money(item.amount)}</strong></div><div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#6c8cff]" style={{ width: (item.amount / maxব্যয়বিভাগ * 100) + "%" }} /></div></div>)}</div>}
            </div>
            {ready && monthlyব্যয়Summary.recent.length > 0 && <div className="mt-4 border-t border-white/[0.07] pt-4"><p className="mb-2 text-xs font-semibold text-slate-400">Recent Expenses</p><div className="space-y-2">{monthlyব্যয়Summary.recent.map((item) => <div key={item.id} className="flex items-center justify-between gap-3 text-xs"><span className="min-w-0 truncate text-slate-400">{item.title} · {item.category}</span><strong className="shrink-0 text-slate-200">{money(item.amount)}</strong></div>)}</div></div>}
            <Link href="/budgets" className="mt-4 inline-flex text-xs font-semibold text-[#72edc5]">Open Budget পরিকল্পনা →</Link>
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <div className="finora-card rounded-2xl p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between"><div><h2 className="font-semibold">ঋণ ও পাওনা</h2><p className="mt-1 text-xs text-slate-500">আদায় ও পরিশোধের সংক্ষিপ্ত হিসাব</p></div><Wallet className="text-[#52e0b5]" size={20}/></div>
            <div className="grid grid-cols-2 gap-3"><div className="rounded-xl bg-emerald-500/[0.08] p-3"><p className="text-[11px] text-emerald-300">মোট পাওনা</p><p className="mt-1 text-sm font-bold">{money(118000)}</p></div><div className="rounded-xl bg-orange-500/[0.08] p-3"><p className="text-[11px] text-orange-300">মোট ঋণ</p><p className="mt-1 text-sm font-bold">{money(63500)}</p></div></div>
            <Link href="/debts?demo=1" className="mt-4 inline-flex text-xs font-semibold text-[#72edc5]">ঋণ ও পাওনার বিস্তারিত →</Link>
          </div>
        </div>

        <div className="mt-6 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
          <div className="finora-card rounded-2xl p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between"><div><h2 className="font-semibold">সাম্প্রতিক Transactions</h2><p className="mt-1 text-xs text-slate-500">Your latest money activity</p></div><Link href="/transactions" className="text-xs font-semibold text-[#72edc5]">View all</Link></div>
            {recentTransactions.length === 0 ? (
              <div className="py-10 text-center"><Wallet className="mx-auto text-slate-600" size={26} /><p className="mt-3 text-sm text-slate-400">এখনো কোনো Transactions নেই</p><Link href="/transactions" className="mt-3 inline-block text-xs font-semibold text-[#72edc5]">Add your first transaction</Link></div>
            ) : (
              <div className="space-y-1">
                {recentTransactions.map((item) => <div key={item.id} className="flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-white/[0.03]"><div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-sm font-semibold ${item.kind === "income" ? "bg-[#52e0b5]/10 text-[#52e0b5]" : "bg-white/[0.05] text-slate-300"}`}>{item.title.slice(0, 1).toUpperCase()}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{item.title}</p><p className="mt-1 text-xs text-slate-500">{item.category} · {new Date(item.date + "T00:00:00").toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" })}</p></div><strong className={`whitespace-nowrap text-sm ${item.kind === "income" ? "text-[#52e0b5]" : "text-slate-200"}`}>{item.kind === "income" ? "+" : "−"} {money(item.amount)}</strong></div>)}
              </div>
            )}
          </div>
          <div className="finora-card rounded-2xl p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between"><div><h2 className="font-semibold">Savings Overview</h2><p className="mt-1 text-xs text-slate-500">Your goals and latest activity</p></div><SavingsJarIcon className="text-[#52e0b5]" size={20} /></div>
            {!savingsReady ? <div className="py-10 text-center text-sm text-slate-500">Loading savings summary…</div> : savingsSummary.goals.length === 0 ? <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-5"><Target className="text-[#52e0b5]" size={25} /><p className="mt-3 text-sm font-medium">No savings goals yet</p><p className="mt-2 text-xs leading-5 text-slate-500">Create a goal and add deposits to see your progress here.</p><Link href="/savings" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#52e0b5] px-4 py-2.5 text-sm font-bold text-[#07151a]">Create savings goal <ArrowUpRight size={15}/></Link></div> : <>
              <div className="grid grid-cols-2 gap-3"><div className="rounded-xl bg-[#52e0b5]/[0.07] p-3"><p className="text-[11px] text-slate-400">মোট Savings</p><p className="mt-1 text-lg font-semibold text-[#72edc5]">{money(savingsSummary.totalSavings)}</p></div><div className="rounded-xl bg-white/[0.04] p-3"><p className="text-[11px] text-slate-400">মোট লক্ষ্য</p><p className="mt-1 text-lg font-semibold">{money(savingsSummary.totalTarget)}</p></div></div>
              <div className="mt-5 space-y-4">{savingsSummary.goals.slice(0,3).map((goal) => <div key={goal.id}><div className="mb-2 flex items-center justify-between gap-3"><span className="truncate text-sm font-medium">{goal.name}</span><span className="shrink-0 text-xs text-slate-400">{Math.round(goal.percent)}%</span></div><div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#52e0b5] transition-all" style={{width: goal.percent + "%"}}/></div><div className="mt-1 flex justify-between text-[11px] text-slate-500"><span>{money(goal.saved)} saved</span><span>{money(goal.target_amount)} target</span></div></div>)}</div>
              {savingsSummary.recent.length > 0 && <div className="mt-5 border-t border-white/[0.07] pt-4"><p className="mb-2 text-xs font-semibold text-slate-400">সাম্প্রতিক Savings Activity</p><div className="space-y-2">{savingsSummary.recent.map((entry) => <div key={entry.id} className="flex items-center justify-between gap-3 text-xs"><span className="min-w-0 truncate text-slate-400">{savingsGoalNames.get(entry.goal_id) ?? "Savings goal"} · {new Date(entry.entry_date + "T00:00:00").toLocaleDateString("en", {day:"numeric",month:"short"})}</span><strong className={entry.entry_type === "deposit" ? "text-[#72edc5]" : "text-orange-200"}>{entry.entry_type === "deposit" ? "+" : "−"}{money(entry.amount)}</strong></div>)}</div></div>}
              <Link href="/savings" className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-[#72edc5]">View full savings details <ArrowUpRight size={14}/></Link>
            </>}
          </div>
        </div>
        <footer className="py-8 text-center text-[11px] text-slate-600">FABLE · Smart money, clearer decisions · Your private account data</footer>
      </section>
    </main>
  );
}
