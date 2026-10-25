import React from 'react';
import { useStore } from '../../state/storeContext';
import { Card } from '../../components/Card';
import { Badge, BadgeVariant } from '../../components/Badge';
import { Gauge } from '../../components/Gauge';
import { Stat } from '../../components/Stat';
import { DataSourceTag } from '../../components/DataSourceTag';
import { Tooltip } from '../../components/Tooltip';
import { SegmentedControl } from '../../components/SegmentedControl';
import { DistributionChart } from './DistributionChart';
import { VehicleTripSetup } from './VehicleTripSetup';
import { FirstRunGuide } from '../../components/FirstRunGuide';
import {
  ShieldCheck,
  AlertTriangle,
  ZapOff,
  BatteryCharging,
  ArrowRight,
  TrendingUp,
  MapPin,
  Clock,
  Sparkles,
} from 'lucide-react';
import { RouteWeatherWidget } from '../../components/RouteWeatherWidget';
import { formatKm, formatKwh, formatPercent } from '../../domain/format';

export const HomeView: React.FC = () => {
  const {
    state,
    dispatch,
    activeRoute,
    activePrediction,
    activeConfidence,
    routeChargers,
  } = useStore();

  const { vehicle, confidenceTarget, showFirstRunGuide } = state;

  // Verdict style mapping
  const verdictConfig: Record<
    typeof activeConfidence.verdict,
    { variant: BadgeVariant; icon: React.ReactNode; bg: string; border: string; title: string }
  > = {
    'SAFE TO GO': {
      variant: 'safe',
      icon: <ShieldCheck className="w-5 h-5 text-emerald-700" />,
      bg: 'bg-emerald-50/70',
      border: 'border-emerald-200',
      title: 'High Confidence: Safe to depart',
    },
    'GO WITH CAUTION': {
      variant: 'caution',
      icon: <AlertTriangle className="w-5 h-5 text-amber-700" />,
      bg: 'bg-amber-50/70',
      border: 'border-amber-300',
      title: 'Marginal Confidence: Manage speed & HVAC',
    },
    'CHARGING REQUIRED': {
      variant: 'danger',
      icon: <ZapOff className="w-5 h-5 text-rose-700" />,
      bg: 'bg-rose-50/70',
      border: 'border-rose-200',
      title: 'Stop Required: Battery insufficient for target',
    },
  };

  const currentVerdict = verdictConfig[activeConfidence.verdict];

  // Top 3 factors right now
  const breakdownEntries = [
    { name: 'Elevation Ascent', kwh: activePrediction.breakdown.elevationGainKwh, desc: 'Gravity work during hill climbs' },
    { name: 'Wind Aero Drag', kwh: activePrediction.breakdown.windAeroKwh, desc: 'Headwind resistance or tailwind boost' },
    { name: 'Cabin A/C Load', kwh: activePrediction.breakdown.acLoadKwh, desc: 'Continuous cooling compressor draw' },
    { name: 'Traffic Stop-Start', kwh: activePrediction.breakdown.trafficStopStartKwh, desc: 'Inertial kinetic energy losses' },
    { name: 'Extra Payload', kwh: activePrediction.breakdown.payloadKwh, desc: 'Passenger & luggage rolling resistance' },
    { name: 'Ambient Temp & Battery', kwh: activePrediction.breakdown.ambientTempKwh, desc: 'Pack thermal management load' },
    { name: 'Road Roughness', kwh: activePrediction.breakdown.roadRoughnessKwh, desc: 'Pavement surface friction' },
  ];

  // Sort descending by magnitude
  const topFactors = breakdownEntries
    .sort((a, b) => Math.abs(b.kwh) - Math.abs(a.kwh))
    .slice(0, 3);

  // Suggested nearest charger if charging required
  const suggestedCharger = routeChargers.find(
    c => c.operatingStatus === 'Operational (reported)'
  ) || routeChargers[0];

  return (
    <div className="space-y-6">
      {/* First Run Guide (dismissible) */}
      {showFirstRunGuide && (
        <FirstRunGuide onDismiss={() => dispatch({ type: 'DISMISS_FIRST_RUN_GUIDE' })} />
      )}

      {/* Main Grid: Left Setup, Right Live Prediction Results */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column: Setup controls (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          <VehicleTripSetup />
        </div>

        {/* Right column: Results & Prediction (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Main Verdict Card */}
          <Card className={`relative overflow-hidden ${currentVerdict.bg} ${currentVerdict.border} border`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E3E6E0]/70">
              <div className="flex items-start gap-3">
                <div className="p-2.5 bg-white rounded-2xl shadow-xs border border-stone-200 shrink-0">
                  {currentVerdict.icon}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold tracking-wider uppercase text-[#5A645F]">
                      Arrival Verdict
                    </span>
                    <Badge variant={currentVerdict.variant} size="sm">
                      {activeConfidence.verdict}
                    </Badge>
                  </div>
                  <h3 className="text-xl font-extrabold text-[#1D2421] tracking-tight mt-0.5">
                    {currentVerdict.title}
                  </h3>
                </div>
              </div>

              {/* Confidence Target Segmented Selector */}
              <div className="flex flex-col items-start sm:items-end">
                <div className="flex items-center gap-1 text-[11px] font-semibold text-[#5A645F] mb-1">
                  <span>Confidence Target</span>
                  <Tooltip
                    title="Confidence Target"
                    content="The minimum statistical probability threshold required to declare a trip safe. Higher targets demand larger reserve buffers."
                  />
                </div>
                <div className="w-36">
                  <SegmentedControl<80 | 90 | 95>
                    name="confidence-target"
                    size="sm"
                    value={confidenceTarget}
                    onChange={val => dispatch({ type: 'SET_CONFIDENCE_TARGET', payload: val })}
                    options={[
                      { value: 80, label: '80%' },
                      { value: 90, label: '90%' },
                      { value: 95, label: '95%' },
                    ]}
                  />
                </div>
              </div>
            </div>

            {/* One-sentence plain language verdict explanation */}
            <p className="text-xs sm:text-sm font-medium text-[#1D2421] mt-3 leading-relaxed">
              {activeConfidence.verdictReason}
            </p>

            {/* Prominent Gauge & Key Metrics Section */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 mt-5 pt-4 border-t border-[#E3E6E0]/60 items-center">
              {/* Gauge Column */}
              <div className="md:col-span-5 flex justify-center py-1">
                <Gauge
                  value={activeConfidence.arrivalProbability}
                  target={confidenceTarget}
                  reservePct={activeConfidence.recommendedReservePct}
                />
              </div>

              {/* Metrics Column */}
              <div className="md:col-span-7 grid grid-cols-2 gap-4">
                <Stat
                  label="Available Energy"
                  value={activeConfidence.usableEnergyKwh.toFixed(1)}
                  unit={`kWh (${vehicle.currentSocPct}%)`}
                  subtext={`Usable pack of ${activeConfidence.nominalUsableKwh} kWh`}
                  provenance="user-entered"
                />

                <Stat
                  label="Energy Required"
                  value={activePrediction.meanKwh.toFixed(1)}
                  unit="kWh"
                  subtext={`P90 worst case: ${activePrediction.p90Kwh.toFixed(1)} kWh`}
                  provenance="estimated"
                />

                <Stat
                  label="Arrival Battery Band"
                  value={`${activeConfidence.arrivalSocBand.p10Pct}–${activeConfidence.arrivalSocBand.p90Pct}%`}
                  subtext={`Most likely ~${activeConfidence.arrivalSocBand.p50Pct}% SoC`}
                  provenance="estimated"
                />

                <Stat
                  label="Remaining Range Band"
                  value={`${activeConfidence.remainingRangeBand.minKm}–${activeConfidence.remainingRangeBand.maxKm}`}
                  unit="km"
                  subtext={`Most likely ~${activeConfidence.remainingRangeBand.likelyKm} km`}
                  provenance="estimated"
                />
              </div>
            </div>

            {/* Call to action if charging is required */}
            {activeConfidence.verdict === 'CHARGING REQUIRED' && (
              <div className="mt-5 p-3.5 bg-white/90 border border-rose-300 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-900">
                    <BatteryCharging className="w-4 h-4 text-rose-700" />
                    <span>Suggested Stop: {suggestedCharger ? suggestedCharger.name : 'Corridor Fast Charger'}</span>
                  </div>
                  <p className="text-[11px] text-stone-600 mt-0.5">
                    A 15–25 min charge stop raises arrival confidence from {activeConfidence.arrivalProbability.toFixed(0)}% to &gt; 95%.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'SET_NAV_TAB', payload: 'routes' })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0F5D44] hover:bg-[#0b4734] text-white text-xs font-bold rounded-lg transition-colors shrink-0 shadow-xs cursor-pointer"
                >
                  <span>View Route Charging Plan</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </Card>

          {/* Uncertainty Distribution Curve */}
          <Card>
            <DistributionChart
              prediction={activePrediction}
              usableEnergyKwh={activeConfidence.usableEnergyKwh}
              reserveKwh={activeConfidence.recommendedReserveKwh}
              confidenceTarget={confidenceTarget}
            />
          </Card>

          {/* Trip Summary & Top 3 Contributing Factors Card */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Left: Active Route Info */}
            <Card className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-[#5A645F] uppercase tracking-wider">
                    Selected Route
                  </span>
                  <DataSourceTag provenance="simulated" />
                </div>
                <h4 className="text-sm font-bold text-[#1D2421] line-clamp-1">{activeRoute.name}</h4>
                <div className="flex items-center gap-3 text-xs text-[#5A645F] mt-2 font-mono">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#0F5D44]" />
                    {activeRoute.distanceKm} km
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#0F5D44]" />
                    ~{activeRoute.estMinutes} min
                  </span>
                  <span>+{activeRoute.elevationGainM}m / -{activeRoute.elevationDescentM}m</span>
                </div>
                <p className="text-xs text-stone-600 mt-2 line-clamp-2 leading-relaxed">
                  {activeRoute.description}
                </p>

                <div className="mt-3">
                  <RouteWeatherWidget compact={true} />
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#E3E6E0] flex justify-between items-center">
                <span className="text-xs font-semibold text-[#0F5D44]">
                  Arrival Reserve: {activeConfidence.recommendedReservePct}% ({activeConfidence.recommendedReserveKwh} kWh)
                </span>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'SET_NAV_TAB', payload: 'routes' })}
                  className="text-xs font-bold text-[#0F5D44] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Compare Routes</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </Card>

            {/* Right: Top Factors Right Now */}
            <Card className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-[#5A645F] uppercase tracking-wider">
                    Top Factors Right Now
                  </span>
                  <DataSourceTag provenance="estimated" />
                </div>

                <div className="space-y-2 mt-1">
                  {topFactors.map((f, i) => (
                    <div key={i} className="flex items-center justify-between text-xs py-1 border-b border-stone-100 last:border-none">
                      <div>
                        <div className="font-semibold text-[#1D2421]">{f.name}</div>
                        <div className="text-[10px] text-[#5A645F]">{f.desc}</div>
                      </div>
                      <span className={`font-mono font-bold ${f.kwh < 0 ? 'text-emerald-700' : 'text-amber-800'}`}>
                        {f.kwh > 0 ? `+${f.kwh.toFixed(1)}` : `${f.kwh.toFixed(1)}`} kWh
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-[#E3E6E0] flex justify-between items-center">
                <span className="text-[11px] text-stone-500">Full physics breakdown</span>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'SET_NAV_TAB', payload: 'explain' })}
                  className="text-xs font-bold text-[#0F5D44] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Why This Estimate</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};
