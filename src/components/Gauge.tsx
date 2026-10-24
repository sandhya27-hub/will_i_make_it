import React from 'react';
import { DataSourceTag } from './DataSourceTag';
import { Tooltip } from './Tooltip';

interface GaugeProps {
  value: number; // 0 to 100
  target: number; // e.g. 90
  reservePct: number; // e.g. 10
  className?: string;
}

export const Gauge: React.FC<GaugeProps> = ({
  value,
  target,
  reservePct,
  className = '',
}) => {
  // Clamped 0-100
  const clampedVal = Math.min(100, Math.max(0, value));

  // Semicircular arc from 180 deg (left) to 0 deg (right)
  // Radius = 76, Center = (110, 88)
  const cx = 110;
  const cy = 88;
  const r = 76;

  // Convert percentage (0..100) to radians: 0% -> PI, 100% -> 0
  const pctToAngleRad = (p: number) => {
    return Math.PI - (p / 100) * Math.PI;
  };

  const pctToPoint = (p: number, radius = r) => {
    const angle = pctToAngleRad(p);
    return {
      x: cx + radius * Math.cos(angle),
      y: cy - radius * Math.sin(angle),
    };
  };

  // Needle angle in degrees: 0% -> -90 deg, 50% -> 0 deg, 100% -> +90 deg
  const needleDeg = (clampedVal / 100) * 180 - 90;

  // Target tick mark position
  const targetPtInner = pctToPoint(target, r - 10);
  const targetPtOuter = pctToPoint(target, r + 10);

  // Status color for value
  let gaugeColor = '#0F5D44'; // emerald safe
  let verdictShort = 'Safe Arrival';
  if (clampedVal < target - 10) {
    gaugeColor = '#B3402D'; // red danger
    verdictShort = 'Insufficient Energy';
  } else if (clampedVal < target) {
    gaugeColor = '#B45309'; // amber caution
    verdictShort = 'Marginal Reserve';
  }

  return (
    <div className={`flex flex-col items-center select-none ${className}`}>
      <div className="relative w-64 flex flex-col items-center">
        <svg
          viewBox="0 0 220 110"
          className="w-full h-28 overflow-visible"
          role="meter"
          aria-valuenow={clampedVal}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Arrival probability: ${clampedVal}% against target ${target}%`}
        >
          <defs>
            <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#B3402D" />
              <stop offset="65%" stopColor="#D97706" />
              <stop offset="85%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#0F5D44" />
            </linearGradient>
            <filter id="gaugeShadow" x="-10%" y="-10%" width="120%" height="120%">
              <feDropShadow dx="0" dy="2" stdDeviation="2" floodOpacity="0.15" />
            </filter>
          </defs>

          {/* Background track */}
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none"
            stroke="#E3E6E0"
            strokeWidth="14"
            strokeLinecap="round"
          />

          {/* Active colored gradient arc */}
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none"
            stroke="url(#gaugeGradient)"
            strokeWidth="14"
            strokeLinecap="round"
            opacity="0.9"
          />

          {/* Target marker line */}
          <line
            x1={targetPtInner.x}
            y1={targetPtInner.y}
            x2={targetPtOuter.x}
            y2={targetPtOuter.y}
            stroke="#1D2421"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* Needle pivot shadow and circle */}
          <circle cx={cx} cy={cy} r="5.5" fill="#1D2421" filter="url(#gaugeShadow)" />
          <circle cx={cx} cy={cy} r="2" fill="#FFFFFF" />

          {/* Needle line */}
          <g transform={`rotate(${needleDeg} ${cx} ${cy})`} className="transition-transform duration-300 ease-out">
            <line
              x1={cx}
              y1={cy}
              x2={cx}
              y2={cy - r + 8}
              stroke="#1D2421"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>

          {/* Gauge bottom labels */}
          <text x={cx - r - 2} y={cy + 16} fontSize="9" fill="#5A645F" textAnchor="middle" fontWeight="500">
            0%
          </text>
          <text x={targetPtOuter.x} y={targetPtOuter.y - 6} fontSize="9" fill="#1D2421" textAnchor="middle" fontWeight="bold">
            {target}% Target
          </text>
          <text x={cx + r + 2} y={cy + 16} fontSize="9" fill="#5A645F" textAnchor="middle" fontWeight="500">
            100%
          </text>
        </svg>

        {/* Center Readout positioned cleanly under the arc */}
        <div className="flex flex-col items-center mt-1">
          <div className="flex items-baseline gap-1">
            <span
              className="text-4xl font-extrabold tracking-tight font-mono transition-colors duration-200"
              style={{ color: gaugeColor }}
            >
              {clampedVal.toFixed(0)}%
            </span>
          </div>
          <span className="text-xs font-bold text-[#1D2421]">
            {verdictShort}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1 mt-2 text-center text-xs text-[#5A645F]">
        <span>Chance of reaching with {reservePct}% reserve</span>
        <Tooltip
          title="Arrival Probability Logic"
          content={
            <span>
              Arrival probability is evaluated by calculating how much of the energy distribution falls below your usable battery minus the {reservePct}% arrival reserve. If probability &ge; {target}%, it is safe.
            </span>
          }
        />
      </div>

      <div className="mt-1.5">
        <DataSourceTag provenance="simulated" label="Illustrative estimate (uncalibrated)" />
      </div>
    </div>
  );
};
