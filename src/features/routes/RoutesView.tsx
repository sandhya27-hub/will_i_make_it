import React, { useState } from 'react';
import { useStore } from '../../state/storeContext';
import { Card } from '../../components/Card';
import { RouteCard } from './RouteCard';
import { RouteSchematic } from './RouteSchematic';
import { ElevationProfile } from './ElevationProfile';
import { SegmentedControl } from '../../components/SegmentedControl';
import { Tooltip } from '../../components/Tooltip';
import { DataSourceTag } from '../../components/DataSourceTag';
import { MapPin, Navigation, Compass, Layers, CheckCircle } from 'lucide-react';

export const RoutesView: React.FC = () => {
  const {
    state,
    dispatch,
    activeRoute,
    activePrediction,
    alternateRouteEvaluations,
    routeChargers,
    allCityPairs,
  } = useStore();

  const [searchTerm, setSearchTerm] = useState('');

  const filteredPairs = allCityPairs.filter(p =>
    `${p.origin} ${p.destination}`.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header controls & Confidence Target */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-2xl border border-[#E3E6E0] shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-[#1D2421]">Route Planner &amp; Confidence Ranking</h2>
          <p className="text-xs text-[#5A645F] mt-0.5">
            Indian highway corridors evaluated by statistical arrival probability, not mean range.
          </p>
        </div>

        {/* Confidence target selector */}
        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-[11px] font-semibold text-[#5A645F] block">Confidence Target</span>
            <span className="text-xs text-stone-500">Requires &ge; {state.confidenceTarget}% certainty</span>
          </div>
          <div className="w-38">
            <SegmentedControl<80 | 90 | 95>
              name="route-confidence-target"
              value={state.confidenceTarget}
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

      {/* Corridor Selector & Typeahead */}
      <div className="bg-stone-50 p-4 rounded-2xl border border-[#E3E6E0] flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <label htmlFor="route-search" className="sr-only">Search Indian city pairs</label>
          <input
            id="route-search"
            type="text"
            placeholder="Type city or corridor (e.g. Bengaluru, Mumbai, Delhi, Ghats)..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full text-xs font-medium bg-white border border-[#E3E6E0] rounded-xl px-3 py-2 text-[#1D2421] focus:outline-none focus:ring-2 focus:ring-[#0F5D44]/30"
          />
        </div>

        <div className="flex-1">
          <label htmlFor="corridor-select" className="sr-only">Select Indian Highway Corridor</label>
          <select
            id="corridor-select"
            value={state.selectedCityPairId}
            onChange={e => dispatch({ type: 'SET_CITY_PAIR', payload: e.target.value })}
            className="w-full text-xs font-semibold bg-white border border-[#E3E6E0] rounded-xl px-3 py-2 text-[#1D2421] focus:outline-none focus:ring-2 focus:ring-[#0F5D44]/30"
          >
            {filteredPairs.map(cp => (
              <option key={cp.id} value={cp.id}>
                📍 {cp.origin} &rarr; {cp.destination} ({cp.typicalDistanceKm} km)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Active Route Visualizations: Schematic & Elevation Profile */}
      <div className="space-y-4 bg-white p-5 rounded-2xl border border-[#E3E6E0]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#E3E6E0] gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#0F5D44] uppercase tracking-wider">
                Visualizing Active Route
              </span>
              <span className="text-xs font-mono font-bold text-stone-700 bg-stone-100 px-2 py-0.5 rounded">
                {activeRoute.distanceKm} km
              </span>
            </div>
            <h3 className="text-base font-bold text-[#1D2421] mt-0.5">{activeRoute.name}</h3>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#5A645F] font-medium">
              Start SoC: <strong>{state.vehicle.currentSocPct}%</strong>
            </span>
            <DataSourceTag provenance="simulated" />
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
        <div className="flex items-center justify-between mb-3 px-1">
          <div>
            <h3 className="text-sm font-bold text-[#1D2421] uppercase tracking-wider">
              Corridor Alternatives ({alternateRouteEvaluations.length})
            </h3>
            <p className="text-xs text-[#5A645F]">
              Ranked by arrival probability against your {state.confidenceTarget}% confidence target
            </p>
          </div>
          <DataSourceTag provenance="estimated" label="Confidence Evaluated" />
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
