import React from 'react';
import { Route, Charger } from '../../domain/types';
import { DataSourceTag } from '../../components/DataSourceTag';
import { MapPin, Zap } from 'lucide-react';

interface RouteSchematicProps {
  route: Route;
  chargers: Charger[];
  addedStops?: Array<{ stationId: string }>;
}

export const RouteSchematic: React.FC<RouteSchematicProps> = ({
  route,
  chargers,
  addedStops = [],
}) => {
  const totalDist = Math.max(1, route.distanceKm);

  // Width and height
  const width = 720;
  const height = 90;
  const padLeft = 40;
  const padRight = 40;
  const yAxis = 42;
  const trackWidth = width - padLeft - padRight;

  // Segment colors based on traffic & roughness
  const getSegmentColor = (seg: (typeof route.segments)[0]) => {
    if (seg.trafficLevel === 'heavy') return '#B3402D'; // red for stop-and-go
    if (seg.trafficLevel === 'moderate') return '#D97706'; // amber for moderate
    if (seg.endElevationM - seg.startElevationM > 150) return '#C2410C'; // orange for steep uphill
    if (seg.endElevationM - seg.startElevationM < -150) return '#059669'; // emerald for regen downhill
    return '#0F5D44'; // deep forest green for smooth/free-flowing
  };

  // Compute segment coordinates
  let curDist = 0;
  const segmentLines = route.segments.map(seg => {
    const x1 = padLeft + (curDist / totalDist) * trackWidth;
    curDist += seg.distanceKm;
    const x2 = padLeft + (curDist / totalDist) * trackWidth;
    return {
      seg,
      x1,
      x2,
      color: getSegmentColor(seg),
    };
  });

  return (
    <div className="w-full flex flex-col">
      <div className="flex items-center justify-between mb-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-[#1D2421]">Route Corridor Schematic</span>
          <span className="text-[11px] text-stone-500 font-medium">
            (Schematic route view &mdash; not live navigation)
          </span>
        </div>
        <DataSourceTag provenance="simulated" label="Schematic Vector" />
      </div>

      <div className="w-full bg-stone-50 rounded-xl p-3 border border-[#E3E6E0] overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[540px] h-20 overflow-visible"
          role="img"
          aria-label={`Schematic visualization of ${route.name} spanning ${route.distanceKm} kilometers`}
        >
          {/* Base track glow */}
          <line
            x1={padLeft}
            y1={yAxis}
            x2={width - padRight}
            y2={yAxis}
            stroke="#E3E6E0"
            strokeWidth="12"
            strokeLinecap="round"
          />

          {/* Individual colored segments */}
          {segmentLines.map((s, idx) => (
            <g key={s.seg.id}>
              <line
                x1={s.x1}
                y1={yAxis}
                x2={s.x2}
                y2={yAxis}
                stroke={s.color}
                strokeWidth="7"
                strokeLinecap={idx === 0 || idx === segmentLines.length - 1 ? 'round' : 'square'}
              />
              {/* Segment joint ticks */}
              <circle cx={s.x1} cy={yAxis} r="2" fill="#FFFFFF" opacity="0.8" />
            </g>
          ))}

          {/* Origin Marker */}
          <g transform={`translate(${padLeft}, ${yAxis})`}>
            <circle cx="0" cy="0" r="7" fill="#0F5D44" stroke="#FFFFFF" strokeWidth="2" />
            <text x="0" y="-14" fontSize="11" fontWeight="bold" fill="#1D2421" textAnchor="middle">
              {route.origin}
            </text>
            <text x="0" y="20" fontSize="9" fill="#5A645F" textAnchor="middle">
              0 km
            </text>
          </g>

          {/* Destination Marker */}
          <g transform={`translate(${width - padRight}, ${yAxis})`}>
            <circle cx="0" cy="0" r="7" fill="#1D2421" stroke="#FFFFFF" strokeWidth="2" />
            <text x="0" y="-14" fontSize="11" fontWeight="bold" fill="#1D2421" textAnchor="middle">
              {route.destination}
            </text>
            <text x="0" y="20" fontSize="9" fill="#5A645F" textAnchor="middle">
              {route.distanceKm} km
            </text>
          </g>

          {/* Charger markers along the route */}
          {chargers.map(ch => {
            if (ch.kmAlongRoute > route.distanceKm) return null;
            const cx = padLeft + (ch.kmAlongRoute / totalDist) * trackWidth;
            const isAdded = addedStops.some(s => s.stationId === ch.id);
            const isOperational = ch.operatingStatus === 'Operational (reported)';

            return (
              <g key={ch.id} transform={`translate(${cx}, ${yAxis})`} className="cursor-pointer group">
                <title>{`${ch.name} at KM ${ch.kmAlongRoute} (${ch.operatingStatus})`}</title>
                {/* Connector flag */}
                <line x1="0" y1="0" x2="0" y2={isAdded ? "-26" : "22"} stroke={isOperational ? "#0F5D44" : "#B3402D"} strokeWidth="1.5" strokeDasharray={isOperational ? "none" : "2 2"} />
                <circle
                  cx="0"
                  cy={isAdded ? "-26" : "22"}
                  r={isAdded ? "6" : "4.5"}
                  fill={isAdded ? "#0F5D44" : isOperational ? "#10B981" : "#B3402D"}
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
                <text
                  x="0"
                  y={isAdded ? "-34" : "34"}
                  fontSize="8"
                  fontWeight={isAdded ? "bold" : "normal"}
                  fill={isAdded ? "#0F5D44" : "#5A645F"}
                  textAnchor="middle"
                >
                  KM {ch.kmAlongRoute}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-between text-[11px] text-[#5A645F] mt-2 pt-2 border-t border-stone-200">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0F5D44] inline-block" />
              <span>Free Cruise</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#D97706] inline-block" />
              <span>Moderate Traffic / Grade</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#B3402D] inline-block" />
              <span>Heavy Stop &amp; Go</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#059669] inline-block" />
              <span>Regen Descent</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 font-medium text-stone-700">
              <Zap className="w-3 h-3 text-[#10B981]" />
              <span>Charger Markers</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
