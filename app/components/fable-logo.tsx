"use client";

type FableLogoProps = { size?: number; className?: string };

export default function FableLogo({ size = 28, className = "" }: FableLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      className={className}
      role="img"
      aria-label="FABLE"
    >
      <defs>
        <linearGradient id="fable-leaf-gradient" x1="15" y1="12" x2="82" y2="88" gradientUnits="userSpaceOnUse">
          <stop stopColor="#35D6A0" />
          <stop offset="1" stopColor="#087F70" />
        </linearGradient>
      </defs>
      <path d="M14 53C14 31 31 14 54 14H86C83 35 69 47 47 49H31C25 49 19 51 14 53Z" fill="url(#fable-leaf-gradient)" />
      <path d="M14 87C14 66 29 51 50 51H78C74 70 61 82 42 84H28C22 84 17 85 14 87Z" fill="#075F5B" />
      <path d="M23 62C31 56 40 54 52 54" stroke="#D9FFF1" strokeOpacity=".82" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
