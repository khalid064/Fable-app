"use client";

type FableLogoProps = { size?: number; className?: string };

export default function FableLogo({ size = 28, className = "" }: FableLogoProps) {
  return (
    <img
      src="/fable-logo.png"
      width={size}
      height={size}
      className={className}
      alt="FABLE"
      draggable={false}
    />
  );
}
