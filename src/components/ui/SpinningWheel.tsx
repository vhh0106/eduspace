'use client';

import React from 'react';

const DEFAULT_WHEEL_COLORS = [
  '#4F46E5',
  '#0891B2',
  '#F59E0B',
  '#10B981',
  '#EC4899',
  '#7C3AED',
  '#0EA5E9',
  '#F97316',
];

function polarToCartesian(cx: number, cy: number, radius: number, angleInDegrees: number) {
  const rad = ((angleInDegrees - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function describeSlicePath(cx: number, cy: number, radius: number, startDeg: number, endDeg: number) {
  const start = polarToCartesian(cx, cy, radius, endDeg);
  const end = polarToCartesian(cx, cy, radius, startDeg);
  const largeArc = endDeg - startDeg <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)} Z`;
}

function formatSliceLabel(label: string, total: number): string {
  const clean = label.trim();
  const maxChars = total <= 6 ? 14 : total <= 12 ? 12 : total <= 20 ? 10 : 8;
  if (clean.length <= maxChars) return clean;
  // For Vietnamese full names like "Nguyễn Minh Anh", prefer showing last 2 words if it fits neatly
  const parts = clean.split(/\s+/);
  if (parts.length >= 3) {
    const shortName = parts.slice(-2).join(' ');
    if (shortName.length <= maxChars) return shortName;
  }
  return `${clean.slice(0, maxChars - 1)}…`;
}

export interface SpinningWheelProps {
  items: string[];
  angle: number;
  spinning?: boolean;
  durationMs?: number;
  sizePx?: number;
  centerLabel?: string;
  onCenterClick?: () => void;
}

export function SpinningWheel({
  items,
  angle,
  spinning = false,
  durationMs = 2600,
  sizePx = 280,
  centerLabel,
  onCenterClick,
}: SpinningWheelProps) {
  const cx = 180;
  const cy = 180;
  const radius = 162;
  const count = items.length;

  const fontSize =
    count <= 6 ? 15 : count <= 10 ? 13 : count <= 16 ? 11.5 : count <= 24 ? 9.5 : 8;

  return (
    <div
      className="relative inline-flex select-none items-center justify-center"
      style={{ width: sizePx, height: sizePx }}
    >
      {/* Top Pointer Arrow (12 o'clock) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-2.5 left-1/2 z-20 -translate-x-1/2 drop-shadow-[0_3px_5px_rgba(15,23,42,0.35)]"
      >
        <svg width="28" height="30" viewBox="0 0 28 30" fill="none">
          <path
            d="M14 29L2 5C1.3 3.6 2.3 2 3.8 2H24.2C25.7 2 26.7 3.6 26 5L14 29Z"
            fill="#EF4444"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Rotating SVG Wheel */}
      <svg
        viewBox="0 0 360 360"
        className="h-full w-full rounded-full shadow-[0_14px_34px_-10px_rgba(15,23,42,0.28)]"
        style={{
          transform: `rotate(${angle}deg)`,
          transition: `transform ${durationMs}ms cubic-bezier(0.15, 0.75, 0.1, 1)`,
        }}
        role="img"
        aria-label={`Vòng quay gồm ${count} mục`}
      >
        {/* Outer Rim */}
        <circle cx={cx} cy={cy} r={176} fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="3" />

        {count === 0 && (
          <g>
            <circle cx={cx} cy={cy} r={radius} fill="#4F46E5" />
            <text
              x={cx}
              y={cy - 54}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="15"
              fontWeight="700"
            >
              Chưa có danh sách
            </text>
          </g>
        )}

        {count === 1 && (
          <g>
            <circle cx={cx} cy={cy} r={radius} fill={DEFAULT_WHEEL_COLORS[0]} />
            <text
              x={cx}
              y={cy - 68}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="18"
              fontWeight="800"
            >
              {formatSliceLabel(items[0], 1)}
            </text>
          </g>
        )}

        {count >= 2 &&
          items.map((label, idx) => {
            const sliceDeg = 360 / count;
            const startDeg = idx * sliceDeg;
            const endDeg = (idx + 1) * sliceDeg;
            const midDeg = startDeg + sliceDeg / 2;
            const fill = DEFAULT_WHEEL_COLORS[idx % DEFAULT_WHEEL_COLORS.length];
            const textRadius = count <= 8 ? radius * 0.62 : radius * 0.66;
            const peg = polarToCartesian(cx, cy, radius + 6, startDeg);

            return (
              <g key={`${label}-${idx}`}>
                <path
                  d={describeSlicePath(cx, cy, radius, startDeg, endDeg)}
                  fill={fill}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <text
                  x={cx + textRadius}
                  y={cy}
                  fill="#FFFFFF"
                  fontSize={fontSize}
                  fontWeight="700"
                  textAnchor="middle"
                  dominantBaseline="central"
                  transform={`rotate(${midDeg - 90} ${cx} ${cy})`}
                  style={{
                    textShadow: '0 1px 2px rgba(15, 23, 42, 0.35)',
                    fontFamily: 'var(--font-be-vietnam), system-ui, sans-serif',
                  }}
                >
                  {formatSliceLabel(label, count)}
                </text>
                <circle cx={peg.x} cy={peg.y} r="3" fill="#CBD5E1" />
              </g>
            );
          })}
      </svg>

      {/* Center Hub Button */}
      <button
        type="button"
        onClick={onCenterClick}
        disabled={spinning || !onCenterClick}
        aria-label="Quay vòng quay"
        className="absolute z-10 flex h-14 w-14 flex-col items-center justify-center rounded-full border-4 border-white bg-slate-900 text-white shadow-[0_4px_14px_rgba(15,23,42,0.35)] transition hover:scale-105 active:scale-95 disabled:cursor-default disabled:hover:scale-100"
      >
        <span className="font-display text-[11px] font-extrabold leading-none">
          {centerLabel || (spinning ? '...' : 'QUAY')}
        </span>
      </button>
    </div>
  );
}
