import React, { useState, useMemo } from 'react';
import { useStore } from '../../state/storeContext';
import { StationCard } from './StationCard';
import { StationDetailModal } from './StationDetailModal';
import { Card } from '../../components/Card';
import { DataSourceTag } from '../../components/DataSourceTag';
import { Charger, ConnectorType } from '../../domain/types';
import { calculateReliabilityScore } from '../../domain/chargerReliability';
import { predictEnergy } from '../../domain/energyModel';
import { evaluateConfidence } from '../../domain/confidence';
import {
  Zap,
  Filter,
  ArrowUpDown,
  ShieldAlert,
  SlidersHorizontal,
  Check,
  Search,
  Layers,
} from 'lucide-react';

export const ChargersView: React.FC = () => {
  const { state, dispatch, activeRoute, routeChargers } = useStore();

  const [selectedCharger, setSelectedCharger] = useState<Charger | null>(null);
  const [connectorFilter, setConnectorFilter] = useState<string>('all');
  const [minPowerFilter, setMinPowerFilter] = useState<number>(0);
  const [minReliability, setMinReliability] = useState<number>(0);
  const [onlyReachable, setOnlyReachable] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'km' | 'reliability' | 'power' | 'price'>('km');
  const [searchQuery, setSearchQuery] = useState('');

  // Energy consumption evaluation per station
  // Determine reachability: segment from 0 to station km
  const stationReachabilities = useMemo(() => {
    const map = new Map<string, { isReachable: boolean; arrivalSocPct: number; probability: number }>();

    routeChargers.forEach(ch => {
      // Create partial segments up to station km
      let accumulatedKm = 0;
      const stationSegments = [];
      for (const seg of activeRoute.segments) {
        if (accumulatedKm + seg.distanceKm <= ch.kmAlongRoute) {
          stationSegments.push(seg);
          accumulatedKm += seg.distanceKm;
        } else {
          const remainingToStation = Math.max(1, ch.kmAlongRoute - accumulatedKm);
          stationSegments.push({
            ...seg,
            distanceKm: remainingToStation,
          });
          break;
        }
      }

      if (stationSegments.length === 0) {
        stationSegments.push({
          ...activeRoute.segments[0],
          distanceKm: Math.max(2, ch.kmAlongRoute),
        });
      }

      const pred = predictEnergy({
        vehicleType: state.vehicle.type,
        batteryCapacityKwh: state.vehicle.batteryCapacityKwh,
        usableFraction: state.vehicle.usableFraction,
        baselineWhPerKm: state.vehicle.baselineWhPerKm,
        curbWeightKg: state.vehicle.curbWeightKg,
        cdA: state.vehicle.cdA,
        crrBaseline: state.vehicle.crrBaseline,
        maxChargeKw: state.vehicle.maxChargeKw,
        defaultRegenEfficiency: state.vehicle.defaultRegenEfficiency,
        stateOfHealthPct: state.vehicle.stateOfHealthPct,
        currentSocPct: state.vehicle.currentSocPct,
        acIntensity: state.conditions.acIntensity,
        occupants: state.conditions.occupants,
        luggageKg: state.conditions.luggageKg,
        ambientTempC: state.conditions.ambientTempC,
        weatherCondition: state.conditions.weatherCondition,
        drivingMode: state.conditions.drivingMode,
        roadCondition: state.conditions.roadCondition,
        trafficLevel: state.conditions.trafficLevel,
        segments: stationSegments,
      });

      const conf = evaluateConfidence({
        batteryCapacityKwh: state.vehicle.batteryCapacityKwh,
        usableFraction: state.vehicle.usableFraction,
        stateOfHealthPct: state.vehicle.stateOfHealthPct,
        currentSocPct: state.vehicle.currentSocPct,
        confidenceTarget: state.confidenceTarget,
        prediction: pred,
      });

      const usablePack = state.vehicle.batteryCapacityKwh * state.vehicle.usableFraction * (state.vehicle.stateOfHealthPct / 100);
      const remainingKwh = Math.max(0, usablePack * (state.vehicle.currentSocPct / 100) - pred.meanKwh);
      const arrivalSocPct = Math.max(0, Math.round((remainingKwh / usablePack) * 100));
      const isReachable = conf.arrivalProbability >= 70 && arrivalSocPct >= 5;

      map.set(ch.id, {
        isReachable,
        arrivalSocPct,
        probability: Math.round(conf.arrivalProbability),
      });
    });

    return map;
  }, [routeChargers, activeRoute, state.vehicle, state.conditions, state.confidenceTarget]);

  // Filter and Sort chargers
  const filteredAndSortedChargers = useMemo(() => {
    return routeChargers
      .filter(ch => {
        // Query search
        if (
          searchQuery &&
          !ch.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !ch.operatorName.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !ch.locationDescription.toLowerCase().includes(searchQuery.toLowerCase())
        ) {
          return false;
        }

        // Connector filter
        if (connectorFilter !== 'all') {
          const hasConn = ch.connectors.some(c => c.type.toLowerCase().includes(connectorFilter.toLowerCase()));
          if (!hasConn) return false;
        }

        // Min Power
        const maxKw = Math.max(...ch.connectors.map(c => c.powerKw), 0);
        if (maxKw < minPowerFilter) return false;

        // Reliability filter
        const score = calculateReliabilityScore(ch).score;
        if (score < minReliability) return false;

        // Only reachable
        if (onlyReachable) {
          const reach = stationReachabilities.get(ch.id);
          if (!reach || !reach.isReachable) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'km') return a.kmAlongRoute - b.kmAlongRoute;
        if (sortBy === 'reliability') {
          return calculateReliabilityScore(b).score - calculateReliabilityScore(a).score;
        }
        if (sortBy === 'power') {
          const maxA = Math.max(...a.connectors.map(c => c.powerKw), 0);
          const maxB = Math.max(...b.connectors.map(c => c.powerKw), 0);
          return maxB - maxA;
        }
        if (sortBy === 'price') return a.pricePerKwhInr - b.pricePerKwhInr;
        return 0;
      });
  }, [
    routeChargers,
    searchQuery,
    connectorFilter,
    minPowerFilter,
    minReliability,
    onlyReachable,
    sortBy,
    stationReachabilities,
  ]);

  const activeStopIds = new Set(state.addedChargingStops.map(s => s.stationId));

  return (
    <div className="space-y-6">
      {/* Required Prominent Sample Data Banner */}
      <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 text-[#1D2421] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0" />
          <div>
            <h3 className="text-xs font-bold text-amber-900">
              Live Charger Status is Not Connected &bull; Showing a Labeled Sample Dataset
            </h3>
            <p className="text-[11px] text-amber-800 mt-0.5">
              Operating states, gun counts, and telemetry heartbeats are simulated for testing Indian highway routing. In a future stage, an open OCPI 2.2 charging aggregator will replace this service.
            </p>
          </div>
        </div>
        <DataSourceTag provenance="simulated" label="Simulated Feed" />
      </div>

      {/* Corridor Context & Filter Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E3E6E0] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E3E6E0] pb-3">
          <div>
            <h2 className="text-base font-bold text-[#1D2421]">
              Charging Hub Discovery: {activeRoute.origin} &rarr; {activeRoute.destination}
            </h2>
            <p className="text-xs text-[#5A645F]">
              {routeChargers.length} sample stations mapped along the {activeRoute.name}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#5A645F] font-mono">
              Current SoC: <strong>{state.vehicle.currentSocPct}%</strong>
            </span>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {/* Search box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              placeholder="Search station or operator..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-stone-50 border border-[#E3E6E0] rounded-xl focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0F5D44]"
            />
          </div>

          {/* Connector filter */}
          <div>
            <select
              aria-label="Filter by connector"
              value={connectorFilter}
              onChange={e => setConnectorFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-medium bg-stone-50 border border-[#E3E6E0] rounded-xl focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0F5D44]"
            >
              <option value="all">🔌 All Connectors</option>
              <option value="ccs2">CCS2 (DC Fast Cars)</option>
              <option value="type 2">Type 2 AC (Cars/Scooters)</option>
              <option value="ather">Ather Grid (2-Wheelers)</option>
              <option value="ola">Ola Hypercharger (2W)</option>
              <option value="15a">15A Standard Socket</option>
            </select>
          </div>

          {/* Min Power */}
          <div>
            <select
              aria-label="Filter by power"
              value={minPowerFilter}
              onChange={e => setMinPowerFilter(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 text-xs font-medium bg-stone-50 border border-[#E3E6E0] rounded-xl focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0F5D44]"
            >
              <option value="0">⚡ Any Power Output</option>
              <option value="30">30+ kW Fast DC</option>
              <option value="60">60+ kW High Power</option>
              <option value="120">120+ kW Ultra Fast</option>
            </select>
          </div>

          {/* Sort By */}
          <div>
            <select
              aria-label="Sort chargers"
              value={sortBy}
              onChange={e => setSortBy(e.target.value as any)}
              className="w-full px-2.5 py-1.5 text-xs font-medium bg-stone-50 border border-[#E3E6E0] rounded-xl focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0F5D44]"
            >
              <option value="km">📍 Sort by Distance (KM along route)</option>
              <option value="reliability">🛡️ Sort by Reliability Score</option>
              <option value="power">⚡ Sort by Max Power (kW)</option>
              <option value="price">💰 Sort by Tariff (₹/kWh)</option>
            </select>
          </div>
        </div>

        {/* Reachability Toggle & Reliability Slider */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100 text-xs">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyReachable}
              onChange={e => setOnlyReachable(e.target.checked)}
              className="w-4 h-4 text-[#0F5D44] rounded border-stone-300 focus:ring-[#0F5D44]"
            />
            <span className="font-semibold text-[#1D2421]">
              Show only stations I can reach with current battery
            </span>
          </label>

          <div className="flex items-center gap-2">
            <span className="text-stone-500 text-[11px]">Min Reliability:</span>
            <div className="flex gap-1">
              {[0, 50, 75].map(thresh => (
                <button
                  key={thresh}
                  type="button"
                  onClick={() => setMinReliability(thresh)}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors cursor-pointer ${
                    minReliability === thresh
                      ? 'bg-[#0F5D44] text-white'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  {thresh === 0 ? 'All' : `${thresh}+`}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Stations List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs px-1 text-[#5A645F]">
          <span>
            Showing <strong>{filteredAndSortedChargers.length}</strong> station(s) along active corridor
          </span>
          <span className="font-mono text-stone-500">
            {state.addedChargingStops.length} stop(s) scheduled in route
          </span>
        </div>

        {filteredAndSortedChargers.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-2xl border border-[#E3E6E0] space-y-2">
            <p className="text-sm font-semibold text-[#1D2421]">No charging stations match your filter criteria.</p>
            <p className="text-xs text-[#5A645F]">
              Try unchecking "Only Reachable" or lowering the minimum power filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setConnectorFilter('all');
                setMinPowerFilter(0);
                setMinReliability(0);
                setOnlyReachable(false);
                setSearchQuery('');
              }}
              className="mt-2 text-xs font-bold text-[#0F5D44] underline"
            >
              Reset all charger filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredAndSortedChargers.map(charger => {
              const reach = stationReachabilities.get(charger.id) || {
                isReachable: false,
                arrivalSocPct: 0,
                probability: 0,
              };

              return (
                <StationCard
                  key={charger.id}
                  charger={charger}
                  arrivalSocPct={reach.arrivalSocPct}
                  isReachable={reach.isReachable}
                  arrivalProbability={reach.probability}
                  isAddedStop={activeStopIds.has(charger.id)}
                  onOpenDetails={() => setSelectedCharger(charger)}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Station Detail & Charge Calculator Modal */}
      {selectedCharger && (
        <StationDetailModal
          charger={selectedCharger}
          onClose={() => setSelectedCharger(null)}
          onAddStop={(stationId, targetSoc) => dispatch({ type: 'ADD_CHARGING_STOP', payload: { stationId, targetSocPct: targetSoc } })}
          onRemoveStop={stationId => dispatch({ type: 'REMOVE_CHARGING_STOP', payload: stationId })}
          isAddedAsStop={activeStopIds.has(selectedCharger.id)}
          vehicleBatteryCapacityKwh={state.vehicle.batteryCapacityKwh}
          vehicleUsableFraction={state.vehicle.usableFraction}
          vehicleMaxChargeKw={state.vehicle.maxChargeKw}
          arrivalSocAtStationPct={stationReachabilities.get(selectedCharger.id)?.arrivalSocPct || 20}
        />
      )}
    </div>
  );
};
