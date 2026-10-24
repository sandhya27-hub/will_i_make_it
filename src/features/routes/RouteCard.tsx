import React from 'react';
import { RouteEvaluation } from '../../domain/types';
import { Card } from '../../components/Card';
import { Badge } from '../../components/Badge';
import { DataSourceTag } from '../../components/DataSourceTag';
import {
  CheckCircle2,
  Clock,
  MapPin,
  TrendingUp,
  BatteryCharging,
  ShieldAlert,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { formatMinutes, formatInr } from '../../domain/format';

interface RouteCardProps {
  evaluation: RouteEvaluation;
  isSelected: boolean;
  confidenceTarget: number;
  onSelect: () => void;
}

export const RouteCard: React.FC<RouteCardProps> = ({
  evaluation,
  isSelected,
  confidenceTarget,
  onSelect,
}) => {
  const { route, prediction, confidence, meetsTarget, isRecommended, recommendedStops } = evaluation;

  return (
    <Card
      onClick={onSelect}
      hoverable
      className={`relative transition-all duration-200 ${
        isSelected
          ? 'border-2 border-[#0F5D44] shadow-md bg-stone-50/40 ring-2 ring-[#0F5D44]/10'
          : 'border border-[#E3E6E0]'
      }`}
    >
      {/* Top Banner: Recommendation & Status */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          {isRecommended && (
            <Badge variant="safe" size="sm" icon={<ShieldCheck className="w-3.5 h-3.5" />}>
              Recommended for {confidenceTarget}% Confidence
            </Badge>
          )}

          <Badge
            variant={
              confidence.verdict === 'SAFE TO GO'
                ? 'safe'
                : confidence.verdict === 'GO WITH CAUTION'
                ? 'caution'
                : 'danger'
            }
            size="sm"
          >
            {confidence.verdict}
          </Badge>

          {isSelected && (
            <span className="text-[10px] font-bold text-[#0F5D44] bg-emerald-100/70 border border-emerald-300 px-2 py-0.5 rounded-full uppercase tracking-wider">
              Active Route
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-xs font-mono font-bold text-stone-700">
            {confidence.arrivalProbability.toFixed(0)}% Probability
          </span>
          <DataSourceTag provenance="simulated" />
        </div>
      </div>

      {/* Route Name & Description */}
      <h3 className="text-base font-bold text-[#1D2421] tracking-tight">{route.name}</h3>
      <p className="text-xs text-[#5A645F] mt-1 line-clamp-2 leading-relaxed">{route.description}</p>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4 p-3 bg-white rounded-xl border border-stone-200 text-xs">
        <div>
          <span className="text-[#5A645F] block text-[11px]">Distance &amp; Time</span>
          <span className="font-bold text-[#1D2421] font-mono">
            {route.distanceKm} km &bull; {formatMinutes(route.estMinutes)}
          </span>
        </div>

        <div>
          <span className="text-[#5A645F] block text-[11px]">Energy Required</span>
          <span className="font-bold text-[#1D2421] font-mono">
            {prediction.meanKwh.toFixed(1)} kWh (P90: {prediction.p90Kwh.toFixed(1)})
          </span>
        </div>

        <div>
          <span className="text-[#5A645F] block text-[11px]">Arrival Battery</span>
          <span className="font-bold text-[#0F5D44] font-mono">
            {confidence.arrivalSocBand.p10Pct}–{confidence.arrivalSocBand.p90Pct}% SoC
          </span>
        </div>

        <div>
          <span className="text-[#5A645F] block text-[11px]">Terrain Gain / Loss</span>
          <span className="font-bold text-stone-700 font-mono">
            +{route.elevationGainM}m / -{route.elevationDescentM}m
          </span>
        </div>
      </div>

      {/* Recommended Charging Stop if needed */}
      {recommendedStops.length > 0 && (
        <div className="mt-3 p-3 bg-amber-50/80 border border-amber-200 rounded-xl text-xs space-y-1.5">
          <div className="flex items-center justify-between text-amber-900 font-bold">
            <span className="flex items-center gap-1.5">
              <BatteryCharging className="w-4 h-4 text-amber-700" />
              <span>Recommended Stop: {recommendedStops[0].station.name}</span>
            </span>
            <span className="font-mono">+{recommendedStops[0].chargeTimeMin} mins</span>
          </div>

          <p className="text-stone-600 text-[11px]">
            Arrive at ~{recommendedStops[0].arrivalSocPct}% SoC &rarr; Charge to {recommendedStops[0].targetSocPct}% SoC (Est. cost {formatInr(recommendedStops[0].addedCostInr)}).
          </p>

          {recommendedStops[0].fallbackStation && (
            <div className="text-[11px] text-stone-500 pt-1 border-t border-amber-200/60 flex items-center justify-between">
              <span>
                Plan B: If occupied/offline, next station is <strong>{recommendedStops[0].planBDistanceKm} km</strong> downstream.
              </span>
              <span className="text-emerald-800 font-medium">Reachable</span>
            </div>
          )}
        </div>
      )}

      {/* Why not recommended reason */}
      {!isRecommended && evaluation.whyNotRecommendedReason && (
        <div className="mt-2 text-[11px] text-[#B3402D] font-medium flex items-center gap-1">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          <span>{evaluation.whyNotRecommendedReason}</span>
        </div>
      )}

      {/* Select Action Button */}
      <div className="mt-4 pt-3 border-t border-[#E3E6E0] flex justify-between items-center">
        <div className="flex gap-1.5">
          {route.tags.slice(0, 2).map((t, idx) => (
            <span key={idx} className="text-[10px] font-medium bg-stone-100 text-stone-600 px-2 py-0.5 rounded-md">
              {t}
            </span>
          ))}
        </div>

        <button
          type="button"
          onClick={e => {
            e.stopPropagation();
            onSelect();
          }}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
            isSelected
              ? 'bg-[#0F5D44] text-white shadow-xs'
              : 'bg-stone-100 hover:bg-stone-200 text-[#1D2421]'
          }`}
        >
          <span>{isSelected ? 'Active Route' : 'Select This Route'}</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </Card>
  );
};
