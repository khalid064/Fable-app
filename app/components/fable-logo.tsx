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
        <linearGradient id="fable-f-stroke" x1="20" y1="15" x2="78" y2="88" gradientUnits="userSpaceOnUse">
          <stop stopColor="#55E6B5" />
          <stop offset="1" stopColor="#087F70" />
        </linearGradient>
      </defs>

      {/* A complete, unmistakable F monogram */}
      <path
        d="M28 85V20H77M28 49H64"
        stroke="url(#fable-f-stroke)"
        strokeWidth="14"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Leaf detail grows from the upper arm of the F */}
      <path
        d="M66 20C69 8 81 4 92 9C89 21 80 29 66 20Z"
        fill="#35C99A"
      />
      <path
        d="M69 20C75 16 81 13 88 11"
        stroke="#E4FFF5"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
