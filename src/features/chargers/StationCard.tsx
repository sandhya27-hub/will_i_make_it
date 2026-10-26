import React from 'react';
import { Charger } from '../../domain/types';
import { Card } from '../../components/Card';
import { Badge } from '../../components/Badge';
import { calculateReliabilityScore } from '../../domain/chargerReliability';
import { formatInr } from '../../domain/format';
import {
  Zap,
  MapPin,
  Clock,
  CheckCircle,
  AlertTriangle,
  XCircle,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';

interface StationCardProps {
  charger: Charger;
  arrivalSocPct: number;
  isReachable: boolean;
  arrivalProbability: number;
  isAddedStop: boolean;
  onOpenDetails: () => void;
}

export const StationCard: React.FC<StationCardProps> = ({
  charger,
  arrivalSocPct,
  isReachable,
  arrivalProbability,
  isAddedStop,
  onOpenDetails,
}) => {
  const reliability = calculateReliabilityScore(charger);
  const maxKw = Math.max(...charger.connectors.map(c => c.powerKw), 0);

  const statusBadgeVariant = {
    'Operational (reported)': 'safe',
    'Occupied (reported)': 'caution',
    'Faulty (reported)': 'danger',
    Unknown: 'neutral',
  }[charger.operatingStatus] as any;

  return (
    <Card
      onClick={onOpenDetails}
      hoverable
      className={`relative transition-all duration-200 cursor-pointer ${
        isAddedStop ? 'border-2 border-[#0F5D44] bg-emerald-50/20' : 'border border-stone-200'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-2">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-stone-500">{charger.operatorName}</span>
            <Badge variant={statusBadgeVariant} size="sm">
              {charger.operatingStatus}
            </Badge>
            {reliability.isStale && (
              <span className="text-[11px] font-medium text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                Last checked &gt;6h ago
              </span>
            )}
            {isAddedStop && (
              <span className="text-xs font-bold text-[#0F5D44] bg-emerald-100 border border-emerald-300 px-2.5 py-0.5 rounded-lg">
                Added Stop
              </span>
            )}
          </div>
          <h3 className="text-base font-bold text-stone-900">{charger.name}</h3>
          <p className="text-xs text-stone-500 mt-0.5 line-clamp-1">{charger.locationDescription}</p>
        </div>

        {/* Reliability Score */}
        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-1 shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-stone-500">Reliability:</span>
            <span
              className={`font-mono font-bold text-sm px-2 py-0.5 rounded-md ${
                reliability.score >= 75
                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                  : reliability.score >= 50
                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                  : 'bg-rose-100 text-rose-900 border border-rose-300'
              }`}
            >
              {reliability.score}/100
            </span>
          </div>
          <span className="text-[11px] text-stone-500">{reliability.tier}</span>
        </div>
      </div>

      {/* Corridor Position & Reachability Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 my-3 p-3 bg-stone-50 rounded-xl border border-stone-200 text-xs">
        <div>
          <span className="text-stone-500 block text-[11px]">Location on Route</span>
          <span className="font-mono font-bold text-stone-900">
            KM {charger.kmAlongRoute}
          </span>
          <span className="text-[11px] text-stone-500 block">{charger.offsetKm} km off highway</span>
        </div>

        <div>
          <span className="text-stone-500 block text-[11px]">Max Fast-Charge Power</span>
          <span className="font-mono font-bold text-stone-900">{maxKw} kW</span>
          <span className="text-[11px] text-stone-500 block">{charger.connectors.length} connector types</span>
        </div>

        <div>
          <span className="text-stone-500 block text-[11px]">Tariff Rate</span>
          <span className="font-mono font-bold text-stone-800">{formatInr(charger.pricePerKwhInr)}/kWh</span>
          <span className="text-[11px] text-stone-500 block">{charger.openingHours}</span>
        </div>

        <div>
          <span className="text-stone-500 block text-[11px]">Reachable from Start?</span>
          <span
            className={`font-mono font-bold text-xs inline-flex items-center gap-1 ${
              isReachable ? 'text-[#0F5D44]' : 'text-rose-700'
            }`}
          >
            {isReachable ? (
              <>
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Yes (~{arrivalSocPct}% battery)</span>
              </>
            ) : (
              <>
                <XCircle className="w-3.5 h-3.5" />
                <span>Out of direct range</span>
              </>
            )}
          </span>
          <span className="text-[11px] text-stone-500 block">{arrivalProbability}% arrival certainty</span>
        </div>
      </div>

      {/* Connectors Chips and Action */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-200">
        <div className="flex flex-wrap gap-1.5">
          {charger.connectors.map((c, i) => (
            <span
              key={i}
              className="text-xs font-mono font-medium bg-white px-2.5 py-0.5 rounded-md border border-stone-200 text-stone-700"
            >
              {c.type} ({c.powerKw}kW)
            </span>
          ))}
        </div>

        <button
          type="button"
          onClick={e => {
            e.stopPropagation();
            onOpenDetails();
          }}
          className="text-xs font-bold text-[#0F5D44] hover:text-[#0b4734] inline-flex items-center gap-1 cursor-pointer py-1 px-2.5 rounded-lg hover:bg-stone-100 transition-colors"
        >
          <span>Calculate Charge Session</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </Card>
  );
};
