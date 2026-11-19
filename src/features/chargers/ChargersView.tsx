import React, { useState, useMemo } from 'react';
import { useStore } from '../../state/storeContext';
import { StationCard } from './StationCard';
import { StationDetailModal } from './StationDetailModal';
import { Card } from '../../components/Card';
import { Charger } from '../../domain/types';
import { predictEnergy } from '../../domain/energyModel';
import { evaluateConfidence } from '../../domain/confidence';

export const ChargersView: React.FC = () => {
  const { state, dispatch, activeRoute, routeChargers } = useStore();

  const [selectedCharger, setSelectedCharger] = useState<Charger | null>(null);
  const [connectorFilter, setConnectorFilter] = useState<string>('all');
  const [onlyReachable, setOnlyReachable] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Energy reachability evaluation up to each station
  const stationReachabilities = useMemo(() => {
    const map = new Map<string, { isReachable: boolean; arrivalSocPct: number }>();

    routeChargers.forEach(ch => {
      let accumulatedKm = 0;
      const stationSegments = [];
      for (const seg of activeRoute.segments) {
        if (accumulatedKm + seg.distanceKm <= ch.kmAlongRoute) {
          stationSegments.push(seg);
          accumulatedKm += seg.distanceKm;
        } else {
          const remainingToStation = Math.max(1, ch.kmAlongRoute - accumulatedKm);
          stationSegments.push({ ...seg, distanceKm: remainingToStation });
          accumulatedKm = ch.kmAlongRoute;
          break;
        }
      }

      if (accumulatedKm < ch.kmAlongRoute) {
        const lastSeg = activeRoute.segments[activeRoute.segments.length - 1];
        stationSegments.push({
          ...lastSeg,
          distanceKm: Math.max(1, ch.kmAlongRoute - accumulatedKm),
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

      map.set(ch.id, { isReachable, arrivalSocPct });
    });

    return map;
  }, [routeChargers, activeRoute, state.vehicle, state.conditions, state.confidenceTarget]);

  const filteredChargers = useMemo(() => {
    return routeChargers
      .filter(ch => {
        if (
          searchQuery &&
          !ch.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !ch.operatorName.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !ch.locationDescription.toLowerCase().includes(searchQuery.toLowerCase())
        ) {
          return false;
        }

        if (connectorFilter !== 'all') {
          const hasConn = ch.connectors.some(c =>
            c.type.toLowerCase().includes(connectorFilter.toLowerCase())
          );
          if (!hasConn) return false;
        }

        if (onlyReachable) {
          const reach = stationReachabilities.get(ch.id);
          if (!reach || !reach.isReachable) return false;
        }

        return true;
      })
      .sort((a, b) => a.kmAlongRoute - b.kmAlongRoute);
  }, [routeChargers, searchQuery, connectorFilter, onlyReachable, stationReachabilities]);

  const activeStopIds = new Set(state.addedChargingStops.map(s => s.stationId));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
          Charging Stops: {activeRoute.origin} to {activeRoute.destination}
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          Find stations along your route with {state.vehicle.currentSocPct}% starting battery. (Uses sample station data.)
        </p>
      </div>

      {/* Simple Filter Bar */}
      <Card className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="charger-search" className="text-xs font-medium text-gray-700 block mb-1">
              Search Station
            </label>
            <input
              id="charger-search"
              type="text"
              placeholder="Station name or operator..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-700/30"
            />
          </div>

          <div>
            <label htmlFor="connector-filter" className="text-xs font-medium text-gray-700 block mb-1">
              Connector Type
            </label>
            <select
              id="connector-filter"
              value={connectorFilter}
              onChange={e => setConnectorFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-700/30"
            >
              <option value="all">All Connectors</option>
              <option value="ccs2">CCS2 (Fast DC Cars)</option>
              <option value="type 2">Type 2 AC</option>
              <option value="ather">Ather Grid (2-Wheelers)</option>
              <option value="ola">Ola Hypercharger</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-200 text-xs">
          <label className="flex items-center gap-2 cursor-pointer text-gray-800 font-medium">
            <input
              type="checkbox"
              checked={onlyReachable}
              onChange={e => setOnlyReachable(e.target.checked)}
              className="w-4 h-4 accent-green-700 rounded"
            />
            <span>Only show stations I can reach right now</span>
          </label>

          <span className="text-gray-500">
            Showing {filteredChargers.length} station(s) &middot; {state.addedChargingStops.length} added to trip
          </span>
        </div>
      </Card>

      {/* Station List */}
      {filteredChargers.length === 0 ? (
        <Card className="text-center py-8 space-y-2">
          <p className="text-sm font-medium text-gray-800">No stations match your filters.</p>
          <button
            type="button"
            onClick={() => {
              setConnectorFilter('all');
              setOnlyReachable(false);
              setSearchQuery('');
            }}
            className="text-xs font-semibold text-green-700 hover:underline cursor-pointer"
          >
            Reset filters
          </button>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredChargers.map(charger => {
            const reach = stationReachabilities.get(charger.id) || {
              isReachable: false,
              arrivalSocPct: 0,
            };

            return (
              <StationCard
                key={charger.id}
                charger={charger}
                arrivalSocPct={reach.arrivalSocPct}
                isReachable={reach.isReachable}
                isAddedStop={activeStopIds.has(charger.id)}
                onOpenDetails={() => setSelectedCharger(charger)}
              />
            );
          })}
        </div>
      )}

      {selectedCharger && (
        <StationDetailModal
          charger={selectedCharger}
          onClose={() => setSelectedCharger(null)}
          onAddStop={(stationId, targetSoc) =>
            dispatch({ type: 'ADD_CHARGING_STOP', payload: { stationId, targetSocPct: targetSoc } })
          }
          onRemoveStop={stationId =>
            dispatch({ type: 'REMOVE_CHARGING_STOP', payload: stationId })
          }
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
