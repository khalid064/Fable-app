"use client";

type FableLogoProps = { size?: number; className?: string };

export default function FableLogo({ size = 28, className = "" }: FableLogoProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className} role="img" aria-label="FABLE">
      <defs>
        <linearGradient id="fable-leaf-f-gradient" x1="14" y1="12" x2="83" y2="88" gradientUnits="userSpaceOnUse">
          <stop stopColor="#55E6B5" />
          <stop offset="1" stopColor="#087F70" />
        </linearGradient>
      </defs>
      <path d="M24 88V37C24 23 35 12 49 12H83C79 27 68 36 51 36H47V47H72C68 60 58 67 44 67H43V88H24Z" fill="url(#fable-leaf-f-gradient)" />
      <path d="M43 47H72C68 60 58 67 44 67H43V47Z" fill="#087F70" opacity=".92" />
      <path d="M32 29C40 21 51 18 66 19" stroke="#E4FFF5" strokeWidth="3.5" strokeLinecap="round" opacity=".8" />
    </svg>
  );
}
