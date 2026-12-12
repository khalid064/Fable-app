"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { useThemePreference } from "@/lib/theme-context";
import {
  LayoutDashboard, ReceiptText, ChartNoAxesCombined, PiggyBank, Trash2,
  Settings2, Sun, Moon, Monitor, Menu, X, Bell, ChevronDown, LogOut, Wallet,
} from "lucide-react";

const items = [
  { label: "Overview", href: "/", demo: "/demo", icon: LayoutDashboard },
  { label: "Transactions", href: "/transactions", demo: "/demo/transactions", icon: ReceiptText },
  { label: "Budgets", href: "/budgets", demo: "/demo/budgets", icon: ChartNoAxesCombined },
  { label: "Savings", href: "/savings", demo: "/demo/savings", icon: PiggyBank },
  { label: "Trash", href: "/trash", demo: "/demo/trash", icon: Trash2 },
  { label: "Settings", href: "/settings", demo: null, icon: Settings2 },
];

export default function AppNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const isDemo = pathname.startsWith("/demo");
  const { theme, setTheme } = useThemePreference();
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [desktopExpanded, setDesktopExpanded] = useState(false);
  const [username, setUsername] = useState(isDemo ? "Demo User" : "Your account");
  const [avatar, setAvatar] = useState("");
  useEffect(() => {
    if (isDemo) return;
    getSupabase().auth.getUser().then(({ data }) => {
      const user = data.user;
      if (!user) return;
      setUsername(String(user.user_metadata?.username || user.user_metadata?.full_name || user.email?.split("@")[0] || "FABLE User"));
      setAvatar(String(user.user_metadata?.avatar_url || ""));
    });
  }, [isDemo]);
  const activeHref = (item: typeof items[number]) => isDemo ? item.demo : item.href;
  const active = (item: typeof items[number]) => {
    const href = activeHref(item);
    return href ? (href === (isDemo ? "/demo" : "/") ? pathname === href : pathname === href || pathname.startsWith(href + "/")) : false;
  };
  const close = () => setOpen(false);
  const signOut = async () => {
    if (isDemo) { router.push("/login"); return; }
    await getSupabase().auth.signOut();
    router.replace("/login");
  };
  return <>
    <aside className={`!fixed !left-5 !top-1/2 !z-40 !h-[min(78vh,680px)] !min-h-0 ${desktopExpanded ? "!w-[220px]" : "!w-[68px]"} !-translate-y-1/2 !rounded-[26px] !border-0 !bg-[#0866e8] !py-5 !shadow-xl !shadow-blue-900/25 hidden flex-col items-center transition-[width] duration-300 lg:flex`}>
      <div className={`mb-6 flex w-full items-center ${desktopExpanded ? "justify-between px-3" : "justify-center"}`}><Link href={isDemo ? "/demo" : "/"} aria-label="FABLE home" className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/15 text-white"><Wallet size={22}/></Link>{desktopExpanded && <span className="mr-2 text-sm font-bold tracking-[.16em] text-white">FABLE</span>}</div><button onClick={() => setDesktopExpanded(!desktopExpanded)} aria-label={desktopExpanded ? "Collapse sidebar" : "Expand sidebar"} className="absolute -right-3 top-[62px] grid h-7 w-7 place-items-center rounded-full border border-blue-100 bg-white text-[#0866e8] shadow-md">{desktopExpanded ? <X size={14}/> : <Menu size={14}/>}</button>
      <nav className="flex w-full flex-1 flex-col items-center gap-2">
        {items.filter(item => activeHref(item)).map(item => {
          const Icon = item.icon;
          return <Link key={item.label} href={activeHref(item)!} title={item.label} aria-label={item.label} className={`group relative flex h-11 ${desktopExpanded ? "w-[190px] justify-start gap-3 px-3" : "w-11 justify-center"} items-center rounded-xl transition-all ${active(item) ? "bg-white text-[#0866e8] shadow-md" : "text-white/85 hover:bg-white/15 hover:text-white"}`}><Icon size={19}/>{desktopExpanded && <span className="text-sm font-medium">{item.label}</span>}<span className={`pointer-events-none absolute left-[62px] z-50 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white shadow-lg transition ${desktopExpanded ? "hidden" : "opacity-0 group-hover:opacity-100"}`}>{item.label}</span></Link>;
        })}
      </nav>
      <div className="flex w-full flex-col items-center gap-2">
        <button onClick={signOut} title={isDemo ? "Exit demo" : "Sign out"} className={`flex h-11 ${desktopExpanded ? "w-[190px] justify-start gap-3 px-3" : "w-11 justify-center"} items-center rounded-xl text-white/85 transition hover:bg-white/15 hover:text-white`}><LogOut size={19}/>{desktopExpanded && <span className="text-sm font-medium">{isDemo ? "Exit demo" : "Sign out"}</span>}</button>
        <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} className={`flex h-11 ${desktopExpanded ? "w-[190px] justify-start gap-3 px-3" : "w-11 justify-center"} items-center rounded-xl text-white/85 transition hover:bg-white/15 hover:text-white`}>{theme === "dark" ? <Sun size={19}/> : <Moon size={19}/>} {desktopExpanded && <span className="text-sm font-medium">{theme === "dark" ? "Light mode" : "Dark mode"}</span>}</button>
      </div>
    </aside>
    <div className="fixed right-4 top-4 z-50 hidden items-center gap-2 lg:flex">
      <button aria-label="Notifications" className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white/90 text-slate-500 shadow-sm backdrop-blur dark:border-white/10 dark:bg-[#111b2d]/90 dark:text-slate-300"><Bell size={17}/></button>
      <div className="relative">
        <button onClick={() => setProfileOpen(!profileOpen)} className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white/90 px-2.5 text-sm shadow-sm backdrop-blur dark:border-white/10 dark:bg-[#111b2d]/90"><span className="grid h-7 w-7 place-items-center overflow-hidden rounded-full bg-[#52e0b5]/20 font-semibold text-[#047857]">{avatar ? <img src={avatar} alt="" className="h-full w-full object-cover"/> : username.slice(0,1).toUpperCase()}</span><span className="max-w-[120px] truncate text-slate-700 dark:text-slate-200">{username}</span><ChevronDown size={14} className="text-slate-400"/></button>
        {profileOpen && <div className="absolute right-0 mt-2 w-52 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-white/10 dark:bg-[#111b2d]"><div className="px-3 py-2"><p className="truncate text-sm font-semibold text-slate-800 dark:text-white">{username}</p><p className="text-xs text-slate-500">FABLE Account</p></div><Link href={isDemo ? "/login" : "/settings"} onClick={() => setProfileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5"><Settings2 size={16}/> Account settings</Link><button onClick={signOut} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"><LogOut size={16}/> {isDemo ? "Exit demo" : "Sign out"}</button></div>}
      </div>
    </div>
    <button onClick={() => setOpen(true)} aria-label="Open navigation" className="fixed bottom-4 left-4 z-50 grid h-11 w-11 place-items-center rounded-xl border border-slate-200 bg-white/95 text-slate-700 shadow-lg dark:border-white/10 dark:bg-[#111b2d] dark:text-white lg:hidden"><Menu size={19}/></button>
    {open && <div className="fixed inset-0 z-[70] lg:hidden"><button onClick={close} aria-label="Close navigation" className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"/><aside className="absolute inset-y-0 left-0 flex w-[280px] flex-col border-r border-white/10 bg-white p-5 shadow-2xl dark:bg-[#0b1222]"><div className="mb-7 flex items-center justify-between"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#52e0b5] text-[#07151a]"><Wallet size={20}/></span><span className="font-bold tracking-[.18em] text-slate-900 dark:text-white">FABLE</span></div><button onClick={close} className="grid h-9 w-9 place-items-center rounded-lg text-slate-500"><X size={18}/></button></div><nav className="flex-1 space-y-1">{items.filter(item => activeHref(item)).map(item => {const Icon=item.icon;return <Link key={item.label} href={activeHref(item)!} onClick={close} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm ${active(item) ? "bg-[#52e0b5]/15 font-semibold text-[#047857] dark:text-[#72edc5]" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5"}`}><Icon size={18}/>{item.label}</Link>})}</nav><button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-600 dark:text-slate-300">{theme === "dark" ? <Sun size={18}/> : <Moon size={18}/>} Switch theme</button><div className="mt-3 border-t border-slate-200 pt-4 dark:border-white/10"><p className="px-3 text-sm font-semibold text-slate-800 dark:text-white">{username}</p><button onClick={signOut} className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-red-500"><LogOut size={18}/>{isDemo ? "Exit demo" : "Sign out"}</button></div></aside></div>}
  </>;
}
