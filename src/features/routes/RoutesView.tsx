import React, { useState } from 'react';
import { useStore } from '../../state/storeContext';
import { RouteCard } from './RouteCard';
import { RouteSchematic } from './RouteSchematic';
import { ElevationProfile } from './ElevationProfile';
import { SegmentedControl } from '../../components/SegmentedControl';
import { VoiceRouteSearch } from './VoiceRouteSearch';

export const RoutesView: React.FC = () => {
  const {
    state,
    dispatch,
    activeRoute,
    activePrediction,
    alternateRouteEvaluations,
    routeChargers,
  } = useStore();

  const [searchTerm, setSearchTerm] = useState('');

  return (
    <div className="space-y-6">
      {/* Header controls & Confidence Target */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-stone-900">Highway Route Planner</h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Compare route alternatives, elevation ghats, and verified fast-charging stations.
          </p>
        </div>

        {/* Safety margin target selector */}
        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-xs font-semibold text-stone-700 block">Safety Target</span>
            <span className="text-xs text-stone-500">&ge; {state.confidenceTarget}% certainty</span>
          </div>
          <div className="w-52">
            <SegmentedControl<80 | 90 | 95>
              name="route-confidence-target"
              size="sm"
              value={state.confidenceTarget}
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

      {/* Voice-Enabled Corridor & Destination Planner */}
      <VoiceRouteSearch onSearchChange={term => setSearchTerm(term)} />

      {/* Active Route Visualizations: Schematic & Elevation Profile */}
      <div className="space-y-4 bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-stone-200 gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#0F5D44]">
                Active Highway Route
              </span>
              <span className="text-xs font-mono font-bold text-stone-700 bg-stone-100 px-2 py-0.5 rounded">
                {activeRoute.distanceKm} km
              </span>
            </div>
            <h3 className="text-base font-bold text-stone-900 mt-0.5">{activeRoute.name}</h3>
          </div>

          <div className="text-xs text-stone-500 font-medium">
            Departing with <strong>{state.vehicle.currentSocPct}% Battery</strong>
          </div>
        </div>

        <RouteSchematic
          route={activeRoute}
          chargers={routeChargers}
          addedStops={state.addedChargingStops}
        />

        <ElevationProfile
          route={activeRoute}
          segmentPredictions={activePrediction.segmentPredictions}
          startingSocPct={state.vehicle.currentSocPct}
        />
      </div>

      {/* Alternative Routes Comparison List */}
      <div>
        <div className="mb-3 px-1">
          <h3 className="text-sm font-bold text-stone-900">
            Available Route Options ({alternateRouteEvaluations.length})
          </h3>
          <p className="text-xs text-stone-500">
            Evaluated by arrival certainty against your {state.confidenceTarget}% safety target
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {alternateRouteEvaluations.map(ev => (
            <RouteCard
              key={ev.route.id}
              evaluation={ev}
              isSelected={ev.route.id === activeRoute.id}
              confidenceTarget={state.confidenceTarget}
              onSelect={() => dispatch({ type: 'SELECT_ROUTE', payload: ev.route.id })}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
