import React from 'react';
import { useStore } from '../../state/storeContext';
import { Card } from '../../components/Card';
import { Badge, BadgeVariant } from '../../components/Badge';
import { Gauge } from '../../components/Gauge';
import { Stat } from '../../components/Stat';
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
  MapPin,
  Clock,
  Sparkles,
  Zap,
} from 'lucide-react';
import { RouteWeatherWidget } from '../../components/RouteWeatherWidget';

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

  // Driver-friendly verdict mapping
  const verdictConfig: Record<
    typeof activeConfidence.verdict,
    { variant: BadgeVariant; icon: React.ReactNode; bg: string; border: string; title: string; hint: string }
  > = {
    'SAFE TO GO': {
      variant: 'safe',
      icon: <ShieldCheck className="w-5 h-5 text-emerald-800" />,
      bg: 'bg-emerald-50/60',
      border: 'border-emerald-200',
      title: 'Safe to Depart — Direct Trip',
      hint: 'You have ample battery margin to reach your destination without stopping to charge.',
    },
    'GO WITH CAUTION': {
      variant: 'caution',
      icon: <AlertTriangle className="w-5 h-5 text-amber-800" />,
      bg: 'bg-amber-50/60',
      border: 'border-amber-200',
      title: 'Drive Conservatively — Manage Speed & AC',
      hint: 'Your reserve is tight. Keep speed below 80 km/h and set AC to Eco mode to ensure safe arrival.',
    },
    'CHARGING REQUIRED': {
      variant: 'danger',
      icon: <ZapOff className="w-5 h-5 text-rose-800" />,
      bg: 'bg-rose-50/60',
      border: 'border-rose-200',
      title: 'Charging Stop Recommended',
      hint: 'Your battery cannot reach the destination safely with reserve buffer. Plan a quick fast charge.',
    },
  };

  const currentVerdict = verdictConfig[activeConfidence.verdict];

  // Friendly human descriptions for trip factors
  const breakdownEntries = [
    { name: 'Hill & Ghat Climbs', kwh: activePrediction.breakdown.elevationGainKwh, desc: 'Energy used climbing highway elevation' },
    { name: 'Highway Wind Resistance', kwh: activePrediction.breakdown.windAeroKwh, desc: 'Headwind drag or tailwind assistance' },
    { name: 'Cabin Air Conditioning', kwh: activePrediction.breakdown.acLoadKwh, desc: 'Cooling power drawn while driving' },
    { name: 'Traffic & Speed Changes', kwh: activePrediction.breakdown.trafficStopStartKwh, desc: 'Energy spent re-accelerating in traffic' },
    { name: 'Passengers & Luggage', kwh: activePrediction.breakdown.payloadKwh, desc: 'Extra payload rolling resistance' },
    { name: 'Summer Heat & Battery', kwh: activePrediction.breakdown.ambientTempKwh, desc: 'Battery thermal management system' },
    { name: 'Road Surface Friction', kwh: activePrediction.breakdown.roadRoughnessKwh, desc: 'Tire friction on rough tarmac' },
  ];

  const topFactors = breakdownEntries
    .sort((a, b) => Math.abs(b.kwh) - Math.abs(a.kwh))
    .slice(0, 3);

  // Suggested nearest reliable charger if charging required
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
          <div className={`p-5 rounded-2xl bg-white border ${currentVerdict.border} shadow-xs relative overflow-hidden`}>
            {/* Soft subtle tint background */}
            <div className={`absolute inset-0 ${currentVerdict.bg} pointer-events-none`} />

            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
              <div className="flex items-start gap-3">
                <div className="p-2.5 bg-white rounded-xl shadow-xs border border-stone-200 shrink-0">
                  {currentVerdict.icon}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-stone-500">
                      Arrival Feasibility
                    </span>
                    <Badge variant={currentVerdict.variant} size="sm">
                      {activeConfidence.verdict === 'SAFE TO GO' ? 'Direct Trip' : activeConfidence.verdict === 'GO WITH CAUTION' ? 'Caution' : 'Stop Needed'}
                    </Badge>
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-stone-900 tracking-tight mt-0.5">
                    {currentVerdict.title}
                  </h3>
                </div>
              </div>

              {/* Safety Margin Selector */}
              <div className="flex flex-col items-start sm:items-end">
                <div className="flex items-center gap-1 text-xs font-medium text-stone-600 mb-1">
                  <span>Safety Margin</span>
                  <Tooltip
                    title="Safety Margin Level"
                    content="Choose how much safety buffer to budget against sudden headwinds, severe traffic jams, or heavy AC use."
                  />
                </div>
                <div className="w-52">
                  <SegmentedControl<80 | 90 | 95>
                    name="confidence-target"
                    size="sm"
                    value={confidenceTarget}
                    onChange={val => dispatch({ type: 'SET_CONFIDENCE_TARGET', payload: val })}
                    options={[
                      { value: 80, label: '80% Eco' },
                      { value: 90, label: '90% Safe' },
                      { value: 95, label: '95% Max' },
                    ]}
                  />
                </div>
              </div>
            </div>

            {/* Plain language verdict explanation */}
            <div className="relative z-10 mt-3.5">
              <p className="text-xs sm:text-sm font-medium text-stone-800 leading-relaxed">
                {activeConfidence.verdictReason}
              </p>
            </div>

            {/* Prominent Gauge & Key Metrics Section */}
            <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-5 mt-5 pt-4 border-t border-stone-200 items-center">
              {/* Gauge Column */}
              <div className="md:col-span-5 flex justify-center py-1">
                <Gauge
                  value={activeConfidence.arrivalProbability}
                  target={confidenceTarget}
                  reservePct={activeConfidence.recommendedReservePct}
                />
              </div>

              {/* Metrics Column */}
              <div className="md:col-span-7 grid grid-cols-2 gap-3">
                <Stat
                  label="Available Energy"
                  value={activeConfidence.usableEnergyKwh.toFixed(1)}
                  unit={`kWh (${vehicle.currentSocPct}%)`}
                  subtext={`Usable capacity: ${activeConfidence.nominalUsableKwh} kWh`}
                />

                <Stat
                  label="Trip Energy Needed"
                  value={activePrediction.meanKwh.toFixed(1)}
                  unit="kWh"
                  subtext={`Conservative estimate: ${activePrediction.p90Kwh.toFixed(1)} kWh`}
                />

                <Stat
                  label="Battery at Arrival"
                  value={`${activeConfidence.arrivalSocBand.p10Pct}–${activeConfidence.arrivalSocBand.p90Pct}%`}
                  subtext={`Most likely ~${activeConfidence.arrivalSocBand.p50Pct}% battery remaining`}
                />

                <Stat
                  label="Remaining Range"
                  value={`${activeConfidence.remainingRangeBand.minKm}–${activeConfidence.remainingRangeBand.maxKm}`}
                  unit="km"
                  subtext={`Most likely ~${activeConfidence.remainingRangeBand.likelyKm} km remaining`}
                />
              </div>
            </div>

            {/* Call to action if charging is required */}
            {activeConfidence.verdict === 'CHARGING REQUIRED' && (
              <div className="relative z-10 mt-5 p-4 bg-white border border-rose-200 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-900">
                    <BatteryCharging className="w-4 h-4 text-rose-700" />
                    <span>Recommended Stop: {suggestedCharger ? suggestedCharger.name : 'Corridor Fast Charger'}</span>
                  </div>
                  <p className="text-xs text-stone-600 mt-0.5">
                    A quick 15–20 minute top-up raises arrival certainty from {activeConfidence.arrivalProbability.toFixed(0)}% to &gt; 95%.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'SET_NAV_TAB', payload: 'routes' })}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0F5D44] hover:bg-[#0b4734] text-white text-xs font-bold rounded-lg transition-colors shrink-0 shadow-xs cursor-pointer"
                >
                  <span>Plan Charging Stop</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Uncertainty Distribution Curve */}
          <Card>
            <div className="mb-2">
              <h3 className="text-sm font-bold text-stone-900">
                Range Probability Range
              </h3>
              <p className="text-xs text-stone-500">
                How unpredictable real-world factors (headwinds, traffic, AC usage) shift your energy demand.
              </p>
            </div>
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
                <span className="text-xs font-semibold text-stone-500 block mb-1">
                  Active Highway Corridor
                </span>
                <h4 className="text-sm font-bold text-stone-900 line-clamp-1">{activeRoute.name}</h4>
                <div className="flex items-center gap-3 text-xs text-stone-600 mt-2 font-mono">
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

              <div className="mt-4 pt-3 border-t border-stone-200 flex justify-between items-center">
                <span className="text-xs font-medium text-stone-600">
                  Target Reserve: {activeConfidence.recommendedReservePct}% ({activeConfidence.recommendedReserveKwh} kWh)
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
                <span className="text-xs font-semibold text-stone-500 block mb-1">
                  Top Factors on this Route
                </span>

                <div className="space-y-2 mt-2">
                  {topFactors.map((f, i) => (
                    <div key={i} className="flex items-center justify-between text-xs py-1 border-b border-stone-100 last:border-none">
                      <div>
                        <div className="font-semibold text-stone-900">{f.name}</div>
                        <div className="text-[11px] text-stone-500">{f.desc}</div>
                      </div>
                      <span className={`font-mono font-bold ${f.kwh < 0 ? 'text-emerald-700' : 'text-amber-800'}`}>
                        {f.kwh > 0 ? `+${f.kwh.toFixed(1)}` : `${f.kwh.toFixed(1)}`} kWh
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-stone-200 flex justify-between items-center">
                <span className="text-xs text-stone-500">Breakdown of all factors</span>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'SET_NAV_TAB', payload: 'explain' })}
                  className="text-xs font-bold text-[#0F5D44] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>See Full Breakdown</span>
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
