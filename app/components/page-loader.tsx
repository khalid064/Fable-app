"use client";

import { usePathname } from "next/navigation";

type SkeletonBlockProps = { className?: string };
function Block({ className = "" }: SkeletonBlockProps) {
  return <span className={`fable-shimmer-block ${className}`} aria-hidden="true" />;
}
function Header({ wide = "w-40" }: { wide?: string }) {
  return <div className="fable-shimmer-header"><div><Block className={`h-6 ${wide}`} /><Block className="mt-2 h-3 w-28" /></div><Block className="h-10 w-10 rounded-full" /></div>;
}
function StatCards({ count = 3 }: { count?: number }) {
  return <div className={`fable-shimmer-stats fable-shimmer-stats-${count}`}>{Array.from({ length: count }).map((_, i) => <div key={i} className="fable-shimmer-card"><Block className="h-3 w-20" /><Block className="mt-4 h-7 w-28" /><Block className="mt-3 h-2 w-16" /></div>)}</div>;
}
function Rows({ count = 4 }: { count?: number }) {
  return <div className="fable-shimmer-card fable-shimmer-rows">{Array.from({ length: count }).map((_, i) => <div className="fable-shimmer-row" key={i}><Block className="h-10 w-10 rounded-xl" /><div className="min-w-0 flex-1"><Block className="h-3 w-32 max-w-full" /><Block className="mt-2 h-2.5 w-20" /></div><Block className="h-4 w-20" /></div>)}</div>;
}
function Chart() {
  return <div className="fable-shimmer-card fable-shimmer-chart"><div className="flex items-center justify-between"><Block className="h-4 w-32" /><Block className="h-7 w-24 rounded-lg" /></div><div className="fable-shimmer-chart-bars">{[35,58,44,72,52,86,62,94,70,78,55,88].map((h,i)=><Block key={i} className="w-full rounded-t-md" />).map((node,i)=><span key={i} style={{height:[35,58,44,72,52,86,62,94,70,78,55,88][i]+"%"}}>{node}</span>)}</div></div>;
}
function Filters({ count = 3 }: { count?: number }) {
  return <div className="fable-shimmer-filters">{Array.from({length:count}).map((_,i)=><Block key={i} className="h-9 w-20 rounded-full"/>)}</div>;
}

export default function PageLoader() {
  const pathname = usePathname() || "/";
  const page = pathname.startsWith("/analytics") ? "analytics"
    : pathname.startsWith("/savings") ? "savings"
    : pathname.startsWith("/budgets") ? "budgets"
    : pathname.startsWith("/settings") ? "settings"
    : pathname.startsWith("/debts") ? "debts"
    : pathname.startsWith("/transactions") ? "transactions"
    : pathname.startsWith("/login") || pathname.startsWith("/signup") ? "auth" : "home";

  return (
    <main className={`fable-page-loading fable-page-loading-${page}`} role="status" aria-live="polite" aria-label="FABLE is loading">
      <div className="fable-page-loading-inner">
        <div className="fable-shimmer-brand"><span className="fable-shimmer-logo">F</span><Block className="h-4 w-20" /><Block className="ml-auto h-8 w-8 rounded-full" /></div>
        {page === "auth" ? <div className="fable-shimmer-auth"><Block className="mx-auto h-9 w-36" /><Block className="mx-auto mt-3 h-3 w-48" />{Array.from({length:5}).map((_,i)=><div key={i} className="mt-5"><Block className="mb-2 h-3 w-24"/><Block className="h-14 w-full rounded-xl"/></div>)}<Block className="mt-6 h-14 w-full rounded-xl"/></div> :
          <>
            <Header wide={page === "analytics" ? "w-44" : page === "settings" ? "w-32" : "w-36"} />
            {page === "home" && <><StatCards count={3}/><Chart/><Rows count={4}/></>}
            {page === "analytics" && <><Block className="mt-5 h-11 w-full rounded-xl"/><StatCards count={3}/><Chart/><div className="fable-shimmer-card mt-3"><Block className="h-4 w-36"/><Rows count={3}/></div></>}
            {page === "savings" && <><StatCards count={2}/><div className="fable-shimmer-card mt-3"><Block className="h-4 w-36"/><Block className="mt-4 h-3 w-full rounded-full"/><Block className="mt-3 h-3 w-2/3"/></div><Rows count={3}/></>}
            {page === "budgets" && <><div className="fable-shimmer-card mt-5"><Block className="h-3 w-32"/><Block className="mt-4 h-8 w-40"/><Block className="mt-4 h-3 w-full rounded-full"/></div><Filters count={2}/><Rows count={4}/></>}
            {page === "settings" && <Rows count={4}/>}
            {page === "debts" && <><StatCards count={2}/><Filters count={4}/><Rows count={4}/></>}
            {page === "transactions" && <><StatCards count={2}/><Filters count={3}/><Rows count={5}/></>}
          </>}
        <div className="fable-shimmer-loading-label"><span className="fable-shimmer-pulse"/>লোড হচ্ছে</div>
      </div>
    </main>
  );
}
