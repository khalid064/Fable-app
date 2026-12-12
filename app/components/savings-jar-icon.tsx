"use client";

type SavingsJarIconProps = { size?: number; className?: string };

export default function SavingsJarIcon({ size = 20, className = "" }: SavingsJarIconProps) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="fable-wallet-body" x1="7" y1="10" x2="25" y2="29" gradientUnits="userSpaceOnUse">
          <stop stopColor="#49D49B"/><stop offset="1" stopColor="#078B62"/>
        </linearGradient>
        <linearGradient id="fable-wallet-flap" x1="5" y1="11" x2="26" y2="21" gradientUnits="userSpaceOnUse">
          <stop stopColor="#65E4B1"/><stop offset="1" stopColor="#16A879"/>
        </linearGradient>
      </defs>
      <circle cx="22.2" cy="8.2" r="5.4" fill="#F5C34F" stroke="#D99A24" strokeWidth="1"/>
      <circle cx="22.2" cy="8.2" r="3.9" stroke="#FFE59A" strokeWidth=".8"/>
      <path d="M22.2 5.5v5.4M20.8 6.7h2a1.05 1.05 0 0 1 0 2.1h-1.2a1.05 1.05 0 0 0 0 2.1h2" stroke="#A66C17" strokeWidth="1" strokeLinecap="round"/>
      <path d="M6 11.2c0-1.5 1.2-2.7 2.7-2.7h15.1c1.5 0 2.7 1.2 2.7 2.7v14.1c0 1.5-1.2 2.7-2.7 2.7H8.7C7.2 28 6 26.8 6 25.3V11.2Z" fill="url(#fable-wallet-body)" stroke="#087A58" strokeWidth="1"/>
      <path d="M6.2 13.2c0-1.3 1.1-2.4 2.4-2.4h17.1c.9 0 1.6.7 1.6 1.6v4.1h-5.1c-1.9 0-3.4 1.5-3.4 3.4s1.5 3.4 3.4 3.4h5.1v1.1c0 .9-.7 1.6-1.6 1.6H8.6c-1.3 0-2.4-1.1-2.4-2.4V13.2Z" fill="url(#fable-wallet-flap)" stroke="#087A58" strokeWidth=".8"/>
      <path d="M19.8 16.5h6.4c1.1 0 2 .9 2 2v3.2c0 1.1-.9 2-2 2h-6.4c-1.1 0-2-.9-2-2v-3.2c0-1.1.9-2 2-2Z" fill="#159B70" stroke="#087A58" strokeWidth=".8"/>
      <circle cx="21.4" cy="20.1" r="2.15" fill="#FFD65D" stroke="#B98220" strokeWidth=".8"/>
      <circle cx="20.8" cy="19.5" r=".65" fill="#FFF0B5" opacity=".9"/>
      <path d="M9 12.3h7.5" stroke="#C5FFE9" strokeWidth="1" strokeLinecap="round" opacity=".7"/>
    </svg>
  );
}
