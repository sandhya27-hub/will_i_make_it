import React from 'react';
import { useStore } from '../state/storeContext';
import { RefreshCw, CloudSun } from 'lucide-react';

interface RouteWeatherWidgetProps {
  compact?: boolean;
}

export const RouteWeatherWidget: React.FC<RouteWeatherWidgetProps> = () => {
  const { state, refreshWeather } = useStore();
  const { routeWeather, isWeatherLoading } = state;

  if (!routeWeather) {
    return (
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-md text-xs text-gray-600">
        <span className="flex items-center gap-1.5">
          <CloudSun className="w-4 h-4 text-gray-500" />
          <span>{isWeatherLoading ? 'Checking route weather...' : 'Weather data unavailable'}</span>
        </span>
        <button
          type="button"
          onClick={() => refreshWeather()}
          disabled={isWeatherLoading}
          className="text-green-700 hover:underline font-medium cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const headwind = routeWeather.effectiveHeadwindKph;
  const windNote =
    headwind > 4
      ? `${Math.abs(headwind).toFixed(0)} km/h headwind`
      : headwind < -4
      ? `${Math.abs(headwind).toFixed(0)} km/h tailwind`
      : 'light wind';

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-md text-xs text-gray-700">
      <div className="flex items-center gap-2">
        <CloudSun className="w-4 h-4 text-green-700 shrink-0" />
        <span>
          <strong>Route weather:</strong> {routeWeather.avgTempC}°C, {routeWeather.avgWindSpeedKph} km/h ({windNote})
        </span>
      </div>

      <button
        type="button"
        onClick={() => refreshWeather()}
        disabled={isWeatherLoading}
        className="inline-flex items-center gap-1 text-xs font-medium text-green-700 hover:underline cursor-pointer disabled:opacity-50"
      >
        <RefreshCw className={`w-3 h-3 ${isWeatherLoading ? 'animate-spin' : ''}`} />
        <span>{isWeatherLoading ? 'Updating...' : 'Refresh'}</span>
      </button>
    </div>
  );
};
