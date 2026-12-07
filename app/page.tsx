import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  ChartNoAxesCombined,
  ChevronDown,
  CircleHelp,
  CreditCard,
  LayoutDashboard,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Target,
  Wallet,
} from "lucide-react";

const stats = [
  { label: "Total balance", value: "৳ 84,250", change: "+12.8%", icon: Wallet, tone: "mint" },
  { label: "Total income", value: "৳ 52,000", change: "+8.2%", icon: ArrowDownLeft, tone: "blue" },
  { label: "Total expenses", value: "৳ 18,750", change: "-4.6%", icon: ArrowUpRight, tone: "orange" },
  { label: "Savings", value: "৳ 33,250", change: "+16.4%", icon: Target, tone: "purple" },
];

const transactions = [
  { name: "Monthly salary", category: "Income · Work", date: "Today, 9:20 AM", amount: "+ ৳ 42,000", positive: true, mark: "S" },
  { name: "Grocery shopping", category: "Food · Shopping", date: "Yesterday, 6:45 PM", amount: "− ৳ 2,450", positive: false, mark: "G" },
  { name: "Internet bill", category: "Bills · Utilities", date: "Dec 04, 2026", amount: "− ৳ 1,200", positive: false, mark: "I" },
  { name: "Freelance project", category: "Income · Side work", date: "Dec 03, 2026", amount: "+ ৳ 8,000", positive: true, mark: "F" },
];

const navItems = [
  { label: "Overview", icon: LayoutDashboard, active: true },
  { label: "Transactions", icon: CreditCard },
  { label: "Budgets", icon: Wallet },
  { label: "Analytics", icon: ChartNoAxesCombined },
  { label: "Savings goals", icon: Target },
];

export default function Home() {
  return (
    <main className="min-h-screen lg:flex">
      <aside className="hidden w-[250px] shrink-0 border-r border-white/[0.07] bg-[#0b1222]/90 px-5 py-7 lg:flex lg:flex-col">
        <div className="mb-12 flex items-center gap-3 px-2">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#52e0b5] text-[#07151a]"><Wallet size={21} /></div>
          <div><div className="text-xl font-bold tracking-[0.18em]">FINORA</div><div className="text-[10px] tracking-[0.2em] text-slate-500">SMART MONEY</div></div>
        </div>
        <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">Workspace</p>
        <nav className="space-y-1">
          {navItems.map(({ label, icon: Icon, active }) => (
            <Link key={label} href={label === "Transactions" ? "/transactions" : "/"} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm ${active ? "bg-[#52e0b5]/10 font-semibold text-[#72edc5]" : "text-slate-400 hover:bg-white/[0.04]"}`}>
              <Icon size={18} />{label}
            </Link>
          ))}
        </nav>
        <div className="mt-9 rounded-2xl border border-[#52e0b5]/15 bg-[#52e0b5]/[0.06] p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#72edc5]"><Sparkles size={16} /> FINORA AI</div>
          <p className="text-xs leading-5 text-slate-400">Your money overview, made easier to understand.</p>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full w-2/3 rounded-full bg-[#52e0b5]" /></div>
          <p className="mt-2 text-[10px] text-slate-500">AI insights — coming soon</p>
        </div>
        <div className="mt-auto space-y-1 pt-8">
          <div className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400"><Settings2 size={18} /> Settings</div>
          <div className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400"><CircleHelp size={18} /> Help & support</div>
          <div className="mt-5 flex items-center gap-3 border-t border-white/[0.07] px-2 pt-5">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-indigo-400/20 text-sm font-bold text-indigo-200">K</div>
            <div><div className="text-sm font-medium">Your account</div><div className="text-xs text-slate-500">Personal workspace</div></div>
          </div>
        </div>
      </aside>

      <section className="min-w-0 flex-1 px-4 py-5 sm:px-7 lg:px-10 lg:py-8">
        <header className="mb-9 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 lg:hidden">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#52e0b5] text-[#07151a]"><Wallet size={19} /></div>
            <span className="font-bold tracking-[0.16em]">FINORA</span>
          </div>
          <div className="hidden sm:block"><p className="text-sm text-slate-400">Monday, December 7, 2026</p><h1 className="mt-1 text-2xl font-semibold tracking-tight">Financial overview</h1></div>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <button aria-label="Search" className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 text-slate-300"><Search size={18} /></button>
            <button aria-label="Notifications" className="relative grid h-10 w-10 place-items-center rounded-xl border border-white/10 text-slate-300"><Bell size={18} /><span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#52e0b5]" /></button>
            <button className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-300"><span className="hidden sm:inline">This month</span><ChevronDown size={15} /></button>
          </div>
        </header>

        <div className="mb-7 sm:hidden"><p className="text-xs text-slate-400">Monday, December 7, 2026</p><h1 className="mt-1 text-2xl font-semibold">Financial overview</h1></div>

        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-sm text-slate-400">Here&apos;s what&apos;s happening with your money.</p><p className="mt-1 text-xs text-slate-600">Sample figures · Not connected to a real account</p></div>
          <Link href="/transactions" className="flex items-center gap-2 rounded-xl bg-[#52e0b5] px-4 py-2.5 text-sm font-bold text-[#07151a] shadow-lg shadow-[#52e0b5]/10"><Plus size={17} /> Add transaction</Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
          {stats.map(({ label, value, change, icon: Icon, tone }) => (
            <div key={label} className="finora-card rounded-2xl p-5">
              <div className="flex items-center justify-between"><span className="text-sm text-slate-400">{label}</span><span className={`grid h-9 w-9 place-items-center rounded-xl ${tone === "mint" ? "bg-[#52e0b5]/10 text-[#52e0b5]" : tone === "blue" ? "bg-blue-400/10 text-blue-300" : tone === "orange" ? "bg-orange-400/10 text-orange-300" : "bg-purple-400/10 text-purple-300"}`}><Icon size={18} /></span></div>
              <div className="mt-4 flex items-end justify-between gap-2"><strong className="text-2xl font-semibold tracking-tight">{value}</strong><span className="mb-1 text-xs font-medium text-[#52e0b5]">{change}</span></div>
              <p className="mt-2 text-[11px] text-slate-500">Compared with last month</p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
          <div className="finora-card rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between"><div><h2 className="font-semibold">Cash flow</h2><p className="mt-1 text-xs text-slate-500">Income vs expenses</p></div><span className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-400">Last 7 months <ChevronDown className="ml-1 inline" size={13} /></span></div>
            <div className="mt-7 flex h-48 items-end justify-between gap-2 sm:gap-4">
              {[["Jun", 45, 25], ["Jul", 62, 34], ["Aug", 54, 29], ["Sep", 78, 38], ["Oct", 65, 31], ["Nov", 88, 43], ["Dec", 72, 35]].map(([month, income, expense]) => (
                <div key={month} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><div className="flex h-[85%] w-full items-end justify-center gap-1"><div style={{ height: `${income}%` }} className="w-2/5 rounded-t-md bg-[#52e0b5]" /><div style={{ height: `${expense}%` }} className="w-2/5 rounded-t-md bg-[#6c8cff]" /></div><span className="text-[10px] text-slate-500">{month}</span></div>
              ))}
            </div>
            <div className="mt-5 flex gap-5 border-t border-white/[0.07] pt-4 text-xs text-slate-400"><span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-[#52e0b5]" />Income</span><span><i className="mr-2 inline-block h-2 w-2 rounded-full bg-[#6c8cff]" />Expenses</span></div>
          </div>

          <div className="finora-card rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between"><div><h2 className="font-semibold">Monthly budget</h2><p className="mt-1 text-xs text-slate-500">Your spending limit</p></div><span className="text-xs text-slate-500">December</span></div>
            <div className="mx-auto my-7 grid h-40 w-40 place-items-center rounded-full" style={{ background: "conic-gradient(#52e0b5 0deg 228deg, #26334d 228deg 360deg)" }}><div className="grid h-[118px] w-[118px] place-items-center rounded-full bg-[#111a2e] text-center"><div><strong className="text-2xl">৳18.7k</strong><p className="text-[10px] text-slate-500">of ৳30,000</p></div></div></div>
            <div className="flex justify-between text-xs"><span className="text-slate-400">62.5% used</span><span className="font-medium text-[#52e0b5]">৳11,250 left</span></div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full w-[62.5%] rounded-full bg-[#52e0b5]" /></div>
          </div>
        </div>

        <div className="mt-6 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
          <div className="finora-card rounded-2xl p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between"><div><h2 className="font-semibold">Recent transactions</h2><p className="mt-1 text-xs text-slate-500">Your latest money activity</p></div><button className="text-xs font-semibold text-[#72edc5]">View all</button></div>
            <div className="space-y-1">
              {transactions.map((item) => <div key={item.name} className="flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-white/[0.03]"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-sm font-semibold text-slate-300">{item.mark}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{item.name}</p><p className="mt-1 text-xs text-slate-500">{item.category} · {item.date}</p></div><strong className={`whitespace-nowrap text-sm ${item.positive ? "text-[#52e0b5]" : "text-slate-200"}`}>{item.amount}</strong></div>)}
            </div>
          </div>
          <div className="finora-card rounded-2xl p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between"><div><h2 className="font-semibold">Savings goal</h2><p className="mt-1 text-xs text-slate-500">Emergency fund</p></div><Target className="text-[#52e0b5]" size={19} /></div>
            <div className="text-3xl font-semibold">৳25,000 <span className="text-sm font-normal text-slate-500">/ ৳40,000</span></div>
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full w-[62.5%] rounded-full bg-gradient-to-r from-[#52e0b5] to-[#6c8cff]" /></div>
            <p className="mt-3 text-xs text-slate-400">62.5% of your goal reached</p>
            <div className="mt-6 rounded-xl border border-[#52e0b5]/15 bg-[#52e0b5]/[0.05] p-4"><div className="flex items-center gap-2 text-sm font-semibold text-[#72edc5]"><ShieldCheck size={16} /> Small steps add up</div><p className="mt-2 text-xs leading-5 text-slate-400">A little consistency can help you move toward your savings target.</p></div>
          </div>
        </div>
        <footer className="py-8 text-center text-[11px] text-slate-600">FINORA · Smart money, clearer decisions · Demo dashboard</footer>
      </section>
    </main>
  );
}
