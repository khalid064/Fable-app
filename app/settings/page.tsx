"use client";
import AppNavigation from "../components/app-navigation";
import { ChangeEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, BadgeCheck, Bell, Camera, Check, Eye, EyeOff, Globe2, Languages, LockKeyhole, LogOut, Mail, MonitorSmartphone, Palette, ShieldCheck, UserRound, Clock3, AlertTriangle } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import PageLoader from "../components/page-loader";
import { useCurrency, type CurrencyCode } from "@/lib/currency-context";
import { useThemePreference, type ThemePreference } from "@/lib/theme-context";

type Tab = "profile" | "security" | "notifications" | "preferences";
type NoticePrefs = { transaction:boolean; weekly:boolean; budget:boolean; savings:boolean; monthlyEmail:boolean; securityEmail:boolean; dailyReminder:boolean; reminderTime:string };
const defaults:NoticePrefs = { transaction:true, weekly:false, budget:true, savings:true, monthlyEmail:false, securityEmail:true, dailyReminder:false, reminderTime:"20:00" };
const currencies:{code:CurrencyCode;symbol:string;name:string}[] = [
 {code:"BDT",symbol:"৳",name:"Bangladeshi Taka"},{code:"USD",symbol:"$",name:"US Dollar"},{code:"INR",symbol:"₹",name:"Indian Rupee"},{code:"EUR",symbol:"€",name:"Euro"},{code:"GBP",symbol:"£",name:"British Pound"}
];
const tabItems:{id:Tab;label:string;sub:string;icon:any}[] = [
 {id:"profile",label:"Personal Information",sub:"Profile details",icon:UserRound},
 {id:"security",label:"Security & Privacy",sub:"Protect your account",icon:ShieldCheck},
 {id:"notifications",label:"Notifications",sub:"Alerts & reminders",icon:Bell},
 {id:"preferences",label:"Currency & Language",sub:"Regional preferences",icon:Globe2}
];
function Toggle({checked,onChange,label}:{checked:boolean;onChange:(v:boolean)=>void;label:string}) {
 return <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={()=>onChange(!checked)} className={"relative inline-flex h-6 w-11 shrink-0 items-center overflow-hidden rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 "+(checked?"bg-emerald-500":"bg-slate-300 dark:bg-slate-700")}><span className={"block h-5 w-5 shrink-0 rounded-full bg-white shadow-sm transition-transform duration-200 ease-out "+(checked?"translate-x-5":"translate-x-0")}/></button>;
}
function Field({label,value,onChange,placeholder,type="text",hint}:{label:string;value:string;onChange:(v:string)=>void;placeholder?:string;type?:string;hint?:string}) {
 return <label className="block min-w-0"><span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">{label}</span><input type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-emerald-400 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"/>{hint&&<span className="mt-1 block text-[10px] text-slate-400">{hint}</span>}</label>;
}
function Panel({title,subtitle,children}:{title:string;subtitle?:string;children:React.ReactNode}) {
 return <section className="mb-4 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"><div className="border-b border-slate-100 px-4 py-3.5 dark:border-slate-800"><h2 className="fable-card-title text-slate-900 dark:text-slate-100">{title}</h2>{subtitle&&<p className="mt-0.5 text-[11px] text-slate-400">{subtitle}</p>}</div><div className="p-4">{children}</div></section>;
}
function PrefRow({icon:Icon,title,subtitle,right}:{icon:any;title:string;subtitle?:string;right:React.ReactNode}) {
 return <div className="flex min-h-[58px] items-center gap-3 border-b border-slate-100 py-2.5 last:border-0 dark:border-slate-800"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300"><Icon size={17}/></span><span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-slate-800 dark:text-slate-100">{title}</span>{subtitle&&<span className="mt-0.5 block text-[10px] leading-4 text-slate-400">{subtitle}</span>}</span>{right}</div>;
}
export default function SettingsPage() {
 const router=useRouter();
 const {currency:globalCurrency,setCurrency:setGlobalCurrency,numberLocale,setNumberLocale,rateDate,rateLoading,rateError}=useCurrency();
 const {theme,setTheme}=useThemePreference();
 const [tab,setTab]=useState<Tab|null>(null),[ready,setReady]=useState(false),[busy,setBusy]=useState(false);
 const [error,setError]=useState(""),[message,setMessage]=useState(""),[userId,setUserId]=useState(""),[email,setEmail]=useState(""),[verified,setVerified]=useState(false);
 const [username,setUsername]=useState(""),[name,setName]=useState(""),[phone,setPhone]=useState(""),[dial,setDial]=useState("+880"),[birth,setBirth]=useState(""),[country,setCountry]=useState("Bangladesh"),[address,setAddress]=useState(""),[avatar,setAvatar]=useState("");
 const [currency,setCurrency]=useState<CurrencyCode>(globalCurrency),[search,setSearch]=useState(""),[numberFormat,setNumberFormat]=useState<"bn-BD"|"en-BD">(numberLocale),[dateFormat,setDateFormat]=useState("DD/MM/YYYY");
 const [notices,setNotices]=useState<NoticePrefs>(defaults),[device,setDevice]=useState("Current browser");
 const [newPassword,setNewPassword]=useState(""),[confirmPassword,setConfirmPassword]=useState(""),[showPassword,setShowPassword]=useState(false);
 const [mfaId,setMfaId]=useState(""),[mfaQr,setMfaQr]=useState(""),[mfaSecret,setMfaSecret]=useState(""),[mfaCode,setMfaCode]=useState(""),[mfaEnabled,setMfaEnabled]=useState(false);
 const [avatarBusy,setAvatarBusy]=useState(false),[pushTestBusy,setPushTestBusy]=useState(false);
 useEffect(()=>{
  let active=true;
  async function load(){
   const supabase=getSupabase(),{data,error:authError}=await supabase.auth.getUser();
   if(authError||!data.user){router.replace("/login");return;}
   if(!active)return;
   const u=data.user,m=u.user_metadata||{};
   setUserId(u.id);setEmail(u.email||"");setVerified(Boolean(u.email_confirmed_at));setUsername(String(m.username||""));setName(String(m.full_name||""));
   setPhone(String(m.phone_contact||""));setDial(String(m.phone_country_code||"+880"));setBirth(String(m.birth_date||""));setCountry(String(m.country||"Bangladesh"));setAddress(String(m.address||""));setAvatar(String(m.avatar_url||""));
   try{const n=localStorage.getItem("fable-notification-preferences-v2");if(n)setNotices({...defaults,...JSON.parse(n)});const nf=localStorage.getItem("fable-number-format");if(nf==="bn-BD"||nf==="en-BD"){setNumberFormat(nf);setNumberLocale(nf);}const df=localStorage.getItem("fable-date-format");if(df)setDateFormat(df);}catch{}
   const factors=await supabase.auth.mfa.listFactors();if(active&&!factors.error)setMfaEnabled(Boolean(factors.data.totp?.some((f:any)=>f.status==="verified")));
   if(active){setDevice(navigator.userAgent.includes("Android")?"Android Device":navigator.userAgent.includes("iPhone")?"iPhone / iPad":"Web Browser");setReady(true);}
  }
  load().catch(e=>{if(active){setError(e instanceof Error?e.message:"Settings লোড করা যায়নি।");setReady(true);}});
  return()=>{active=false;};
 },[router]);
 function notice(text:string,isError=false){setMessage(isError?"":text);setError(isError?text:"");}
 async function saveProfile(){
  if(!name.trim()){notice("Full Name লিখুন।",true);return;}setBusy(true);notice("");
  const supabase=getSupabase();
  const {error:e}=await supabase.auth.updateUser({data:{full_name:name.trim(),username:username.trim(),phone_contact:phone.trim(),phone_country_code:dial,birth_date:birth,country:country.trim(),address:address.trim()}});
  if(e){notice(e.message,true);setBusy(false);return;}
  const {error:profileError}=await supabase.from("profiles").update({full_name:name.trim()}).eq("id",userId);
  if(profileError)notice("Account metadata সংরক্ষিত হয়েছে, তবে Profile table update হয়নি: "+profileError.message,true);
  else notice("Personal Information সংরক্ষণ হয়েছে।");
  setBusy(false);
 }
 async function updateEmail(){
  if(!email.trim())return;setBusy(true);notice("");
  const {error:e}=await getSupabase().auth.updateUser({email:email.trim()});
  if(e)notice(e.message,true);else{setVerified(false);notice("নতুন Email-এ verification link পাঠানো হয়েছে।");}setBusy(false);
 }
 async function uploadAvatar(event:ChangeEvent<HTMLInputElement>){
  const file=event.target.files?.[0];if(!file||!userId)return;
  if(!file.type.startsWith("image/")||file.size>3*1024*1024){notice("Image file সর্বোচ্চ 3 MB হতে পারবে।",true);return;}
  setAvatarBusy(true);notice("");const ext=file.name.split(".").pop()?.toLowerCase()||"jpg",path=userId+"/avatar."+ext,supabase=getSupabase();
  const {error:e}=await supabase.storage.from("fable-avatars").upload(path,file,{upsert:true,contentType:file.type});
  if(e)notice("Photo upload হয়নি। Supabase avatar bucket migration চালু আছে কি না দেখুন।",true);
  else{const {data}=supabase.storage.from("fable-avatars").getPublicUrl(path),url=data.publicUrl+"?v="+Date.now();const {error:me}=await supabase.auth.updateUser({data:{avatar_url:url}});if(me)notice(me.message,true);else{setAvatar(url);notice("Profile Photo আপডেট হয়েছে।");}}
  setAvatarBusy(false);event.target.value="";
 }
 async function changePassword(){
  if(newPassword.length<8){notice("Password কমপক্ষে ৮ অক্ষরের হতে হবে।",true);return;}if(newPassword!==confirmPassword){notice("দুটি Password মিলছে না।",true);return;}
  setBusy(true);notice("");const {error:e}=await getSupabase().auth.updateUser({password:newPassword});if(e)notice(e.message,true);else{setNewPassword("");setConfirmPassword("");notice("Password পরিবর্তন হয়েছে।");}setBusy(false);
 }
 async function startMfa(){
  setBusy(true);notice("");const {data,error:e}=await getSupabase().auth.mfa.enroll({factorType:"totp",friendlyName:"FABLE Authenticator"});
  if(e)notice(e.message,true);else{setMfaId(data.id);setMfaQr(data.totp.qr_code);setMfaSecret(data.totp.secret);notice("Authenticator app দিয়ে QR scan করুন, তারপর code দিন।");}setBusy(false);
 }
 async function verifyMfa(){
  if(mfaCode.length!==6){notice("৬ সংখ্যার code লিখুন।",true);return;}setBusy(true);notice("");
  const {error:e}=await getSupabase().auth.mfa.challengeAndVerify({factorId:mfaId,code:mfaCode});
  if(e)notice(e.message,true);else{setMfaEnabled(true);setMfaId("");setMfaQr("");setMfaSecret("");setMfaCode("");notice("Two-Factor Authentication চালু হয়েছে।");}setBusy(false);
 }
 function saveNotices(next:NoticePrefs){setNotices(next);try{localStorage.setItem("fable-notification-preferences-v2",JSON.stringify(next));}catch{}}\n async function sendPushTest(){setPushTestBusy(true);notice("");try{const {data,error:e}=await getSupabase().functions.invoke("send-push-notification",{body:{title:"FABLE Test 🔔",body:"Push notification successfully received!",path:"/"}});if(e)throw e;if(data?.sent>0)notice("Test notification পাঠানো হয়েছে। ফোনের notification tray দেখুন।");else if(data?.sent===0)notice("কোনো notification পাঠানো যায়নি। Registered device নেই বা FCM configuration পরীক্ষা করতে হবে।",true);else notice("Push response: "+JSON.stringify(data));}catch(e){notice(e instanceof Error?e.message:"Test notification পাঠানো যায়নি।",true);}finally{setPushTestBusy(false);}}
 async function saveCurrency(){
  setBusy(true);notice("");const {data,error:e}=await getSupabase().from("profiles").update({currency}).eq("id",userId).select("id").maybeSingle();
  if(e||!data)notice(e?.message||"Profile row পাওয়া যায়নি।",true);else{setGlobalCurrency(currency);notice("Currency preference সংরক্ষণ হয়েছে।");}setBusy(false);
 }
 async function logout(){setBusy(true);const {error:e}=await getSupabase().auth.signOut();if(e){notice(e.message,true);setBusy(false);return;}router.replace("/login");}
 const initials=(name||username||email||"F").trim().slice(0,1).toUpperCase();
 const shownCurrencies=currencies.filter(c=>(c.code+" "+c.name).toLowerCase().includes(search.toLowerCase()));
 return <main className="fable-settings-page min-h-screen bg-[#f4f7fb] px-3 pb-28 pt-4 text-slate-800 dark:bg-[#080f1c] dark:text-slate-100 sm:px-5 sm:pt-6 lg:pl-24">
  <AppNavigation/>{!ready&&<PageLoader/>}
  <div className="mx-auto max-w-3xl">
   <header className="mb-5 flex items-center gap-3">{tab&&<button type="button" onClick={()=>{setTab(null);notice("");}} aria-label="Back to settings" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"><ArrowLeft size={19}/></button>}<div className="min-w-0 flex-1"><h1 className="fable-page-title tracking-tight text-slate-900 dark:text-white">{tab?tabItems.find(item=>item.id===tab)?.label:"Settings & Profile"}</h1><p className="mt-0.5 text-[10px] font-medium tracking-[.14em] text-slate-400">FABLE SMART MONEY MANAGER</p></div>{!tab&&<span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">Account</span>}</header>
   {error&&<div role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"><AlertTriangle size={15}/>{error}</div>}
   {message&&<div role="status" className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"><Check size={15}/>{message}</div>}
   {!tab&&<section className="mb-4 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
    <div className="flex items-center gap-3 bg-gradient-to-r from-emerald-50 via-white to-cyan-50 p-4 dark:from-emerald-950/40 dark:via-slate-900 dark:to-cyan-950/30 sm:p-5">
     <div className="relative h-[58px] w-[58px] shrink-0">{avatar?<img src={avatar} alt="Profile" className="h-full w-full rounded-2xl object-cover"/>:<div className="grid h-full w-full place-items-center rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-500 text-xl font-black text-white">{initials}</div>}
      <label className="absolute -bottom-1 -right-1 grid h-7 w-7 cursor-pointer place-items-center rounded-full border-2 border-white bg-slate-900 text-white shadow">{avatarBusy?<span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent"/>:<Camera size={13}/>}<input type="file" accept="image/*" className="hidden" onChange={uploadAvatar} disabled={avatarBusy}/></label>
     </div>
     <div className="min-w-0 flex-1"><h2 className="truncate text-base font-bold text-slate-900 dark:text-white">{name||username||"FABLE Member"}</h2><p className="truncate text-xs text-slate-500 dark:text-slate-400">{email}</p><div className="mt-1.5 flex flex-wrap items-center gap-1.5"><span className="rounded-full bg-white/80 px-2 py-0.5 text-[9px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">@{username||"username"}</span>{verified?<span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-bold text-emerald-700"><BadgeCheck size={11}/> Verified</span>:<span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold text-amber-700">Not verified</span>}</div></div>
    </div>
   </section>
   }
   {!tab&&<div className="mb-4 grid grid-cols-1 gap-2">{tabItems.map(item=>{const Icon=item.icon,active=tab===item.id;return <button key={item.id} type="button" onClick={()=>setTab(item.id)} className={"flex min-h-[72px] items-center gap-2 rounded-xl border p-3 text-left transition "+(active?"border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40":"border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900")}><span className={"grid h-8 w-8 shrink-0 place-items-center rounded-lg "+(active?"bg-emerald-500 text-white":"bg-slate-100 text-slate-500 dark:bg-slate-800")}><Icon size={16}/></span><span className="min-w-0"><span className="block text-[10px] font-bold leading-4 text-slate-800 dark:text-slate-100">{item.label}</span><span className="block text-[9px] text-slate-400">{item.sub}</span></span></button>;})}</div>}
   {tab==="profile"&&<>
    <Panel title="Personal Information">
     <div className="grid gap-3 sm:grid-cols-2"><Field label="Full Name" value={name} onChange={setName} placeholder="আপনার পুরো নাম"/><Field label="Username" value={username} onChange={setUsername} placeholder="username" hint="Username এখন শুধু display হবে; পরিবর্তন Auth-এ সংযুক্ত নয়।"/>
      <div className="sm:col-span-2"><div className="mb-1.5 flex justify-between"><span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Email Address</span><span className="text-[10px] font-bold text-emerald-600">{verified?"Verified":"Not verified"}</span></div><div className="flex gap-2"><input type="email" value={email} onChange={e=>setEmail(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white"/><button type="button" onClick={updateEmail} disabled={busy} className="rounded-xl bg-slate-900 px-3 text-[10px] font-bold text-white dark:bg-emerald-600">Update</button></div><p className="mt-1 text-[10px] text-slate-400">নতুন Email-এ verification link পাঠানো হবে।</p></div>
      <div className="grid grid-cols-[90px_1fr] gap-2"><Field label="Country Code" value={dial} onChange={setDial} placeholder="+880"/><Field label="Phone Number" value={phone} onChange={setPhone} placeholder="01XXXXXXXXX"/></div>
      <Field label="Date of Birth (optional)" value={birth} onChange={setBirth} type="date"/><Field label="Country" value={country} onChange={setCountry} placeholder="Bangladesh"/><div className="sm:col-span-2"><Field label="Address (optional)" value={address} onChange={setAddress} placeholder="আপনার যোগাযোগের ঠিকানা"/></div>
     </div>
     <button type="button" onClick={saveProfile} disabled={busy} className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 text-sm font-bold text-white shadow-lg shadow-emerald-600/15 disabled:opacity-50">{busy?"Saving...":<><Check size={17}/> Update Profile</>}</button>
    </Panel>
   </>}
   {tab==="security"&&<>
    <Panel title="Password & Sign-in" subtitle="Account-এর জন্য শক্তিশালী Password ব্যবহার করুন।">
     <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">New Password</span><span className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3 dark:border-slate-700 dark:bg-slate-950"><input type={showPassword?"text":"password"} value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="কমপক্ষে ৮ অক্ষর" className="min-w-0 flex-1 bg-transparent py-3 text-sm text-slate-800 outline-none dark:text-white"/><button type="button" onClick={()=>setShowPassword(v=>!v)} className="p-1 text-slate-400">{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></span></label>
     <div className="mt-3"><Field label="Confirm New Password" value={confirmPassword} onChange={setConfirmPassword} type="password" placeholder="আবার Password লিখুন"/></div>
     <button type="button" onClick={changePassword} disabled={busy||!newPassword||!confirmPassword} className="mt-3 w-full rounded-xl bg-slate-900 py-3 text-xs font-bold text-white disabled:opacity-40 dark:bg-emerald-600">Update Password</button>
    </Panel>
    <Panel title="Two-Factor Authentication (2FA)" subtitle="Authenticator app দিয়ে অতিরিক্ত সুরক্ষা যোগ করুন।">
     <PrefRow icon={ShieldCheck} title="Authenticator App" subtitle={mfaEnabled?"2FA সক্রিয় আছে":"এখনো সক্রিয় করা হয়নি"} right={mfaEnabled?<span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-700">Enabled</span>:<button type="button" onClick={startMfa} disabled={busy} className="rounded-lg bg-emerald-600 px-3 py-2 text-[10px] font-bold text-white">Set up</button>}/>
     {mfaQr&&<div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950"><p className="text-xs font-bold text-slate-700 dark:text-slate-200">Authenticator app-এ QR scan করুন</p><img src={mfaQr} alt="Authenticator QR code" className="mx-auto my-3 h-40 w-40 rounded-lg bg-white p-2"/><p className="break-all text-center text-[10px] text-slate-500">Manual key: {mfaSecret}</p><div className="mt-3 flex gap-2"><input value={mfaCode} onChange={e=>setMfaCode(e.target.value.replace(/\D/g,"").slice(0,6))} inputMode="numeric" placeholder="6-digit code" className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm tracking-[.3em] text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-white"/><button type="button" onClick={verifyMfa} disabled={busy||mfaCode.length!==6} className="rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white">Verify</button></div></div>}
     <p className="mt-2 text-[10px] text-slate-400">SMS 2FA ও Biometric unlock এই Web version-এ এখনো সংযুক্ত নয়।</p>
    </Panel>
    <Panel title="Privacy & Permissions"><PrefRow icon={EyeOff} title="Hide Account Balances" subtitle="Dashboard ও সব page-এ balance masking integration বাকি" right={<span className="rounded-full bg-slate-100 px-2 py-1 text-[9px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-300">Coming soon</span>}/><PrefRow icon={Camera} title="Camera Permission" subtitle="Photo upload-এর সময় Browser permission চাইবে" right={<span className="text-[10px] text-slate-400">When needed</span>}/></Panel>
    <Panel title="Device & Session"><PrefRow icon={MonitorSmartphone} title="Current Session" subtitle={device+" · Current browser"} right={<span className="rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-bold text-emerald-700">Active</span>}/><p className="mt-2 text-[10px] leading-4 text-slate-400">সব Device-এর পূর্ণ তালিকা এবং নির্দিষ্ট Session revoke করার UI এখনো সংযুক্ত নয়।</p></Panel>
   </>}
   {tab==="notifications"&&<>
    <Panel title="Push Notification Preferences" subtitle="কোন ধরনের Alert পেতে চান তা বেছে নিন।">
     {([["transaction","Transaction Alerts","নতুন Income বা Expense যোগ হলে"],["weekly","Weekly Financial Digest","প্রতি রবিবার সপ্তাহের সারাংশ"],["budget","Budget Threshold Warning","Budget 80% অতিক্রম করলে"],["savings","Savings Milestone","Savings Goal পূরণ হলে"]] as [keyof NoticePrefs,string,string][]).map(([key,title,sub])=><PrefRow key={key} icon={Bell} title={title} subtitle={sub} right={<Toggle label={title} checked={Boolean(notices[key])} onChange={v=>saveNotices({...notices,[key]:v})}/>}/>)}
     <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-900 dark:bg-emerald-950/30"><p className="text-xs font-semibold text-emerald-800 dark:text-emerald-200">Push Notification Test</p><p className="mt-1 text-[10px] leading-4 text-emerald-700 dark:text-emerald-300">Login session ব্যবহার করে test notification পাঠান। Access Token আলাদা করে দিতে হবে না।</p><button type="button" onClick={sendPushTest} disabled={pushTestBusy} className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white disabled:opacity-50"><Bell size={15}/>{pushTestBusy?"Sending...":"Send Test Notification"}</button></div>
    </Panel>
    <Panel title="Email Notifications"><PrefRow icon={Mail} title="Monthly Financial Report" subtitle="মাসিক রিপোর্ট Email-এ পেতে চান" right={<Toggle label="Monthly report email" checked={notices.monthlyEmail} onChange={v=>saveNotices({...notices,monthlyEmail:v})}/>}/><PrefRow icon={ShieldCheck} title="Security Login Alerts" subtitle="নতুন Login সম্পর্কে Email alert" right={<Toggle label="Security login email" checked={notices.securityEmail} onChange={v=>saveNotices({...notices,securityEmail:v})}/>}/><p className="mt-2 text-[10px] text-slate-400">Email delivery backend চালু হলে এই পছন্দগুলো কার্যকর হবে।</p></Panel>
    <Panel title="Daily Reminder" subtitle="প্রতিদিন হিসাব যোগ করার কথা মনে করিয়ে দিতে।"><PrefRow icon={Clock3} title="Daily Finance Reminder" subtitle="নির্দিষ্ট সময়ে Reminder" right={<Toggle label="Daily finance reminder" checked={notices.dailyReminder} onChange={v=>saveNotices({...notices,dailyReminder:v})}/>}/><label className="mt-3 flex items-center justify-between gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300">Reminder Time<input type="time" value={notices.reminderTime} onChange={e=>saveNotices({...notices,reminderTime:e.target.value})} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"/></label><p className="mt-2 text-[10px] text-slate-400">সময় সংরক্ষিত হবে; Background reminder পাঠানোর ব্যবস্থা এখনো নেই।</p></Panel>
   </>}
   {tab==="preferences"&&<>
    <Panel title="Primary Currency" subtitle="Search করে Display Currency বেছে নিন।">
     <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search currency..." className="mb-3 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-800 outline-none focus:border-emerald-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white"/>
     <div className="space-y-1">{shownCurrencies.map(c=><button key={c.code} type="button" onClick={()=>setCurrency(c.code)} className={"flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left "+(currency===c.code?"border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30":"border-transparent bg-slate-50 dark:bg-slate-800/60")}><span className="grid h-9 w-9 place-items-center rounded-lg bg-white text-base font-bold text-slate-700 dark:bg-slate-900 dark:text-white">{c.symbol}</span><span className="min-w-0 flex-1"><span className="block text-xs font-bold text-slate-800 dark:text-slate-100">{c.code}</span><span className="block text-[10px] text-slate-400">{c.name}</span></span>{currency===c.code&&<Check size={17} className="text-emerald-600"/>}</button>)}</div>
     <p className="mt-3 text-[10px] text-slate-400">{rateLoading?"Exchange rate লোড হচ্ছে…":rateError||(rateDate?"Reference rate date: "+rateDate:"Rate status unavailable")}</p><button type="button" onClick={saveCurrency} disabled={busy||currency===globalCurrency} className="mt-3 w-full rounded-xl bg-emerald-600 py-3 text-xs font-bold text-white disabled:opacity-40">{busy?"Saving...":"Save Currency"}</button>
    </Panel>
    <Panel title="App Language" subtitle="বর্তমানে FABLE-এর প্রধান ভাষা বাংলা।"><PrefRow icon={Languages} title="বাংলা (Bengali)" subtitle="Active language" right={<span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-700">Active</span>}/><PrefRow icon={Globe2} title="English" subtitle="সম্পূর্ণ English localization প্রস্তুত হলে চালু হবে" right={<span className="text-[9px] font-bold text-slate-400">Coming soon</span>}/></Panel>
    <Panel title="Number & Date Format"><label className="mb-3 flex items-center justify-between gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300">Number Format<select value={numberFormat} onChange={e=>{const next=e.target.value as "bn-BD"|"en-BD";setNumberFormat(next);setNumberLocale(next);try{localStorage.setItem("fable-number-format",next);window.dispatchEvent(new CustomEvent("fable-number-format-change",{detail:next}));}catch{}}} className="max-w-[170px] rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"><option value="bn-BD">বাংলা (১,২৩৪)</option><option value="en-BD">English (1,234)</option></select></label><label className="flex items-center justify-between gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300">Date Format<select value={dateFormat} onChange={e=>{setDateFormat(e.target.value);try{localStorage.setItem("fable-date-format",e.target.value);}catch{}}} className="max-w-[170px] rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"><option value="DD/MM/YYYY">DD/MM/YYYY</option><option value="MM/DD/YYYY">MM/DD/YYYY</option><option value="YYYY-MM-DD">YYYY-MM-DD</option></select></label></Panel>
    <Panel title="App Theme"><PrefRow icon={Palette} title="Theme Preference" subtitle="Light, Dark অথবা System default" right={<select aria-label="App Theme" value={theme} onChange={e=>setTheme(e.target.value as ThemePreference)} className="max-w-[140px] rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-[11px] dark:border-slate-700 dark:bg-slate-900"><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select>}/></Panel>
   </>}
   {!tab&&   <button type="button" onClick={logout} disabled={busy} className="mb-4 mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 text-sm font-bold text-rose-600 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300"><LogOut size={17}/>{busy?"Signing out...":"Sign Out"}</button>
   }
   <p className="pb-5 text-center text-[10px] text-slate-400">FABLE SMART MONEY MANAGER · Your finances, clearly.</p>
  </div>
 </main>;
}
