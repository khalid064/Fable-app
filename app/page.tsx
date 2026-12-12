"use client";

import AppNavigation from "./components/app-navigation";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import PageLoader from "./components/page-loader";
import { useCurrency } from "@/lib/currency-context";
import {
  ArrowDownLeft, ArrowUpRight, Bell, ChartNoAxesCombined, ChevronDown,
  CircleHelp, LayoutDashboard, Plus, ReceiptText, Search, Settings2,
  ShieldCheck, Sparkles, Target, Wallet, PiggyBank, Menu, X, Trash2, LogOut, Eye, EyeOff,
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
const monthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;



export default function Home() {
  const router = useRouter();
  const { formatMoney } = useCurrency();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [savingsEntries, setSavingsEntries] = useState<SavingsEntry[]>([]);
  const [savingsReady, setSavingsReady] = useState(false);
  const [ready, setReady] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [accountUsername, setAccountUsername] = useState("Your username");
  const [balanceVisible, setBalanceVisible] = useState(true);
  const [balancePeriod, setBalancePeriod] = useState<"all" | "month" | "year">("all");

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
    const supabase = getSupabase();
    let active = true;
    async function loadTransactions() {
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || !auth.user) { router.replace("/login"); return; }
      const metadata = auth.user.user_metadata ?? {};
      setAccountUsername(String(metadata.username || metadata.full_name || auth.user.email?.split("@")[0] || "FABLE User"));
      const { data: rows, error } = await supabase
        .from("transactions")
        .select("id,category_id,type,amount,description,transaction_date,deleted_at")
        .is("deleted_at", null)
        .order("transaction_date", { ascending: false });
      if (error) {
        console.error("FABLE transaction load failed:", error.message);
        if (active) { setReady(true); setSavingsReady(true); }
        return;
      }
      const [goalResult, entryResult] = await Promise.all([
        supabase.from("savings_goals").select("id,name,target_amount").is("deleted_at", null).order("created_at", { ascending: false }),
        supabase.from("savings_entries").select("id,goal_id,entry_type,amount,entry_date,note").order("entry_date", { ascending: false }).order("created_at", { ascending: false }),
      ]);
      if (!active) return;
      if (goalResult.error || entryResult.error) {
        console.error("FABLE savings summary load failed:", goalResult.error?.message, entryResult.error?.message);
      } else {
        const activeGoals = goalResult.data ?? [];
        const activeGoalIds = new Set(activeGoals.map((goal: any) => goal.id));
        setSavingsGoals(activeGoals.map((goal: any) => ({ ...goal, target_amount: Number(goal.target_amount) })));
        setSavingsEntries((entryResult.data ?? []).filter((entry: any) => activeGoalIds.has(entry.goal_id)).map((entry: any) => ({ ...entry, amount: Number(entry.amount) })));
      }
      setSavingsReady(true);
      const { data: categories } = await supabase.from("categories").select("id,name");
      const categoryNames = new Map((categories ?? []).map((category: any) => [category.id, category.name]));
      if (!active) return;
      setTransactions((rows ?? []).map((row: any) => ({
        id: row.id,
        title: row.description || "Transaction",
        amount: Number(row.amount),
        kind: row.type,
        category: categoryNames.get(row.category_id) ?? "Uncategorized",
        date: row.transaction_date,
        note: "",
      })));
      setReady(true);
    }
    loadTransactions().catch((error) => {
      console.error("FABLE failed to load:", error);
      if (active) setReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) router.replace("/login");
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [router]);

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
      totalSaved: goals.reduce((sum, goal) => sum + goal.saved, 0),
      totalTarget: goals.reduce((sum, goal) => sum + goal.target_amount, 0),
      recent: savingsEntries.slice(0, 3),
    };
  }, [savingsGoals, savingsEntries]);
  const savingsGoalNames = useMemo(() => new Map(savingsGoals.map((goal) => [goal.id, goal.name])), [savingsGoals]);

  const balanceSnapshot = useMemo(() => {
    const today = new Date();
    const month = monthKey(today);
    const year = String(today.getFullYear());
    const previousMonth = monthKey(new Date(today.getFullYear(), today.getMonth() - 1, 1));
    const previousYear = String(today.getFullYear() - 1);
    const inPeriod = (date: string) => balancePeriod === "all" ||
      (balancePeriod === "month" ? date.slice(0, 7) === month : date.slice(0, 4) === year);
    const current = transactions.filter((item) => inPeriod(item.date));
    const income = current.filter((item) => item.kind === "income").reduce((sum, item) => sum + item.amount, 0);
    const expense = current.filter((item) => item.kind === "expense").reduce((sum, item) => sum + item.amount, 0);
    const previous = balancePeriod === "month"
      ? transactions.filter((item) => item.date.slice(0, 7) === previousMonth)
      : balancePeriod === "year"
        ? transactions.filter((item) => item.date.slice(0, 4) === previousYear)
        : [];
    const previousNet = previous.reduce((sum, item) => sum + (item.kind === "income" ? item.amount : item.kind === "expense" ? -item.amount : 0), 0);
    return {
      income,
      expense,
      net: income - expense,
      difference: income - expense - previousNet,
      comparisonLabel: balancePeriod === "month" ? "vs previous month" : balancePeriod === "year" ? "vs previous year" : "All recorded time",
      periodLabel: balancePeriod === "all" ? "All time" : balancePeriod === "month" ? "This month" : "This year",
    };
  }, [transactions, balancePeriod]);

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
  const monthlyExpenseSummary = useMemo(() => {
    const currentExpenses = transactions.filter((item) => item.kind === "expense" && item.date.slice(0, 7) === currentMonth);
    const previousExpenses = transactions.filter((item) => item.kind === "expense" && item.date.slice(0, 7) === previousMonth);
    const total = currentExpenses.reduce((sum, item) => sum + item.amount, 0);
    const previousTotal = previousExpenses.reduce((sum, item) => sum + item.amount, 0);
    const byCategory = new Map<string, number>();
    currentExpenses.forEach((item) => byCategory.set(item.category, (byCategory.get(item.category) ?? 0) + item.amount));
    return {
      total,
      previousTotal,
      change: previousTotal > 0 ? ((total - previousTotal) / previousTotal) * 100 : null,
      categories: [...byCategory.entries()].map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount),
      recent: [...currentExpenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3),
    };
  }, [transactions, currentMonth, previousMonth]);
  const maxExpenseCategory = Math.max(1, ...monthlyExpenseSummary.categories.map((item) => item.amount));
  const todayLabel = now.toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  const stats = [
    { label: "Total income", value: formatMoney(totals.income), icon: ArrowDownLeft, tone: "blue" },
    { label: "Total expenses", value: formatMoney(totals.expense), icon: ArrowUpRight, tone: "orange" },
    { label: "Total savings", value: formatMoney(savingsSummary.totalSaved), icon: PiggyBank, tone: "mint" },
  ];

  return (
    <main className="min-h-screen lg:flex lg:pl-24">
      <AppNavigation />
      {(!ready || !savingsReady) && <PageLoader />}
      <div className={`fixed inset-0 z-[100] transition ${sidebarOpen ? "visible" : "invisible"}`} aria-hidden={!sidebarOpen}>
        <button aria-label="Close navigation" onClick={()=>setSidebarOpen(false)} className={`absolute inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity ${sidebarOpen ? "opacity-100" : "opacity-0"}`} />
        <aside aria-label="FABLE navigation menu" className={`absolute inset-y-0 left-0 flex h-[100dvh] w-[285px] max-w-[86vw] flex-col overflow-y-auto overscroll-contain border-r border-white/10 bg-[#0b1222] px-5 py-6 pb-8 shadow-2xl [touch-action:pan-y] [-webkit-overflow-scrolling:touch] transition-transform duration-300 ease-out ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="mb-8 flex items-center justify-between">
            <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#52e0b5] text-[#07151a]"><Wallet size={21}/></div><div><div className="text-xl font-bold tracking-[0.18em]">FABLE</div><div className="text-[10px] tracking-[0.2em] text-slate-500">SMART MONEY</div></div></div>
            <button onClick={()=>setSidebarOpen(false)} aria-label="Close menu" className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 text-slate-400"><X size={18}/></button>
          </div>
          <div className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">Workspace</div>
          <nav className="space-y-1">
            <Link onClick={()=>setSidebarOpen(false)} href="/" className="flex items-center gap-3 rounded-xl bg-[#52e0b5]/10 px-3 py-3 text-sm font-semibold text-[#72edc5]"><LayoutDashboard size={18}/> Overview</Link>
            <Link onClick={()=>setSidebarOpen(false)} href="/transactions" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-300 hover:bg-white/[0.05]"><ReceiptText size={18}/> Transactions</Link>
            <Link onClick={()=>setSidebarOpen(false)} href="/budgets" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-300 hover:bg-white/[0.05]"><ChartNoAxesCombined size={18}/> Budget Planner</Link>
            <Link onClick={()=>setSidebarOpen(false)} href="/savings" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-300 hover:bg-white/[0.05]"><Target size={18}/> Savings Goals</Link>
            <Link onClick={()=>setSidebarOpen(false)} href="/trash" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-300 hover:bg-white/[0.05]"><Trash2 size={18}/> Trash <span className="ml-auto rounded-md bg-white/[0.06] px-2 py-0.5 text-[10px] text-slate-500">Recovery</span></Link>
          </nav>
          <div className="mt-8 rounded-2xl border border-[#52e0b5]/15 bg-[#52e0b5]/[0.06] p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#72edc5]"><Sparkles size={16}/> FABLE AI</div>
            <p className="text-xs leading-5 text-slate-400">Your money overview, made easier to understand.</p>
            <p className="mt-3 text-[10px] text-slate-500">AI insights — coming soon</p>
          </div>
          <div className="mt-auto space-y-1 border-t border-white/[0.07] pt-5">
            <Link onClick={()=>setSidebarOpen(false)} href="/settings" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-300 hover:bg-white/[0.05]"><Settings2 size={18}/> Settings</Link>
            <div className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-500"><CircleHelp size={18}/> Help &amp; support</div>
            <button onClick={async()=>{setSidebarOpen(false);await getSupabase().auth.signOut();router.replace("/login");}} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-red-300 hover:bg-red-400/10"><LogOut size={18}/> Sign out</button>
            <div className="flex items-center gap-3 px-3 pt-3"><div className="grid h-9 w-9 place-items-center rounded-full bg-indigo-400/20 text-sm font-bold text-indigo-200">F</div><div><div className="text-sm font-medium">{accountUsername}</div><div className="text-xs text-slate-500">Fable Account</div></div></div>
          </div>
        </aside>
      </div>

      <section className="min-w-0 flex-1 px-4 py-5 sm:px-7 lg:px-10 lg:py-8">
        <header className="mb-9 flex items-center justify-between gap-4">
          <button type="button" onClick={()=>setSidebarOpen(true)} aria-label="Open FABLE navigation" aria-expanded={sidebarOpen} className="flex items-center gap-3 rounded-xl px-1 py-1 text-left hover:opacity-90"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#52e0b5] text-[#07151a] shadow-lg shadow-[#52e0b5]/10"><Wallet size={21}/></span><span><span className="block font-bold tracking-[0.16em]">FABLE</span><span className="block text-[9px] tracking-[0.2em] text-slate-500">MENU</span></span><Menu size={17} className="ml-1 text-slate-400"/></button>
          <div className="hidden sm:block"><p className="text-sm text-slate-400">{todayLabel}</p><h1 className="mt-1 text-2xl font-semibold tracking-tight">Financial overview</h1></div>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <button aria-label="Search" className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 text-slate-300"><Search size={18} /></button>
            <button aria-label="Notifications" className="relative grid h-10 w-10 place-items-center rounded-xl border border-white/10 text-slate-300"><Bell size={18} /></button>
            <span className="rounded-xl border border-white/10 px-3 py-2 text-xs text-slate-400">All time <ChevronDown className="ml-1 inline" size={15} /></span>
          </div>
        </header>

        <div className="mb-7 sm:hidden"><p className="text-xs text-slate-400">{todayLabel}</p><h1 className="mt-1 text-2xl font-semibold">Financial overview</h1></div>

        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-sm text-slate-400">Here&apos;s what&apos;s happening with your money.</p><p className="mt-1 text-xs text-slate-600">{ready ? "Live totals from your saved transactions" : "Loading your transactions…"}</p></div>
          <div className="flex flex-wrap gap-2"><Link href="/budgets" className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-sm font-semibold text-[#72edc5]"><ChartNoAxesCombined size={16} /> Budgets</Link><Link href="/transactions" className="flex items-center gap-2 rounded-xl bg-[#52e0b5] px-4 py-2.5 text-sm font-bold text-[#07151a] shadow-lg shadow-[#52e0b5]/10"><Plus size={17} /> Add transaction</Link></div>
        </div>

        <section className="relative mb-5 overflow-hidden rounded-3xl border border-[#52e0b5]/15 bg-gradient-to-br from-[#123b45] via-[#102a3a] to-[#111a30] p-5 shadow-xl shadow-black/10 sm:p-7">
          <div className="pointer-events-none absolute -right-12 -top-20 h-56 w-56 rounded-full bg-[#52e0b5]/10 blur-3xl"/>
          <div className="relative">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-sm font-medium text-slate-300"><Wallet size={17} className="text-[#72edc5]"/> Balance overview</div>
                <p className="mt-1 text-xs text-slate-400">{balancePeriod === "all" ? "Net recorded balance" : "Net cash flow"}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <strong className="break-all text-3xl font-semibold tracking-tight text-white sm:text-4xl">{ready ? (balanceVisible ? formatMoney(balanceSnapshot.net) : "••••••••") : "—"}</strong>
                  <button type="button" onClick={() => setBalanceVisible(!balanceVisible)} aria-label={balanceVisible ? "Hide balance" : "Show balance"} className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-white/[0.06] text-slate-300 transition hover:bg-white/10">{balanceVisible ? <Eye size={17}/> : <EyeOff size={17}/>}</button>
                </div>
                <p className="mt-2 text-[11px] text-slate-400">Income minus expenses from transactions saved in FABLE. This is not a live bank-account balance.</p>
              </div>
              <div className="flex rounded-xl border border-white/10 bg-black/10 p-1">
                {(["all","month","year"] as const).map((period) => <button key={period} type="button" onClick={() => setBalancePeriod(period)} className={`rounded-lg px-3 py-2 text-xs font-medium transition ${balancePeriod === period ? "bg-[#52e0b5] text-[#07151a]" : "text-slate-300 hover:bg-white/10"}`}>{period === "all" ? "All time" : period === "month" ? "Month" : "Year"}</button>)}
              </div>
            </div>
            <div className="mt-6 grid gap-3 border-t border-white/10 pt-5 sm:grid-cols-3">
              <div><p className="text-xs text-slate-400">Income · {balanceSnapshot.periodLabel}</p><p className="mt-1 text-lg font-semibold text-[#72edc5]">{ready ? (balanceVisible ? formatMoney(balanceSnapshot.income) : "••••••") : "—"}</p></div>
              <div><p className="text-xs text-slate-400">Expenses · {balanceSnapshot.periodLabel}</p><p className="mt-1 text-lg font-semibold text-white">{ready ? (balanceVisible ? formatMoney(balanceSnapshot.expense) : "••••••") : "—"}</p></div>
              <div><p className="text-xs text-slate-400">Net change · {balanceSnapshot.comparisonLabel}</p><p className={`mt-1 text-lg font-semibold ${balanceSnapshot.difference >= 0 ? "text-[#72edc5]" : "text-orange-200"}`}>{ready ? (balancePeriod === "all" ? "—" : `${balanceSnapshot.difference >= 0 ? "+" : "−"}${balanceVisible ? formatMoney(Math.abs(balanceSnapshot.difference)) : "••••••"}`) : "—"}</p></div>
            </div>
          </div>
        </section>

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          {stats.map(({ label, value, icon: Icon, tone }) => (
            <div key={label} className="finora-card rounded-2xl p-5">
              <div className="flex items-center justify-between"><span className="text-sm text-slate-400">{label}</span><span className={`grid h-9 w-9 place-items-center rounded-xl ${tone === "mint" ? "bg-[#52e0b5]/10 text-[#52e0b5]" : tone === "blue" ? "bg-blue-400/10 text-blue-300" : "bg-orange-400/10 text-orange-300"}`}><Icon size={18} /></span></div>
              <div className="mt-4"><strong className="text-2xl font-semibold tracking-tight">{ready ? (balanceVisible ? value : "••••••") : "—"}</strong></div>
              <p className="mt-2 text-[11px] text-slate-500">Calculated from your saved records</p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
          <div className="finora-card rounded-2xl p-5 sm:p-6">
            <div><h2 className="font-semibold">Cash flow</h2><p className="mt-1 text-xs text-slate-500">Income vs expenses · Last 7 months</p></div>
            {transactions.length === 0 ? (
              <div className="grid h-48 place-items-center text-center"><div><ChartNoAxesCombined className="mx-auto text-slate-600" size={28} /><p className="mt-3 text-sm text-slate-400">Your cash flow chart will appear here</p><p className="mt-1 text-xs text-slate-600">Add transactions to see your monthly activity.</p></div></div>
            ) : (
              <div className="mt-7 flex h-48 items-end justify-between gap-2 sm:gap-4">
                {monthlyFlow.map((item) => (
                  <div key={item.month} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><div className="flex h-[85%] w-full items-end justify-center gap-1"><div title={`Income: ${formatMoney(item.income)}`} style={{ height: `${item.income / maxFlow * 100}%`, minHeight: item.income ? "3px" : "0" }} className="w-2/5 rounded-t-md bg-[#52e0b5]" /><div title={`Expenses: ${formatMoney(item.expense)}`} style={{ height: `${item.expense / maxFlow * 100}%`, minHeight: item.expense ? "3px" : "0" }} className="w-2/5 rounded-t-md bg-[#6c8cff]" /></div><span className="text-[10px] text-slate-500">{item.month}</span></div>
                ))}
              </div>
            )}
            <div className="mt-5 flex gap-5 border-t border-white/[0.07] pt-4 text-xs text-slate-400"><span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-[#52e0b5]" />Income</span><span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-[#6c8cff]" />Expenses</span></div>
          </div>

          <div className="finora-card rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between"><div><h2 className="font-semibold">This month&apos;s expenses</h2><p className="mt-1 text-xs text-slate-500">Monthly spending breakdown</p></div><span className="text-xs text-slate-500">{now.toLocaleDateString("en", { month: "long" })}</span></div>
            <div className="my-5"><strong className="text-3xl font-semibold">{ready ? formatMoney(monthlyExpenseSummary.total) : "—"}</strong><p className="mt-1 text-xs text-slate-500">Total expenses recorded this month</p>
              {ready && monthlyExpenseSummary.change !== null && <p className={`mt-2 text-xs font-medium ${monthlyExpenseSummary.change > 0 ? "text-orange-300" : monthlyExpenseSummary.change < 0 ? "text-[#72edc5]" : "text-slate-400"}`}>{monthlyExpenseSummary.change > 0 ? "↑" : monthlyExpenseSummary.change < 0 ? "↓" : "→"} {Math.abs(monthlyExpenseSummary.change).toFixed(1)}% {monthlyExpenseSummary.change > 0 ? "more" : monthlyExpenseSummary.change < 0 ? "less" : "same"} than last month</p>}
              {ready && monthlyExpenseSummary.change === null && <p className="mt-2 text-xs text-slate-500">No previous-month expenses to compare</p>}
            </div>
            <div className="border-t border-white/[0.07] pt-4">
              <div className="mb-3 flex items-center justify-between"><p className="text-xs font-semibold text-slate-400">Spending by category</p><Link href="/transactions" className="text-[11px] font-semibold text-[#72edc5]">All expenses →</Link></div>
              {!ready ? <p className="py-4 text-xs text-slate-500">Loading expense details…</p> : monthlyExpenseSummary.categories.length === 0 ? <p className="py-4 text-xs text-slate-500">No expenses recorded this month.</p> : <div className="space-y-3">{monthlyExpenseSummary.categories.slice(0, 4).map((item) => <div key={item.name}><div className="mb-1 flex items-center justify-between gap-2 text-xs"><span className="truncate text-slate-300">{item.name}</span><strong className="shrink-0">{formatMoney(item.amount)}</strong></div><div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#6c8cff]" style={{ width: (item.amount / maxExpenseCategory * 100) + "%" }} /></div></div>)}</div>}
            </div>
            {ready && monthlyExpenseSummary.recent.length > 0 && <div className="mt-4 border-t border-white/[0.07] pt-4"><p className="mb-2 text-xs font-semibold text-slate-400">Recent expenses</p><div className="space-y-2">{monthlyExpenseSummary.recent.map((item) => <div key={item.id} className="flex items-center justify-between gap-3 text-xs"><span className="min-w-0 truncate text-slate-400">{item.title} · {item.category}</span><strong className="shrink-0 text-slate-200">{formatMoney(item.amount)}</strong></div>)}</div></div>}
            <Link href="/budgets" className="mt-4 inline-flex text-xs font-semibold text-[#72edc5]">Open Budget Planner →</Link>
          </div>
        </div>

        <div className="mt-6 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
          <div className="finora-card rounded-2xl p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between"><div><h2 className="font-semibold">Recent transactions</h2><p className="mt-1 text-xs text-slate-500">Your latest money activity</p></div><Link href="/transactions" className="text-xs font-semibold text-[#72edc5]">View all</Link></div>
            {recentTransactions.length === 0 ? (
              <div className="py-10 text-center"><Wallet className="mx-auto text-slate-600" size={26} /><p className="mt-3 text-sm text-slate-400">No transactions yet</p><Link href="/transactions" className="mt-3 inline-block text-xs font-semibold text-[#72edc5]">Add your first transaction</Link></div>
            ) : (
              <div className="space-y-1">
                {recentTransactions.map((item) => <div key={item.id} className="flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-white/[0.03]"><div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-sm font-semibold ${item.kind === "income" ? "bg-[#52e0b5]/10 text-[#52e0b5]" : "bg-white/[0.05] text-slate-300"}`}>{item.title.slice(0, 1).toUpperCase()}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{item.title}</p><p className="mt-1 text-xs text-slate-500">{item.category} · {new Date(item.date + "T00:00:00").toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" })}</p></div><strong className={`whitespace-nowrap text-sm ${item.kind === "income" ? "text-[#52e0b5]" : "text-slate-200"}`}>{item.kind === "income" ? "+" : "−"} {formatMoney(item.amount)}</strong></div>)}
              </div>
            )}
          </div>
          <div className="finora-card rounded-2xl p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between"><div><h2 className="font-semibold">Savings overview</h2><p className="mt-1 text-xs text-slate-500">Your goals and latest activity</p></div><PiggyBank className="text-[#52e0b5]" size={20} /></div>
            {!savingsReady ? <div className="py-10 text-center text-sm text-slate-500">Loading savings summary…</div> : savingsSummary.goals.length === 0 ? <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-5"><Target className="text-[#52e0b5]" size={25} /><p className="mt-3 text-sm font-medium">No savings goals yet</p><p className="mt-2 text-xs leading-5 text-slate-500">Create a goal and add deposits to see your progress here.</p><Link href="/savings" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#52e0b5] px-4 py-2.5 text-sm font-bold text-[#07151a]">Create savings goal <ArrowUpRight size={15}/></Link></div> : <>
              <div className="grid grid-cols-2 gap-3"><div className="rounded-xl bg-[#52e0b5]/[0.07] p-3"><p className="text-[11px] text-slate-400">Total saved</p><p className="mt-1 text-lg font-semibold text-[#72edc5]">{formatMoney(savingsSummary.totalSaved)}</p></div><div className="rounded-xl bg-white/[0.04] p-3"><p className="text-[11px] text-slate-400">Total target</p><p className="mt-1 text-lg font-semibold">{formatMoney(savingsSummary.totalTarget)}</p></div></div>
              <div className="mt-5 space-y-4">{savingsSummary.goals.slice(0,3).map((goal) => <div key={goal.id}><div className="mb-2 flex items-center justify-between gap-3"><span className="truncate text-sm font-medium">{goal.name}</span><span className="shrink-0 text-xs text-slate-400">{Math.round(goal.percent)}%</span></div><div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#52e0b5] transition-all" style={{width: goal.percent + "%"}}/></div><div className="mt-1 flex justify-between text-[11px] text-slate-500"><span>{formatMoney(goal.saved)} saved</span><span>{formatMoney(goal.target_amount)} target</span></div></div>)}</div>
              {savingsSummary.recent.length > 0 && <div className="mt-5 border-t border-white/[0.07] pt-4"><p className="mb-2 text-xs font-semibold text-slate-400">Recent savings activity</p><div className="space-y-2">{savingsSummary.recent.map((entry) => <div key={entry.id} className="flex items-center justify-between gap-3 text-xs"><span className="min-w-0 truncate text-slate-400">{savingsGoalNames.get(entry.goal_id) ?? "Savings goal"} · {new Date(entry.entry_date + "T00:00:00").toLocaleDateString("en", {day:"numeric",month:"short"})}</span><strong className={entry.entry_type === "deposit" ? "text-[#72edc5]" : "text-orange-200"}>{entry.entry_type === "deposit" ? "+" : "−"}{formatMoney(entry.amount)}</strong></div>)}</div></div>}
              <Link href="/savings" className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-[#72edc5]">View full savings details <ArrowUpRight size={14}/></Link>
            </>}
          </div>
        </div>
        <footer className="py-8 text-center text-[11px] text-slate-600">FABLE · Smart money, clearer decisions · Your private account data</footer>
      </section>
    </main>
  );
}
