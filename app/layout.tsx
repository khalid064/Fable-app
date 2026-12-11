import type { Metadata } from "next";
import "./globals.css";
import { CurrencyProvider } from "@/lib/currency-context";

export const metadata: Metadata = {
  title: "FABLE — Smart Money Manager",
  description: "A clear, calm workspace for understanding your money.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><CurrencyProvider>{children}</CurrencyProvider></body>
    </html>
  );
}
