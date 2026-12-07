import React from 'react';
import { BRAND_SEAL_LOGO_URL } from '../data/catalog';

interface OliveBranchWatermarkProps {
  className?: string;
}

/**
 * Subtle editorial watermark (4%–6% opacity) combining the official Farofa Suburbana
 * browser-bar seal logo with deep moss green (#3E482A) olive sprigs.
 */
export const OliveBranchWatermark: React.FC<OliveBranchWatermarkProps> = ({
  className = '',
}) => (
  <div
    aria-hidden="true"
    className={`pointer-events-none select-none absolute inset-0 overflow-hidden ${className}`}
  >
    {/* Centered Official Browser-Bar Seal Logo Watermark */}
    <img
      src={BRAND_SEAL_LOGO_URL}
      alt=""
      loading="lazy"
      decoding="async"
      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-44 h-44 sm:w-52 sm:h-52 object-contain opacity-[0.055] grayscale-[15%]"
    />
    {/* Left symmetrical 3-leaf olive sprig */}
    <svg
      viewBox="0 0 120 220"
      fill="none"
      className="absolute -left-3 bottom-3 h-40 w-24 text-[#3E482A] opacity-[0.055]"
    >
      <path
        d="M52 204C44 152 46 96 66 28"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M58 58C42 48 34 32 36 16C50 22 60 38 58 58Z"
        fill="currentColor"
      />
      <path
        d="M50 108C30 96 20 78 24 60C40 68 50 86 50 108Z"
        fill="currentColor"
      />
      <path
        d="M47 156C28 144 20 128 24 110C38 118 48 134 47 156Z"
        fill="currentColor"
      />
      <path
        d="M61 72C76 62 88 48 92 32C76 36 64 52 61 72Z"
        fill="currentColor"
      />
      <path
        d="M53 122C70 112 82 98 86 80C70 86 58 102 53 122Z"
        fill="currentColor"
      />
      <path
        d="M50 168C66 158 76 144 80 128C66 134 54 148 50 168Z"
        fill="currentColor"
      />
    </svg>

    {/* Right mirrored 3-leaf olive sprig */}
    <svg
      viewBox="0 0 120 220"
      fill="none"
      className="absolute -right-3 bottom-3 h-40 w-24 text-[#3E482A] opacity-[0.055] -scale-x-100"
    >
      <path
        d="M52 204C44 152 46 96 66 28"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M58 58C42 48 34 32 36 16C50 22 60 38 58 58Z"
        fill="currentColor"
      />
      <path
        d="M50 108C30 96 20 78 24 60C40 68 50 86 50 108Z"
        fill="currentColor"
      />
      <path
        d="M47 156C28 144 20 128 24 110C38 118 48 134 47 156Z"
        fill="currentColor"
      />
      <path
        d="M61 72C76 62 88 48 92 32C76 36 64 52 61 72Z"
        fill="currentColor"
      />
      <path
        d="M53 122C70 112 82 98 86 80C70 86 58 102 53 122Z"
        fill="currentColor"
      />
      <path
        d="M50 168C66 158 76 144 80 128C66 134 54 148 50 168Z"
        fill="currentColor"
      />
    </svg>

    {/* Minimal top twin olive leaf accent */}
    <svg
      viewBox="0 0 80 40"
      fill="none"
      className="absolute top-2.5 left-1/2 -translate-x-1/2 h-8 w-16 text-[#3E482A] opacity-[0.06]"
    >
      <path
        d="M39 34C29 28 22 18 22 8C32 11 39 21 39 34Z"
        fill="currentColor"
      />
      <path
        d="M41 34C51 28 58 18 58 8C48 11 41 21 41 34Z"
        fill="currentColor"
      />
    </svg>
  </div>
);
