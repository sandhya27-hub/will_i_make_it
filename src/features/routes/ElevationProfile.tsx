import React from 'react';
import { Route, SegmentPrediction } from '../../domain/types';
import { DataSourceTag } from '../../components/DataSourceTag';

interface ElevationProfileProps {
  route: Route;
  segmentPredictions: SegmentPrediction[];
  startingSocPct: number;
}

export const ElevationProfile: React.FC<ElevationProfileProps> = ({
  route,
  segmentPredictions,
  startingSocPct,
}) => {
  const totalDist = Math.max(1, route.distanceKm);

  // SVG dimensions
  const width = 720;
  const height = 140;
  const padLeft = 46;
  const padRight = 46;
  const padTop = 18;
  const padBottom = 26;
  const chartWidth = width - padLeft - padRight;
  const chartHeight = height - padTop - padBottom;

  // Find min and max elevation
  const elevations: number[] = [];
  route.segments.forEach(s => {
    elevations.push(s.startElevationM);
    elevations.push(s.endElevationM);
  });
  const minElev = Math.max(0, Math.min(...elevations) - 50);
  const maxElev = Math.max(...elevations) + 80;
  const elevRange = Math.max(50, maxElev - minElev);

  const scaleX = (km: number) => padLeft + (km / totalDist) * chartWidth;
  const scaleElevY = (elev: number) => padTop + chartHeight - ((elev - minElev) / elevRange) * chartHeight;
  const scaleSocY = (soc: number) => padTop + chartHeight - (soc / 100) * chartHeight;

  // Build elevation path
  let currentKm = 0;
  const elevPoints: Array<{ x: number; y: number; km: number; elev: number }> = [];

  route.segments.forEach((seg, idx) => {
    if (idx === 0) {
      elevPoints.push({
        x: scaleX(currentKm),
        y: scaleElevY(seg.startElevationM),
        km: currentKm,
        elev: seg.startElevationM,
      });
    }
    currentKm += seg.distanceKm;
    elevPoints.push({
      x: scaleX(currentKm),
      y: scaleElevY(seg.endElevationM),
      km: currentKm,
      elev: seg.endElevationM,
    });
  });

  const elevPathD = elevPoints.reduce((acc, p, idx) => {
    return idx === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`;
  }, '');

  const elevAreaD = `${elevPathD} L ${scaleX(totalDist)} ${padTop + chartHeight} L ${padLeft} ${padTop + chartHeight} Z`;

  // Build projected SoC trajectory
  let cumKm = 0;
  const socPoints: Array<{ x: number; y: number; soc: number }> = [
    { x: scaleX(0), y: scaleSocY(startingSocPct), soc: startingSocPct },
  ];

  segmentPredictions.forEach(sp => {
    cumKm += sp.distanceKm;
    socPoints.push({
      x: scaleX(cumKm),
      y: scaleSocY(sp.projectedSocPct),
      soc: sp.projectedSocPct,
    });
  });

  const socPathD = socPoints.reduce((acc, p, idx) => {
    return idx === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`;
  }, '');

  return (
    <div className="w-full flex flex-col">
      <div className="flex items-center justify-between mb-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-[#1D2421]">Elevation &amp; Projected State-of-Charge Profile</span>
          <span className="text-[11px] text-stone-500 font-medium">
            (Dual axis: Elevation [meters] &amp; Battery SoC [%])
          </span>
        </div>
        <DataSourceTag provenance="simulated" label="SRTM Terrain" />
      </div>

      <div className="w-full bg-stone-50 rounded-xl p-3 border border-[#E3E6E0] overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[540px] h-32 overflow-visible"
          role="img"
          aria-label="Elevation and battery state of charge projected along route"
        >
          <defs>
            <linearGradient id="elevAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#94A3B8" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#94A3B8" stopOpacity="0.05" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          <line x1={padLeft} y1={padTop} x2={width - padRight} y2={padTop} stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 3" />
          <line x1={padLeft} y1={padTop + chartHeight / 2} x2={width - padRight} y2={padTop + chartHeight / 2} stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 3" />
          <line x1={padLeft} y1={padTop + chartHeight} x2={width - padRight} y2={padTop + chartHeight} stroke="#CBD5E1" strokeWidth="1.5" />

          {/* Left Y-Axis: Elevation Labels */}
          <text x={padLeft - 8} y={padTop + 4} fontSize="9" fill="#64748B" textAnchor="end" fontWeight="500">
            {Math.round(maxElev)}m
          </text>
          <text x={padLeft - 8} y={padTop + chartHeight} fontSize="9" fill="#64748B" textAnchor="end" fontWeight="500">
            {Math.round(minElev)}m
          </text>

          {/* Right Y-Axis: Battery SoC Labels */}
          <text x={width - padRight + 8} y={padTop + 4} fontSize="9" fill="#0F5D44" textAnchor="start" fontWeight="bold">
            100%
          </text>
          <text x={width - padRight + 8} y={padTop + chartHeight / 2 + 3} fontSize="9" fill="#0F5D44" textAnchor="start" fontWeight="500">
            50%
          </text>
          <text x={width - padRight + 8} y={padTop + chartHeight} fontSize="9" fill="#B3402D" textAnchor="start" fontWeight="bold">
            0%
          </text>

          {/* Elevation Area & Line */}
          <path d={elevAreaD} fill="url(#elevAreaGrad)" />
          <path d={elevPathD} fill="none" stroke="#64748B" strokeWidth="2" strokeLinecap="round" />

          {/* Projected SoC Curve (Green to Orange/Red) */}
          <path d={socPathD} fill="none" stroke="#0F5D44" strokeWidth="2.5" strokeLinecap="round" />

          {/* SoC start and end points */}
          <circle cx={socPoints[0].x} cy={socPoints[0].y} r="4" fill="#0F5D44" stroke="#FFFFFF" strokeWidth="1.5" />
          <circle
            cx={socPoints[socPoints.length - 1].x}
            cy={socPoints[socPoints.length - 1].y}
            r="4"
            fill={socPoints[socPoints.length - 1].soc < 15 ? "#B3402D" : "#0F5D44"}
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />

          {/* End arrival SoC label */}
          <text
            x={socPoints[socPoints.length - 1].x - 6}
            y={socPoints[socPoints.length - 1].y - 8}
            fontSize="10"
            fontWeight="bold"
            fill={socPoints[socPoints.length - 1].soc < 15 ? "#B3402D" : "#0F5D44"}
            textAnchor="end"
          >
            Arrival ~{Math.round(socPoints[socPoints.length - 1].soc)}%
          </text>
        </svg>

        <div className="flex items-center justify-between text-[11px] text-[#5A645F] mt-2 pt-2 border-t border-stone-200">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-1 bg-[#64748B] inline-block rounded-xs" />
              <span>Elevation Terrain (m)</span>
            </span>
            <span className="flex items-center gap-1.5 font-semibold text-[#0F5D44]">
              <span className="w-3 h-1 bg-[#0F5D44] inline-block rounded-xs" />
              <span>Projected Battery SoC (%)</span>
            </span>
          </div>

          <span className="font-mono text-stone-600">
            Start: {startingSocPct}% &rarr; Est. Arrival: ~{Math.round(socPoints[socPoints.length - 1].soc)}%
          </span>
        </div>
      </div>
    </div>
  );
};
