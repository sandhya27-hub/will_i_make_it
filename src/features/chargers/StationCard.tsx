import React from 'react';
import { Charger } from '../../domain/types';
import { Card } from '../../components/Card';
import { Badge } from '../../components/Badge';
import { formatInr } from '../../domain/format';

interface StationCardProps {
  charger: Charger;
  arrivalSocPct: number;
  isReachable: boolean;
  isAddedStop: boolean;
  onOpenDetails: () => void;
}

export const StationCard: React.FC<StationCardProps> = ({
  charger,
  arrivalSocPct,
  isReachable,
  isAddedStop,
  onOpenDetails,
}) => {
  const maxKw = Math.max(...charger.connectors.map(c => c.powerKw), 0);

  const statusLabel = {
    'Operational (reported)': 'Operational',
    'Occupied (reported)': 'Occupied',
    'Faulty (reported)': 'Faulty',
    Unknown: 'Status Unknown',
  }[charger.operatingStatus];

  const statusBadgeVariant = {
    'Operational (reported)': 'safe',
    'Occupied (reported)': 'caution',
    'Faulty (reported)': 'danger',
    Unknown: 'neutral',
  }[charger.operatingStatus] as 'safe' | 'caution' | 'danger' | 'neutral';

  return (
    <Card
      className={`space-y-3 ${
        isAddedStop ? 'border-2 border-green-700' : 'border border-gray-200'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-medium text-gray-500">{charger.operatorName}</span>
            <Badge variant={statusBadgeVariant} size="sm">
              {statusLabel}
            </Badge>
            {isAddedStop && (
              <span className="text-xs font-semibold text-green-700">· Added to Trip</span>
            )}
          </div>
          <h3 className="text-base font-bold text-gray-900">{charger.name}</h3>
          <p className="text-xs text-gray-500 mt-0.5">{charger.locationDescription}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-gray-50 border border-gray-200 rounded-md text-xs">
        <div>
          <span className="text-gray-500 block">Distance</span>
          <span className="font-semibold text-gray-900">KM {charger.kmAlongRoute}</span>
        </div>

        <div>
          <span className="text-gray-500 block">Fastest Port</span>
          <span className="font-semibold text-gray-900">{maxKw} kW</span>
        </div>

        <div>
          <span className="text-gray-500 block">Price</span>
          <span className="font-semibold text-gray-900">{formatInr(charger.pricePerKwhInr)}/kWh</span>
        </div>

        <div>
          <span className="text-gray-500 block">Reachable?</span>
          <span className={`font-semibold ${isReachable ? 'text-green-700' : 'text-red-700'}`}>
            {isReachable ? `Yes (~${arrivalSocPct}% left)` : 'Too far'}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-200">
        <span className="text-xs text-gray-600">
          Ports: {charger.connectors.map(c => `${c.type} (${c.powerKw}kW)`).join(', ')}
        </span>

        <button
          type="button"
          onClick={onOpenDetails}
          className="px-3 py-1.5 text-xs font-semibold bg-green-700 hover:bg-green-800 text-white rounded-md cursor-pointer"
        >
          {isAddedStop ? 'Manage Stop' : 'Estimate Charge'}
        </button>
      </div>
    </Card>
  );
};
