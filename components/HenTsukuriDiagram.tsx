'use client';

import React from 'react';
import { HenTsukuriPosition } from '@/lib/kangxi-radicals';

export function HenTsukuriDiagram({
  position,
  active = false,
  size = 'sm',
}: {
  position: HenTsukuriPosition | 'all';
  active?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dim = size === 'lg' ? 'w-9 h-9' : size === 'md' ? 'w-7 h-7' : 'w-4 h-4';
  const accentFill = '#ae1d14';
  const accentOpacity = active ? 0.85 : 0.72;

  return (
    <svg
      viewBox="0 0 24 24"
      className={`${dim} shrink-0`}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="20"
        height="20"
        rx="2.5"
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.28}
        strokeWidth="1.5"
      />
      {position === 'all' && (
        <>
          <line x1="12" y1="3" x2="12" y2="21" stroke="currentColor" strokeOpacity={0.24} strokeWidth="1" strokeDasharray="2 2" />
          <line x1="3" y1="12" x2="21" y2="12" stroke="currentColor" strokeOpacity={0.24} strokeWidth="1" strokeDasharray="2 2" />
          <rect x="6" y="6" width="12" height="12" rx="1.5" fill={accentFill} fillOpacity={0.24} stroke={accentFill} strokeWidth="1.2" />
        </>
      )}
      {position === 'hen' && (
        <rect x="3" y="3" width="7.5" height="18" rx="1.5" fill={accentFill} fillOpacity={accentOpacity} />
      )}
      {position === 'tsukuri' && (
        <rect x="13.5" y="3" width="7.5" height="18" rx="1.5" fill={accentFill} fillOpacity={accentOpacity} />
      )}
      {position === 'kanmuri' && (
        <rect x="3" y="3" width="18" height="7" rx="1.5" fill={accentFill} fillOpacity={accentOpacity} />
      )}
      {position === 'ashi' && (
        <rect x="3" y="14" width="18" height="7" rx="1.5" fill={accentFill} fillOpacity={accentOpacity} />
      )}
      {position === 'tare' && (
        <path
          d="M3 4.5C3 3.67 3.67 3 4.5 3H21V8.5H8.5V21H3V4.5Z"
          fill={accentFill}
          fillOpacity={accentOpacity}
        />
      )}
      {position === 'nyou' && (
        <path
          d="M3 3H8.5V15.5H21V21H4.5C3.67 21 3 20.33 3 19.5V3Z"
          fill={accentFill}
          fillOpacity={accentOpacity}
        />
      )}
      {position === 'kamae' && (
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M3 4.5C3 3.67 3.67 3 4.5 3H19.5C20.33 3 21 3.67 21 4.5V19.5C21 20.33 20.33 21 19.5 21H4.5C3.67 21 3 20.33 3 19.5V4.5ZM8.5 8.5V15.5H15.5V8.5H8.5Z"
          fill={accentFill}
          fillOpacity={accentOpacity}
        />
      )}
      {position === 'independent' && (
        <rect x="5" y="5" width="14" height="14" rx="2" fill={accentFill} fillOpacity={accentOpacity} />
      )}
    </svg>
  );
}
