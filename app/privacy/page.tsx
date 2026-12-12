import Link from "next/link";

export default function PrivacyPage() {
  return <main className="fable-auth-page"><article className="fable-auth-shell" style={{maxWidth:720}}>
    <Link href="/signup" className="fable-auth-brand"><span className="fable-auth-mark">F</span><span><strong>FABLE</strong><small>SMART MONEY MANAGER</small></span></Link>
    <div className="fable-auth-heading"><span className="fable-auth-kicker">YOUR DATA, YOUR CONTROL</span><h1>Privacy Policy</h1><p>Last updated: December 12, 2026</p></div>
    <div className="space-y-5 text-sm leading-7 text-slate-300">
      <section><h2 className="mb-2 font-bold text-white">Information you provide</h2><p>FABLE processes account details such as your name, username and email, plus financial records you choose to enter, including transactions, budgets and savings goals.</p></section>
      <section><h2 className="mb-2 font-bold text-white">How information is used</h2><p>Your information is used to authenticate your account, display your records across your signed-in devices, and provide the app’s requested features.</p></section>
      <section><h2 className="mb-2 font-bold text-white">Storage and security</h2><p>FABLE uses Supabase authentication and database services. Security controls help protect information, but no online service can guarantee absolute security. Never share your password.</p></section>
      <section><h2 className="mb-2 font-bold text-white">Sharing and third parties</h2><p>FABLE does not sell your personal financial records. Service providers needed to operate authentication and data storage may process information under their own terms and privacy practices.</p></section>
      <section><h2 className="mb-2 font-bold text-white">Your choices</h2><p>You can review and update supported profile information in Settings. You may request account assistance through the support information available in the app.</p></section>
    </div>
    <Link href="/signup" className="fable-auth-primary mt-7">Back to sign up</Link>
  </article></main>;
}
