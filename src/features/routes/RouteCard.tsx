import React from 'react';
import { RouteEvaluation } from '../../domain/types';
import { Card } from '../../components/Card';
import { Badge } from '../../components/Badge';
import { formatMinutes, formatInr } from '../../domain/format';

interface RouteCardProps {
  evaluation: RouteEvaluation;
  isSelected: boolean;
  onSelect: () => void;
  onUseAndCheck: () => void;
}

export const RouteCard: React.FC<RouteCardProps> = ({
  evaluation,
  isSelected,
  onSelect,
  onUseAndCheck,
}) => {
  const { route, prediction, confidence, isRecommended, recommendedStops } = evaluation;

  const verdictLabel =
    confidence.verdict === 'SAFE TO GO'
      ? 'Safe to go'
      : confidence.verdict === 'GO WITH CAUTION'
      ? 'Tight margin'
      : 'Stop needed';

  const verdictVariant =
    confidence.verdict === 'SAFE TO GO'
      ? 'safe'
      : confidence.verdict === 'GO WITH CAUTION'
      ? 'caution'
      : 'danger';

  return (
    <Card
      className={`space-y-3 ${
        isSelected ? 'border-2 border-green-700' : 'border border-gray-200'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-base font-bold text-gray-900">{route.name}</h3>
          {isRecommended && (
            <span className="text-xs font-medium text-green-700">· Recommended</span>
          )}
        </div>

        <Badge variant={verdictVariant} size="sm">
          {verdictLabel}
        </Badge>
      </div>

      <p className="text-sm text-gray-600">{route.description}</p>

      {/* Simple 4-column summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-gray-50 border border-gray-200 rounded-md text-xs">
        <div>
          <span className="text-gray-500 block">Distance &amp; Time</span>
          <span className="font-semibold text-gray-900">
            {route.distanceKm} km &middot; {formatMinutes(route.estMinutes)}
          </span>
        </div>

        <div>
          <span className="text-gray-500 block">Energy Needed</span>
          <span className="font-semibold text-gray-900">
            {prediction.meanKwh.toFixed(1)} kWh
          </span>
        </div>

        <div>
          <span className="text-gray-500 block">Arrival Battery</span>
          <span
            className={`font-semibold ${
              confidence.verdict === 'SAFE TO GO'
                ? 'text-green-700'
                : confidence.verdict === 'GO WITH CAUTION'
                ? 'text-amber-700'
                : 'text-red-700'
            }`}
          >
            ~{confidence.arrivalSocBand.p50Pct}% ({confidence.arrivalSocBand.p10Pct}–{confidence.arrivalSocBand.p90Pct}%)
          </span>
        </div>

        <div>
          <span className="text-gray-500 block">Elevation</span>
          <span className="font-semibold text-gray-900">
            +{route.elevationGainM}m / -{route.elevationDescentM}m
          </span>
        </div>
      </div>

      {recommendedStops.length > 0 && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-900">
          <strong>Suggested charging stop:</strong> {recommendedStops[0].station.name} (~{recommendedStops[0].chargeTimeMin} min charge, est. {formatInr(recommendedStops[0].addedCostInr)})
        </div>
      )}

      <div className="pt-2 border-t border-gray-200 flex items-center justify-between gap-2">
        <span className="text-xs text-gray-500">
          {route.tags.slice(0, 2).join(' · ')}
        </span>

        <div className="flex items-center gap-2">
          {!isSelected && (
            <button
              type="button"
              onClick={onSelect}
              className="px-3 py-1.5 text-xs font-medium border border-gray-300 bg-white hover:bg-gray-50 text-gray-800 rounded-md cursor-pointer"
            >
              Select
            </button>
          )}
          <button
            type="button"
            onClick={onUseAndCheck}
            className="px-3 py-1.5 text-xs font-semibold bg-green-700 hover:bg-green-800 text-white rounded-md cursor-pointer"
          >
            {isSelected ? 'Check on Trip Page' : 'Use This Route'}
          </button>
        </div>
      </div>
    </Card>
  );
};
