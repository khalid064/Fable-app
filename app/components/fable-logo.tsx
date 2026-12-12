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
      aria-label="FABLE leaf mark"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Minimal leaf mark; the FABLE wordmark carries the brand name. */}
      <path
        d="M18 77C18 39 43 12 83 13C84 52 59 82 18 77Z"
        fill="#35C99A"
      />
      <path
        d="M24 72C40 55 57 39 77 22"
        stroke="#E4FFF5"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}
