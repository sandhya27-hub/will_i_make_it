import React from 'react';
import { useStore } from '../state/storeContext';
import { DataSourceTag } from './DataSourceTag';
import { Tooltip } from './Tooltip';
import { getWindDirectionCardinal } from '../services/weatherService';
import {
  CloudSun,
  Wind,
  Thermometer,
  Compass,
  RefreshCw,
  Navigation,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';

interface RouteWeatherWidgetProps {
  compact?: boolean;
}

export const RouteWeatherWidget: React.FC<RouteWeatherWidgetProps> = ({ compact = false }) => {
  const { state, dispatch, refreshWeather, activeRoute } = useStore();
  const { routeWeather, isWeatherLoading, conditions } = state;

  if (!routeWeather) {
    return (
      <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 flex items-center justify-between text-xs text-stone-500">
        <div className="flex items-center gap-2">
          <CloudSun className="w-4 h-4 animate-pulse text-amber-500" />
          <span>Fetching real-time weather from Open-Meteo...</span>
        </div>
        <button
          type="button"
          onClick={() => refreshWeather()}
          className="text-stone-600 hover:text-stone-900 font-medium"
        >
          Retry
        </button>
      </div>
    );
  }

  const isHeadwind = routeWeather.effectiveHeadwindKph > 4;
  const isTailwind = routeWeather.effectiveHeadwindKph < -4;

  const windVerdictBg = isHeadwind
    ? 'bg-amber-50 border-amber-200 text-amber-900'
    : isTailwind
    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
    : 'bg-stone-50 border-stone-200 text-stone-800';

  const windImpactText = isHeadwind
    ? `${Math.abs(routeWeather.effectiveHeadwindKph).toFixed(1)} km/h Headwind`
    : isTailwind
    ? `${Math.abs(routeWeather.effectiveHeadwindKph).toFixed(1)} km/h Tailwind`
    : 'Mild / Neutral Wind';

  if (compact) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-gradient-to-r from-emerald-50/50 to-stone-50 border border-emerald-200/60 rounded-xl text-xs">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 font-semibold text-stone-800">
            <Thermometer className="w-3.5 h-3.5 text-amber-600" />
            {routeWeather.avgTempC}°C
          </span>
          <span className="flex items-center gap-1 font-semibold text-stone-800">
            <Wind className="w-3.5 h-3.5 text-sky-600" />
            {routeWeather.avgWindSpeedKph} km/h {getWindDirectionCardinal(routeWeather.avgWindDirectionDeg)}
          </span>
          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${windVerdictBg}`}>
            {windImpactText}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <DataSourceTag
            provenance={routeWeather.isLive ? 'measured' : 'estimated'}
            label={routeWeather.isLive ? 'Live Open-Meteo' : 'Climatology'}
          />
          <button
            type="button"
            onClick={() => refreshWeather()}
            disabled={isWeatherLoading}
            title="Refresh weather data"
            className="p-1 hover:bg-stone-200/60 rounded-lg text-stone-500 hover:text-stone-800 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${isWeatherLoading ? 'animate-spin text-[#0F5D44]' : ''}`} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-white to-stone-50 border border-stone-200 rounded-xl p-3.5 shadow-xs space-y-3">
      {/* Header with Title, Source Badge and Refresh Button */}
      <div className="flex items-center justify-between border-b border-stone-200/80 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-amber-50 text-amber-700 rounded-lg border border-amber-200/80">
            <CloudSun className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h4 className="text-xs font-bold text-[#1D2421]">Real-Time Corridor Weather</h4>
              <Tooltip
                title="Open-Meteo Real-Time Weather"
                content="Fetches live temperature and 10-meter wind vectors across the highway corridor. Decomposes wind along the route bearing into aerodynamic headwind vs tailwind components."
              />
            </div>
            <p className="text-[10px] text-stone-500">
              {routeWeather.statusMessage} &bull; {routeWeather.timestamp}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <DataSourceTag
            provenance={routeWeather.isLive ? 'measured' : 'estimated'}
            label={routeWeather.isLive ? 'Live API' : 'Cached Profile'}
          />

          <button
            type="button"
            onClick={() => refreshWeather()}
            disabled={isWeatherLoading}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-600 hover:text-[#0F5D44] bg-stone-100 hover:bg-stone-200/70 border border-stone-300/80 px-2 py-1 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${isWeatherLoading ? 'animate-spin text-[#0F5D44]' : ''}`} />
            <span>{isWeatherLoading ? 'Fetching...' : 'Sync'}</span>
          </button>
        </div>
      </div>

      {/* Main Meteorological Metrics Grid (2x2) */}
      <div className="grid grid-cols-2 gap-2.5">
        {/* Metric 1: Ambient Temperature */}
        <div className="bg-white p-2.5 rounded-xl border border-stone-200/70 flex flex-col justify-between">
          <span className="text-[10px] uppercase font-bold text-stone-500 tracking-wider flex items-center gap-1">
            <Thermometer className="w-3 h-3 text-amber-600" />
            Ambient Temp
          </span>
          <div className="mt-1">
            <div className="text-base font-extrabold text-[#1D2421] font-mono">
              {routeWeather.avgTempC}°C
            </div>
            <div className="text-[10px] text-stone-500 capitalize truncate">
              {routeWeather.midpointWeather.conditionDescription}
            </div>
          </div>
        </div>

        {/* Metric 2: Ambient Wind Speed & Direction */}
        <div className="bg-white p-2.5 rounded-xl border border-stone-200/70 flex flex-col justify-between">
          <span className="text-[10px] uppercase font-bold text-stone-500 tracking-wider flex items-center gap-1">
            <Wind className="w-3 h-3 text-sky-600" />
            Wind Speed
          </span>
          <div className="mt-1">
            <div className="text-base font-extrabold text-[#1D2421] font-mono">
              {routeWeather.avgWindSpeedKph} <span className="text-xs font-normal">km/h</span>
            </div>
            <div className="text-[10px] text-stone-500 flex items-center gap-1">
              <span
                className="inline-block transform transition-transform"
                style={{ transform: `rotate(${routeWeather.avgWindDirectionDeg}deg)` }}
              >
                &uarr;
              </span>
              <span>{routeWeather.avgWindDirectionDeg}° ({getWindDirectionCardinal(routeWeather.avgWindDirectionDeg)})</span>
            </div>
          </div>
        </div>

        {/* Metric 3: Route Travel Bearing */}
        <div className="bg-white p-2.5 rounded-xl border border-stone-200/70 flex flex-col justify-between">
          <span className="text-[10px] uppercase font-bold text-stone-500 tracking-wider flex items-center gap-1">
            <Navigation className="w-3 h-3 text-[#0F5D44]" />
            Route Heading
          </span>
          <div className="mt-1">
            <div className="text-base font-extrabold text-[#1D2421] font-mono">
              {routeWeather.routeBearingDeg}°
            </div>
            <div className="text-[10px] text-stone-500">
              {getWindDirectionCardinal(routeWeather.routeBearingDeg)} heading
            </div>
          </div>
        </div>

        {/* Metric 4: Effective Aerodynamic Impact */}
        <div className={`p-2.5 rounded-xl border flex flex-col justify-between ${windVerdictBg}`}>
          <span className="text-[10px] uppercase font-bold tracking-wider flex items-center gap-1 opacity-80">
            <Sparkles className="w-3 h-3" />
            Aero Impact
          </span>
          <div className="mt-1">
            <div className="text-sm font-extrabold font-mono truncate">
              {windImpactText}
            </div>
            <div className="text-[10px] opacity-85 truncate">
              {isHeadwind
                ? 'Adds aerodynamic drag'
                : isTailwind
                ? 'Reduces aero resistance'
                : 'Minimal aero divergence'}
            </div>
          </div>
        </div>
      </div>

      {/* Auto-Sync Toggle & Quick Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 text-xs">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={conditions.autoSyncWeather}
            onChange={e => dispatch({ type: 'TOGGLE_AUTO_SYNC_WEATHER', payload: e.target.checked })}
            className="w-4 h-4 rounded text-[#0F5D44] focus:ring-[#0F5D44] border-stone-300 accent-[#0F5D44]"
          />
          <span className="font-semibold text-stone-700">
            Auto-apply live weather to trip energy calculation
          </span>
        </label>

        {!conditions.autoSyncWeather && (
          <button
            type="button"
            onClick={() => dispatch({ type: 'APPLY_LIVE_WEATHER' })}
            className="text-[11px] font-bold text-[#0F5D44] hover:underline cursor-pointer"
          >
            Apply Current Weather ({routeWeather.avgTempC}°C, {routeWeather.avgWindSpeedKph} km/h)
          </button>
        )}
      </div>
    </div>
  );
};
