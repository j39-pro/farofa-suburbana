import React from 'react';

interface AlmondBlossomIconProps {
  className?: string;
  filled?: boolean;
}

/**
 * Flor de amendoeira de 5 pétalas — selo botânico de cuidado, vitalidade e zelo da casa.
 */
export const AlmondBlossomIcon: React.FC<AlmondBlossomIconProps> = ({
  className = 'w-4 h-4',
  filled = false,
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* 5 symmetrical rounded/notched almond blossom petals */}
    {[0, 72, 144, 216, 288].map((angle) => (
      <path
        key={angle}
        d="M12 10.6C10.1 8.4 9.5 5.6 10.5 3.6C11.1 2.4 11.7 3.1 12 3.8C12.3 3.1 12.9 2.4 13.5 3.6C14.5 5.6 13.9 8.4 12 10.6Z"
        transform={`rotate(${angle} 12 12)`}
        fill={filled ? 'currentColor' : 'none'}
        fillOpacity={filled ? 0.28 : 0}
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ))}
    {/* Delicate blossom center & stamens */}
    <circle
      cx="12"
      cy="12"
      r="2.1"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.5"
    />
    <circle cx="12" cy="8.7" r="0.6" fill="currentColor" />
    <circle cx="15.1" cy="11" r="0.6" fill="currentColor" />
    <circle cx="13.9" cy="14.7" r="0.6" fill="currentColor" />
    <circle cx="10.1" cy="14.7" r="0.6" fill="currentColor" />
    <circle cx="8.9" cy="11" r="0.6" fill="currentColor" />
  </svg>
);
