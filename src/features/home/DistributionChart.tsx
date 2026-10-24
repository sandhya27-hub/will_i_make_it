import React from 'react';
import { EnergyPrediction } from '../../domain/types';

interface DistributionChartProps {
  prediction: EnergyPrediction;
  usableEnergyKwh: number;
  reserveKwh: number;
  confidenceTarget: number;
}

export const DistributionChart: React.FC<DistributionChartProps> = ({
  prediction,
  usableEnergyKwh,
  reserveKwh,
  confidenceTarget,
}) => {
  const mean = prediction.meanKwh;
  const std = Math.max(0.2, prediction.stdKwh);

  // Allowable energy budget before eating into reserve
  const allowableBudgetKwh = Math.max(0, usableEnergyKwh - reserveKwh);

  // Compute points for Gaussian curve: x from mean - 3*std to mean + 3*std
  const minX = Math.max(0, mean - 3.2 * std);
  const maxX = Math.max(usableEnergyKwh * 1.1, mean + 3.2 * std);
  const rangeX = maxX - minX;

  const pointsCount = 60;
  const step = rangeX / (pointsCount - 1);

  // SVG dimensions
  const width = 360;
  const height = 110;
  const padBottom = 24;
  const padTop = 14;
  const padLeft = 12;
  const padRight = 12;
  const chartWidth = width - padLeft - padRight;
  const chartHeight = height - padTop - padBottom;

  const gaussian = (x: number) => {
    const exponent = -0.5 * Math.pow((x - mean) / std, 2);
    return (1 / (std * Math.sqrt(2 * Math.PI))) * Math.exp(exponent);
  };

  const maxDensity = gaussian(mean);

  const scaleX = (x: number) => {
    return padLeft + ((x - minX) / rangeX) * chartWidth;
  };

  const scaleY = (density: number) => {
    return padTop + chartHeight - (density / maxDensity) * chartHeight;
  };

  // Build points array
  const points: Array<{ xVal: number; px: number; py: number }> = [];
  for (let i = 0; i < pointsCount; i++) {
    const xVal = minX + i * step;
    points.push({
      xVal,
      px: scaleX(xVal),
      py: scaleY(gaussian(xVal)),
    });
  }

  // Curve SVG path
  const curvePathD = points.reduce((acc, pt, idx) => {
    return idx === 0 ? `M ${pt.px} ${pt.py}` : `${acc} L ${pt.px} ${pt.py}`;
  }, '');

  // Fill area under curve up to allowable budget (Safe mass)
  const safePoints = points.filter(pt => pt.xVal <= allowableBudgetKwh);
  let safeAreaPath = '';
  if (safePoints.length > 0) {
    const first = safePoints[0];
    const last = safePoints[safePoints.length - 1];
    const budgetPx = scaleX(allowableBudgetKwh);
    const budgetPy = scaleY(gaussian(allowableBudgetKwh));

    safeAreaPath = `M ${first.px} ${padTop + chartHeight} L ${first.px} ${first.py} ` +
      safePoints.map(p => `L ${p.px} ${p.py}`).join(' ') +
      ` L ${budgetPx} ${budgetPy} L ${budgetPx} ${padTop + chartHeight} Z`;
  }

  const budgetPx = scaleX(allowableBudgetKwh);
  const totalUsablePx = scaleX(usableEnergyKwh);
  const meanPx = scaleX(mean);

  return (
    <div className="w-full flex flex-col">
      <div className="flex items-center justify-between text-xs text-[#5A645F] mb-1">
        <span className="font-semibold text-[#1D2421]">Energy Uncertainty Distribution</span>
        <span className="text-[11px]">Mean &plusmn; 1.3&sigma; ({prediction.p10Kwh.toFixed(1)}–{prediction.p90Kwh.toFixed(1)} kWh)</span>
      </div>

      <div className="w-full h-28 bg-stone-50/70 border border-[#E3E6E0] rounded-xl p-2 relative">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-full overflow-visible"
          role="img"
          aria-label={`Uncertainty distribution curve with mean consumption at ${mean.toFixed(1)} kWh and allowable energy budget at ${allowableBudgetKwh.toFixed(1)} kWh`}
        >
          <defs>
            <linearGradient id="safeAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0.05" />
            </linearGradient>
          </defs>

          {/* Baseline horizontal axis */}
          <line
            x1={padLeft}
            y1={padTop + chartHeight}
            x2={width - padRight}
            y2={padTop + chartHeight}
            stroke="#CBD5E1"
            strokeWidth="1.5"
          />

          {/* Safe probability mass fill */}
          {safeAreaPath && (
            <path d={safeAreaPath} fill="url(#safeAreaGrad)" />
          )}

          {/* Full Distribution Curve */}
          <path
            d={curvePathD}
            fill="none"
            stroke="#0F5D44"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Mean Line */}
          <line
            x1={meanPx}
            y1={padTop}
            x2={meanPx}
            y2={padTop + chartHeight}
            stroke="#0F5D44"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
          <text
            x={meanPx}
            y={padTop - 2}
            fontSize="9"
            fill="#0F5D44"
            textAnchor="middle"
            fontWeight="bold"
          >
            Mean: {mean.toFixed(1)}k
          </text>

          {/* Allowable Budget Line (Usable minus Reserve) */}
          {allowableBudgetKwh >= minX && allowableBudgetKwh <= maxX && (
            <>
              <line
                x1={budgetPx}
                y1={padTop + 4}
                x2={budgetPx}
                y2={padTop + chartHeight}
                stroke="#D97706"
                strokeWidth="2"
              />
              <text
                x={budgetPx}
                y={padTop + chartHeight + 14}
                fontSize="9"
                fill="#B45309"
                textAnchor="middle"
                fontWeight="bold"
              >
                Reserve Cutoff ({allowableBudgetKwh.toFixed(1)} kWh)
              </text>
            </>
          )}

          {/* Total Usable Battery Line */}
          {usableEnergyKwh >= minX && usableEnergyKwh <= maxX && (
            <>
              <line
                x1={totalUsablePx}
                y1={padTop + 6}
                x2={totalUsablePx}
                y2={padTop + chartHeight}
                stroke="#B3402D"
                strokeWidth="1.5"
                strokeDasharray="2 2"
              />
              <text
                x={totalUsablePx}
                y={padTop - 2}
                fontSize="9"
                fill="#B3402D"
                textAnchor="middle"
                fontWeight="bold"
              >
                Max Usable: {usableEnergyKwh.toFixed(1)}k
              </text>
            </>
          )}
        </svg>
      </div>

      <div className="flex items-center justify-between text-[11px] text-[#5A645F] mt-1.5 px-1">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/40 border border-emerald-600 inline-block" />
          <span>Shaded mass = Probability of reaching with reserve intact</span>
        </span>
        <span className="font-mono text-stone-700">Reserve Target: {confidenceTarget}%</span>
      </div>
    </div>
  );
};
