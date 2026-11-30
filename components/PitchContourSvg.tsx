'use client';

import React from 'react';
import { PitchMoraNode } from '@/lib/pitch-accent';

interface PitchContourSvgProps {
  nodes: PitchMoraNode[];
  label?: string;
  caption?: string;
  compact?: boolean;
}

export function PitchContourSvg({
  nodes,
  label,
  caption,
  compact = false,
}: PitchContourSvgProps) {
  if (!nodes || nodes.length === 0) {
    return (
      <div className="p-3 rounded-md bg-surface-container-low border border-outline-variant/15 text-xs text-outline">
        No pitch contour moras available.
      </div>
    );
  }

  const count = nodes.length;
  const stepX = compact ? 34 : 42;
  const padX = 24;
  const width = Math.max(180, padX * 2 + Math.max(0, count - 1) * stepX);
  const height = compact ? 84 : 96;
  const yHigh = 22;
  const yLow = 54;
  const yLabel = height - 10;

  const coords = nodes.map((node, i) => ({
    ...node,
    x: count === 1 ? width / 2 : padX + i * stepX,
    y: node.high ? yHigh : yLow,
  }));

  const pathD = coords
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
    .join(' ');

  return (
    <div className="space-y-1.5">
      {(label || caption) && (
        <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
          <span className="font-bold text-primary truncate">{label}</span>
          {caption && <span className="text-outline shrink-0">{caption}</span>}
        </div>
      )}

      <div className="w-full overflow-x-auto rounded-md bg-surface-container-low border border-outline-variant/15 px-2 py-1.5">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[180px]"
          style={{ height: `${height}px` }}
          role="img"
          aria-label={`Pitch accent contour for ${nodes.map((n) => n.mora).join('')}`}
        >
          {/* High / Low guide baselines */}
          <line
            x1={10}
            y1={yHigh}
            x2={width - 10}
            y2={yHigh}
            stroke="currentColor"
            strokeOpacity={0.1}
            strokeDasharray="3 3"
          />
          <line
            x1={10}
            y1={yLow}
            x2={width - 10}
            y2={yLow}
            stroke="currentColor"
            strokeOpacity={0.14}
            strokeDasharray="3 3"
          />

          {/* H / L axis hints */}
          <text
            x={4}
            y={yHigh + 3}
            fontSize="8"
            className="fill-outline font-mono"
          >
            H
          </text>
          <text
            x={4}
            y={yLow + 3}
            fontSize="8"
            className="fill-outline font-mono"
          >
            L
          </text>

          {/* Connecting pitch line */}
          {coords.length > 1 && (
            <path
              d={pathD}
              fill="none"
              stroke="#B33A2B"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Nodes, drop marks & mora text */}
          {coords.map((pt) => (
            <g key={`${pt.index}-${pt.mora}`}>
              {pt.dropAfter && (
                <path
                  d={`M ${pt.x + 8} ${pt.y - 6} L ${pt.x + 14} ${pt.y + 4}`}
                  stroke="#B33A2B"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                />
              )}

              {pt.isParticle ? (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={4.5}
                  fill="#FFFDF9"
                  stroke="#6D5E59"
                  strokeWidth={2}
                />
              ) : (
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={4.8}
                  fill={pt.high ? '#B33A2B' : '#FFFDF9'}
                  stroke="#B33A2B"
                  strokeWidth={2.2}
                />
              )}

              <text
                x={pt.x}
                y={yLabel}
                textAnchor="middle"
                fontSize={compact ? '11' : '12'}
                fontWeight={pt.isParticle ? '500' : '700'}
                className={pt.isParticle ? 'fill-outline font-serif' : 'fill-on-surface font-serif'}
              >
                {pt.mora}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
