// [2026-06-08] Why: Wikiclaw brand mark for header + welcome. Changed: new inline SVG logo (claw over an open book).
import React from "react";

interface WikiclawLogoProps {
  className?: string;
  /** size in px for both width/height; defaults to 32 */
  size?: number;
}

export function WikiclawLogo({ className, size = 32 }: WikiclawLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* badge */}
      <rect
        width="48"
        height="48"
        rx="12"
        fill="currentColor"
        fillOpacity="0.12"
      />
      {/* open book */}
      <path
        d="M9 16.5c4.6-1.9 8.4-1.9 13 0v18c-4.6-1.9-8.4-1.9-13 0v-18Z"
        fill="currentColor"
        fillOpacity="0.85"
      />
      <path
        d="M39 16.5c-4.6-1.9-8.4-1.9-13 0v18c4.6-1.9 8.4-1.9 13 0v-18Z"
        fill="currentColor"
        fillOpacity="0.55"
      />
      <path
        d="M24 16.5v18"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeOpacity="0.9"
      />
      {/* three claw slashes */}
      <path
        d="M16.5 11.5c2.4 2.6 3.6 5.6 3.7 9.4M24 9.6c.1 3.4-.5 6.7-1.9 10M31.5 11.5c-2.4 2.6-3.6 5.6-3.7 9.4"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
