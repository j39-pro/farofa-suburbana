import React from 'react';

interface TeacherPointerIconProps {
  className?: string;
}

/**
 * Varinha de professor (ponteiro de instrução) para orientações e dicas guiadas.
 */
export const TeacherPointerIcon: React.FC<TeacherPointerIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Pointer shaft (diagonal tapered teacher baton) */}
    <path
      d="M4.2 19.8L18.2 5.8"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    {/* Ergonomic handle grip near base */}
    <path
      d="M3.5 20.5L7.4 16.6"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    {/* Pointer tip dot */}
    <circle cx="19.2" cy="4.8" r="1.35" fill="currentColor" />
    {/* Subtle instruction board line being pointed to */}
    <path
      d="M14.5 15.5H20.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path
      d="M16.5 19H20.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);
