"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { getSupabase } from "@/lib/supabase";
import FableLogo from "./fable-logo";
import SavingsJarIcon from "./savings-jar-icon";
import { useThemePreference } from "@/lib/theme-context";
import {
  LayoutDashboard, ChartNoAxesCombined, Trash2,
  Settings2, Sun, Moon, MoreHorizontal, X, LogOut, ChevronDown, Plus, Download,
} from "lucide-react";

const primaryItems = [
  { label: "Home", href: "/", demo: "/demo", icon: LayoutDashboard },
  { label: "Analytics", href: "/analytics", demo: "/demo/analytics", icon: ChartNoAxesCombined },
  { label: "Savings", href: "/savings", demo: "/demo/savings", icon: SavingsJarIcon },
  { label: "Settings", href: "/settings", demo: "/login", icon: Settings2 },
];

export default function AppNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const isDemo = pathname.startsWith("/demo");
  const { theme, setTheme } = useThemePreference();
  const [moreOpen, setMoreOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [username, setUsername] = useState(isDemo ? "Demo User" : "Your Account");
  const [showAppDownload, setShowAppDownload] = useState<boolean | null>(null);

  useEffect(() => {
    setShowAppDownload(!Capacitor.isNativePlatform());
  }, []);

  useEffect(() => {
    if (isDemo) return;
    getSupabase().auth.getUser().then(({ data }) => {
      const user = data.user;
      if (!user) return;
      setUsername(String(user.user_metadata?.username || user.user_metadata?.full_name || user.email?.split("@")[0] || "FABLE ব্যবহারকারী"));
    });
  }, [isDemo]);

  useEffect(() => {
    if (!moreOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMoreOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [moreOpen]);

  const hrefFor = (item: typeof primaryItems[number]) => isDemo ? item.demo : item.href;
  const isActive = (href: string) => href === (isDemo ? "/demo" : "/")
    ? pathname === href
    : pathname === href || pathname.startsWith(href + "/");

  const signOut = async () => {
    setMoreOpen(false);
    if (isDemo) { router.push("/login"); return; }
    await getSupabase().auth.signOut();
    router.replace("/login");
  };

  return <>
    <aside className="fable-desktop-rail fixed inset-y-0 left-0 z-40 hidden w-[76px] flex-col items-center border-r border-slate-200/70 bg-white/90 py-5 shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-[#0b1222]/95 lg:flex">
      <Link href={isDemo ? "/demo" : "/"} aria-label="FABLE home" className="mb-8 grid h-11 w-11 place-items-center rounded-2xl bg-[#52e0b5] text-[#07151a] shadow-lg shadow-[#52e0b5]/20"><FableLogo size={28}/></Link>
      <nav className="flex w-full flex-1 flex-col items-center gap-2">
        {primaryItems.map(item => {
          const href = hrefFor(item)!;
          const Icon = item.icon;
          return <Link key={item.label} href={href} title={item.label} aria-label={item.label} className={`group relative grid h-11 w-11 place-items-center rounded-xl transition-all ${isActive(href) ? "bg-[#52e0b5] text-[#07151a] shadow-md shadow-[#52e0b5]/20" : "text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"}`}><Icon size={19}/><span className="pointer-events-none absolute left-[62px] z-50 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition group-hover:opacity-100">{item.label}</span></Link>;
        })}
      </nav>
      <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} title="Change theme" className="grid h-11 w-11 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/10">{theme === "dark" ? <Sun size={19}/> : <Moon size={19}/>}</button>
    </aside>

    <div className="fixed right-5 top-4 z-50 hidden items-center gap-2 lg:flex">
      <div className="relative">
        <button type="button" onClick={() => setProfileOpen(value => !value)} aria-expanded={profileOpen} className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white/90 px-2.5 text-sm shadow-sm backdrop-blur dark:border-white/10 dark:bg-[#111b2d]/90">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-[#52e0b5]/20 font-semibold text-[#047857]">{username.slice(0,1).toUpperCase()}</span>
          <span className="max-w-[130px] truncate text-slate-700 dark:text-slate-200">{username}</span><ChevronDown size={14} className="text-slate-400"/>
        </button>
        {profileOpen && <div className="absolute right-0 mt-2 w-52 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-white/10 dark:bg-[#111b2d]">
          <p className="truncate px-3 py-2 text-sm font-semibold text-slate-800 dark:text-white">{username}</p>
          {showAppDownload && <a href="https://github.com/khalid064/Fable-app/releases/download/latest-apk/app-debug.apk" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-500/10"><Download size={16}/> Download App</a>}
          <Link href={isDemo ? "/login" : "/settings"} onClick={() => setProfileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5"><Settings2 size={16}/> Settings</Link>
          <Link href={isDemo ? "/login" : "/trash"} onClick={() => setProfileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5"><Trash2 size={16}/> ট্র্যাশ ও পুনরুদ্ধার</Link>
          <button onClick={signOut} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"><LogOut size={16}/>{isDemo ? "ডেমো থেকে বের হন" : "সাইন আউট"}</button>
        </div>}
      </div>
    </div>

    <nav aria-label="Main navigation" className="fable-mobile-nav lg:hidden">
      {primaryItems.slice(0, 2).map(item => {
        const href = hrefFor(item)!;
        const Icon = item.icon;
        const active = isActive(href);
        return <Link key={item.label} href={href} aria-current={active ? "page" : undefined} className={`fable-mobile-nav-item ${active ? "is-active" : ""}`}>
          <span className="fable-mobile-nav-icon"><Icon size={20} strokeWidth={active ? 2.4 : 1.9}/></span>
          <span className="fable-nav-label">{item.label}</span>
        </Link>;
      })}
      <Link href={isDemo ? "/demo/transactions" : "/transactions?quickAdd=1"} className="fable-mobile-nav-item fable-quick-add" aria-label="Quick add transaction">
        <span className="fable-quick-add-icon"><Plus size={22}/></span>
      </Link>
      {primaryItems.slice(2).map(item => {
        const href = hrefFor(item)!;
        const Icon = item.icon;
        const active = isActive(href);
        return <Link key={item.label} href={href} aria-current={active ? "page" : undefined} className={`fable-mobile-nav-item ${active ? "is-active" : ""}`}>
          <span className="fable-mobile-nav-icon"><Icon size={20} strokeWidth={active ? 2.4 : 1.9}/></span>
          <span className="fable-nav-label">{item.label}</span>
        </Link>;
      })}
    </nav>

    {moreOpen && <div className="fable-more-overlay lg:hidden" role="presentation">
      <button className="fable-more-backdrop" onClick={() => setMoreOpen(false)} aria-label="Close menu"/>
      <section className="fable-more-sheet" role="dialog" aria-modal="true" aria-label="More options">
        <div className="fable-sheet-handle"/>
        <div className="flex items-center justify-between px-1 pb-3">
          <div><p className="text-base font-semibold">আরও</p><p className="mt-0.5 text-xs text-slate-500">{username} · FABLE Account</p></div>
          <button onClick={() => setMoreOpen(false)} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"><X size={18}/></button>
        </div>
        <Link href={isDemo ? "/login" : "/budgets"} onClick={() => setMoreOpen(false)} className="fable-more-row"><ChartNoAxesCombined size={19}/><span>বাজেট পরিকল্পনা</span></Link>
        <Link href={isDemo ? "/login" : "/trash"} onClick={() => setMoreOpen(false)} className="fable-more-row"><Trash2 size={19}/><span>Trash & recovery</span></Link>
        <Link href={isDemo ? "/login" : "/settings"} onClick={() => setMoreOpen(false)} className="fable-more-row"><Settings2 size={19}/><span>Settings</span></Link>
        {showAppDownload && <a href="https://github.com/khalid064/Fable-app/releases/download/latest-apk/app-debug.apk" className="fable-more-row"><Download size={19}/><span>Download App</span></a>}
        <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="fable-more-row"><span className="grid h-5 w-5 place-items-center">{theme === "dark" ? <Sun size={19}/> : <Moon size={19}/>}</span><span>{theme === "dark" ? "লাইট" : "ডার্ক"} মোড চালু করুন</span></button>
        <button onClick={signOut} className="fable-more-row is-danger"><LogOut size={19}/><span>{isDemo ? "ডেমো থেকে বের হন" : "সাইন আউট"}</span></button>
      </section>
    </div>}
  </>;
}
