"use client";

import AppNavigation from "../../components/app-navigation";
import Link from "next/link";
import { ArrowLeft, ChartNoAxesCombined, LockKeyhole } from "lucide-react";

export default function DemoAnalyticsPage(){
  return <main className="min-h-screen lg:flex lg:pl-24">
    <AppNavigation/>
    <section className="mx-auto flex min-h-[75vh] w-full max-w-3xl flex-1 flex-col justify-center px-5 pb-24 pt-10 text-center sm:px-8">
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#52e0b5]/15 text-[#0a9b73]"><ChartNoAxesCombined size={30}/></span>
      <h1 className="mt-5 text-2xl font-bold">Analytics</h1>
      <p className="mt-2 text-sm text-slate-500">FABLE Smart Money Manager</p>
      <div className="mx-auto mt-7 max-w-md rounded-2xl border border-slate-200/70 bg-white/70 p-5 dark:border-white/10 dark:bg-white/[0.03]">
        <LockKeyhole className="mx-auto text-[#52e0b5]" size={22}/>
        <p className="mt-3 text-sm font-semibold">Your personal analytics are available with an account</p>
        <p className="mt-2 text-xs leading-5 text-slate-500">Sign in to explore spending trends, category breakdowns, budgets, income and your recorded net balance. FABLE uses your own saved records rather than example figures.</p>
        <Link href="/login" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#52e0b5] px-4 py-3 text-sm font-bold text-[#07151a]"><ArrowLeft size={15}/> Sign in / Create account</Link>
      </div>
    </section>
  </main>;
}
