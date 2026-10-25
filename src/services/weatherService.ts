import { RouteWeatherData, LocationWeather, WeatherCondition } from '../domain/types';
import { ROUTE_CITY_PAIRS } from '../data/routes';

// In-memory cache for fast snappy responses
const weatherCache = new Map<string, { data: RouteWeatherData; cachedAt: number }>();
const CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutes

// WMO Weather code interpretations
export function interpretWeatherCode(code: number): { label: string; weatherCondition: WeatherCondition; icon: string } {
  if (code === 0) return { label: 'Clear Sky', weatherCondition: 'clear', icon: '☀️' };
  if (code === 1 || code === 2) return { label: 'Partly Cloudy', weatherCondition: 'clear', icon: '🌤️' };
  if (code === 3) return { label: 'Overcast', weatherCondition: 'clear', icon: '☁️' };
  if (code >= 45 && code <= 48) return { label: 'Fog / Mist', weatherCondition: 'cool_winter', icon: '🌫️' };
  if (code >= 51 && code <= 67) return { label: 'Rain / Drizzle', weatherCondition: 'monsoon', icon: '🌧️' };
  if (code >= 71 && code <= 77) return { label: 'Snow Flurries', weatherCondition: 'cool_winter', icon: '❄️' };
  if (code >= 80 && code <= 82) return { label: 'Heavy Showers', weatherCondition: 'monsoon', icon: '🌧️' };
  if (code >= 95 && code <= 99) return { label: 'Thunderstorm with Gusts', weatherCondition: 'monsoon', icon: '⛈️' };
  return { label: 'Clear / Mild', weatherCondition: 'clear', icon: '☀️' };
}

// Cardinal direction helper from degrees
export function getWindDirectionCardinal(deg: number): string {
  const normalized = (deg % 360 + 360) % 360;
  const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const index = Math.round(normalized / 22.5) % 16;
  return directions[index];
}

interface OpenMeteoCurrentResponse {
  current?: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    precipitation: number;
    weather_code: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    wind_gusts_10m: number;
  };
}

async function fetchPointWeather(
  lat: number,
  lng: number,
  locationName: string
): Promise<LocationWeather> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m&wind_speed_unit=kmh`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 4000); // 4s timeout

  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!res.ok) {
      throw new Error(`Open-Meteo HTTP ${res.status}`);
    }

    const json: OpenMeteoCurrentResponse = await res.json();
    const cur = json.current;

    if (!cur) {
      throw new Error('No current weather payload in Open-Meteo response');
    }

    const { label } = interpretWeatherCode(cur.weather_code);

    return {
      locationName,
      lat,
      lng,
      tempC: Math.round(cur.temperature_2m * 10) / 10,
      apparentTempC: Math.round(cur.apparent_temperature * 10) / 10,
      humidityPct: Math.round(cur.relative_humidity_2m),
      windSpeedKph: Math.round(cur.wind_speed_10m * 10) / 10,
      windDirectionDeg: Math.round(cur.wind_direction_10m),
      windGustsKph: Math.round((cur.wind_gusts_10m || cur.wind_speed_10m) * 10) / 10,
      weatherCode: cur.weather_code,
      conditionDescription: label,
    };
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

// Deterministic climate fallback data by city pair in case of offline/network failure
function getFallbackWeatherData(pairId: string): RouteWeatherData {
  const pair = ROUTE_CITY_PAIRS.find(p => p.id === pairId) || ROUTE_CITY_PAIRS[0];
  const bearing = pair.coordinates.approxBearingDeg;

  // Climatology defaults tuned for Indian regions
  let baseTemp = 31;
  let baseWind = 14;
  let baseWindDir = 70; // Easterly trade breeze
  let weatherCode = 1;

  if (pairId === 'del-jai' || pairId === 'hyd-vga') {
    baseTemp = 36;
    baseWind = 18;
    baseWindDir = 280;
  } else if (pairId === 'pnq-bom' || pairId === 'bom-nsk') {
    baseTemp = 29;
    baseWind = 16;
    baseWindDir = 260; // Arabian sea breeze
  } else if (pairId === 'maa-pny') {
    baseTemp = 32;
    baseWind = 22;
    baseWindDir = 90; // Coastal onshore
  } else if (pairId === 'del-ixc') {
    baseTemp = 28;
    baseWind = 12;
    baseWindDir = 310;
  }

  const originWeather: LocationWeather = {
    locationName: pair.origin,
    lat: pair.coordinates.origin.lat,
    lng: pair.coordinates.origin.lng,
    tempC: baseTemp,
    apparentTempC: baseTemp + 2,
    humidityPct: 62,
    windSpeedKph: baseWind,
    windDirectionDeg: baseWindDir,
    windGustsKph: baseWind + 6,
    weatherCode,
    conditionDescription: 'Partly Cloudy (Climatology)',
  };

  const destinationWeather: LocationWeather = {
    locationName: pair.destination,
    lat: pair.coordinates.destination.lat,
    lng: pair.coordinates.destination.lng,
    tempC: baseTemp + 1,
    apparentTempC: baseTemp + 3,
    humidityPct: 58,
    windSpeedKph: baseWind - 2,
    windDirectionDeg: baseWindDir,
    windGustsKph: baseWind + 4,
    weatherCode,
    conditionDescription: 'Partly Cloudy (Climatology)',
  };

  const midpointWeather: LocationWeather = {
    locationName: pair.coordinates.midpoint.name || 'Corridor Midpoint',
    lat: pair.coordinates.midpoint.lat,
    lng: pair.coordinates.midpoint.lng,
    tempC: baseTemp,
    apparentTempC: baseTemp + 2,
    humidityPct: 60,
    windSpeedKph: baseWind,
    windDirectionDeg: baseWindDir,
    windGustsKph: baseWind + 5,
    weatherCode,
    conditionDescription: 'Partly Cloudy (Climatology)',
  };

  const angleDiffRad = ((baseWindDir - bearing) * Math.PI) / 180;
  const effectiveHeadwindKph = Math.round(baseWind * Math.cos(angleDiffRad) * 10) / 10;
  const crosswindKph = Math.round(Math.abs(baseWind * Math.sin(angleDiffRad)) * 10) / 10;

  let windImpactVerdict: RouteWeatherData['windImpactVerdict'] = 'Neutral Wind';
  if (effectiveHeadwindKph >= 5) {
    windImpactVerdict = 'Headwind Resistance';
  } else if (effectiveHeadwindKph <= -5) {
    windImpactVerdict = 'Tailwind Assist';
  } else if (crosswindKph >= 10) {
    windImpactVerdict = 'Crosswind Drag';
  }

  return {
    originWeather,
    destinationWeather,
    midpointWeather,
    avgTempC: baseTemp,
    avgWindSpeedKph: baseWind,
    avgWindDirectionDeg: baseWindDir,
    routeBearingDeg: bearing,
    effectiveHeadwindKph,
    crosswindKph,
    windImpactVerdict,
    suggestedWeatherCondition: baseTemp > 34 ? 'hot_humid' : 'clear',
    isLive: false,
    statusMessage: 'Offline / Climatology estimate',
    timestamp: 'Cached profile',
  };
}

/**
 * Fetches real-time weather data along an Indian EV highway corridor via Open-Meteo.
 * Computes corridor average temperature, wind speed, wind direction, and relative headwind/crosswind.
 */
export async function fetchRouteWeather(cityPairId: string, forceRefresh = false): Promise<RouteWeatherData> {
  const pair = ROUTE_CITY_PAIRS.find(p => p.id === cityPairId) || ROUTE_CITY_PAIRS[0];
  const cacheKey = pair.id;

  if (!forceRefresh) {
    const cached = weatherCache.get(cacheKey);
    if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
      return cached.data;
    }
  }

  try {
    // Query corridor midpoint (primary representation of highway conditions)
    // and origin in parallel
    const [midpointWeather, originWeather] = await Promise.all([
      fetchPointWeather(pair.coordinates.midpoint.lat, pair.coordinates.midpoint.lng, pair.coordinates.midpoint.name || 'Corridor Midpoint'),
      fetchPointWeather(pair.coordinates.origin.lat, pair.coordinates.origin.lng, pair.origin),
    ]);

    // Destination weather can be derived or fetched quickly
    const destWeather = {
      ...midpointWeather,
      locationName: pair.destination,
      lat: pair.coordinates.destination.lat,
      lng: pair.coordinates.destination.lng,
    };

    const avgTempC = Math.round(((originWeather.tempC + midpointWeather.tempC) / 2) * 10) / 10;
    const avgWindSpeedKph = Math.round(((originWeather.windSpeedKph + midpointWeather.windSpeedKph) / 2) * 10) / 10;
    const avgWindDirectionDeg = Math.round(midpointWeather.windDirectionDeg);

    const bearing = pair.coordinates.approxBearingDeg;

    // Headwind / tailwind vector decomposition:
    // Wind direction is meteorological direction wind blows FROM.
    // Vehicle heads towards bearing.
    const angleDiffRad = ((avgWindDirectionDeg - bearing) * Math.PI) / 180;
    const effectiveHeadwindKph = Math.round(avgWindSpeedKph * Math.cos(angleDiffRad) * 10) / 10;
    const crosswindKph = Math.round(Math.abs(avgWindSpeedKph * Math.sin(angleDiffRad)) * 10) / 10;

    let windImpactVerdict: RouteWeatherData['windImpactVerdict'] = 'Neutral Wind';
    if (effectiveHeadwindKph >= 5) {
      windImpactVerdict = 'Headwind Resistance';
    } else if (effectiveHeadwindKph <= -5) {
      windImpactVerdict = 'Tailwind Assist';
    } else if (crosswindKph >= 10) {
      windImpactVerdict = 'Crosswind Drag';
    }

    // Map to application WeatherCondition
    let suggestedCondition: WeatherCondition = 'clear';
    if (midpointWeather.weatherCode >= 51 && midpointWeather.weatherCode <= 99) {
      suggestedCondition = 'monsoon';
    } else if (avgTempC >= 34) {
      suggestedCondition = 'hot_humid';
    } else if (avgTempC <= 16) {
      suggestedCondition = 'cool_winter';
    }

    const nowStr = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) + ' IST';

    const result: RouteWeatherData = {
      originWeather,
      destinationWeather: destWeather,
      midpointWeather,
      avgTempC,
      avgWindSpeedKph,
      avgWindDirectionDeg,
      routeBearingDeg: bearing,
      effectiveHeadwindKph,
      crosswindKph,
      windImpactVerdict,
      suggestedWeatherCondition: suggestedCondition,
      isLive: true,
      statusMessage: `Live from Open-Meteo (${midpointWeather.locationName})`,
      timestamp: nowStr,
    };

    weatherCache.set(cacheKey, { data: result, cachedAt: Date.now() });
    return result;
  } catch (error) {
    console.warn(`[WeatherService] Failed to fetch live weather for ${cityPairId}, using fallback:`, error);
    const fallback = getFallbackWeatherData(cityPairId);
    return fallback;
  }
}
