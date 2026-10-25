import React, { useState } from 'react';
import { useStore } from '../../state/storeContext';
import { WaterfallChart } from './WaterfallChart';
import { FactorCard } from './FactorCard';
import { Card } from '../../components/Card';
import { DataSourceTag } from '../../components/DataSourceTag';
import { SegmentPrediction } from '../../domain/types';
import {
  HelpCircle,
  TrendingUp,
  Sliders,
  Layers,
  Sparkles,
  Info,
} from 'lucide-react';

export const ExplainView: React.FC = () => {
  const { state, activeRoute, activePrediction } = useStore();
  const [selectedSegmentId, setSelectedSegmentId] = useState<string>('all');

  const { breakdown, segmentPredictions } = activePrediction;

  // Active breakdown: whole trip vs segment
  const activeBreakdown = selectedSegmentId === 'all'
    ? breakdown
    : segmentPredictions.find(s => s.segmentId === selectedSegmentId)?.breakdown || breakdown;

  const activeDistanceKm = selectedSegmentId === 'all'
    ? activeRoute.distanceKm
    : segmentPredictions.find(s => s.segmentId === selectedSegmentId)?.distanceKm || activeRoute.distanceKm;

  // Top dynamic plain-language summary
  const hillText = breakdown.elevationGainKwh > 0.1
    ? `Hills add about ${breakdown.elevationGainKwh.toFixed(1)} kWh, `
    : 'Terrain is mostly flat, ';
  const windText = breakdown.windAeroKwh > 0.1
    ? `headwind adds ${breakdown.windAeroKwh.toFixed(1)} kWh aero resistance, `
    : breakdown.windAeroKwh < -0.1
    ? `tailwind saves ${Math.abs(breakdown.windAeroKwh).toFixed(1)} kWh aero power, `
    : '';
  const acText = breakdown.acLoadKwh > 0.1
    ? `cabin A/C consumes ${breakdown.acLoadKwh.toFixed(1)} kWh, `
    : 'A/C is off, ';
  const trafficText = breakdown.trafficStopStartKwh > 0.1
    ? `stop-start traffic adds ${breakdown.trafficStopStartKwh.toFixed(1)} kWh, `
    : 'free-flowing traffic causes low kinetic losses, ';
  const regenText = Math.abs(breakdown.elevationDescentKwh) > 0.1
    ? `and downhill descent recovers ${Math.abs(breakdown.elevationDescentKwh).toFixed(1)} kWh via regenerative braking.`
    : 'with negligible downhill regen.';

  const plainLanguageSummary = `${hillText}${windText}${acText}${trafficText}${regenText}`;

  return (
    <div className="space-y-6">
      {/* Header & Dynamic Summary */}
      <div className="bg-white p-5 rounded-2xl border border-[#E3E6E0] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E3E6E0] pb-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-[#1D2421]">Why This Estimate?</h2>
              <DataSourceTag provenance="estimated" label="Transparent Physics v0" />
            </div>
            <p className="text-xs text-[#5A645F] mt-0.5">
              Newtonian energy components behind your {activePrediction.meanKwh.toFixed(1)} kWh prediction on {activeRoute.name}.
            </p>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs text-stone-700 bg-stone-100 px-3 py-1.5 rounded-xl border border-stone-200">
            <span>Mean &plusmn; &sigma;: <strong>{activePrediction.meanKwh.toFixed(1)} &plusmn; {activePrediction.stdKwh.toFixed(1)} kWh</strong></span>
          </div>
        </div>

        {/* Dynamic Plain Language Summary Callout */}
        <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs text-[#1D2421] leading-relaxed">
          <div className="flex items-center gap-1.5 font-bold text-[#0F5D44] mb-1">
            <Sparkles className="w-4 h-4 text-[#0F5D44]" />
            <span>Trip Energy Summary</span>
          </div>
          <p className="font-medium text-stone-800">{plainLanguageSummary}</p>
        </div>

        {/* Segment Selector */}
        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <label htmlFor="segment-filter" className="font-semibold text-stone-700 shrink-0">
              Breakdown Scope:
            </label>
            <select
              id="segment-filter"
              value={selectedSegmentId}
              onChange={e => setSelectedSegmentId(e.target.value)}
              className="text-xs font-medium bg-stone-50 border border-[#E3E6E0] rounded-xl px-3 py-1.5 text-[#1D2421] focus:outline-none focus:ring-1 focus:ring-[#0F5D44]"
            >
              <option value="all">Entire Route ({activeRoute.distanceKm} km total)</option>
              {segmentPredictions.map((s, idx) => (
                <option key={s.segmentId} value={s.segmentId}>
                  Segment {idx + 1}: {s.name} ({s.distanceKm} km, {s.elevationDeltaM > 0 ? `+${s.elevationDeltaM}m` : `${s.elevationDeltaM}m`})
                </option>
              ))}
            </select>
          </div>

          <span className="text-[11px] text-stone-500 font-mono">
            Scope distance: <strong>{activeDistanceKm} km</strong> &bull; Total Energy: <strong>{activeBreakdown.netTotalKwh.toFixed(2)} kWh</strong>
          </span>
        </div>
      </div>

      {/* Waterfall / Diverging Bar Chart */}
      <Card>
        <div className="mb-4">
          <h3 className="text-sm font-bold text-[#1D2421] tracking-tight">
            Factor Energy Contribution Waterfall
          </h3>
          <p className="text-xs text-[#5A645F]">
            Positive values add consumption; negative values recover energy back into the pack.
          </p>
        </div>

        <WaterfallChart
          breakdown={activeBreakdown}
          distanceKm={activeDistanceKm}
        />
      </Card>

      {/* Grid of Factor Cards with Formulas and Assumptions */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <h3 className="text-xs font-bold text-[#5A645F] uppercase tracking-wider">
            Detailed Factor Formulas &amp; Engineering Assumptions
          </h3>
          <span className="text-[11px] text-stone-500">Physics assumptions v0</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <FactorCard
            title="Elevation Incline (Grade Climb)"
            energyKwh={activeBreakdown.elevationGainKwh}
            percentageOfBaseline={(activeBreakdown.elevationGainKwh / (activeBreakdown.baselineKwh || 1)) * 100}
            formula="E = (m · g · Δh) / η_drivetrain"
            assumption="Drivetrain efficiency η = 0.88; g = 9.81 m/s²"
            provenance="estimated"
            userControllable={false}
            notes="Work required to lift vehicle mass against gravity on uphill ascents."
          />

          <FactorCard
            title="Regenerative Braking Recovery"
            energyKwh={activeBreakdown.elevationDescentKwh}
            percentageOfBaseline={(activeBreakdown.elevationDescentKwh / (activeBreakdown.baselineKwh || 1)) * 100}
            formula="E_rec = (m · g · |Δh|) · η_regen"
            assumption="Cars η_regen ≈ 0.60–0.62; 2-Wheelers ≈ 0.40"
            provenance="estimated"
            userControllable={false}
            notes="Kinetic and potential energy reclaimed during downhill descents and decel."
          />

          <FactorCard
            title="Cabin A/C Conditioning"
            energyKwh={activeBreakdown.acLoadKwh}
            percentageOfBaseline={(activeBreakdown.acLoadKwh / (activeBreakdown.baselineKwh || 1)) * 100}
            formula="E_ac = P_hvac · (distance / speed)"
            assumption="Eco: 0.85 kW, Med: 1.55 kW, Max: 2.6 kW; 2W: 0 kW"
            provenance="estimated"
            userControllable={true}
            notes="Compressor electrical consumption scaled by cabin cooling intensity and trip duration."
          />

          <FactorCard
            title="Traffic Stop-Start Losses"
            energyKwh={activeBreakdown.trafficStopStartKwh}
            percentageOfBaseline={(activeBreakdown.trafficStopStartKwh / (activeBreakdown.baselineKwh || 1)) * 100}
            formula="ΔE = E_base · (k_traffic - 1.0)"
            assumption="Free: 1.0x, Moderate: 1.18x, Heavy: 1.42x tractive work"
            provenance="estimated"
            userControllable={false}
            notes="Repeated braking and re-acceleration cycles dissipate kinetic energy as heat."
          />

          <FactorCard
            title="Extra Passenger & Luggage Payload"
            energyKwh={activeBreakdown.payloadKwh}
            percentageOfBaseline={(activeBreakdown.payloadKwh / (activeBreakdown.baselineKwh || 1)) * 100}
            formula="ΔF_rr = Crr · m_payload · g"
            assumption="72 kg per occupant; Crr baseline 0.012"
            provenance="user-entered"
            userControllable={true}
            notes="Additional rolling deformation on tire contact patches proportional to total mass."
          />

          <FactorCard
            title="Ambient Temp & Battery Thermal Drain"
            energyKwh={activeBreakdown.ambientTempKwh}
            percentageOfBaseline={(activeBreakdown.ambientTempKwh / (activeBreakdown.baselineKwh || 1)) * 100}
            formula="ΔE_temp = f(T_amb, weather) · E_tractive"
            assumption="+7% drain at >34°C (battery cooling); +4% wet pavement"
            provenance="estimated"
            userControllable={true}
            notes="Electrochemical impedance shift and active liquid coolant pump draw under Indian summer heat."
          />

          <FactorCard
            title="Aerodynamic Wind (Headwind / Tailwind)"
            energyKwh={activeBreakdown.windAeroKwh}
            percentageOfBaseline={(activeBreakdown.windAeroKwh / (activeBreakdown.baselineKwh || 1)) * 100}
            formula="ΔP = ½ · ρ · CdA_yaw · [ (v_veh + v_head)² - v_veh² ] · v_veh"
            assumption="CdA yaw expansion factor (1 + 0.35·sin²ψ); relative airspeed vector"
            provenance="external"
            userControllable={true}
            notes="Real-time Open-Meteo wind vectors decomposed along route bearing. Headwinds increase airspeed; tailwinds reduce resistance."
          />
        </div>
      </div>
    </div>
  );
};
