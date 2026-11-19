import React from 'react';
import { useStore } from '../../state/storeContext';
import { Card } from '../../components/Card';
import { Slider } from '../../components/Slider';
import { RouteWeatherWidget } from '../../components/RouteWeatherWidget';
import { VEHICLE_PRESETS } from '../../data/vehicles';
import { AcIntensity, DrivingMode } from '../../domain/types';

export const VehicleTripSetup: React.FC = () => {
  const { state, dispatch, allCityPairs, activeRoute } = useStore();
  const { vehicle, conditions, selectedCityPairId } = state;

  const carPresets = VEHICLE_PRESETS.filter(p => p.type === 'car');
  const twoWheelerPresets = VEHICLE_PRESETS.filter(p => p.type === 'two_wheeler');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    dispatch({ type: 'CHECK_TRIP' });
  };

  return (
    <Card>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center justify-between border-b border-gray-200 pb-3">
          <h2 className="text-base font-bold text-gray-900">1. Enter Trip Details</h2>
          <button
            type="button"
            onClick={() => dispatch({ type: 'RESET_ALL' })}
            className="text-xs text-gray-500 hover:text-gray-800 hover:underline cursor-pointer"
          >
            Reset
          </button>
        </div>

        {/* Highway Route */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="city-pair-select" className="text-sm font-medium text-gray-800">
              Highway Route
            </label>
            <button
              type="button"
              onClick={() => dispatch({ type: 'SET_NAV_TAB', payload: 'routes' })}
              className="text-xs text-green-700 hover:underline font-medium cursor-pointer"
            >
              Search or speak route &rarr;
            </button>
          </div>
          <select
            id="city-pair-select"
            value={selectedCityPairId}
            onChange={e => dispatch({ type: 'SET_CITY_PAIR', payload: e.target.value })}
            className="w-full text-sm bg-white border border-gray-300 rounded-md px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-700/30 focus:border-green-700"
          >
            {allCityPairs.map(cp => (
              <option key={cp.id} value={cp.id}>
                {cp.origin} to {cp.destination} ({cp.typicalDistanceKm} km)
              </option>
            ))}
          </select>
          <p className="text-xs text-gray-500 mt-1">
            {activeRoute.name} &middot; {activeRoute.distanceKm} km
          </p>
        </div>

        {/* EV Model */}
        <div>
          <label htmlFor="vehicle-preset-select" className="text-sm font-medium text-gray-800 block mb-1">
            Electric Vehicle
          </label>
          <select
            id="vehicle-preset-select"
            value={vehicle.presetId}
            onChange={e => dispatch({ type: 'LOAD_VEHICLE_PRESET', payload: e.target.value })}
            className="w-full text-sm bg-white border border-gray-300 rounded-md px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-700/30 focus:border-green-700"
          >
            <optgroup label="Electric Cars">
              {carPresets.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name.replace(/\s+class\)/i, ')')}
                </option>
              ))}
            </optgroup>
            <optgroup label="Electric 2-Wheelers">
              {twoWheelerPresets.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name.replace(/\s+class\)/i, ')')}
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        {/* Starting Battery Slider */}
        <div>
          <Slider
            id="home-soc-slider"
            label="Starting Battery (%)"
            value={vehicle.currentSocPct}
            min={5}
            max={100}
            step={1}
            unit="%"
            onChange={val => dispatch({ type: 'UPDATE_VEHICLE_FIELD', payload: { currentSocPct: val } })}
          />
        </div>

        {/* Simple 3-field row: AC, Passengers, Driving Speed */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="ac-select" className="text-xs font-medium text-gray-700 block mb-1">
              Air Conditioning
            </label>
            <select
              id="ac-select"
              value={vehicle.type === 'two_wheeler' ? 'off' : conditions.acIntensity}
              disabled={vehicle.type === 'two_wheeler'}
              onChange={e => dispatch({ type: 'UPDATE_CONDITIONS', payload: { acIntensity: e.target.value as AcIntensity } })}
              className="w-full text-sm bg-white border border-gray-300 rounded-md px-2.5 py-1.5 text-gray-900 disabled:bg-gray-100 disabled:text-gray-500 focus:outline-none focus:ring-2 focus:ring-green-700/30"
            >
              <option value="off">Off</option>
              <option value="eco">Eco (Low)</option>
              <option value="medium">Medium</option>
              <option value="max">Max Cool</option>
            </select>
          </div>

          <div>
            <label htmlFor="passengers-select" className="text-xs font-medium text-gray-700 block mb-1">
              {vehicle.type === 'car' ? 'Passengers' : 'Riders'}
            </label>
            <select
              id="passengers-select"
              value={conditions.occupants}
              onChange={e => dispatch({ type: 'UPDATE_CONDITIONS', payload: { occupants: Number(e.target.value) } })}
              className="w-full text-sm bg-white border border-gray-300 rounded-md px-2.5 py-1.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-700/30"
            >
              {(vehicle.type === 'car' ? [1, 2, 3, 4, 5] : [1, 2]).map(count => (
                <option key={count} value={count}>
                  {count} {count === 1 ? 'person' : 'people'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="speed-mode-select" className="text-xs font-medium text-gray-700 block mb-1">
              Driving Speed
            </label>
            <select
              id="speed-mode-select"
              value={conditions.drivingMode}
              onChange={e => dispatch({ type: 'UPDATE_CONDITIONS', payload: { drivingMode: e.target.value as DrivingMode } })}
              className="w-full text-sm bg-white border border-gray-300 rounded-md px-2.5 py-1.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-700/30"
            >
              <option value="eco">Eco (Steady)</option>
              <option value="normal">Normal</option>
              <option value="sport">Fast</option>
            </select>
          </div>
        </div>

        {/* 1-line Weather Strip */}
        <RouteWeatherWidget />

        {/* Primary Action */}
        <button
          type="submit"
          className="w-full py-2.5 px-4 bg-green-700 hover:bg-green-800 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
        >
          {state.hasCheckedTrip ? 'Update Trip Check' : 'Check My Range'}
        </button>
      </form>
    </Card>
  );
};
