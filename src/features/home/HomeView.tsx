import React, { useState } from 'react';
import { useStore } from '../../state/storeContext';
import { Card } from '../../components/Card';
import { Badge, BadgeVariant } from '../../components/Badge';
import { VehicleTripSetup } from './VehicleTripSetup';
import { CheckCircle2, AlertTriangle, BatteryCharging, Trash2 } from 'lucide-react';

export const HomeView: React.FC = () => {
  const {
    state,
    dispatch,
    activeRoute,
    activePrediction,
    activeConfidence,
    routeChargers,
  } = useStore();

  const [justSaved, setJustSaved] = useState(false);

  const { vehicle, hasCheckedTrip, savedTrips } = state;

  const verdictInfo: Record<
    typeof activeConfidence.verdict,
    { label: string; title: string; summary: string; variant: BadgeVariant; boxStyle: string; icon: React.ReactNode }
  > = {
    'SAFE TO GO': {
      label: 'Safe to go',
      title: 'Yes, you should make it safely',
      summary: `Your EV is expected to arrive with around ${activeConfidence.arrivalSocBand.p50Pct}% battery left without needing a charging stop.`,
      variant: 'safe',
      boxStyle: 'bg-green-50 border-green-200',
      icon: <CheckCircle2 className="w-5 h-5 text-green-700 shrink-0" />,
    },
    'GO WITH CAUTION': {
      label: 'Tight margin',
      title: 'You can make it, but drive carefully',
      summary: `Your arrival battery may dip to ${activeConfidence.arrivalSocBand.p10Pct}%–${activeConfidence.arrivalSocBand.p50Pct}%. Drive steadily and keep AC on Eco mode.`,
      variant: 'caution',
      boxStyle: 'bg-amber-50 border-amber-200',
      icon: <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0" />,
    },
    'CHARGING REQUIRED': {
      label: 'Stop needed',
      title: 'Plan a quick charging stop on the way',
      summary: `Your current charge is not enough to finish comfortably with a safety buffer. A 15–20 minute fast charge will solve this.`,
      variant: 'danger',
      boxStyle: 'bg-red-50 border-red-200',
      icon: <BatteryCharging className="w-5 h-5 text-red-700 shrink-0" />,
    },
  };

  const currentVerdict = verdictInfo[activeConfidence.verdict];

  // Top 3 simple factors in plain English
  const factorList = [
    {
      label: 'Air conditioning',
      kwh: activePrediction.breakdown.acLoadKwh,
      note: activePrediction.breakdown.acLoadKwh > 0.1 ? 'uses' : null,
    },
    {
      label: 'Uphill climbs',
      kwh: activePrediction.breakdown.elevationGainKwh,
      note: activePrediction.breakdown.elevationGainKwh > 0.2 ? 'uses' : null,
    },
    {
      label: 'Downhill regen',
      kwh: activePrediction.breakdown.elevationDescentKwh,
      note: activePrediction.breakdown.elevationDescentKwh < -0.2 ? 'saves' : null,
    },
    {
      label: 'Wind & weather',
      kwh: activePrediction.breakdown.windAeroKwh + activePrediction.breakdown.ambientTempKwh,
      note: Math.abs(activePrediction.breakdown.windAeroKwh + activePrediction.breakdown.ambientTempKwh) > 0.2
        ? (activePrediction.breakdown.windAeroKwh + activePrediction.breakdown.ambientTempKwh > 0 ? 'uses' : 'saves')
        : null,
    },
    {
      label: 'Traffic & stops',
      kwh: activePrediction.breakdown.trafficStopStartKwh,
      note: activePrediction.breakdown.trafficStopStartKwh > 0.2 ? 'uses' : null,
    },
  ]
    .filter(item => item.note !== null)
    .sort((a, b) => Math.abs(b.kwh) - Math.abs(a.kwh))
    .slice(0, 3);

  const suggestedCharger =
    routeChargers.find(c => c.operatingStatus === 'Operational (reported)') || routeChargers[0];

  const handleSaveTrip = () => {
    dispatch({
      type: 'SAVE_CURRENT_TRIP',
      payload: {
        id: `${activeRoute.id}-${vehicle.presetId}-${vehicle.currentSocPct}`,
        routeName: `${activeRoute.origin} to ${activeRoute.destination}`,
        cityPairId: state.selectedCityPairId,
        routeId: activeRoute.id,
        vehiclePresetId: vehicle.presetId,
        vehicleName: vehicle.name.split('(')[0].trim(),
        startingSocPct: vehicle.currentSocPct,
        arrivalSocPct: activeConfidence.arrivalSocBand.p50Pct,
        verdict: activeConfidence.verdict,
        savedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      },
    });
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Friendly 2-line Introduction */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
          Check if your EV will make the trip
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          Pick your highway route, EV model, and starting battery to see if you can reach safely.
        </p>
      </div>

      {/* Main 2-column Simple Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6">
          <VehicleTripSetup />
        </div>

        <div className="lg:col-span-6">
          {!hasCheckedTrip ? (
            <Card className="bg-white text-left space-y-3">
              <h2 className="text-base font-bold text-gray-900">2. Your Trip Result</h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                Select your route and starting battery on the left, then click{' '}
                <strong className="text-gray-900">Check My Range</strong> to see:
              </p>
              <ul className="text-sm text-gray-600 list-disc pl-5 space-y-1">
                <li>Whether you can reach without stopping to charge</li>
                <li>Estimated battery left when you arrive</li>
                <li>Recommended charging stops if your battery is tight</li>
              </ul>
              <div className="pt-2 border-t border-gray-200 text-xs text-gray-500">
                Currently set to: <strong className="text-gray-800">{activeRoute.origin} to {activeRoute.destination}</strong> ({activeRoute.distanceKm} km) with <strong className="text-gray-800">{vehicle.currentSocPct}%</strong> battery.
              </div>
            </Card>
          ) : (
            <Card className="space-y-4">
              <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                <h2 className="text-base font-bold text-gray-900">2. Your Trip Result</h2>
                <Badge variant={currentVerdict.variant} size="sm">
                  {currentVerdict.label}
                </Badge>
              </div>

              {/* Verdict Callout */}
              <div className={`p-3.5 rounded-md border flex items-start gap-3 ${currentVerdict.boxStyle}`}>
                <div className="mt-0.5">{currentVerdict.icon}</div>
                <div>
                  <div className="text-sm font-bold text-gray-900">{currentVerdict.title}</div>
                  <p className="text-xs text-gray-700 mt-1 leading-relaxed">
                    {currentVerdict.summary}
                  </p>
                </div>
              </div>

              {/* Key Numbers */}
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                  <div className="text-xs text-gray-500">Arrival Battery</div>
                  <div className="text-lg font-bold text-gray-900 mt-0.5">
                    ~{activeConfidence.arrivalSocBand.p50Pct}%
                  </div>
                  <div className="text-[11px] text-gray-500">
                    ({activeConfidence.arrivalSocBand.p10Pct}–{activeConfidence.arrivalSocBand.p90Pct}%)
                  </div>
                </div>

                <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                  <div className="text-xs text-gray-500">Energy Needed</div>
                  <div className="text-lg font-bold text-gray-900 mt-0.5">
                    {activePrediction.meanKwh.toFixed(1)} kWh
                  </div>
                  <div className="text-[11px] text-gray-500">
                    of {activeConfidence.usableEnergyKwh.toFixed(1)} kWh
                  </div>
                </div>

                <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                  <div className="text-xs text-gray-500">Est. Total Range</div>
                  <div className="text-lg font-bold text-gray-900 mt-0.5">
                    ~{activeConfidence.remainingRangeBand.likelyKm} km
                  </div>
                  <div className="text-[11px] text-gray-500">
                    {activeRoute.distanceKm} km trip
                  </div>
                </div>
              </div>

              {/* Plain English Factors */}
              {factorList.length > 0 && (
                <div className="text-xs text-gray-700 space-y-1">
                  <div className="font-semibold text-gray-800">What affects this trip most:</div>
                  <ul className="list-disc pl-5 space-y-0.5 text-gray-600">
                    {factorList.map((f, idx) => (
                      <li key={idx}>
                        {f.label} {f.note} about <strong>{Math.abs(f.kwh).toFixed(1)} kWh</strong>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Suggested Charger if stop needed */}
              {activeConfidence.verdict !== 'SAFE TO GO' && suggestedCharger && (
                <div className="p-3 bg-gray-50 border border-gray-200 rounded-md text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-gray-900 block">
                      Suggested stop: {suggestedCharger.name}
                    </span>
                    <span className="text-gray-600">
                      At KM {suggestedCharger.kmAlongRoute} along route
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'SET_NAV_TAB', payload: 'chargers' })}
                    className="text-xs font-semibold text-green-700 hover:underline text-left sm:text-right cursor-pointer shrink-0"
                  >
                    View charging stops &rarr;
                  </button>
                </div>
              )}

              {/* Actions */}
              <div className="pt-3 border-t border-gray-200 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleSaveTrip}
                  className="px-3 py-1.5 text-xs font-semibold border border-gray-300 bg-white hover:bg-gray-50 text-gray-800 rounded-md transition-colors cursor-pointer"
                >
                  {justSaved ? 'Trip Saved!' : 'Save This Trip'}
                </button>

                <button
                  type="button"
                  onClick={() => dispatch({ type: 'SET_NAV_TAB', payload: 'routes' })}
                  className="text-xs font-semibold text-green-700 hover:underline cursor-pointer"
                >
                  Compare route options &rarr;
                </button>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Saved Trips Section (with Beginner-Friendly Empty State) */}
      <Card className="space-y-3">
        <h2 className="text-base font-bold text-gray-900">Your Saved Trips</h2>

        {savedTrips.length === 0 ? (
          <p className="text-sm text-gray-500">
            No saved trips yet. Check a trip above and click <strong>Save This Trip</strong> to keep it here for quick comparison.
          </p>
        ) : (
          <div className="divide-y divide-gray-200">
            {savedTrips.map(trip => (
              <div
                key={trip.id}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
              >
                <div>
                  <div className="font-semibold text-gray-900">{trip.routeName}</div>
                  <div className="text-xs text-gray-600">
                    {trip.vehicleName} &middot; Start {trip.startingSocPct}% &rarr; Est. arrival ~{trip.arrivalSocPct}%
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      trip.verdict === 'SAFE TO GO'
                        ? 'safe'
                        : trip.verdict === 'GO WITH CAUTION'
                        ? 'caution'
                        : 'danger'
                    }
                    size="sm"
                  >
                    {trip.verdict === 'SAFE TO GO'
                      ? 'Safe'
                      : trip.verdict === 'GO WITH CAUTION'
                      ? 'Tight'
                      : 'Stop needed'}
                  </Badge>

                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'LOAD_SAVED_TRIP', payload: trip })}
                    className="px-2.5 py-1 text-xs font-medium text-green-700 border border-gray-300 rounded hover:bg-gray-50 cursor-pointer"
                  >
                    Load
                  </button>

                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'DELETE_SAVED_TRIP', payload: trip.id })}
                    aria-label={`Delete saved trip ${trip.routeName}`}
                    className="p-1 text-gray-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
