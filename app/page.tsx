"use client";

import AppNavigation from "./components/app-navigation";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import PageLoader from "./components/page-loader";
import SavingsJarIcon from "./components/savings-jar-icon";
import { useCurrency } from "@/lib/currency-context";
import {
  ArrowDownLeft, ArrowUpRight, Bell, ChartNoAxesCombined, ChevronDown,
  CircleHelp, LayoutDashboard, Plus, ReceiptText, Search, Settings2,
  ShieldCheck, Sparkles, Target, Wallet, Menu, X, Trash2, LogOut, Eye, EyeOff, CalendarDays, ChevronRight,
} from "lucide-react";

type SavingsGoal = { id: string; name: string; target_amount: number };
type SavingsEntry = { id: string; goal_id: string; entry_type: "deposit" | "withdrawal"; amount: number; entry_date: string; note: string | null };
type Budget = { id: string; category_id: string; amount: number; budget_month: string };
type DebtTotals = { receivable: number; payable: number };
type NotificationItem = { id: string; title: string; detail: string; date: string; amount?: number; kind: "income" | "expense" | "saving" | "withdrawal" | "budget"; href: string };
type Transaction = {
  id: string;
  title: string;
  amount: number;
  kind: "income" | "expense";
  category: string;
  categoryId: string;
  date: string;
  note: string;
};

const STORAGE_KEY = "finora-transactions-v1";
const monthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
const transactionTitle = (raw: string) => raw.split(/\\\\n|\\r?\\n/).find((line) => !/^\\[\\[FABLE_(NOTE|TIME|TAGS)\\]\\]/.test(line))?.trim() || "Transaction";



export default function Home() {
  const router = useRouter();
  const { formatMoney } = useCurrency();
  const [transactions, setলেনদেন] = useState<Transaction[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [savingsEntries, setSavingsEntries] = useState<SavingsEntry[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [debtTotals, setDebtTotals] = useState<DebtTotals>({ receivable: 0, payable: 0 });
  const [userId, setUserId] = useState("");
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);
  const [readStateLoadedFor, setReadStateLoadedFor] = useState("");
  const [notificationTab, setNotificationTab] = useState<"all" | "unread">("all");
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
    async function loadলেনদেন() {
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || !auth.user) { router.replace("/login"); return; }
      setUserId(auth.user.id);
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
      const firstOfMonth = new Date();
      firstOfMonth.setDate(1);
      const budgetMonth = firstOfMonth.getFullYear() + "-" + String(firstOfMonth.getMonth() + 1).padStart(2, "0") + "-01";
      const [goalResult, entryResult, budgetResult, debtResult, debtPaymentResult] = await Promise.all([
        supabase.from("savings_goals").select("id,name,target_amount").is("deleted_at", null).order("created_at", { ascending: false }),
        supabase.from("savings_entries").select("id,goal_id,entry_type,amount,entry_date,note").order("entry_date", { ascending: false }).order("created_at", { ascending: false }),
        supabase.from("budgets").select("id,category_id,amount,budget_month").eq("budget_month", budgetMonth).is("deleted_at", null),
        supabase.from("fable_debts").select("id,record_type,amount"),
        supabase.from("fable_debt_payments").select("debt_id,amount"),
      ]);
      if (!active) return;
      if (!budgetResult.error) setBudgets((budgetResult.data ?? []).map((item: any) => ({ ...item, amount: Number(item.amount) })));
      if (!debtResult.error && !debtPaymentResult.error) {
        const paidByDebt = new Map<string, number>();
        (debtPaymentResult.data ?? []).forEach((payment: any) => paidByDebt.set(payment.debt_id, (paidByDebt.get(payment.debt_id) ?? 0) + Number(payment.amount)));
        const totals = (debtResult.data ?? []).reduce((sum: DebtTotals, debt: any) => {
          const remaining = Math.max(0, Number(debt.amount) - (paidByDebt.get(debt.id) ?? 0));
          if (debt.record_type === "receivable") sum.receivable += remaining;
          else if (debt.record_type === "payable") sum.payable += remaining;
          return sum;
        }, { receivable: 0, payable: 0 });
        setDebtTotals(totals);
      } else {
        console.warn("FABLE debts summary unavailable:", debtResult.error?.message ?? debtPaymentResult.error?.message);
      }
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
      setলেনদেন((rows ?? []).map((row: any) => ({
        id: row.id,
        title: transactionTitle(row.description || "Transaction"),
        amount: Number(row.amount),
        kind: row.type,
        category: categoryNames.get(row.category_id) ?? "Uncategorized",
        categoryId: row.category_id,
        date: row.transaction_date,
        note: "",
      })));
      setReady(true);
    }
    loadলেনদেন().catch((error) => {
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

  useEffect(() => {
    if (!userId) return;
    try { const saved = window.localStorage.getItem("fable-notifications-read-v1:" + userId); setReadNotificationIds(saved ? JSON.parse(saved) : []); }
    catch { setReadNotificationIds([]); }
    setReadStateLoadedFor(userId);
  }, [userId]);

  useEffect(() => {
    if (!userId || readStateLoadedFor !== userId) return;
    try { window.localStorage.setItem("fable-notifications-read-v1:" + userId, JSON.stringify(readNotificationIds)); }
    catch (error) { console.warn("FABLE notification read state could not be saved:", error); }
  }, [userId, readNotificationIds, readStateLoadedFor]);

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
  const notifications = useMemo<NotificationItem[]>(() => {
    const txItems: NotificationItem[] = transactions.map((item) => ({ id: "tx-" + item.id, title: item.kind === "income" ? "নতুন আয় যোগ হয়েছে" : "নতুন ব্যয় যোগ হয়েছে", detail: item.title + " · " + item.category, date: item.date, amount: item.amount, kind: item.kind, href: "/transactions" }));
    const savingItems: NotificationItem[] = savingsEntries.map((entry) => ({ id: "sv-" + entry.id, title: entry.entry_type === "deposit" ? "Savings-এ টাকা জমা হয়েছে" : "Savings থেকে টাকা তোলা হয়েছে", detail: (savingsGoalNames.get(entry.goal_id) || "Savings goal") + (entry.note ? " · " + entry.note : ""), date: entry.entry_date, amount: entry.amount, kind: entry.entry_type === "deposit" ? "saving" : "withdrawal", href: "/savings" }));
    const month = monthKey(new Date());
    const budgetItems: NotificationItem[] = budgets.flatMap((budget) => {
      const spent = transactions.filter((item) => item.kind === "expense" && item.categoryId === budget.category_id && item.date.slice(0, 7) === month).reduce((sum, item) => sum + item.amount, 0);
      if (spent < budget.amount) return [];
      const category = transactions.find((item) => item.categoryId === budget.category_id)?.category || "বাজেট";
      return [{ id: "budget-" + budget.id, title: spent > budget.amount ? "বাজেট সীমা অতিক্রম হয়েছে" : "বাজেটের সীমায় পৌঁছেছেন", detail: category + " · খরচ " + formatMoney(spent) + " / " + formatMoney(budget.amount), date: new Date().toISOString().slice(0, 10), kind: "budget" as const, href: "/budgets" }];
    });
    return [...txItems, ...savingItems, ...budgetItems].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 40);
  }, [transactions, savingsEntries, savingsGoalNames, budgets, formatMoney]);
  const unreadNotifications = notifications.filter((item) => !readNotificationIds.includes(item.id));
  const visibleNotifications = notificationTab === "unread" ? unreadNotifications : notifications;
  const markNotificationRead = (id: string) => setReadNotificationIds((current) => current.includes(id) ? current : [...current, id]);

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

  const recentলেনদেন = useMemo(
    () => [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5),
    [transactions],
  );
  const maxFlow = Math.max(1, ...monthlyFlow.flatMap((item) => [item.income, item.expense]));
  const now = new Date();
  const currentMonth = monthKey(now);
  const previousMonth = monthKey(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  const monthlyব্যয়Summary = useMemo(() => {
    const currentব্যয়s = transactions.filter((item) => item.kind === "expense" && item.date.slice(0, 7) === currentMonth);
    const previousব্যয়s = transactions.filter((item) => item.kind === "expense" && item.date.slice(0, 7) === previousMonth);
    const total = currentব্যয়s.reduce((sum, item) => sum + item.amount, 0);
    const previousTotal = previousব্যয়s.reduce((sum, item) => sum + item.amount, 0);
    const byবিভাগ = new Map<string, number>();
    currentব্যয়s.forEach((item) => byবিভাগ.set(item.category, (byবিভাগ.get(item.category) ?? 0) + item.amount));
    return {
      total,
      previousTotal,
      change: previousTotal > 0 ? ((total - previousTotal) / previousTotal) * 100 : null,
      categories: [...byবিভাগ.entries()].map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount),
      recent: [...currentব্যয়s].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3),
    };
  }, [transactions, currentMonth, previousMonth]);
  const maxব্যয়বিভাগ = Math.max(1, ...monthlyব্যয়Summary.categories.map((item) => item.amount));
  const todayLabel = now.toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  const stats = [
    { label: "Total Income", value: formatMoney(totals.income), icon: ArrowDownLeft, tone: "blue" },
    { label: "Total Expense", value: formatMoney(totals.expense), icon: ArrowUpRight, tone: "orange" },
    { label: "Total savings", value: formatMoney(savingsSummary.totalSavings), icon: SavingsJarIcon, tone: "mint" },
  ];

  const localতারিখKey = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };
  const todayKey = localতারিখKey(new Date());
  const todayActivity = useMemo(() => {
    const tx = transactions.filter((item) => item.date === todayKey).map((item) => ({
      id: `tx-${item.id}`, title: item.title, subtitle: item.category,
      amount: item.amount, date: item.date, type: item.kind === "income" ? "income" as const : "expense" as const,
      kindLabel: item.kind === "income" ? "আয়" : "ব্যয়",
    }));
    const savings = savingsEntries.filter((entry) => entry.entry_date === todayKey).map((entry) => ({
      id: `sv-${entry.id}`, title: savingsGoalNames.get(entry.goal_id) || "Savings goal",
      subtitle: entry.note || "Savings activity", amount: entry.amount, date: entry.entry_date,
      type: entry.entry_type === "deposit" ? "saving" as const : "withdrawal" as const,
      kindLabel: entry.entry_type === "deposit" ? "Savings" : "Withdrawn",
    }));
    return [...tx, ...savings].sort((a, b) => b.id.localeCompare(a.id));
  }, [transactions, savingsEntries, savingsGoalNames, todayKey]);
  const miniStatement = useMemo(() => {
    const tx = transactions.map((item) => ({
      id: `tx-${item.id}`, title: item.title, subtitle: item.category, amount: item.amount,
      date: item.date, type: item.kind === "income" ? "income" as const : "expense" as const,
      kindLabel: item.kind === "income" ? "আয়" : "ব্যয়",
    }));
    const savings = savingsEntries.map((entry) => ({
      id: `sv-${entry.id}`, title: savingsGoalNames.get(entry.goal_id) || "Savings goal",
      subtitle: entry.note || "Savings activity", amount: entry.amount, date: entry.entry_date,
      type: entry.entry_type === "deposit" ? "saving" as const : "withdrawal" as const,
      kindLabel: entry.entry_type === "deposit" ? "Savings" : "Withdrawn",
    }));
    return [...tx, ...savings].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 5);
  }, [transactions, savingsEntries, savingsGoalNames]);
  const filteredStatement = miniStatement.filter((item) =>
    (item.title + " " + item.subtitle + " " + item.kindLabel).toLowerCase().includes(searchQuery.toLowerCase())
  );
  const todayআয় = todayActivity.filter((item) => item.type === "income").reduce((sum, item) => sum + item.amount, 0);
  const todayব্যয় = todayActivity.filter((item) => item.type === "expense").reduce((sum, item) => sum + item.amount, 0);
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
              <p className="fable-muted text-[11px] font-medium">আবার স্বাগতম</p>
              <h1 className="fable-primary max-w-[190px] truncate text-[16px] font-bold tracking-tight sm:text-lg">{accountUsername}</h1>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={() => { setSearchOpen((value) => !value); setSearchQuery(""); }} aria-label="Search activity" className="fable-icon-button grid h-10 w-10 place-items-center rounded-full"><Search size={19}/></button>
            <button type="button" onClick={() => setNotificationsOpen((value) => !value)} aria-label="Notifications" aria-expanded={notificationsOpen} className="fable-icon-button relative grid h-10 w-10 place-items-center rounded-full">
              <Bell size={19}/>{unreadNotifications.length > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white ring-2 ring-[var(--fable-home-surface)]">{unreadNotifications.length > 9 ? "9+" : unreadNotifications.length}</span>}
            </button>
          </div>
        </header>

        {searchOpen && <div className="fable-panel mb-4 flex items-center gap-3 rounded-2xl px-4 py-3">
          <Search size={17} className="fable-muted shrink-0"/>
          <input autoFocus value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search transactions and savings…" className="fable-search-input min-w-0 flex-1 bg-transparent text-sm outline-none"/>
          <button onClick={() => { setSearchOpen(false); setSearchQuery(""); }} aria-label="Close search" className="fable-muted"><X size={17}/></button>
        </div>}

        {notificationsOpen && <div className="fable-notification-backdrop fixed inset-0 z-[120] flex justify-end bg-slate-950/45 backdrop-blur-[3px]" onClick={() => setNotificationsOpen(false)} role="presentation">
          <section className="fable-notification-panel flex h-full w-full max-w-[460px] flex-col border-l border-[var(--fable-line)] bg-[var(--fable-home-surface)] shadow-2xl" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label="Notifications">
            <header className="flex items-center justify-between border-b border-[var(--fable-line)] px-5 py-5">
              <div><h2 className="fable-primary text-lg font-bold">Notifications</h2><p className="fable-muted mt-1 text-xs">আপনার সব আর্থিক আপডেট এক জায়গায়</p></div>
              <button type="button" onClick={() => setNotificationsOpen(false)} aria-label="Close notifications" className="fable-icon-button grid h-9 w-9 place-items-center rounded-full"><X size={18}/></button>
            </header>
            <div className="flex items-center justify-between gap-3 border-b border-[var(--fable-line)] px-5 py-3">
              <div className="flex rounded-xl bg-black/5 p-1 dark:bg-white/5"><button type="button" onClick={() => setNotificationTab("all")} className={"rounded-lg px-3 py-1.5 text-xs font-semibold " + (notificationTab === "all" ? "bg-emerald-500 text-white shadow-sm" : "fable-muted")}>সব ({notifications.length})</button><button type="button" onClick={() => setNotificationTab("unread")} className={"rounded-lg px-3 py-1.5 text-xs font-semibold " + (notificationTab === "unread" ? "bg-emerald-500 text-white shadow-sm" : "fable-muted")}>অপঠিত ({unreadNotifications.length})</button></div>
              <button type="button" disabled={!unreadNotifications.length} onClick={() => setReadNotificationIds(notifications.map((item) => item.id))} className="text-[11px] font-bold text-emerald-600 disabled:cursor-not-allowed disabled:opacity-40 dark:text-emerald-300">সব Read করুন</button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
              {visibleNotifications.length ? <div className="space-y-2">{visibleNotifications.map((item) => <article key={item.id} className={"rounded-2xl border p-3 transition-colors " + (readNotificationIds.includes(item.id) ? "border-[var(--fable-line)] opacity-70" : "border-emerald-500/25 bg-emerald-500/[0.045]")}>
                <div className="flex items-start gap-3"><span className={"mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl " + (item.kind === "income" || item.kind === "saving" ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" : item.kind === "expense" || item.kind === "withdrawal" ? "bg-rose-500/10 text-rose-600 dark:text-rose-300" : "bg-amber-500/10 text-amber-600 dark:text-amber-300")}>{item.kind === "income" ? <ArrowDownLeft size={17}/> : item.kind === "expense" ? <ArrowUpRight size={17}/> : item.kind === "budget" ? <ShieldCheck size={17}/> : <SavingsJarIcon size={17}/>}</span>
                  <div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><h3 className="fable-primary text-[13px] font-bold">{item.title}</h3>{!readNotificationIds.includes(item.id) && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-500"/>}</div><p className="fable-muted mt-1 text-xs leading-relaxed">{item.detail}</p><div className="mt-2 flex flex-wrap items-center justify-between gap-2"><span className="fable-muted text-[10px]">{new Date(item.date + "T00:00:00").toLocaleDateString("bn-BD", { day: "numeric", month: "short", year: "numeric" })}{item.amount !== undefined ? " · " + formatMoney(item.amount) : ""}</span><div className="flex items-center gap-3"><Link href={item.href} onClick={() => { markNotificationRead(item.id); setNotificationsOpen(false); }} className="text-[10px] font-bold text-emerald-600 dark:text-emerald-300">দেখুন</Link>{!readNotificationIds.includes(item.id) && <button type="button" onClick={() => markNotificationRead(item.id)} className="text-[10px] font-semibold fable-muted">Read করুন</button>}</div></div></div></div>
              </article>)}</div> : <div className="flex h-full min-h-[220px] flex-col items-center justify-center px-6 text-center"><span className="mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"><Bell size={23}/></span><h3 className="fable-primary text-sm font-bold">{notificationTab === "unread" ? "সব নোটিফিকেশন Read করা হয়েছে" : "এখনো কোনো নোটিফিকেশন নেই"}</h3><p className="fable-muted mt-1 max-w-[260px] text-xs">নতুন আয়-ব্যয়, Savings activity এবং Budget alert এখানে দেখা যাবে।</p></div>}
              <div className="mt-4 rounded-xl border border-dashed border-[var(--fable-line)] px-3 py-3"><p className="fable-muted text-center text-[10px]">FABLE-এর নতুন ফিচার ও গুরুত্বপূর্ণ ঘোষণা এখানে দেখানো হবে।</p></div>
            </div>
          </section>
        </div>}

        <div className="mb-4 flex items-center justify-between">
          <div><p className="fable-muted text-xs">{todayLabel}</p><h2 className="fable-primary fable-page-title mt-1 tracking-tight">Dashboard</h2></div>
          <Link href="/transactions?quickAdd=1" className="fable-quick-add inline-flex h-10 items-center gap-2 rounded-xl px-3 text-xs font-bold"><Plus size={16}/> নতুন যোগ করুন</Link>
        </div>

        <section className="fable-balance-card relative mb-5 overflow-hidden rounded-[26px] p-5 sm:p-6">
          <div className="fable-card-orb fable-card-orb-one"/><div className="fable-card-orb fable-card-orb-two"/>
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-xl bg-white/15"><Wallet size={17}/></span><span className="text-xs font-semibold tracking-wide opacity-90">মোট ব্যালেন্স</span></div>
              <button type="button" onClick={() => setBalanceVisible((value) => !value)} aria-label={balanceVisible ? "Hide balance" : "Show balance"} className="grid h-9 w-9 place-items-center rounded-full border border-white/20 bg-white/10">{balanceVisible ? <Eye size={17}/> : <EyeOff size={17}/>}</button>
            </div>
            <p className="mt-5 text-[11px] font-medium opacity-75">বর্তমান ব্যালেন্স</p>
            <strong className="fable-balance-hero mt-1 block">{ready ? (balanceVisible ? formatMoney(totals.balance) : "••••••••") : "—"}</strong>
            
            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-white/20 pt-4">
              <div className="min-w-0"><div className="flex items-center gap-1.5 text-[10px] opacity-75"><ArrowDownLeft size={13}/> আয়</div><p className="mt-1 truncate text-[13px] font-bold">{ready ? (balanceVisible ? formatMoney(totals.income) : "••••••") : "—"}</p></div>
              <div className="min-w-0 border-l border-white/15 pl-3"><div className="flex items-center gap-1.5 text-[10px] opacity-75"><ArrowUpRight size={13}/> ব্যয়</div><p className="mt-1 truncate text-[13px] font-bold">{ready ? (balanceVisible ? formatMoney(totals.expense) : "••••••") : "—"}</p></div>
              <div className="min-w-0 border-l border-white/15 pl-3"><div className="flex items-center gap-1.5 text-[10px] opacity-75"><SavingsJarIcon size={13}/> Savings</div><p className="mt-1 truncate text-[13px] font-bold">{savingsReady ? (balanceVisible ? formatMoney(savingsSummary.totalSavings) : "••••••") : "—"}</p></div>
            </div>
          </div>
        </section>

        <section className="fable-panel mb-5 rounded-[22px] p-4">
          <div className="mb-3 flex items-center justify-between gap-3"><div><h2 className="fable-primary fable-card-title">Recent Transactions</h2><p className="fable-muted mt-0.5 text-[11px]">আপনার সর্বশেষ ৫টি রেকর্ড</p></div><Link href="/transactions" className="fable-link shrink-0 text-[11px] font-bold">View all <ChevronRight className="inline" size={14}/></Link></div>
          {filteredStatement.length ? <div className="divide-y fable-divide">{filteredStatement.map((item) => <div key={item.id} className="flex items-center gap-3 py-3">
            <span className={"grid h-9 w-9 shrink-0 place-items-center rounded-xl " + (item.type === "income" || item.type === "saving" ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" : "bg-rose-500/10 text-rose-600 dark:text-rose-300")}>{item.type === "saving" || item.type === "withdrawal" ? <SavingsJarIcon size={16}/> : item.type === "income" ? <ArrowDownLeft size={16}/> : <ArrowUpRight size={16}/>}</span>
            <div className="min-w-0 flex-1"><p className="fable-primary truncate text-[12px] font-semibold">{item.title}</p><p className="fable-muted mt-0.5 text-[10px]">{item.subtitle} · {item.kindLabel} · {new Date(item.date + "T00:00:00").toLocaleDateString("en", { day: "numeric", month: "short" })}</p></div>
            <strong className={"shrink-0 text-[12px] font-bold " + (item.type === "income" || item.type === "saving" ? "text-emerald-600 dark:text-emerald-300" : "fable-primary")}>{item.type === "income" || item.type === "saving" ? "+" : "−"}{formatMoney(item.amount)}</strong>
          </div>)}</div> : <p className="fable-muted py-7 text-center text-xs">{searchQuery ? "No matching records found." : "No statement records yet."}</p>}
        </section>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="fable-panel rounded-[22px] p-4">
            <div className="mb-3 flex items-center justify-between"><div><h2 className="fable-primary text-sm font-bold">মাসিক ব্যয়</h2><p className="fable-muted mt-0.5 text-[10px]">{now.toLocaleDateString("en", { month: "long" })} overview</p></div><ChartNoAxesCombined className="fable-link" size={19}/></div>
            <p className="fable-primary text-2xl font-bold">{ready ? formatMoney(monthlyব্যয়Summary.total) : "—"}</p>
            <p className="fable-muted mt-1 text-[10px]">Total Expense this month</p>
            {monthlyব্যয়Summary.categories.slice(0, 3).map((item) => <div key={item.name} className="mt-3"><div className="mb-1 flex justify-between gap-2 text-[10px]"><span className="fable-muted truncate">{item.name}</span><span className="fable-primary">{formatMoney(item.amount)}</span></div><div className="fable-progress-track h-1.5 overflow-hidden rounded-full"><div className="h-full rounded-full bg-[#22c99a]" style={{width: (item.amount / maxব্যয়বিভাগ * 100) + "%"}}/></div></div>)}
            <Link href="/budgets" className="fable-link mt-4 inline-flex text-[11px] font-bold">Budget planner <ChevronRight size={14}/></Link>
          </div>
          <div className="fable-panel rounded-[22px] p-4">
            <div className="mb-3 flex items-center justify-between"><div><h2 className="fable-primary text-sm font-bold">Savings Goals</h2><p className="fable-muted mt-0.5 text-[10px]">এক নজরে আপনার অগ্রগতি</p></div><SavingsJarIcon className="fable-link" size={19}/></div>
            <p className="fable-primary text-2xl font-bold">{savingsReady ? formatMoney(savingsSummary.totalSavings) : "—"}</p><p className="fable-muted mt-1 text-[10px]">মোট Savings so far</p>
            {savingsSummary.goals.slice(0, 2).map((goal) => <div key={goal.id} className="mt-3"><div className="mb-1 flex justify-between gap-2 text-[10px]"><span className="fable-primary truncate">{goal.name}</span><span className="fable-muted">{Math.round(goal.percent)}%</span></div><div className="fable-progress-track h-1.5 overflow-hidden rounded-full"><div className="h-full rounded-full bg-[#22c99a]" style={{width: goal.percent + "%"}}/></div></div>)}
            <Link href="/savings" className="fable-link mt-4 inline-flex text-[11px] font-bold">Savings details <ChevronRight size={14}/></Link>
          </div>
          <div className="fable-panel rounded-[22px] p-4">
            <div className="mb-3 flex items-center justify-between"><div><h2 className="fable-primary text-sm font-bold">ঋণ ও পাওনা</h2><p className="fable-muted mt-0.5 text-[10px]">আদায় ও পরিশোধের সংক্ষিপ্ত হিসাব</p></div><Wallet className="fable-link" size={19}/></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-emerald-500/[0.08] p-3"><p className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">মোট পাওনা</p><p className="fable-primary mt-1 text-sm font-extrabold">{ready ? formatMoney(debtTotals.receivable) : "—"}</p></div>
              <div className="rounded-xl bg-orange-500/[0.08] p-3"><p className="text-[10px] font-semibold text-orange-700 dark:text-orange-300">মোট ঋণ</p><p className="fable-primary mt-1 text-sm font-extrabold">{ready ? formatMoney(debtTotals.payable) : "—"}</p></div>
            </div>
            <Link href="/debts" className="fable-link mt-4 inline-flex text-[11px] font-bold">ঋণ ও পাওনার বিস্তারিত <ChevronRight size={14}/></Link>
          </div>
        </div>
        <footer className="fable-muted py-7 text-center text-[10px]">FABLE · Smart money, clearer decisions</footer>
      </section>
    </main>
  );
}
