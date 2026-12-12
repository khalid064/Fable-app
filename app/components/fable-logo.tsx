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
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Solid-color monogram avoids SVG gradient ID conflicts across repeated logos. */}
      <path
        d="M27 86V19H76M27 50H64"
        stroke="#20B88A"
        strokeWidth="15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Leaf accent attached to the top arm of the F. */}
      <path
        d="M65 20C68 8 81 4 93 9C90 22 80 29 65 20Z"
        fill="#35C99A"
      />
      <path
        d="M69 20C76 16 83 12 89 11"
        stroke="#E4FFF5"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
