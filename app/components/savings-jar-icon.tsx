"use client";

type SavingsJarIconProps = { size?: number; className?: string };

export default function SavingsJarIcon({ size = 20, className = "" }: SavingsJarIconProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M10 8.5h12M12 6h8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
      <path d="M9 10.5c-1.8 1.3-3 3.4-3 5.8v7.2c0 2.5 2 4.5 4.5 4.5h11c2.5 0 4.5-2 4.5-4.5v-7.2c0-2.4-1.2-4.5-3-5.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M12 20.5c1.1-2.2 3.1-3.3 5.5-3.3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/>
      <path d="M16.8 15.7c.1-2.9 2.3-4.9 5.8-5.2-.1 3.4-1.8 5.7-5.8 5.2Z" fill="currentColor" fillOpacity=".22" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
      <circle cx="11.5" cy="17" r="3.1" fill="#F5C76A" stroke="currentColor" strokeWidth="1.2"/>
      <path d="M11.5 15.3v3.4M10.4 16.1h1.5a.8.8 0 0 1 0 1.6h-.8a.8.8 0 0 1 0 1.6h1.2" stroke="#76511A" strokeWidth="1" strokeLinecap="round"/>
      <path d="M4.5 20.5H6M26 20.5h1.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  );
}
