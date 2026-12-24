import React from 'react';

/** A tick drawn as if by hand. */
export const DrawnCheck: React.FC<{ size?: string }> = ({ size = '1em' }) => (
  <svg className="rm-check" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 13l5.5 6L20 5" pathLength="1" />
  </svg>
);
