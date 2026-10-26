import React, { useState } from 'react';
import { useStore } from '../../state/storeContext';
import { WaterfallChart } from './WaterfallChart';
import { FactorCard } from './FactorCard';
import { Card } from '../../components/Card';
import {
  HelpCircle,
  TrendingUp,
  Sliders,
  Layers,
  Sparkles,
  Info,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export const ExplainView: React.FC = () => {
  const { state, activeRoute, activePrediction } = useStore();
  const [selectedSegmentId, setSelectedSegmentId] = useState<string>('all');
  const [showFormulas, setShowFormulas] = useState<boolean>(false);

  const { breakdown, segmentPredictions } = activePrediction;

  // Active breakdown: whole trip vs segment
  const activeBreakdown = selectedSegmentId === 'all'
    ? breakdown
    : segmentPredictions.find(s => s.segmentId === selectedSegmentId)?.breakdown || breakdown;

  const activeDistanceKm = selectedSegmentId === 'all'
    ? activeRoute.distanceKm
    : segmentPredictions.find(s => s.segmentId === selectedSegmentId)?.distanceKm || activeRoute.distanceKm;

  // Conversational plain-language summary for drivers
  const hillText = breakdown.elevationGainKwh > 0.1
    ? `Climbing highway elevation adds ~${breakdown.elevationGainKwh.toFixed(1)} kWh, `
    : 'Terrain is relatively flat, ';
  const windText = breakdown.windAeroKwh > 0.1
    ? `highway headwind adds ~${breakdown.windAeroKwh.toFixed(1)} kWh aero resistance, `
    : breakdown.windAeroKwh < -0.1
    ? `tailwind saves ~${Math.abs(breakdown.windAeroKwh).toFixed(1)} kWh, `
    : '';
  const acText = breakdown.acLoadKwh > 0.1
    ? `cabin air conditioning uses ~${breakdown.acLoadKwh.toFixed(1)} kWh, `
    : 'A/C is off, ';
  const trafficText = breakdown.trafficStopStartKwh > 0.1
    ? `stop-and-go traffic adds ~${breakdown.trafficStopStartKwh.toFixed(1)} kWh, `
    : 'smooth traffic minimizes acceleration losses, ';
  const regenText = Math.abs(breakdown.elevationDescentKwh) > 0.1
    ? `and downhill descents recover ~${Math.abs(breakdown.elevationDescentKwh).toFixed(1)} kWh back into your battery.`
    : 'with negligible downhill regen.';

  const plainLanguageSummary = `${hillText}${windText}${acText}${trafficText}${regenText}`;

  return (
    <div className="space-y-6">
      {/* Header & Dynamic Summary */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 space-y-3 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-3">
          <div>
            <h2 className="text-lg font-bold text-stone-900">Where Does Your Battery Go?</h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Clear breakdown of energy consumption on {activeRoute.name} ({activeRoute.distanceKm} km).
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-stone-700 bg-stone-100 px-3 py-1.5 rounded-xl border border-stone-200">
            <span>Expected Total: <strong>{activePrediction.meanKwh.toFixed(1)} kWh</strong></span>
          </div>
        </div>

        {/* Dynamic Plain Language Summary Callout */}
        <div className="p-4 bg-emerald-50/80 border border-emerald-200 rounded-xl text-xs text-stone-800 leading-relaxed">
          <div className="flex items-center gap-1.5 font-bold text-[#0F5D44] mb-1">
            <Sparkles className="w-4 h-4 text-[#0F5D44]" />
            <span>Driver Trip Insights</span>
          </div>
          <p className="font-medium text-stone-800">{plainLanguageSummary}</p>
        </div>

        {/* Segment Selector */}
        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <label htmlFor="segment-filter" className="font-semibold text-stone-700 shrink-0">
              Corridor Section:
            </label>
            <select
              id="segment-filter"
              value={selectedSegmentId}
              onChange={e => setSelectedSegmentId(e.target.value)}
              className="text-xs font-medium bg-stone-50 border border-stone-200 rounded-xl px-3 py-1.5 text-stone-900 focus:outline-none focus:ring-1 focus:ring-[#0F5D44]"
            >
              <option value="all">Full Route ({activeRoute.distanceKm} km)</option>
              {segmentPredictions.map((s, idx) => (
                <option key={s.segmentId} value={s.segmentId}>
                  Section {idx + 1}: {s.name} ({s.distanceKm} km, {s.elevationDeltaM > 0 ? `+${s.elevationDeltaM}m` : `${s.elevationDeltaM}m`})
                </option>
              ))}
            </select>
          </div>

          <span className="text-xs text-stone-500 font-mono">
            Section: <strong>{activeDistanceKm} km</strong> &bull; Section Energy: <strong>{activeBreakdown.netTotalKwh.toFixed(1)} kWh</strong>
          </span>
        </div>
      </div>

      {/* Waterfall / Diverging Bar Chart */}
      <Card>
        <div className="mb-4">
          <h3 className="text-sm font-bold text-stone-900">
            Energy Impact by Factor
          </h3>
          <p className="text-xs text-stone-500">
            Positive values use up battery; negative green values recharge the battery on downhill stretches.
          </p>
        </div>

        <WaterfallChart
          breakdown={activeBreakdown}
          distanceKm={activeDistanceKm}
        />
      </Card>

      {/* Driver-Friendly Insights Cards */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <div>
            <h3 className="text-sm font-bold text-stone-900">
              Trip Factor Explanations
            </h3>
            <p className="text-xs text-stone-500">
              How terrain, climate, speed, and loading change your real highway range.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowFormulas(!showFormulas)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5D44] hover:underline cursor-pointer"
          >
            <span>{showFormulas ? 'Hide Physics Formulas' : 'Show Physics Formulas'}</span>
            {showFormulas ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <FactorCard
            title="Hill & Ghat Climbs"
            energyKwh={activeBreakdown.elevationGainKwh}
            percentageOfBaseline={(activeBreakdown.elevationGainKwh / (activeBreakdown.baselineKwh || 1)) * 100}
            formula={showFormulas ? "E = (m · g · Δh) / η_drivetrain" : undefined}
            assumption={showFormulas ? "Drivetrain efficiency η = 0.88; g = 9.81 m/s²" : undefined}
            provenance="estimated"
            userControllable={false}
            notes="Climbing uphill requires extra power against gravity. Driving at a steady, moderate pace reduces peak heat."
          />

          <FactorCard
            title="Downhill Regenerative Braking"
            energyKwh={activeBreakdown.elevationDescentKwh}
            percentageOfBaseline={(activeBreakdown.elevationDescentKwh / (activeBreakdown.baselineKwh || 1)) * 100}
            formula={showFormulas ? "E_rec = (m · g · |Δh|) · η_regen" : undefined}
            assumption={showFormulas ? "Regen capture ~60–62% for cars, ~40% for 2W" : undefined}
            provenance="estimated"
            userControllable={false}
            notes="Downhill coasting and smooth braking recharge your battery pack, putting energy back in."
          />

          <FactorCard
            title="Cabin Air Conditioning"
            energyKwh={activeBreakdown.acLoadKwh}
            percentageOfBaseline={(activeBreakdown.acLoadKwh / (activeBreakdown.baselineKwh || 1)) * 100}
            formula={showFormulas ? "E_ac = P_hvac · (distance / speed)" : undefined}
            assumption={showFormulas ? "Eco: 0.85 kW, Med: 1.55 kW, Max: 2.6 kW" : undefined}
            provenance="estimated"
            userControllable={true}
            notes="Running AC in Eco mode at 24°C consumes significantly less battery than blasting max chill in hot weather."
          />

          <FactorCard
            title="Traffic & Acceleration Cycles"
            energyKwh={activeBreakdown.trafficStopStartKwh}
            percentageOfBaseline={(activeBreakdown.trafficStopStartKwh / (activeBreakdown.baselineKwh || 1)) * 100}
            formula={showFormulas ? "ΔE = E_base · (k_traffic - 1.0)" : undefined}
            assumption={showFormulas ? "Moderate traffic: +18%, Heavy: +42% tractive work" : undefined}
            provenance="estimated"
            userControllable={false}
            notes="Frequent braking and hard acceleration at toll plazas or congested sections burn extra energy."
          />

          <FactorCard
            title="Passengers & Luggage"
            energyKwh={activeBreakdown.payloadKwh}
            percentageOfBaseline={(activeBreakdown.payloadKwh / (activeBreakdown.baselineKwh || 1)) * 100}
            formula={showFormulas ? "ΔF_rr = Crr · m_payload · g" : undefined}
            assumption={showFormulas ? "Approx. 72 kg per passenger; Crr 0.012" : undefined}
            provenance="user-entered"
            userControllable={true}
            notes="Carrying 4 passengers and luggage increases tire rolling resistance and uphill energy draw."
          />

          <FactorCard
            title="Highway Wind (Headwind / Tailwind)"
            energyKwh={activeBreakdown.windAeroKwh}
            percentageOfBaseline={(activeBreakdown.windAeroKwh / (activeBreakdown.baselineKwh || 1)) * 100}
            formula={showFormulas ? "ΔP = ½ · ρ · CdA_yaw · [ (v_veh + v_head)² - v_veh² ] · v_veh" : undefined}
            assumption={showFormulas ? "Real-time Open-Meteo wind vectors along corridor" : undefined}
            provenance="external"
            userControllable={true}
            notes="Aerodynamic drag rises dramatically above 80 km/h. Headwinds make your EV work harder, while tailwinds extend your range."
          />
        </div>
      </div>
    </div>
  );
};
