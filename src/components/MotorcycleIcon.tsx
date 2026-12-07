import React from 'react';

interface MotorcycleIconProps {
  className?: string;
}

/**
 * Clean architectural stroke icon of a delivery motorcycle,
 * designed on a 24×24 Lucide-compatible grid.
 */
export const MotorcycleIcon: React.FC<MotorcycleIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
  >
    {/* Rear wheel */}
    <circle cx="5.5" cy="17.5" r="3" />
    {/* Front wheel */}
    <circle cx="18.5" cy="17.5" r="3" />
    {/* Rear delivery rack / box */}
    <path d="M3 10.5h4.2v3H3z" />
    {/* Seat & fuel tank */}
    <path d="M7.2 13.5h3.8l2.2-2.2h2.4" />
    {/* Chassis & engine */}
    <path d="M5.5 17.5h6.2l2.8-4.5" />
    {/* Front fork & handlebars */}
    <path d="M18.5 17.5L15.2 8.2h2.1" />
    {/* Headlight accent */}
    <path d="M16.2 10.5h2.2" />
  </svg>
);
