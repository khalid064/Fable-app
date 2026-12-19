import type { Metadata } from "next";
import "./globals.css";
import { CurrencyProvider } from "@/lib/currency-context";
import { ThemeProvider } from "@/lib/theme-context";
import PushNotificationManager from "@/app/components/push-notification-manager";
export const metadata: Metadata = {
  title: "FABLE — Smart Money Manager",
  description: "A clear, calm workspace for understanding your money.",
  icons: { icon: "/fable-logo.png", shortcut: "/fable-logo.png", apple: "/fable-logo.png" },
};
const themeInit = `(function(){try{var p=localStorage.getItem("fable-theme-preference")||"system";var d=matchMedia("(prefers-color-scheme: dark)").matches;var t=p==="system"?(d?"dark":"light"):p;document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;}catch(e){document.documentElement.dataset.theme="dark";}})();`;
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="bn" suppressHydrationWarning><head><link rel="preconnect" href="https://fonts.googleapis.com"/><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/><link href="https://fonts.googleapis.com/css2?family=Anek+Bangla:wght@600;700&family=Hind+Siliguri:wght@400;500;600;700&display=swap" rel="stylesheet"/><script dangerouslySetInnerHTML={{__html:themeInit}} /></head><body><ThemeProvider><CurrencyProvider><PushNotificationManager />{children}</CurrencyProvider></ThemeProvider></body></html>;
}
