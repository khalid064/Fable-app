import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FINORA — Smart Money Manager",
  description: "A clear, calm workspace for understanding your money.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
