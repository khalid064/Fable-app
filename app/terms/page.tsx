import Link from "next/link";

export default function TermsPage() {
  return <main className="fable-auth-page"><article className="fable-auth-shell" style={{maxWidth:720}}>
    <Link href="/signup" className="fable-auth-brand"><span className="fable-auth-mark">F</span><span><strong>FABLE</strong><small>SMART MONEY MANAGER</small></span></Link>
    <div className="fable-auth-heading"><span className="fable-auth-kicker">ACCOUNT INFORMATION</span><h1>Terms of Service</h1><p>Last updated: December 12, 2026</p></div>
    <div className="space-y-5 text-sm leading-7 text-slate-300">
      <section><h2 className="mb-2 font-bold text-white">Using FABLE</h2><p>FABLE helps you record and understand your personal income, expenses, budgets and savings. You are responsible for the accuracy of information you enter and for keeping your sign-in credentials secure.</p></section>
      <section><h2 className="mb-2 font-bold text-white">Not financial advice</h2><p>FABLE provides organizational tools and informational insights. It does not provide professional financial, tax, legal or investment advice. Make financial decisions independently and seek qualified advice when needed.</p></section>
      <section><h2 className="mb-2 font-bold text-white">Your account</h2><p>Use an email address you control. Do not attempt to access another person’s account or misuse the service. You may stop using FABLE at any time.</p></section>
      <section><h2 className="mb-2 font-bold text-white">Service availability</h2><p>Features may change as FABLE is improved. We aim to keep your records available, but do not promise uninterrupted service. Keep your own important records where appropriate.</p></section>
      <section><h2 className="mb-2 font-bold text-white">Contact</h2><p>For account or service questions, use the support information provided inside the app.</p></section>
    </div>
    <Link href="/signup" className="fable-auth-primary mt-7">Back to sign up</Link>
  </article></main>;
}
