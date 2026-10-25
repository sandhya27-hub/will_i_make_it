import React, { useState } from 'react';
import { useStore } from '../../state/storeContext';
import { Card } from '../../components/Card';
import { Slider } from '../../components/Slider';
import { SegmentedControl } from '../../components/SegmentedControl';
import { Tooltip } from '../../components/Tooltip';
import { DataSourceTag } from '../../components/DataSourceTag';
import { VEHICLE_PRESETS } from '../../data/vehicles';
import {
  VehicleType,
  AcIntensity,
  DrivingMode,
  RoadCondition,
  TrafficLevel,
  WeatherCondition,
} from '../../domain/types';
import {
  Car,
  Bike,
  Wind,
  Gauge as GaugeIcon,
  Users,
  Compass,
  Thermometer,
  RotateCcw,
  Sparkles,
  CloudSun,
} from 'lucide-react';
import { RouteWeatherWidget } from '../../components/RouteWeatherWidget';

export const VehicleTripSetup: React.FC = () => {
  const { state, dispatch, allCityPairs, activeRoute } = useStore();
  const [activeTab, setActiveTab] = useState<'vehicle' | 'conditions' | 'trip'>('trip');

  const { vehicle, conditions, selectedCityPairId } = state;

  const currentPresets = VEHICLE_PRESETS.filter(p => p.type === vehicle.type);

  // Payload computation
  const occupantWeight = vehicle.type === 'car' ? conditions.occupants * 72 : conditions.occupants * 70;
  const totalPayloadKg = occupantWeight + conditions.luggageKg;

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center justify-between border-b border-[#E3E6E0] pb-3">
        <div>
          <h2 className="text-base font-bold text-[#1D2421]">Trip &amp; Vehicle Setup</h2>
          <p className="text-xs text-[#5A645F]">Live inputs recalculate arrival confidence immediately</p>
        </div>

        {/* Quick Demo Scenarios Dropdown */}
        <div className="flex items-center gap-1.5 shrink-0">
          <select
            aria-label="Load demo scenario"
            onChange={e => {
              if (e.target.value) {
                dispatch({ type: 'LOAD_DEMO_SCENARIO', payload: e.target.value as any });
                e.target.value = '';
              }
            }}
            className="text-xs bg-stone-100 hover:bg-stone-200 border border-stone-300 font-semibold text-stone-700 py-1 px-2 rounded-lg cursor-pointer focus:ring-1 focus:ring-[#0F5D44] focus:outline-none max-w-[130px] sm:max-w-[165px] truncate"
          >
            <option value="">⚡ Scenarios...</option>
            <option value="default">1. Hot Afternoon Highway (Caution: Nexon EV @ 62%)</option>
            <option value="scooter_safe">2. Safe Urban Commute (Safe: Ather 450X @ 85%)</option>
            <option value="mountain_risk">3. Steep Ghat Climb (Charging Required: Windsor @ 48%)</option>
            <option value="delhi_highway">4. Long Highway Corridor (Charging Required: Punch @ 75%)</option>
          </select>

          <button
            type="button"
            onClick={() => dispatch({ type: 'RESET_ALL' })}
            title="Reset to default settings"
            className="p-1 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Segmented Tab Switcher within setup */}
      <div className="flex border-b border-[#E3E6E0] -mt-1 gap-4 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab('trip')}
          className={`pb-2 transition-colors relative cursor-pointer ${
            activeTab === 'trip'
              ? 'text-[#0F5D44] font-bold border-b-2 border-[#0F5D44]'
              : 'text-[#5A645F] hover:text-[#1D2421]'
          }`}
        >
          Corridor &amp; Route
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('vehicle')}
          className={`pb-2 transition-colors relative cursor-pointer ${
            activeTab === 'vehicle'
              ? 'text-[#0F5D44] font-bold border-b-2 border-[#0F5D44]'
              : 'text-[#5A645F] hover:text-[#1D2421]'
          }`}
        >
          Vehicle &amp; Battery
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('conditions')}
          className={`pb-2 transition-colors relative cursor-pointer ${
            activeTab === 'conditions'
              ? 'text-[#0F5D44] font-bold border-b-2 border-[#0F5D44]'
              : 'text-[#5A645F] hover:text-[#1D2421]'
          }`}
        >
          AC &amp; Conditions
        </button>
      </div>

      {/* TAB 1: TRIP / CORRIDOR */}
      {activeTab === 'trip' && (
        <div className="space-y-4 animate-in fade-in duration-100">
          <div>
            <label htmlFor="city-pair-select" className="text-xs font-semibold text-[#1D2421] block mb-1">
              Indian Highway Corridor / City Pair
            </label>
            <select
              id="city-pair-select"
              value={selectedCityPairId}
              onChange={e => dispatch({ type: 'SET_CITY_PAIR', payload: e.target.value })}
              className="w-full text-xs font-medium bg-stone-50 border border-[#E3E6E0] rounded-xl p-2.5 text-[#1D2421] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F5D44]/30"
            >
              {allCityPairs.map(cp => (
                <option key={cp.id} value={cp.id}>
                  {cp.origin} &rarr; {cp.destination} (~{cp.typicalDistanceKm} km)
                </option>
              ))}
            </select>
            <div className="flex items-center justify-between text-[11px] text-[#5A645F] mt-1.5 px-0.5">
              <span>Selected Route: <strong>{activeRoute.name}</strong></span>
              <DataSourceTag provenance="simulated" label="Simulated Profile" />
            </div>
          </div>

          {/* Real-time Open-Meteo Weather Widget */}
          <RouteWeatherWidget />

          <div className="bg-stone-50 rounded-xl p-3 border border-[#E3E6E0] text-xs space-y-1.5">
            <div className="flex justify-between font-medium">
              <span className="text-[#5A645F]">Distance &amp; Time:</span>
              <span className="text-[#1D2421] font-mono">{activeRoute.distanceKm} km &bull; ~{activeRoute.estMinutes} mins</span>
            </div>
            <div className="flex justify-between font-medium">
              <span className="text-[#5A645F]">Elevation Profile:</span>
              <span className="text-[#1D2421] font-mono">+{activeRoute.elevationGainM}m climb / -{activeRoute.elevationDescentM}m drop</span>
            </div>
            <div className="flex justify-between font-medium">
              <span className="text-[#5A645F]">Surface &amp; Grade:</span>
              <span className="text-[#1D2421] capitalize">{activeRoute.highwayType.replace('_', ' ')}</span>
            </div>
          </div>

          {/* Quick Battery SoC Slider right on the first screen */}
          <div className="pt-2 border-t border-[#E3E6E0]">
            <Slider
              id="home-soc-slider"
              label="Starting Battery State of Charge (SoC)"
              value={vehicle.currentSocPct}
              min={5}
              max={100}
              step={1}
              unit="%"
              helperText="Drag to test arrival certainty"
              onChange={val => dispatch({ type: 'UPDATE_VEHICLE_FIELD', payload: { currentSocPct: val } })}
            />
          </div>
        </div>
      )}

      {/* TAB 2: VEHICLE & BATTERY */}
      {activeTab === 'vehicle' && (
        <div className="space-y-4 animate-in fade-in duration-100">
          <div>
            <label className="text-xs font-semibold text-[#1D2421] block mb-1">
              Vehicle Category
            </label>
            <SegmentedControl
              name="vehicle-type"
              value={vehicle.type}
              onChange={val => dispatch({ type: 'SET_VEHICLE_TYPE', payload: val })}
              options={[
                { value: 'car', label: 'Electric Car', icon: <Car className="w-3.5 h-3.5" /> },
                { value: 'two_wheeler', label: 'Electric 2-Wheeler', icon: <Bike className="w-3.5 h-3.5" /> },
              ]}
            />
          </div>

          <div>
            <label htmlFor="vehicle-preset-select" className="text-xs font-semibold text-[#1D2421] block mb-1">
              Vehicle Model Preset
              <span className="text-[10px] text-stone-500 font-normal ml-1.5">(typical / approximate)</span>
            </label>
            <select
              id="vehicle-preset-select"
              value={vehicle.presetId}
              onChange={e => dispatch({ type: 'LOAD_VEHICLE_PRESET', payload: e.target.value })}
              className="w-full text-xs font-medium bg-stone-50 border border-[#E3E6E0] rounded-xl p-2.5 text-[#1D2421] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F5D44]/30"
            >
              {currentPresets.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-stone-500 mt-1 italic">
              Approximate parameters. Edit any value below to match your real battery pack.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Slider
              id="battery-cap-slider"
              label="Battery Capacity"
              value={vehicle.batteryCapacityKwh}
              min={vehicle.type === 'car' ? 15 : 2}
              max={vehicle.type === 'car' ? 120 : 6}
              step={0.5}
              unit="kWh"
              onChange={val => dispatch({ type: 'UPDATE_VEHICLE_FIELD', payload: { batteryCapacityKwh: val } })}
            />

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="usable-frac-input" className="text-xs font-semibold text-[#1D2421] flex items-center">
                  <span>Usable Fraction</span>
                  <Tooltip
                    title="Usable vs Nominal Capacity"
                    content="Battery management systems reserve top and bottom buffers (typically 5–10%) to protect cell longevity and thermal stability."
                  />
                </label>
                <span className="text-xs font-mono font-bold">{(vehicle.usableFraction * 100).toFixed(0)}%</span>
              </div>
              <input
                id="usable-frac-input"
                type="range"
                min="80"
                max="98"
                step="1"
                value={Math.round(vehicle.usableFraction * 100)}
                onChange={e => dispatch({ type: 'UPDATE_VEHICLE_FIELD', payload: { usableFraction: parseInt(e.target.value) / 100 } })}
                className="w-full h-1.5 bg-[#E3E6E0] rounded-lg appearance-none cursor-pointer accent-[#0F5D44]"
              />
              <div className="flex justify-between text-[10px] text-[#5A645F] mt-1">
                <span>80%</span>
                <span>98%</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Slider
              id="baseline-wh-slider"
              label="Baseline Consumption"
              value={vehicle.baselineWhPerKm}
              min={vehicle.type === 'car' ? 90 : 20}
              max={vehicle.type === 'car' ? 220 : 60}
              step={1}
              unit="Wh/km"
              helperText="Reference flat road"
              onChange={val => dispatch({ type: 'UPDATE_VEHICLE_FIELD', payload: { baselineWhPerKm: val } })}
            />

            <Slider
              id="soh-slider"
              label="Battery State of Health (SoH)"
              value={vehicle.stateOfHealthPct}
              min={70}
              max={100}
              step={1}
              unit="%"
              helperText="Degradation scale"
              onChange={val => dispatch({ type: 'UPDATE_VEHICLE_FIELD', payload: { stateOfHealthPct: val } })}
            />
          </div>
        </div>
      )}

      {/* TAB 3: AC & DRIVING CONDITIONS */}
      {activeTab === 'conditions' && (
        <div className="space-y-4 animate-in fade-in duration-100">
          {/* A/C Intensity */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-[#1D2421] flex items-center">
                <span>Cabin A/C Setting</span>
                <Tooltip
                  title="HVAC Cabin Cooling Draw"
                  content="AC compressors draw continuous electrical power (~0.85 kW in Eco, ~1.55 kW in Medium, ~2.6 kW in Max cooling). Two-wheelers do not have cabin air conditioning."
                />
              </label>
              {vehicle.type === 'two_wheeler' && (
                <span className="text-[10px] text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                  N/A for 2-Wheelers
                </span>
              )}
            </div>

            <SegmentedControl
              name="ac-intensity"
              value={conditions.acIntensity}
              onChange={val => dispatch({ type: 'UPDATE_CONDITIONS', payload: { acIntensity: val } })}
              options={[
                { value: 'off', label: 'Off', disabled: false },
                { value: 'eco', label: 'Eco (~0.8 kW)', disabled: vehicle.type === 'two_wheeler' },
                { value: 'medium', label: 'Med (~1.5 kW)', disabled: vehicle.type === 'two_wheeler' },
                { value: 'max', label: 'Max (~2.6 kW)', disabled: vehicle.type === 'two_wheeler' },
              ]}
            />
          </div>

          {/* Occupants & Luggage */}
          <div className="grid grid-cols-2 gap-3">
            <Slider
              id="occupants-slider"
              label={vehicle.type === 'car' ? 'Occupants (Passengers)' : 'Riders'}
              value={conditions.occupants}
              min={1}
              max={vehicle.type === 'car' ? 7 : 2}
              step={1}
              unit={vehicle.type === 'car' ? 'pax' : 'rider(s)'}
              onChange={val => dispatch({ type: 'UPDATE_CONDITIONS', payload: { occupants: val } })}
            />

            <Slider
              id="luggage-slider"
              label="Luggage / Cargo"
              value={conditions.luggageKg}
              min={0}
              max={vehicle.type === 'car' ? 250 : 40}
              step={5}
              unit="kg"
              onChange={val => dispatch({ type: 'UPDATE_CONDITIONS', payload: { luggageKg: val } })}
            />
          </div>

          <div className="text-[11px] text-[#5A645F] bg-stone-50 rounded-lg p-2 border border-[#E3E6E0] flex justify-between font-mono">
            <span>Total Payload: <strong>{totalPayloadKg} kg</strong></span>
            <span>Total Vehicle Mass: <strong>{vehicle.curbWeightKg + totalPayloadKg} kg</strong></span>
          </div>

          {/* Ambient Temp & Weather */}
          <div className="grid grid-cols-2 gap-3">
            <Slider
              id="ambient-temp-slider"
              label="Ambient Temperature"
              value={conditions.ambientTempC}
              min={5}
              max={48}
              step={1}
              unit="°C"
              helperText="Pack thermal strain"
              onChange={val => dispatch({ type: 'UPDATE_CONDITIONS', payload: { ambientTempC: val, autoSyncWeather: false } })}
            />

            <div>
              <label htmlFor="weather-condition-select" className="text-xs font-semibold text-[#1D2421] block mb-1">
                Weather Condition
              </label>
              <select
                id="weather-condition-select"
                value={conditions.weatherCondition}
                onChange={e => dispatch({ type: 'UPDATE_CONDITIONS', payload: { weatherCondition: e.target.value as WeatherCondition, autoSyncWeather: false } })}
                className="w-full text-xs font-medium bg-stone-50 border border-[#E3E6E0] rounded-xl p-2 text-[#1D2421] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0F5D44]"
              >
                <option value="clear">☀️ Clear / Dry</option>
                <option value="hot_humid">🔥 Hot &amp; Humid (Summer)</option>
                <option value="monsoon">🌧️ Monsoon Rain (Wet Drag)</option>
                <option value="cool_winter">❄️ Cool / Winter</option>
              </select>
            </div>
          </div>

          {/* Wind Speed & Aerodynamic Drag */}
          <div className="p-3 bg-stone-50/80 rounded-xl border border-stone-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Wind className="w-3.5 h-3.5 text-sky-600" />
                <span className="text-xs font-bold text-[#1D2421]">Wind &amp; Aerodynamic Airspeed</span>
                <Tooltip
                  title="Relative Airspeed & Aerodynamic Drag"
                  content="Highways amplify wind effects: a 20 km/h headwind against a vehicle cruising at 90 km/h increases aero drag power by ~40%! Tailwinds assist by reducing apparent airspeed."
                />
              </div>

              {conditions.autoSyncWeather ? (
                <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-100/70 border border-emerald-300 px-2 py-0.5 rounded-full">
                  Synced with Live API
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'APPLY_LIVE_WEATHER' })}
                  className="text-[10px] font-bold text-[#0F5D44] hover:underline cursor-pointer"
                >
                  Reset to Live Weather
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Slider
                id="effective-headwind-slider"
                label="Effective Headwind Component"
                value={conditions.effectiveHeadwindKph}
                min={-30}
                max={45}
                step={1}
                unit=" km/h"
                helperText={conditions.effectiveHeadwindKph >= 0 ? '+ is Headwind (drag)' : '- is Tailwind (boost)'}
                onChange={val => dispatch({ type: 'UPDATE_CONDITIONS', payload: { effectiveHeadwindKph: val, autoSyncWeather: false } })}
              />

              <Slider
                id="ambient-wind-speed-slider"
                label="Ambient Wind Speed"
                value={conditions.windSpeedKph}
                min={0}
                max={60}
                step={1}
                unit=" km/h"
                helperText="Total wind velocity"
                onChange={val => dispatch({ type: 'UPDATE_CONDITIONS', payload: { windSpeedKph: val, autoSyncWeather: false } })}
              />
            </div>
          </div>

          {/* Driving Mode & Traffic */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#1D2421] block mb-1">Driving Mode</label>
              <SegmentedControl
                name="driving-mode"
                size="sm"
                value={conditions.drivingMode}
                onChange={val => dispatch({ type: 'UPDATE_CONDITIONS', payload: { drivingMode: val } })}
                options={[
                  { value: 'eco', label: 'Eco' },
                  { value: 'normal', label: 'Normal' },
                  { value: 'sport', label: 'Sport' },
                ]}
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#1D2421] block mb-1">Traffic Congestion</label>
              <SegmentedControl
                name="traffic-level"
                size="sm"
                value={conditions.trafficLevel}
                onChange={val => dispatch({ type: 'UPDATE_CONDITIONS', payload: { trafficLevel: val } })}
                options={[
                  { value: 'free', label: 'Free' },
                  { value: 'moderate', label: 'Med' },
                  { value: 'heavy', label: 'Heavy' },
                ]}
              />
            </div>
          </div>
        </div>
      )}
    </Card>
  );
};
