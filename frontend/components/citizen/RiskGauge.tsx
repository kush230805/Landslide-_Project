'use client';

import React from 'react';

export default function RiskGauge({
  angle,
  size = 'md',
}: {
  angle: number;
  size?: 'md' | 'lg';
}) {
  const widthClass = size === 'lg' ? 'w-40' : 'w-28';
  return (
    <div className={`${widthClass} shrink-0`} aria-hidden="true">
      <svg viewBox="0 0 120 72" className="w-full h-auto overflow-visible">
        <path
          d="M 14 60 A 46 46 0 0 1 30 25"
          fill="none"
          stroke="#15803D"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M 35 21 A 46 46 0 0 1 60 14"
          fill="none"
          stroke="#EAB308"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M 65 14 A 46 46 0 0 1 90 21"
          fill="none"
          stroke="#F97316"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M 95 25 A 46 46 0 0 1 106 60"
          fill="none"
          stroke="#DC2626"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <g
          transform={`rotate(${angle} 60 60)`}
          style={{ transition: 'transform 250ms cubic-bezier(0.2, 0, 0, 1)' }}
        >
          <line
            x1="60"
            y1="60"
            x2="60"
            y2="24"
            stroke="#1B1C1A"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="60" cy="60" r="5" fill="#1B1C1A" />
        </g>
      </svg>
    </div>
  );
}
