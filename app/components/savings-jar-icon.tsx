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
      {/* Growing plant */}
      <path d="M16 22.5V10.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <path d="M15.8 15.5C10.8 15.5 8.1 12.8 8 8.2c4.8-.1 7.7 2.2 7.8 7.3Z" fill="currentColor" fillOpacity=".82"/>
      <path d="M16.2 12.8c.2-4.8 3.1-7.5 8-7.4-.1 4.7-2.9 7.4-8 7.4Z" fill="currentColor"/>
      <path d="M16 10.7c1.1-1.4 2.5-2.5 4.2-3.3" stroke="#E9FFF7" strokeOpacity=".75" strokeWidth="1" strokeLinecap="round"/>
      {/* Gold coin stack */}
      <path d="M8 24.1c0-1.2 3.6-2.2 8-2.2s8 1 8 2.2v3.2c0 1.2-3.6 2.2-8 2.2s-8-1-8-2.2v-3.2Z" fill="#EAB84F"/>
      <ellipse cx="16" cy="24.1" rx="8" ry="2.2" fill="#FFD978" stroke="#B98528" strokeWidth=".9"/>
      <path d="M9 26.3c1.5.8 4.1 1.2 7 1.2s5.5-.4 7-1.2" stroke="#B98528" strokeWidth=".8" strokeLinecap="round"/>
      <path d="M10.5 21.1c.7-1 3-1.7 5.5-1.7s4.8.7 5.5 1.7" stroke="#B98528" strokeWidth=".9" strokeLinecap="round"/>
      <path d="M12.5 24.1h7" stroke="#B98528" strokeWidth=".9" strokeLinecap="round" opacity=".75"/>
      {/* Small growth accent */}
      <path d="M5.2 16.5h2.2M6.3 15.4v2.2" stroke="#EAB84F" strokeWidth="1.3" strokeLinecap="round"/>
    </svg>
  );
}
