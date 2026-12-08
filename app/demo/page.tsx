"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Wallet, LayoutDashboard, CreditCard, Target, Trash2, Plus, RotateCcw, LogIn, UserPlus, X, Sparkles } from "lucide-react";

type Tx = { id:string; title:string; type:"income"|"expense"; amount:number; category:string; date:string; deleted:boolean };
type Budget = { id:string; name:string; limit:number; spent:number; deleted:boolean };
type Goal = { id:string; name:string; target:number; saved:number; deleted:boolean };
type Tab = "overview"|"transactions"|"budgets"|"savings"|"trash";
const KEY="finora-demo-workspace-v1";
const initial = {
  tx:[
    {id:"d1",title:"Monthly salary",type:"income" as const,amount:45000,category:"Salary",date:"2026-12-01",deleted:false},
    {id:"d2",title:"Grocery shopping",type:"expense" as const,amount:4200,category:"Food",date:"2026-12-03",deleted:false},
    {id:"d3",title:"Freelance project",type:"income" as const,amount:8500,category:"Freelance",date:"2026-12-04",deleted:false},
    {id:"d4",title:"Internet bill",type:"expense" as const,amount:1200,category:"Bills",date:"2026-12-05",deleted:false},
    {id:"d5",title:"Transport",type:"expense" as const,amount:900,category:"Transport",date:"2026-12-06",deleted:false}
  ],
  budgets:[
    {id:"b1",name:"Food",limit:8000,spent:4200,deleted:false},
    {id:"b2",name:"Transport",limit:3000,spent:900,deleted:false},
    {id:"b3",name:"Bills",limit:4000,spent:1200,deleted:false}
  ],
  goals:[
    {id:"g1",name:"Emergency fund",target:50000,saved:18500,deleted:false},
    {id:"g2",name:"New laptop",target:80000,saved:22000,deleted:false}
  ]
};
const money=(n:number)=>new Intl.NumberFormat("en-BD",{style:"currency",currency:"BDT",maximumFractionDigits:0}).format(n);
export default function DemoPage(){
 const [tab,setTab]=useState<Tab>("overview");
 const [tx,setTx]=useState<Tx[]>(initial.tx);
 const [budgets,setBudgets]=useState<Budget[]>(initial.budgets);
 const [goals,setGoals]=useState<Goal[]>(initial.goals);
 const [ready,setReady]=useState(false);
 const [form,setForm]=useState(false);
 const [title,setTitle]=useState("");
 const [amount,setAmount]=useState("");
 const [kind,setKind]=useState<"income"|"expense">("expense");
 const [category,setCategory]=useState("Food");
 useEffect(()=>{try{const raw=localStorage.getItem(KEY);if(raw){const d=JSON.parse(raw);setTx(d.tx??initial.tx);setBudgets(d.budgets??initial.budgets);setGoals(d.goals??initial.goals);}}catch{}setReady(true);},[]);
 useEffect(()=>{if(ready)localStorage.setItem(KEY,JSON.stringify({tx,budgets,goals}));},[tx,budgets,goals,ready]);
 const activeTx=tx.filter(x=>!x.deleted);
 const income=activeTx.filter(x=>x.type==="income").reduce((s,x)=>s+x.amount,0);
 const expense=activeTx.filter(x=>x.type==="expense").reduce((s,x)=>s+x.amount,0);
 const activeBudgets=budgets.filter(x=>!x.deleted), activeGoals=goals.filter(x=>!x.deleted);
 const trashCount=tx.filter(x=>x.deleted).length+budgets.filter(x=>x.deleted).length+goals.filter(x=>x.deleted).length;
 function addTx(e:FormEvent){e.preventDefault();const n=Number(amount);if(!title.trim()||!Number.isFinite(n)||n<=0)return;setTx(v=>[{id:crypto.randomUUID(),title:title.trim(),type:kind,amount:n,category,date:new Date().toISOString().slice(0,10),deleted:false},...v]);setTitle("");setAmount("");setForm(false);}
 function removeTx(id:string){setTx(v=>v.map(x=>x.id===id?{...x,deleted:true}:x));}
 function editTx(x:Tx){const nextTitle=window.prompt("Edit transaction title",x.title);if(nextTitle===null)return;const nextAmount=window.prompt("Edit amount",String(x.amount));if(nextAmount===null)return;const n=Number(nextAmount);if(nextTitle.trim()&&Number.isFinite(n)&&n>0)setTx(v=>v.map(t=>t.id===x.id?{...t,title:nextTitle.trim(),amount:n}:t));}
 function addBudget(){const name=window.prompt("Budget category name");if(!name?.trim())return;const limit=Number(window.prompt("Monthly budget amount","5000"));if(Number.isFinite(limit)&&limit>0)setBudgets(v=>[{id:crypto.randomUUID(),name:name.trim(),limit,spent:0,deleted:false},...v]);}
 function addGoal(){const name=window.prompt("Savings goal name");if(!name?.trim())return;const target=Number(window.prompt("Savings target amount","20000"));if(Number.isFinite(target)&&target>0)setGoals(v=>[{id:crypto.randomUUID(),name:name.trim(),target,saved:0,deleted:false},...v]);}
 function restore(id:string,type:string){if(type==="tx")setTx(v=>v.map(x=>x.id===id?{...x,deleted:false}:x));if(type==="budget")setBudgets(v=>v.map(x=>x.id===id?{...x,deleted:false}:x));if(type==="goal")setGoals(v=>v.map(x=>x.id===id?{...x,deleted:false}:x));}
 function deleteBudget(id:string){setBudgets(v=>v.map(x=>x.id===id?{...x,deleted:true}:x));}
 function deleteGoal(id:string){setGoals(v=>v.map(x=>x.id===id?{...x,deleted:true}:x));}
 const nav=[["overview","Overview",LayoutDashboard],["transactions","Transactions",CreditCard],["budgets","Budget Planner",Wallet],["savings","Savings Goals",Target],["trash","Trash",Trash2]] as const;
 return <main className="min-h-screen px-4 py-5 sm:px-7 lg:px-10 lg:py-8">
  <div className="mx-auto max-w-6xl">
   <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
    <Link href="/login" className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-[#52e0b5] text-[#07151a]"><Wallet size={22}/></span><span><b className="block text-xl tracking-[.16em]">FINORA</b><small className="text-[10px] tracking-[.2em] text-slate-500">SMART MONEY MANAGER</small></span></Link>
    <div className="flex flex-wrap items-center gap-2"><span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-2 text-[10px] font-bold tracking-[.15em] text-amber-200">DEMO MODE</span><Link href="/login" className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-sm text-slate-300"><LogIn size={15}/> Sign in</Link><Link href="/login?mode=signup" className="inline-flex items-center gap-2 rounded-xl bg-[#52e0b5] px-3 py-2.5 text-sm font-bold text-[#07151a]"><UserPlus size={15}/> Create account</Link></div>
   </header>
   <div className="mb-6 rounded-2xl border border-amber-300/20 bg-amber-300/[.06] p-4 text-sm text-amber-100"><div className="flex items-center gap-2 font-semibold"><Sparkles size={17}/> Explore FINORA safely</div><p className="mt-1 text-xs leading-5 text-amber-100/70">This is a sample workspace. You can add records, try budgets and savings, and restore deleted demo items. Nothing here is saved to a real account or Supabase.</p></div>
   <div className="mb-6 flex gap-2 overflow-x-auto pb-1">{nav.map(([key,label,Icon])=><button key={key} onClick={()=>setTab(key)} className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2.5 text-sm ${tab===key?"border-[#52e0b5]/30 bg-[#52e0b5]/10 text-[#72edc5]":"border-white/10 text-slate-400"}`}><Icon size={16}/>{label}{key==="trash"&&trashCount>0?<span className="text-[10px]">{trashCount}</span>:null}</button>)}</div>
   {tab==="overview"&&<><div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[{label:"Total balance",value:money(income-expense)},{label:"Total income",value:money(income)},{label:"Total expenses",value:money(expense)},{label:"Savings",value:money(activeGoals.reduce((s,g)=>s+g.saved,0))}].map(x=><div key={x.label} className="finora-card rounded-2xl p-5"><p className="text-sm text-slate-400">{x.label}</p><p className="mt-3 text-2xl font-semibold">{x.value}</p></div>)}</div><div className="grid gap-4 lg:grid-cols-2"><section className="finora-card rounded-2xl p-5"><h2 className="font-semibold">Recent transactions</h2>{activeTx.slice(0,5).map(x=><div key={x.id} className="flex justify-between gap-3 border-b border-white/[.06] py-3 text-sm"><span>{x.title}<small className="block text-xs text-slate-500">{x.category}</small></span><b className={x.type==="income"?"text-[#72edc5]":"text-slate-200"}>{x.type==="income"?"+":"−"}{money(x.amount)}</b></div>)}</section><section className="finora-card rounded-2xl p-5"><h2 className="font-semibold">Budget overview</h2>{activeBudgets.map(b=><div key={b.id} className="mt-4"><div className="flex justify-between text-sm"><span>{b.name}</span><span>{money(b.spent)} / {money(b.limit)}</span></div><div className="mt-2 h-2 rounded-full bg-white/10"><div className="h-2 rounded-full bg-[#52e0b5]" style={{width:Math.min(100,b.spent/b.limit*100)+"%"}}/></div></div>)}</section></div></>}
   {tab==="transactions"&&<section className="finora-card rounded-2xl p-5"><div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="font-semibold">Transactions</h2><p className="text-xs text-slate-500">Sample income and expenses</p></div><button onClick={()=>setForm(true)} className="inline-flex items-center gap-2 rounded-xl bg-[#52e0b5] px-3 py-2.5 text-sm font-bold text-[#07151a]"><Plus size={16}/> Add</button></div>{activeTx.map(x=><div key={x.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[.06] py-3"><span className="text-sm">{x.title}<small className="block text-xs text-slate-500">{x.category} · {x.date}</small></span><div className="flex items-center gap-3"><b className={x.type==="income"?"text-[#72edc5]":"text-slate-200"}>{x.type==="income"?"+":"−"}{money(x.amount)}</b><button onClick={()=>editTx(x)} className="rounded-lg border border-white/10 px-2 py-1 text-xs text-slate-300">Edit</button><button onClick={()=>removeTx(x.id)} className="rounded-lg p-2 text-slate-400 hover:text-red-300" aria-label="Move to trash"><Trash2 size={16}/></button></div></div>)}</section>}
   {tab==="budgets"&&<section className="finora-card rounded-2xl p-5"><div className="mb-4 flex items-center justify-between"><div><h2 className="font-semibold">Budget Planner</h2><p className="mt-1 text-xs text-slate-500">Monitor sample monthly category limits.</p></div><button onClick={addBudget} className="rounded-xl bg-[#52e0b5] px-3 py-2 text-sm font-bold text-[#07151a]"><Plus size={15} className="inline"/> Add budget</button></div>{activeBudgets.map(b=><div key={b.id} className="border-t border-white/[.06] py-4"><div className="flex justify-between text-sm"><b>{b.name}</b><span>{money(b.spent)} / {money(b.limit)}</span></div><div className="mt-2 h-2 rounded-full bg-white/10"><div className="h-2 rounded-full bg-[#52e0b5]" style={{width:Math.min(100,b.spent/b.limit*100)+"%"}}/></div><div className="mt-2 flex gap-3"><button onClick={()=>setBudgets(v=>v.map(x=>x.id===b.id?{...x,spent:Math.min(x.limit,x.spent+500)}:x))} className="text-xs text-[#72edc5]">Add ৳500 spending</button><button onClick={()=>deleteBudget(b.id)} className="text-xs text-red-300">Move to Trash</button></div></div>)}</section>}
   {tab==="savings"&&<section className="finora-card rounded-2xl p-5"><div className="mb-4 flex items-center justify-between"><div><h2 className="font-semibold">Savings Goals</h2><p className="mt-1 text-xs text-slate-500">Sample savings progress and targets.</p></div><button onClick={addGoal} className="rounded-xl bg-[#52e0b5] px-3 py-2 text-sm font-bold text-[#07151a]"><Plus size={15} className="inline"/> Add goal</button></div>{activeGoals.map(g=><div key={g.id} className="border-t border-white/[.06] py-4"><div className="flex justify-between text-sm"><b>{g.name}</b><span>{money(g.saved)} / {money(g.target)}</span></div><div className="mt-2 h-2 rounded-full bg-white/10"><div className="h-2 rounded-full bg-[#52e0b5]" style={{width:Math.min(100,g.saved/g.target*100)+"%"}}/></div><div className="mt-3 flex gap-2"><button onClick={()=>setGoals(v=>v.map(x=>x.id===g.id?{...x,saved:x.saved+500}:x))} className="rounded-lg border border-[#52e0b5]/20 px-3 py-2 text-xs text-[#72edc5]">Add ৳500</button><button onClick={()=>deleteGoal(g.id)} className="rounded-lg border border-red-400/20 px-3 py-2 text-xs text-red-300">Move to Trash</button></div></div>)}</section>}
   {tab==="trash"&&<section className="finora-card rounded-2xl p-5"><h2 className="mb-4 font-semibold">Trash · Demo items</h2>{[...tx.filter(x=>x.deleted).map(x=>({...x,kind:"tx"})),...budgets.filter(x=>x.deleted).map(x=>({...x,kind:"budget"})),...goals.filter(x=>x.deleted).map(x=>({...x,kind:"goal"}))].length===0?<p className="text-sm text-slate-500">Trash is empty.</p>:[...tx.filter(x=>x.deleted).map(x=>({...x,kind:"tx"})),...budgets.filter(x=>x.deleted).map(x=>({...x,kind:"budget"})),...goals.filter(x=>x.deleted).map(x=>({...x,kind:"goal"}))].map(x=><div key={x.id} className="flex items-center justify-between gap-3 border-t border-white/[.06] py-3 text-sm"><span>{"title" in x ? x.title : x.name}</span><button onClick={()=>restore(x.id,x.kind)} className="inline-flex items-center gap-1 rounded-lg border border-[#52e0b5]/20 px-3 py-2 text-xs text-[#72edc5]"><RotateCcw size={13}/> Restore</button></div>)}</section>}
   {form&&<div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/80 p-4 backdrop-blur-sm"><form onSubmit={addTx} className="finora-card w-full max-w-md rounded-2xl p-5"><div className="mb-4 flex justify-between"><h2 className="font-semibold">Add demo transaction</h2><button type="button" onClick={()=>setForm(false)}><X size={18}/></button></div><div className="mb-4 grid grid-cols-2 gap-2">{(["expense","income"] as const).map(k=><button type="button" onClick={()=>{setKind(k);setCategory(k==="income"?"Salary":"Food");}} className={`rounded-xl border py-2 text-sm ${kind===k?"border-[#52e0b5]/40 text-[#72edc5]":"border-white/10 text-slate-400"}`}>{k}</button>)}</div><label className="block text-xs text-slate-400">Title<input required value={title} onChange={e=>setTitle(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] p-3 text-sm text-white"/></label><label className="mt-3 block text-xs text-slate-400">Amount<input required type="number" min="1" value={amount} onChange={e=>setAmount(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] p-3 text-sm text-white"/></label><label className="mt-3 block text-xs text-slate-400">Category<input value={category} onChange={e=>setCategory(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1222] p-3 text-sm text-white"/></label><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={()=>setForm(false)} className="rounded-xl border border-white/10 px-4 py-2 text-sm">Cancel</button><button className="rounded-xl bg-[#52e0b5] px-4 py-2 text-sm font-bold text-[#07151a]">Save demo record</button></div></form></div>}
   <p className="mt-7 text-center text-[11px] text-slate-600">FINORA · Demo data is stored only in this browser on this device.</p>
  </div>
 </main>
}
