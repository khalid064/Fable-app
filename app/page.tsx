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
  ShieldCheck, Sparkles, Target, Wallet, PiggyBank, Menu, X, Trash2, LogOut, Eye, EyeOff, CalendarDays, ChevronRight,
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
  const [avatarUrl, setAvatarUrl] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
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
      setAvatarUrl(String(metadata.avatar_url || metadata.picture || ""));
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

  const localDateKey = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };
  const todayKey = localDateKey(new Date());
  const todayActivity = useMemo(() => {
    const tx = transactions.filter((item) => item.date === todayKey).map((item) => ({
      id: `tx-${item.id}`, title: item.title, subtitle: item.category,
      amount: item.amount, date: item.date, type: item.kind === "income" ? "income" as const : "expense" as const,
      kindLabel: item.kind === "income" ? "Income" : "Expense",
    }));
    const savings = savingsEntries.filter((entry) => entry.entry_date === todayKey).map((entry) => ({
      id: `sv-${entry.id}`, title: savingsGoalNames.get(entry.goal_id) || "Savings goal",
      subtitle: entry.note || "Savings activity", amount: entry.amount, date: entry.entry_date,
      type: entry.entry_type === "deposit" ? "saving" as const : "withdrawal" as const,
      kindLabel: entry.entry_type === "deposit" ? "Saved" : "Withdrawn",
    }));
    return [...tx, ...savings].sort((a, b) => b.id.localeCompare(a.id));
  }, [transactions, savingsEntries, savingsGoalNames, todayKey]);
  const miniStatement = useMemo(() => {
    const tx = transactions.map((item) => ({
      id: `tx-${item.id}`, title: item.title, subtitle: item.category, amount: item.amount,
      date: item.date, type: item.kind === "income" ? "income" as const : "expense" as const,
      kindLabel: item.kind === "income" ? "Income" : "Expense",
    }));
    const savings = savingsEntries.map((entry) => ({
      id: `sv-${entry.id}`, title: savingsGoalNames.get(entry.goal_id) || "Savings goal",
      subtitle: entry.note || "Savings activity", amount: entry.amount, date: entry.entry_date,
      type: entry.entry_type === "deposit" ? "saving" as const : "withdrawal" as const,
      kindLabel: entry.entry_type === "deposit" ? "Saved" : "Withdrawn",
    }));
    return [...tx, ...savings].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 6);
  }, [transactions, savingsEntries, savingsGoalNames]);
  const filteredStatement = miniStatement.filter((item) =>
    (item.title + " " + item.subtitle + " " + item.kindLabel).toLowerCase().includes(searchQuery.toLowerCase())
  );
  const todayIncome = todayActivity.filter((item) => item.type === "income").reduce((sum, item) => sum + item.amount, 0);
  const todayExpense = todayActivity.filter((item) => item.type === "expense").reduce((sum, item) => sum + item.amount, 0);
  const initials = accountUsername.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "F";

  return (
    <main className="min-h-screen lg:flex lg:pl-24">
      <AppNavigation />
      {(!ready || !savingsReady) && <PageLoader />}
      <section className="fable-home min-w-0 flex-1 px-4 pb-8 pt-5 sm:px-7 lg:px-10 lg:pt-8">
        <header className="relative z-30 mb-6 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="fable-avatar relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full text-sm font-bold">
              {avatarUrl ? <img src={avatarUrl} alt="" className="h-full w-full object-cover" /> : initials}
            </div>
            <div className="min-w-0">
              <p className="fable-muted text-[11px] font-medium">Welcome back</p>
              <h1 className="fable-primary max-w-[190px] truncate text-[16px] font-bold tracking-tight sm:text-lg">{accountUsername}</h1>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={() => { setSearchOpen((value) => !value); setSearchQuery(""); }} aria-label="Search activity" className="fable-icon-button grid h-10 w-10 place-items-center rounded-full"><Search size={19}/></button>
            <button type="button" onClick={() => setNotificationsOpen((value) => !value)} aria-label="Notifications" aria-expanded={notificationsOpen} className="fable-icon-button relative grid h-10 w-10 place-items-center rounded-full">
              <Bell size={19}/>{todayActivity.length > 0 && <span className="absolute right-[9px] top-[8px] h-2 w-2 rounded-full bg-rose-500 ring-2 ring-[var(--fable-home-surface)]"/>}
            </button>
          </div>
        </header>

        {searchOpen && <div className="fable-panel mb-4 flex items-center gap-3 rounded-2xl px-4 py-3">
          <Search size={17} className="fable-muted shrink-0"/>
          <input autoFocus value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search transactions and savings…" className="fable-search-input min-w-0 flex-1 bg-transparent text-sm outline-none"/>
          <button onClick={() => { setSearchOpen(false); setSearchQuery(""); }} aria-label="Close search" className="fable-muted"><X size={17}/></button>
        </div>}

        {notificationsOpen && <div className="fable-panel mb-4 rounded-2xl p-4">
          <div className="mb-3 flex items-center justify-between"><div><h2 className="fable-primary text-sm font-bold">Today&apos;s updates</h2><p className="fable-muted mt-0.5 text-xs">Your latest money activity</p></div><button onClick={() => setNotificationsOpen(false)} aria-label="Close updates" className="fable-muted"><X size={17}/></button></div>
          {todayActivity.length ? <div className="space-y-3">{todayActivity.slice(0, 4).map((item) => <div key={item.id} className="flex items-center justify-between gap-3 text-xs"><span className="fable-primary min-w-0 truncate">{item.title}<span className="fable-muted ml-2">{item.kindLabel}</span></span><strong className="fable-primary shrink-0">{formatMoney(item.amount)}</strong></div>)}</div> : <p className="fable-muted py-2 text-xs">No new activity recorded today.</p>}
        </div>}

        <div className="mb-4 flex items-center justify-between">
          <div><p className="fable-muted text-xs">{todayLabel}</p><h2 className="fable-primary mt-1 text-xl font-bold tracking-tight">Your overview</h2></div>
          <Link href="/transactions" className="fable-quick-add inline-flex h-10 items-center gap-2 rounded-xl px-3 text-xs font-bold"><Plus size={16}/> Add new</Link>
        </div>

        <section className="fable-balance-card relative mb-5 overflow-hidden rounded-[26px] p-5 sm:p-6">
          <div className="fable-card-orb fable-card-orb-one"/><div className="fable-card-orb fable-card-orb-two"/>
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-xl bg-white/15"><Wallet size={17}/></span><span className="text-xs font-semibold tracking-wide opacity-90">TOTAL BALANCE</span></div>
              <button type="button" onClick={() => setBalanceVisible((value) => !value)} aria-label={balanceVisible ? "Hide balance" : "Show balance"} className="grid h-9 w-9 place-items-center rounded-full border border-white/20 bg-white/10">{balanceVisible ? <Eye size={17}/> : <EyeOff size={17}/>}</button>
            </div>
            <p className="mt-5 text-[11px] font-medium opacity-75">Available balance</p>
            <strong className="mt-1 block break-all text-[clamp(28px,8vw,36px)] font-bold leading-tight tracking-[-.045em]">{ready ? (balanceVisible ? formatMoney(totals.balance) : "••••••••") : "—"}</strong>
            <p className="mt-2 max-w-[290px] text-[10px] leading-relaxed opacity-70">Calculated from your recorded income and expenses — not a live bank balance.</p>
            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-white/20 pt-4">
              <div className="min-w-0"><div className="flex items-center gap-1.5 text-[10px] opacity-75"><ArrowDownLeft size={13}/> Income</div><p className="mt-1 truncate text-[13px] font-bold">{ready ? (balanceVisible ? formatMoney(totals.income) : "••••••") : "—"}</p></div>
              <div className="min-w-0 border-l border-white/15 pl-3"><div className="flex items-center gap-1.5 text-[10px] opacity-75"><ArrowUpRight size={13}/> Expense</div><p className="mt-1 truncate text-[13px] font-bold">{ready ? (balanceVisible ? formatMoney(totals.expense) : "••••••") : "—"}</p></div>
              <div className="min-w-0 border-l border-white/15 pl-3"><div className="flex items-center gap-1.5 text-[10px] opacity-75"><PiggyBank size={13}/> Savings</div><p className="mt-1 truncate text-[13px] font-bold">{savingsReady ? (balanceVisible ? formatMoney(savingsSummary.totalSaved) : "••••••") : "—"}</p></div>
            </div>
          </div>
        </section>

        <section className="fable-panel mb-5 rounded-[22px] p-4">
          <div className="mb-3 flex items-center justify-between"><div><h2 className="fable-primary text-[15px] font-bold">Today&apos;s history</h2><p className="fable-muted mt-0.5 text-[11px]">All transactions and savings activity</p></div><span className="fable-count-chip rounded-full px-2.5 py-1 text-[10px] font-semibold">{todayActivity.length} activities</span></div>
          <div className="mb-3 grid grid-cols-2 gap-2">
            <div className="fable-soft-tile rounded-xl p-3"><p className="fable-muted text-[10px]">Income today</p><p className="mt-1 text-sm font-bold text-emerald-600 dark:text-emerald-300">{formatMoney(todayIncome)}</p></div>
            <div className="fable-soft-tile rounded-xl p-3"><p className="fable-muted text-[10px]">Expenses today</p><p className="mt-1 text-sm font-bold text-rose-600 dark:text-rose-300">{formatMoney(todayExpense)}</p></div>
          </div>
          {todayActivity.length ? <div className="divide-y fable-divide">{todayActivity.map((item) => <div key={item.id} className="flex items-center gap-3 py-3">
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-[14px] ${item.type === "income" || item.type === "saving" ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" : "bg-rose-500/10 text-rose-600 dark:text-rose-300"}`}>{item.type === "income" ? <ArrowDownLeft size={18}/> : item.type === "expense" ? <ArrowUpRight size={18}/> : <PiggyBank size={18}/>}</span>
            <div className="min-w-0 flex-1"><p className="fable-primary truncate text-[13px] font-semibold">{item.title}</p><p className="fable-muted mt-0.5 truncate text-[10px]">{item.subtitle} · {item.kindLabel}</p></div>
            <strong className={`shrink-0 text-[12px] font-bold ${item.type === "income" || item.type === "saving" ? "text-emerald-600 dark:text-emerald-300" : "text-rose-600 dark:text-rose-300"}`}>{item.type === "income" || item.type === "saving" ? "+" : "−"}{formatMoney(item.amount)}</strong>
          </div>)}</div> : <div className="py-7 text-center"><div className="fable-empty-icon mx-auto grid h-11 w-11 place-items-center rounded-2xl"><CalendarDays size={20}/></div><p className="fable-primary mt-3 text-xs font-semibold">No activity yet today</p><p className="fable-muted mt-1 text-[10px]">Your transactions and savings entries will appear here.</p></div>}
        </section>

        <section className="fable-panel mb-5 rounded-[22px] p-4">
          <div className="mb-3 flex items-center justify-between"><div><h2 className="fable-primary text-[15px] font-bold">Mini statement</h2><p className="fable-muted mt-0.5 text-[11px]">Your latest 6 records</p></div><Link href="/transactions" className="fable-link text-[11px] font-bold">View all <ChevronRight className="inline" size={14}/></Link></div>
          {filteredStatement.length ? <div className="divide-y fable-divide">{filteredStatement.map((item) => <div key={item.id} className="flex items-center gap-3 py-3">
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${item.type === "income" || item.type === "saving" ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" : "bg-rose-500/10 text-rose-600 dark:text-rose-300"}`}>{item.type === "saving" ? <PiggyBank size={16}/> : item.type === "income" ? <ArrowDownLeft size={16}/> : <ArrowUpRight size={16}/>}</span>
            <div className="min-w-0 flex-1"><p className="fable-primary truncate text-[12px] font-semibold">{item.title}</p><p className="fable-muted mt-0.5 text-[10px]">{item.subtitle} · {new Date(item.date + "T00:00:00").toLocaleDateString("en", { day: "numeric", month: "short" })}</p></div>
            <strong className={`shrink-0 text-[12px] font-bold ${item.type === "income" || item.type === "saving" ? "text-emerald-600 dark:text-emerald-300" : "fable-primary"}`}>{item.type === "income" || item.type === "saving" ? "+" : "−"}{formatMoney(item.amount)}</strong>
          </div>)}</div> : <p className="fable-muted py-7 text-center text-xs">{searchQuery ? "No matching records found." : "No statement records yet."}</p>}
        </section>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="fable-panel rounded-[22px] p-4">
            <div className="mb-3 flex items-center justify-between"><div><h2 className="fable-primary text-sm font-bold">Monthly spending</h2><p className="fable-muted mt-0.5 text-[10px]">{now.toLocaleDateString("en", { month: "long" })} overview</p></div><ChartNoAxesCombined className="fable-link" size={19}/></div>
            <p className="fable-primary text-2xl font-bold">{ready ? formatMoney(monthlyExpenseSummary.total) : "—"}</p>
            <p className="fable-muted mt-1 text-[10px]">Total expenses this month</p>
            {monthlyExpenseSummary.categories.slice(0, 3).map((item) => <div key={item.name} className="mt-3"><div className="mb-1 flex justify-between gap-2 text-[10px]"><span className="fable-muted truncate">{item.name}</span><span className="fable-primary">{formatMoney(item.amount)}</span></div><div className="fable-progress-track h-1.5 overflow-hidden rounded-full"><div className="h-full rounded-full bg-[#22c99a]" style={{width: (item.amount / maxExpenseCategory * 100) + "%"}}/></div></div>)}
            <Link href="/budgets" className="fable-link mt-4 inline-flex text-[11px] font-bold">Budget planner <ChevronRight size={14}/></Link>
          </div>
          <div className="fable-panel rounded-[22px] p-4">
            <div className="mb-3 flex items-center justify-between"><div><h2 className="fable-primary text-sm font-bold">Savings goals</h2><p className="fable-muted mt-0.5 text-[10px]">Your progress at a glance</p></div><PiggyBank className="fable-link" size={19}/></div>
            <p className="fable-primary text-2xl font-bold">{savingsReady ? formatMoney(savingsSummary.totalSaved) : "—"}</p><p className="fable-muted mt-1 text-[10px]">Total saved so far</p>
            {savingsSummary.goals.slice(0, 2).map((goal) => <div key={goal.id} className="mt-3"><div className="mb-1 flex justify-between gap-2 text-[10px]"><span className="fable-primary truncate">{goal.name}</span><span className="fable-muted">{Math.round(goal.percent)}%</span></div><div className="fable-progress-track h-1.5 overflow-hidden rounded-full"><div className="h-full rounded-full bg-[#22c99a]" style={{width: goal.percent + "%"}}/></div></div>)}
            <Link href="/savings" className="fable-link mt-4 inline-flex text-[11px] font-bold">Savings details <ChevronRight size={14}/></Link>
          </div>
        </div>
        <footer className="fable-muted py-7 text-center text-[10px]">FABLE · Smart money, clearer decisions</footer>
      </section>
    </main>
  );
}
