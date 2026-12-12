"use client";

import AppNavigation from "../components/app-navigation";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownLeft, ArrowLeft, CalendarDays, Download,
  LineChart as LineChartIcon, PieChart as PieChartIcon, Share2,
  Sparkles, Wallet, Target, Plus,
} from "lucide-react";
import {
  CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis, ReferenceDot,
} from "recharts";
import { getSupabase } from "@/lib/supabase";
import PageLoader from "../components/page-loader";
import { useCurrency } from "@/lib/currency-context";

type Transaction = { id:string; category_id:string|null; type:"income"|"expense"|"transfer"; amount:number; transaction_date:string };
type Category = { id:string; name:string; type:string };
type Budget = { id:string; category_id:string|null; amount:number; budget_month:string };
type Tab = "Overview"|"Expenses"|"Income"|"Net Worth";
const monthKey=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
const monthStart=(m:string)=>m+"-01";
const COLORS=["#52e0b5","#7796ff","#f5b85b","#b28aff","#f08e9a","#5bb9d8","#9ca3af"];

export default function AnalyticsPage(){
  const router=useRouter();
  const {formatMoney}=useCurrency();
  const [transactions,setTransactions]=useState<Transaction[]>([]);
  const [categories,setCategories]=useState<Category[]>([]);
  const [budgets,setBudgets]=useState<Budget[]>([]);
  const [month,setMonth]=useState(monthKey(new Date()));
  const [tab,setTab]=useState<Tab>("Overview");
  const [ready,setReady]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");

  useEffect(()=>{
    let active=true;
    async function load(){
      setReady(false);setError("");
      const supabase=getSupabase();
      const {data:auth,error:authError}=await supabase.auth.getUser();
      if(authError||!auth.user){router.replace("/login");return;}
      const [txResult,catResult,budgetResult]=await Promise.all([
        supabase.from("transactions").select("id,category_id,type,amount,transaction_date").is("deleted_at",null).order("transaction_date",{ascending:true}),
        supabase.from("categories").select("id,name,type"),
        supabase.from("budgets").select("id,category_id,amount,budget_month").eq("budget_month",monthStart(month)).is("deleted_at",null),
      ]);
      if(!active)return;
      if(txResult.error||catResult.error||budgetResult.error){
        setError(txResult.error?.message||catResult.error?.message||budgetResult.error?.message||"Could not load analytics.");
        setReady(true);return;
      }
      setTransactions((txResult.data??[]).map((x:any)=>({...x,amount:Number(x.amount)})));
      setCategories((catResult.data??[]) as Category[]);
      setBudgets((budgetResult.data??[]).map((x:any)=>({...x,amount:Number(x.amount)})));
      setReady(true);
    }
    load().catch(e=>{if(active){setError(e instanceof Error?e.message:"Could not load analytics.");setReady(true);}});
    const {data:listener}=getSupabase().auth.onAuthStateChange((_event,session)=>{if(!session)router.replace("/login");});
    return ()=>{active=false;listener.subscription.unsubscribe();};
  },[month,router]);

  const selectedDate=new Date(Number(month.slice(0,4)),Number(month.slice(5,7))-1,1);
  const monthLabel=selectedDate.toLocaleDateString("en",{month:"long",year:"numeric"});
  const nextMonth=monthKey(new Date(selectedDate.getFullYear(),selectedDate.getMonth()+1,1));
  const monthEnd=monthStart(nextMonth);
  const previousMonth=monthKey(new Date(selectedDate.getFullYear(),selectedDate.getMonth()-1,1));
  const previousEnd=monthStart(month);
  const currentItems=useMemo(()=>transactions.filter(t=>t.transaction_date>=monthStart(month)&&t.transaction_date<monthEnd),[transactions,month,monthEnd]);
  const previousItems=useMemo(()=>transactions.filter(t=>t.transaction_date>=monthStart(previousMonth)&&t.transaction_date<previousEnd),[transactions,previousMonth,month,previousEnd]);
  const monthExpenses=currentItems.filter(t=>t.type==="expense");
  const monthIncome=currentItems.filter(t=>t.type==="income");
  const totalSpent=monthExpenses.reduce((s,t)=>s+t.amount,0);
  const previousSpent=previousItems.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amount,0);
  const change=previousSpent>0?((totalSpent-previousSpent)/previousSpent)*100:null;
  const daysInMonth=new Date(selectedDate.getFullYear(),selectedDate.getMonth()+1,0).getDate();
  const now=new Date();
  const elapsedDays=month===monthKey(now)?now.getDate():daysInMonth;
  const dailyAverage=elapsedDays?totalSpent/elapsedDays:0;
  const highestDay=useMemo(()=>{
    const byDay=new Map<string,number>();
    monthExpenses.forEach(t=>byDay.set(t.transaction_date,(byDay.get(t.transaction_date)??0)+t.amount));
    return [...byDay.entries()].sort((a,b)=>b[1]-a[1])[0]??null;
  },[monthExpenses]);
  const categoryRows=useMemo(()=>{
    const spent=new Map<string,number>();
    monthExpenses.forEach(t=>{const key=t.category_id??"uncategorized";spent.set(key,(spent.get(key)??0)+t.amount);});
    const budgetMap=new Map<string,number>();
    budgets.forEach(b=>{const key=b.category_id??"uncategorized";budgetMap.set(key,(budgetMap.get(key)??0)+b.amount);});
    return [...spent.entries()].map(([id,amount])=>{
      const category=categories.find(c=>c.id===id);
      const budget=budgetMap.get(id)??0;
      return {id,name:category?.name??"Uncategorized",amount,budget,percent:totalSpent?amount/totalSpent*100:0,budgetPercent:budget?amount/budget*100:0};
    }).sort((a,b)=>b.amount-a.amount);
  },[monthExpenses,budgets,categories,totalSpent]);
  const weeklyTrend=useMemo(()=>Array.from({length:5},(_,i)=>{
    const startDay=i*7+1;const endDay=Math.min((i+1)*7,daysInMonth);
    const amount=monthExpenses.filter(t=>{const day=Number(t.transaction_date.slice(8,10));return day>=startDay&&day<=endDay;}).reduce((s,t)=>s+t.amount,0);
    return {week:`Week ${i+1}`,spent:amount};
  }),[monthExpenses,daysInMonth]);
  const totalBudget=budgets.reduce((s,b)=>s+b.amount,0);
  const remaining=totalBudget-totalSpent;
  const budgetPercent=totalBudget>0?totalSpent/totalBudget*100:0;
  const netTotal=transactions.filter(t=>t.transaction_date<monthEnd&&t.type!=="transfer").reduce((s,t)=>s+(t.type==="income"?t.amount:-t.amount),0);
  const highestCategory=categoryRows[0];
  const insights=useMemo(()=>{
    const list:string[]=[];
    if(highestCategory)list.push(`${highestCategory.name} is your biggest spending category this month at ${formatMoney(highestCategory.amount)}.`);
    if(change!==null)list.push(change<0?`Your spending is ${Math.abs(change).toFixed(1)}% lower than last month. Keep the momentum going.`:`Your spending is ${change.toFixed(1)}% higher than last month. Review non-essential purchases.`);
    if(totalBudget>0)list.push(budgetPercent>=100?"You have reached or exceeded your combined monthly budget.":`${Math.max(0,100-budgetPercent).toFixed(1)}% of your combined budget remains available.`);
    if(!list.length)list.push("Add a few transactions to unlock personalized spending insights.");
    return list.slice(0,3);
  },[highestCategory,change,totalBudget,budgetPercent,formatMoney]);
  const formatDay=(day:string)=>new Date(day+"T00:00:00").toLocaleDateString("en",{month:"short",day:"2-digit"});

  function exportCsv(){
    const rows=[["Date","Type","Category","Amount"],...currentItems.map(t=>[t.transaction_date,t.type,categories.find(c=>c.id===t.category_id)?.name??"Uncategorized",String(t.amount)])];
    const csv=rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\n");
    const blob=new Blob([csv],{type:"text/csv;charset=utf-8"});
    const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`fable-analytics-${month}.csv`;a.click();URL.revokeObjectURL(url);
    setNotice("Monthly analytics exported as CSV.");
  }
  async function shareSummary(){
    const summary=`FABLE Analytics · ${monthLabel}\nSpent: ${formatMoney(totalSpent)}\nIncome: ${formatMoney(monthIncome.reduce((s,t)=>s+t.amount,0))}\nBudget used: ${totalBudget?budgetPercent.toFixed(1)+"%":"No budget set"}`;
    if(navigator.share){try{await navigator.share({title:"FABLE Analytics",text:summary});}catch{}}
    else if(navigator.clipboard){await navigator.clipboard.writeText(summary);setNotice("Analytics summary copied.");}
  }

  return <main className="min-h-screen lg:flex lg:pl-24">
    <AppNavigation/>
    {!ready&&<PageLoader/>}
    <section className="fable-analytics min-w-0 flex-1 px-4 pb-8 pt-5 sm:px-7 lg:px-10 lg:pt-8">
      <header className="mb-6 flex items-center gap-3">
        <button onClick={()=>router.push("/")} aria-label="Back to Home" className="fable-analytics-card grid h-10 w-10 shrink-0 place-items-center rounded-xl"><ArrowLeft size={18}/></button>
        <div className="min-w-0 flex-1"><h1 className="text-xl font-bold tracking-tight sm:text-2xl">Analytics</h1><p className="fable-analytics-muted text-[11px] sm:text-xs">FABLE Smart Money Manager</p></div>
        <button onClick={exportCsv} aria-label="Export analytics" className="fable-analytics-card grid h-10 w-10 place-items-center rounded-xl"><Download size={17}/></button>
        <button onClick={shareSummary} aria-label="Share analytics" className="fable-analytics-card grid h-10 w-10 place-items-center rounded-xl"><Share2 size={17}/></button>
      </header>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold"><CalendarDays size={16} className="text-[#52e0b5]"/>{monthLabel}</div>
        <input aria-label="Select analytics month" type="month" value={month} max={monthKey(new Date())} onChange={e=>setMonth(e.target.value)} className="fable-analytics-input rounded-xl px-3 py-2 text-sm"/>
      </div>
      <div className="mb-6 grid grid-cols-4 gap-1 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-1">
        {(["Overview","Expenses","Income","Net Worth"] as Tab[]).map(name=><button key={name} onClick={()=>setTab(name)} aria-selected={tab===name} className="fable-analytics-tab min-w-0 rounded-xl border border-transparent px-1 py-2.5 text-[10px] font-semibold transition sm:text-xs">{name}</button>)}
      </div>
      {error&&<div className="mb-5 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-500">{error}</div>}
      {notice&&<button onClick={()=>setNotice("")} className="mb-4 text-xs text-[#0a9b73]">{notice} · dismiss</button>}
      {tab==="Overview"&&<>
        <section className="mb-5 rounded-3xl bg-gradient-to-br from-[#164b4a] via-[#123b45] to-[#17233b] p-5 text-white shadow-xl shadow-black/10 sm:p-7">
          <div className="flex items-start justify-between gap-3"><div><p className="text-sm font-medium text-white/70">Total spent</p><p className="mt-2 break-all text-3xl font-bold tracking-tight sm:text-4xl">{formatMoney(totalSpent)}</p><p className="mt-2 flex items-center gap-1.5 text-xs">{change===null?<span className="text-white/60">No previous month to compare</span>:<><span className={change<=0?"text-[#82f4ce]":"text-orange-200"}>{change<=0?"▼":"▲"} {Math.abs(change).toFixed(1)}% {change<=0?"less":"more"} than last month</span></>}</p></div><span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/10"><Wallet size={21}/></span></div>
          <div className="mt-6 grid grid-cols-2 gap-4 border-t border-white/15 pt-4"><div><p className="text-[11px] text-white/60">Daily average</p><p className="mt-1 text-lg font-semibold">{formatMoney(dailyAverage)}</p></div><div><p className="text-[11px] text-white/60">Highest day</p><p className="mt-1 text-lg font-semibold">{highestDay?formatMoney(highestDay[1]):formatMoney(0)}</p><p className="text-[10px] text-white/60">{highestDay?formatDay(highestDay[0]):"No expenses yet"}</p></div></div>
        </section>
        <section className="fable-analytics-card mb-5 rounded-2xl p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between"><div><h2 className="font-semibold">Spending trend</h2><p className="fable-analytics-muted mt-1 text-[11px]">Weekly expense totals · {monthLabel}</p></div><LineChartIcon size={19} className="text-[#52e0b5]"/></div>
          {monthExpenses.length===0?<div className="grid h-48 place-items-center text-center"><div><LineChartIcon className="mx-auto fable-analytics-muted" size={26}/><p className="mt-2 text-sm font-medium">No spending data yet</p><p className="fable-analytics-muted mt-1 text-xs">Your weekly trend will appear after you add expenses.</p></div></div>:<ResponsiveContainer width="100%" height={210}><LineChart data={weeklyTrend} margin={{top:8,right:8,left:-20,bottom:0}}><CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={.12}/><XAxis dataKey="week" tick={{fontSize:10,fill:"currentColor"}} axisLine={false} tickLine={false}/><YAxis tick={{fontSize:10,fill:"currentColor"}} axisLine={false} tickLine={false}/><Tooltip formatter={(v:any)=>formatMoney(Number(v))}/><Line type="monotone" dataKey="spent" stroke="#52e0b5" strokeWidth={3} dot={{r:4,fill:"#52e0b5"}} activeDot={{r:6}}/>{highestDay&&<ReferenceDot x={`Week ${Math.ceil(Number(highestDay[0].slice(8,10))/7)}`} y={highestDay[1]} r={6} fill="#f5b85b" stroke="#fff" strokeWidth={2} ifOverflow="extendDomain"/>}</LineChart></ResponsiveContainer>}
        </section>
        <section className="fable-analytics-card mb-5 rounded-2xl p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between"><div><h2 className="font-semibold">Top categories</h2><p className="fable-analytics-muted mt-1 text-[11px]">Where your money went</p></div><PieChartIcon size={19} className="text-[#52e0b5]"/></div>
          {categoryRows.length===0?<p className="fable-analytics-muted py-8 text-center text-sm">Category breakdown will appear when you record expenses.</p>:<div className="grid items-center gap-4 sm:grid-cols-[minmax(0, .9fr)_1.1fr]"><div className="h-48 min-w-0"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categoryRows} dataKey="amount" nameKey="name" innerRadius="57%" outerRadius="82%" paddingAngle={3}>{categoryRows.map((row,i)=><Cell key={row.id} fill={COLORS[i%COLORS.length]}/>)}</Pie><Tooltip formatter={(v:any)=>formatMoney(Number(v))}/></PieChart></ResponsiveContainer></div><div className="space-y-4">{categoryRows.slice(0,6).map((row,i)=><div key={row.id}><div className="mb-1 flex items-center justify-between gap-2 text-xs"><span className="flex min-w-0 items-center gap-2"><i className="h-2.5 w-2.5 shrink-0 rounded-full" style={{background:COLORS[i%COLORS.length]}}/><span className="truncate">{row.name}</span></span><strong className="shrink-0">{row.percent.toFixed(1)}% · {formatMoney(row.amount)}</strong></div><div className="h-1.5 overflow-hidden rounded-full bg-slate-300/25"><div className="h-full rounded-full" style={{width:Math.min(100,row.budgetPercent||0)+"%",background:COLORS[i%COLORS.length]}}/></div><p className="fable-analytics-muted mt-1 text-[10px]">{row.budget?row.budgetPercent.toFixed(1)+"% of category budget used":"No category budget set"}</p></div>)}</div></div>}
        </section>
        <section className="fable-analytics-card mb-5 rounded-2xl p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2"><Sparkles size={18} className="text-[#52e0b5]"/><h2 className="font-semibold">Smart insights</h2></div>
          <div className="space-y-3">{insights.map((tip,i)=><div key={i} className="flex gap-3 rounded-xl bg-[#52e0b5]/[0.07] p-3"><span className="mt-0.5 text-[#0a9b73]">✦</span><p className="text-xs leading-5">{tip}</p></div>)}</div>
        </section>
        <section className="fable-analytics-card mb-4 rounded-2xl p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between"><div><h2 className="font-semibold">Budget status</h2><p className="fable-analytics-muted mt-1 text-[11px]">Combined monthly budget</p></div><Target size={19} className="text-[#52e0b5]"/></div>
          {totalBudget===0?<div className="py-3"><p className="fable-analytics-muted text-sm">No budget set for {monthLabel}.</p><Link href="/budgets" className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-[#0a9b73]">Set up a budget <Plus size={14}/></Link></div>:<><div className="flex items-end justify-between gap-3"><strong className="text-2xl">{formatMoney(totalSpent)} <span className="fable-analytics-muted text-xs font-normal">of {formatMoney(totalBudget)}</span></strong><span className="text-sm font-bold">{budgetPercent.toFixed(1)}%</span></div><div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-300/25"><div className={`h-full rounded-full ${budgetPercent>100?"bg-orange-400":"bg-[#52e0b5]"}`} style={{width:Math.min(100,budgetPercent)+"%"}}/></div><p className="fable-analytics-muted mt-2 text-xs">Remaining: {formatMoney(remaining)}</p><Link href="/budgets" className="mt-3 inline-flex text-xs font-semibold text-[#0a9b73]">Manage budgets →</Link></>}
        </section>
      </>}
      {tab==="Expenses"&&<section className="fable-analytics-card rounded-2xl p-5"><h2 className="font-semibold">Expense analysis</h2><p className="fable-analytics-muted mt-1 text-xs">{monthLabel} · {monthExpenses.length} expense records</p><p className="mt-5 text-3xl font-bold">{formatMoney(totalSpent)}</p><div className="mt-5 space-y-4">{categoryRows.map(row=><div key={row.id}><div className="mb-1 flex justify-between gap-3 text-sm"><span>{row.name}</span><strong>{formatMoney(row.amount)}</strong></div><div className="h-2 overflow-hidden rounded-full bg-slate-300/25"><div className="h-full rounded-full bg-[#52e0b5]" style={{width:row.percent+"%"}}/></div><p className="fable-analytics-muted mt-1 text-[10px]">{row.percent.toFixed(1)}% of expenses · {row.budget?row.budgetPercent.toFixed(1)+"% budget used":"No budget"}</p></div>)}</div></section>}
      {tab==="Income"&&<section className="fable-analytics-card rounded-2xl p-5"><div className="flex items-center gap-2"><ArrowDownLeft className="text-[#52e0b5]"/><h2 className="font-semibold">Income analysis</h2></div><p className="fable-analytics-muted mt-1 text-xs">{monthLabel}</p><p className="mt-5 text-3xl font-bold">{formatMoney(monthIncome.reduce((s,t)=>s+t.amount,0))}</p><p className="fable-analytics-muted mt-1 text-xs">{monthIncome.length} income records</p><div className="mt-5 space-y-3">{monthIncome.map(t=><div key={t.id} className="flex items-center justify-between gap-3 border-b border-[var(--line)] py-3 text-sm"><span>{categories.find(c=>c.id===t.category_id)?.name??"Income"} · {formatDay(t.transaction_date)}</span><strong className="text-[#0a9b73]">+{formatMoney(t.amount)}</strong></div>)}</div>{monthIncome.length===0&&<p className="fable-analytics-muted py-8 text-center text-sm">No income recorded this month.</p>}</section>}
      {tab==="Net Worth"&&<section className="fable-analytics-card rounded-2xl p-5"><div className="flex items-center gap-2"><Wallet className="text-[#52e0b5]"/><h2 className="font-semibold">Recorded net balance</h2></div><p className="fable-analytics-muted mt-1 text-xs">Cumulative income minus expenses up to {monthLabel}</p><p className="mt-5 break-all text-3xl font-bold">{formatMoney(netTotal)}</p><p className="fable-analytics-muted mt-3 text-xs leading-5">This estimate uses only transactions recorded in FABLE. It does not include bank accounts, cash assets, loans, investments, or other liabilities unless you record them as transactions.</p><div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-xl bg-[#52e0b5]/10 p-3"><p className="fable-analytics-muted text-xs">Income to date</p><strong className="mt-1 block">{formatMoney(transactions.filter(t=>t.transaction_date<monthEnd&&t.type==="income").reduce((s,t)=>s+t.amount,0))}</strong></div><div className="rounded-xl bg-slate-400/10 p-3"><p className="fable-analytics-muted text-xs">Expenses to date</p><strong className="mt-1 block">{formatMoney(transactions.filter(t=>t.transaction_date<monthEnd&&t.type==="expense").reduce((s,t)=>s+t.amount,0))}</strong></div></div></section>}
      <div className="mt-5 flex items-center justify-between gap-3"><Link href="/transactions" className="flex items-center gap-2 rounded-xl bg-[#52e0b5] px-4 py-3 text-sm font-bold text-[#07151a]"><Plus size={16}/> Add transaction</Link><Link href="/budgets" className="fable-analytics-muted text-xs font-semibold">Open Budget Planner →</Link></div>
      <footer className="fable-analytics-muted py-8 text-center text-[10px]">FABLE · Analytics from your saved records</footer>
    </section>
  </main>;
}
