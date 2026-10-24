import React, { useState } from 'react';
import { Charger, ChargerReliabilityScore } from '../../domain/types';
import { Modal } from '../../components/Modal';
import { Badge } from '../../components/Badge';
import { DataSourceTag } from '../../components/DataSourceTag';
import { Tooltip } from '../../components/Tooltip';
import { Slider } from '../../components/Slider';
import { calculateReliabilityScore, estimateChargeSession } from '../../domain/chargerReliability';
import { formatInr, formatMinutes } from '../../domain/format';
import {
  Zap,
  Clock,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  ShieldCheck,
  PlusCircle,
  MinusCircle,
  Info,
} from 'lucide-react';

interface StationDetailModalProps {
  charger: Charger | null;
  onClose: () => void;
  onAddStop: (stationId: string, targetSoc: number) => void;
  onRemoveStop: (stationId: string) => void;
  isAddedAsStop: boolean;
  vehicleBatteryCapacityKwh: number;
  vehicleUsableFraction: number;
  vehicleMaxChargeKw: number;
  arrivalSocAtStationPct: number;
}

export const StationDetailModal: React.FC<StationDetailModalProps> = ({
  charger,
  onClose,
  onAddStop,
  onRemoveStop,
  isAddedAsStop,
  vehicleBatteryCapacityKwh,
  vehicleUsableFraction,
  vehicleMaxChargeKw,
  arrivalSocAtStationPct,
}) => {
  if (!charger) return null;

  const [targetSocPct, setTargetSocPct] = useState(80);
  const [showReliabilityBreakdown, setShowReliabilityBreakdown] = useState(true);

  const reliability = calculateReliabilityScore(charger);
  const maxStationKw = Math.max(...charger.connectors.map(c => c.powerKw), 0);

  const session = estimateChargeSession(
    vehicleBatteryCapacityKwh,
    vehicleUsableFraction,
    vehicleMaxChargeKw,
    maxStationKw,
    arrivalSocAtStationPct,
    targetSocPct,
    charger.pricePerKwhInr
  );

  return (
    <Modal
      isOpen={!!charger}
      onClose={onClose}
      title={charger.name}
      subtitle={`${charger.cityOrRoute} • KM ${charger.kmAlongRoute}`}
      maxWidth="lg"
    >
      <div className="space-y-5">
        {/* Top Header Information & Status */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-stone-50 rounded-xl border border-[#E3E6E0]">
          <div>
            <div className="text-xs text-[#5A645F] font-medium">{charger.operatorName}</div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm font-bold text-[#1D2421]">{charger.operatingStatus}</span>
              <DataSourceTag provenance="simulated" label="Simulated Status" />
            </div>
            <div className="text-[11px] text-stone-500 mt-0.5">
              Last reported: {charger.lastReportedTimestamp} ({charger.lastReportedAgoHours}h ago)
              {reliability.isStale && (
                <span className="text-amber-800 font-bold ml-1.5">[Stale Report &gt; 6 hrs]</span>
              )}
            </div>
          </div>

          {/* Reliability Score Badge */}
          <div className="text-right">
            <span className="text-[11px] font-semibold text-[#5A645F] block">Reliability Score</span>
            <div className="flex items-baseline justify-end gap-1">
              <span className={`text-2xl font-extrabold font-mono ${
                reliability.score >= 75 ? 'text-[#0F5D44]' : reliability.score >= 50 ? 'text-amber-800' : 'text-[#B3402D]'
              }`}>
                {reliability.score}
              </span>
              <span className="text-xs text-stone-500 font-medium">/100</span>
            </div>
            <span className="text-[11px] font-bold text-stone-700">{reliability.tier}</span>
          </div>
        </div>

        {/* Connectors & Location */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-3 bg-white rounded-xl border border-stone-200 space-y-2">
            <span className="font-bold text-[#1D2421] block">Connector Dispensers</span>
            <div className="space-y-1.5">
              {charger.connectors.map((c, i) => (
                <div key={i} className="flex items-center justify-between py-1 border-b border-stone-100 last:border-none">
                  <div className="flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-[#0F5D44]" />
                    <span className="font-medium text-stone-800">{c.type}</span>
                  </div>
                  <div className="font-mono text-stone-700">
                    <strong>{c.powerKw} kW</strong> &bull; {c.count} gun{c.count === 1 ? '' : 's'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 bg-white rounded-xl border border-stone-200 space-y-1.5">
            <span className="font-bold text-[#1D2421] block">Accessibility &amp; Amenities</span>
            <div className="text-stone-600 leading-relaxed text-[11px]">
              {charger.accessibilityNotes}
            </div>
            <div className="pt-2 border-t border-stone-100 flex justify-between font-mono text-[11px]">
              <span className="text-stone-500">Tariff:</span>
              <strong className="text-stone-800">{formatInr(charger.pricePerKwhInr)} / kWh</strong>
            </div>
            <div className="flex justify-between font-mono text-[11px]">
              <span className="text-stone-500">Opening Hours:</span>
              <span className="text-stone-800">{charger.openingHours}</span>
            </div>
          </div>
        </div>

        {/* Reliability Score Breakdown (Transparent Formula) */}
        <div className="border border-[#E3E6E0] rounded-xl overflow-hidden">
          <button
            type="button"
            onClick={() => setShowReliabilityBreakdown(!showReliabilityBreakdown)}
            className="w-full flex items-center justify-between p-3 bg-stone-50/80 hover:bg-stone-100 text-xs font-bold text-[#1D2421] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#0F5D44]" />
              <span>How This Reliability Score is Computed</span>
            </span>
            <span className="text-[11px] text-stone-500 font-normal">
              {showReliabilityBreakdown ? 'Hide details' : 'Show formula breakdown'}
            </span>
          </button>

          {showReliabilityBreakdown && (
            <div className="p-3 bg-white space-y-2 text-xs border-t border-[#E3E6E0]">
              <p className="text-[11px] text-stone-500 leading-relaxed">
                Illustrative score from sample data; not calibrated. Combines reported status, telemetry freshness, hardware gun redundancy, power capacity, and 24/7 accessibility.
              </p>

              <div className="space-y-1.5 pt-1">
                {reliability.factors.map((f, i) => (
                  <div key={i} className="flex items-start justify-between text-xs py-1 border-b border-stone-100 last:border-none">
                    <div>
                      <div className="font-semibold text-stone-800">{f.name}</div>
                      <div className="text-[10px] text-stone-500">{f.explanation}</div>
                    </div>
                    <span className={`font-mono font-bold shrink-0 ml-2 ${
                      f.impactScore > 0 ? 'text-[#0F5D44]' : f.impactScore < 0 ? 'text-[#B3402D]' : 'text-stone-600'
                    }`}>
                      {f.impactScore > 0 ? `+${f.impactScore}` : f.impactScore}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Charge Session Estimator (with Charge Curve Taper) */}
        <div className="p-4 bg-emerald-50/60 rounded-xl border border-emerald-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#0F5D44] uppercase tracking-wider flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-[#0F5D44]" />
              <span>Charge Session Estimator</span>
            </span>
            <span className="text-[10px] text-stone-500 italic">3-stage charge curve taper</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <Slider
                id="target-soc-slider"
                label="Target Charge SoC"
                value={targetSocPct}
                min={Math.max(25, arrivalSocAtStationPct + 5)}
                max={100}
                step={5}
                unit="%"
                helperText="Optimal DC cutoff ~80%"
                onChange={setTargetSocPct}
              />
              <div className="text-[10px] text-stone-500 mt-1">
                Estimated arrival at station: ~<strong>{arrivalSocAtStationPct}% SoC</strong>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs bg-white p-3 rounded-xl border border-emerald-100">
              <div>
                <span className="text-stone-500 block text-[10px]">Charge Duration</span>
                <span className="font-mono font-bold text-[#0F5D44] text-sm">
                  {formatMinutes(session.chargeTimeMinutes)}
                </span>
                <span className="text-[10px] text-stone-400 block mt-0.5">Includes handshake</span>
              </div>

              <div>
                <span className="text-stone-500 block text-[10px]">Estimated Cost</span>
                <span className="font-mono font-bold text-stone-800 text-sm">
                  {formatInr(session.costInr)}
                </span>
                <span className="text-[10px] text-stone-400 block mt-0.5">+{session.energyAddedKwh} kWh</span>
              </div>
            </div>
          </div>
        </div>

        {/* Action: Add as Charging Stop */}
        <div className="pt-3 border-t border-[#E3E6E0] flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-stone-600 hover:text-stone-900 rounded-xl hover:bg-stone-100 transition-colors cursor-pointer"
          >
            Close
          </button>

          {isAddedAsStop ? (
            <button
              type="button"
              onClick={() => {
                onRemoveStop(charger.id);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition-colors shadow-xs cursor-pointer"
            >
              <MinusCircle className="w-3.5 h-3.5" />
              <span>Remove from Trip Plan</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onAddStop(charger.id, targetSocPct);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0F5D44] hover:bg-[#0b4734] text-white text-xs font-bold rounded-xl transition-colors shadow-xs cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Add as Charging Stop to Route</span>
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
};
