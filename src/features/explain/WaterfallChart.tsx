import React from 'react';
import { ContributionBreakdown } from '../../domain/types';
import { formatSigned } from '../../domain/format';

interface WaterfallChartProps {
  breakdown: ContributionBreakdown;
  distanceKm: number;
}

export const WaterfallChart: React.FC<WaterfallChartProps> = ({
  breakdown,
  distanceKm,
}) => {
  const dist = Math.max(1, distanceKm);

  // Items to plot
  const factors = [
    { key: 'baseline', label: 'Flat Baseline (Rolling + Aero)', valKwh: breakdown.baselineKwh, isBase: true },
    { key: 'elevationGain', label: 'Elevation Climb (m·g·Δh)', valKwh: breakdown.elevationGainKwh },
    { key: 'elevationDescent', label: 'Downhill Regen Recovery', valKwh: breakdown.elevationDescentKwh, isNegative: true },
    { key: 'traffic', label: 'Traffic Stop-Start Losses', valKwh: breakdown.trafficStopStartKwh },
    { key: 'wind', label: 'Aerodynamic Wind (Headwind/Tailwind)', valKwh: breakdown.windAeroKwh, isNegative: breakdown.windAeroKwh < 0 },
    { key: 'ac', label: 'Cabin A/C Cooling Load', valKwh: breakdown.acLoadKwh },
    { key: 'payload', label: 'Extra Payload Friction', valKwh: breakdown.payloadKwh },
    { key: 'temp', label: 'Ambient Temperature & Battery Thermal Load', valKwh: breakdown.ambientTempKwh },
    { key: 'roughness', label: 'Road Roughness Multiplier', valKwh: breakdown.roadRoughnessKwh },
    { key: 'style', label: 'Driving Mode Throttle Curve', valKwh: breakdown.drivingStyleKwh },
    { key: 'aux', label: 'Auxiliary Vehicle Electronics', valKwh: breakdown.auxElectronicsKwh },
    { key: 'total', label: 'Net Predicted Energy', valKwh: breakdown.netTotalKwh, isTotal: true },
  ];

  // Maximum value for scale
  const maxVal = Math.max(...factors.map(f => Math.abs(f.valKwh)), breakdown.netTotalKwh, 1);

  return (
    <div className="w-full space-y-2.5">
      <div className="flex items-center justify-between text-xs text-[#5A645F] pb-1 border-b border-[#E3E6E0]">
        <span className="font-semibold text-[#1D2421]">Physics Energy Factor</span>
        <div className="flex items-center gap-6 font-mono text-[11px]">
          <span>Net kWh</span>
          <span className="hidden sm:inline">Wh/km</span>
          <span>% Baseline</span>
        </div>
      </div>

      <div className="space-y-2">
        {factors.map(f => {
          const isNegative = f.valKwh < 0;
          const whPerKm = (f.valKwh / dist) * 1000;
          const pctOfBase = breakdown.baselineKwh > 0 ? (f.valKwh / breakdown.baselineKwh) * 100 : 0;
          const barWidthPct = Math.min(100, Math.max(2, (Math.abs(f.valKwh) / maxVal) * 100));

          let barColor = 'bg-[#B45309]'; // warm amber for additions
          if (f.isBase) barColor = 'bg-[#1D2421]';
          else if (f.isTotal) barColor = 'bg-[#0F5D44]';
          else if (isNegative) barColor = 'bg-[#059669]'; // emerald for regen recovery

          return (
            <div
              key={f.key}
              className={`p-2 rounded-xl border transition-colors ${
                f.isTotal
                  ? 'bg-emerald-50/60 border-emerald-300 font-bold'
                  : f.isBase
                  ? 'bg-stone-50 border-stone-200 font-semibold'
                  : 'bg-white border-stone-100 hover:border-stone-200'
              }`}
            >
              <div className="flex items-center justify-between text-xs mb-1">
                <span className={`truncate max-w-[220px] sm:max-w-xs ${f.isTotal ? 'text-[#0F5D44]' : 'text-[#1D2421]'}`}>
                  {f.label}
                </span>

                <div className="flex items-center gap-4 sm:gap-6 font-mono text-xs">
                  <span className={`w-16 text-right font-bold ${
                    f.isTotal ? 'text-[#0F5D44]' : isNegative ? 'text-emerald-700' : 'text-[#1D2421]'
                  }`}>
                    {f.isBase || f.isTotal ? `${f.valKwh.toFixed(1)} kWh` : formatSigned(f.valKwh, 'kWh')}
                  </span>

                  <span className="w-16 text-right text-stone-500 hidden sm:inline text-[11px]">
                    {formatSigned(whPerKm, 'Wh/km', 0)}
                  </span>

                  <span className={`w-14 text-right text-[11px] ${
                    f.isBase || f.isTotal ? 'text-stone-700 font-bold' : isNegative ? 'text-emerald-700' : 'text-amber-800'
                  }`}>
                    {f.isBase ? '100%' : f.isTotal ? `${pctOfBase.toFixed(0)}%` : formatSigned(pctOfBase, '%', 0)}
                  </span>
                </div>
              </div>

              {/* Proportional visual bar */}
              <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden flex">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                  style={{ width: `${barWidthPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
