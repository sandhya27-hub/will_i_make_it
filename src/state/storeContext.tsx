import React, { createContext, useContext, useReducer, useEffect, useMemo, useCallback, ReactNode } from 'react';
import {
  VehicleType,
  VehiclePreset,
  DrivingMode,
  RoadCondition,
  TrafficLevel,
  AcIntensity,
  WeatherCondition,
  Route,
  Charger,
  EnergyPrediction,
  ConfidenceEvaluation,
  RouteEvaluation,
  RouteStopPlan,
  RouteWeatherData,
} from '../domain/types';
import { VEHICLE_PRESETS } from '../data/vehicles';
import { SAMPLE_ROUTES, ROUTE_CITY_PAIRS, RouteCityPair } from '../data/routes';
import { SAMPLE_CHARGERS } from '../data/chargers';
import { predictEnergy, EnergyModelInputs } from '../domain/energyModel';
import { evaluateConfidence } from '../domain/confidence';
import { calculateReliabilityScore, estimateChargeSession } from '../domain/chargerReliability';
import { fetchRouteWeather } from '../services/weatherService';

export type NavTab = 'home' | 'routes' | 'chargers' | 'about';

export interface SavedTrip {
  id: string;
  routeName: string;
  cityPairId: string;
  routeId: string;
  vehiclePresetId: string;
  vehicleName: string;
  startingSocPct: number;
  arrivalSocPct: number;
  verdict: ConfidenceEvaluation['verdict'];
  savedAt: string;
}

export interface VehicleState {
  type: VehicleType;
  presetId: string;
  name: string;
  batteryCapacityKwh: number;
  usableFraction: number;
  baselineWhPerKm: number;
  curbWeightKg: number;
  cdA: number;
  crrBaseline: number;
  maxChargeKw: number;
  defaultRegenEfficiency: number;
  stateOfHealthPct: number;
  currentSocPct: number;
}

export interface TripConditionsState {
  acIntensity: AcIntensity;
  occupants: number;
  luggageKg: number;
  ambientTempC: number;
  weatherCondition: WeatherCondition;
  windSpeedKph: number;
  windDirectionDeg: number;
  effectiveHeadwindKph: number;
  crosswindKph: number;
  autoSyncWeather: boolean;
  drivingMode: DrivingMode;
  roadCondition: RoadCondition;
  trafficLevel: TrafficLevel;
}

export interface SimulatorOverrides {
  enabled: boolean;
  acIntensity?: AcIntensity;
  occupants?: number;
  luggageKg?: number;
  ambientTempC?: number;
  windSpeedKph?: number;
  effectiveHeadwindKph?: number;
  drivingMode?: DrivingMode;
  roadCondition?: RoadCondition;
  trafficLevel?: TrafficLevel;
  currentSocPct?: number;
  elevationMode?: 'flat' | 'baseline' | 'steep_hills';
}

export interface SavedScenario {
  id: string;
  name: string;
  timestamp: string;
  overrides: SimulatorOverrides;
  prediction: EnergyPrediction;
  confidence: ConfidenceEvaluation;
}

export interface AppState {
  navTab: NavTab;
  showFirstRunGuide: boolean;
  hasCheckedTrip: boolean;
  savedTrips: SavedTrip[];
  vehicle: VehicleState;
  selectedCityPairId: string;
  selectedRouteId: string;
  confidenceTarget: 80 | 90 | 95;
  customReservePct?: number;
  conditions: TripConditionsState;
  routeWeather: RouteWeatherData | null;
  isWeatherLoading: boolean;
  weatherError: string | null;
  addedChargingStops: Array<{ stationId: string; targetSocPct: number }>;
  simulatorOverrides: SimulatorOverrides;
  savedScenarios: SavedScenario[];
}

export type Action =
  | { type: 'SET_NAV_TAB'; payload: NavTab }
  | { type: 'DISMISS_FIRST_RUN_GUIDE' }
  | { type: 'CHECK_TRIP' }
  | { type: 'SAVE_CURRENT_TRIP'; payload: SavedTrip }
  | { type: 'DELETE_SAVED_TRIP'; payload: string }
  | { type: 'LOAD_SAVED_TRIP'; payload: SavedTrip }
  | { type: 'SET_VEHICLE_TYPE'; payload: VehicleType }
  | { type: 'LOAD_VEHICLE_PRESET'; payload: string }
  | { type: 'UPDATE_VEHICLE_FIELD'; payload: Partial<VehicleState> }
  | { type: 'SET_CITY_PAIR'; payload: string }
  | { type: 'SELECT_ROUTE'; payload: string }
  | { type: 'SET_CONFIDENCE_TARGET'; payload: 80 | 90 | 95 }
  | { type: 'UPDATE_CONDITIONS'; payload: Partial<TripConditionsState> }
  | { type: 'SET_ROUTE_WEATHER'; payload: { weather: RouteWeatherData; applyToConditions?: boolean } }
  | { type: 'SET_WEATHER_LOADING'; payload: boolean }
  | { type: 'TOGGLE_AUTO_SYNC_WEATHER'; payload: boolean }
  | { type: 'APPLY_LIVE_WEATHER' }
  | { type: 'ADD_CHARGING_STOP'; payload: { stationId: string; targetSocPct: number } }
  | { type: 'REMOVE_CHARGING_STOP'; payload: string }
  | { type: 'SET_SIMULATOR_OVERRIDES'; payload: Partial<SimulatorOverrides> }
  | { type: 'RESET_SIMULATOR_OVERRIDES' }
  | { type: 'SAVE_SCENARIO'; payload: { name: string; prediction: EnergyPrediction; confidence: ConfidenceEvaluation } }
  | { type: 'DELETE_SCENARIO'; payload: string }
  | { type: 'LOAD_DEMO_SCENARIO'; payload: 'default' | 'scooter_safe' | 'mountain_risk' | 'delhi_highway' }
  | { type: 'RESET_ALL' };

// Initial default: Nexon EV at 62% SoC, Bengaluru -> Mysuru, hot afternoon, 3 occupants, medium AC -> "GO WITH CAUTION"
const defaultPreset = VEHICLE_PRESETS.find(p => p.id === 'car-nexon-ev') || VEHICLE_PRESETS[0];

const initialVehicleState: VehicleState = {
  type: defaultPreset.type,
  presetId: defaultPreset.id,
  name: defaultPreset.name,
  batteryCapacityKwh: defaultPreset.batteryCapacityKwh,
  usableFraction: defaultPreset.usableFraction,
  baselineWhPerKm: defaultPreset.baselineWhPerKm,
  curbWeightKg: defaultPreset.curbWeightKg,
  cdA: defaultPreset.cdA,
  crrBaseline: defaultPreset.crrBaseline,
  maxChargeKw: defaultPreset.maxChargeKw,
  defaultRegenEfficiency: defaultPreset.defaultRegenEfficiency,
  stateOfHealthPct: 95,
  currentSocPct: 62, // 62% creates a nuanced "GO WITH CAUTION" state for Bengaluru-Mysuru
};

const initialConditions: TripConditionsState = {
  acIntensity: 'medium',
  occupants: 3,
  luggageKg: 35,
  ambientTempC: 32,
  weatherCondition: 'hot_humid',
  windSpeedKph: 14,
  windDirectionDeg: 80,
  effectiveHeadwindKph: 12,
  crosswindKph: 7,
  autoSyncWeather: true,
  drivingMode: 'normal',
  roadCondition: 'smooth',
  trafficLevel: 'moderate',
};

const SAVED_TRIPS_KEY = 'will_i_make_it_saved_trips_v1';

function loadSavedTripsFromStorage(): SavedTrip[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_TRIPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistSavedTrips(trips: SavedTrip[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAVED_TRIPS_KEY, JSON.stringify(trips));
  } catch {
    // ignore storage errors
  }
}

function hasAutostartParam(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  } catch {
    return false;
  }
}

const initialState: AppState = {
  navTab: 'home',
  showFirstRunGuide: false,
  hasCheckedTrip: hasAutostartParam(),
  savedTrips: loadSavedTripsFromStorage(),
  vehicle: initialVehicleState,
  selectedCityPairId: 'blr-mys',
  selectedRouteId: 'route-blr-mys-expressway',
  confidenceTarget: 90,
  conditions: initialConditions,
  routeWeather: null,
  isWeatherLoading: false,
  weatherError: null,
  addedChargingStops: [],
  simulatorOverrides: { enabled: false },
  savedScenarios: [],
};

function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_NAV_TAB': {
      if (typeof window !== 'undefined') {
        window.location.hash = action.payload;
        window.scrollTo(0, 0);
      }
      return { ...state, navTab: action.payload };
    }
    case 'DISMISS_FIRST_RUN_GUIDE':
      return { ...state, showFirstRunGuide: false };
    case 'CHECK_TRIP':
      return { ...state, hasCheckedTrip: true };
    case 'SAVE_CURRENT_TRIP': {
      const next = [action.payload, ...state.savedTrips.filter(t => t.id !== action.payload.id)].slice(0, 8);
      persistSavedTrips(next);
      return { ...state, savedTrips: next };
    }
    case 'DELETE_SAVED_TRIP': {
      const next = state.savedTrips.filter(t => t.id !== action.payload);
      persistSavedTrips(next);
      return { ...state, savedTrips: next };
    }
    case 'LOAD_SAVED_TRIP': {
      const t = action.payload;
      const preset = VEHICLE_PRESETS.find(p => p.id === t.vehiclePresetId);
      const nextVehicle = preset
        ? {
            ...state.vehicle,
            type: preset.type,
            presetId: preset.id,
            name: preset.name,
            batteryCapacityKwh: preset.batteryCapacityKwh,
            usableFraction: preset.usableFraction,
            baselineWhPerKm: preset.baselineWhPerKm,
            curbWeightKg: preset.curbWeightKg,
            cdA: preset.cdA,
            crrBaseline: preset.crrBaseline,
            maxChargeKw: preset.maxChargeKw,
            defaultRegenEfficiency: preset.defaultRegenEfficiency,
            currentSocPct: t.startingSocPct,
          }
        : { ...state.vehicle, currentSocPct: t.startingSocPct };
      return {
        ...state,
        navTab: 'home',
        hasCheckedTrip: true,
        selectedCityPairId: t.cityPairId,
        selectedRouteId: t.routeId,
        vehicle: nextVehicle,
      };
    }
    case 'SET_VEHICLE_TYPE': {
      const presets = VEHICLE_PRESETS.filter(p => p.type === action.payload);
      const chosen = presets[0];
      return {
        ...state,
        vehicle: {
          type: action.payload,
          presetId: chosen.id,
          name: chosen.name,
          batteryCapacityKwh: chosen.batteryCapacityKwh,
          usableFraction: chosen.usableFraction,
          baselineWhPerKm: chosen.baselineWhPerKm,
          curbWeightKg: chosen.curbWeightKg,
          cdA: chosen.cdA,
          crrBaseline: chosen.crrBaseline,
          maxChargeKw: chosen.maxChargeKw,
          defaultRegenEfficiency: chosen.defaultRegenEfficiency,
          stateOfHealthPct: 95,
          currentSocPct: action.payload === 'two_wheeler' ? 85 : 62,
        },
        conditions: {
          ...state.conditions,
          occupants: action.payload === 'two_wheeler' ? 1 : 2,
          acIntensity: action.payload === 'two_wheeler' ? 'off' : 'medium',
        },
        // Auto pick urban commute pair if switching to 2-wheeler
        selectedCityPairId: action.payload === 'two_wheeler' ? 'blr-commute' : state.selectedCityPairId,
        selectedRouteId: action.payload === 'two_wheeler' ? 'route-blr-commute-orr' : state.selectedRouteId,
      };
    }
    case 'LOAD_VEHICLE_PRESET': {
      const preset = VEHICLE_PRESETS.find(p => p.id === action.payload);
      if (!preset) return state;
      return {
        ...state,
        vehicle: {
          ...state.vehicle,
          type: preset.type,
          presetId: preset.id,
          name: preset.name,
          batteryCapacityKwh: preset.batteryCapacityKwh,
          usableFraction: preset.usableFraction,
          baselineWhPerKm: preset.baselineWhPerKm,
          curbWeightKg: preset.curbWeightKg,
          cdA: preset.cdA,
          crrBaseline: preset.crrBaseline,
          maxChargeKw: preset.maxChargeKw,
          defaultRegenEfficiency: preset.defaultRegenEfficiency,
        },
        conditions: {
          ...state.conditions,
          acIntensity: preset.type === 'two_wheeler' ? 'off' : state.conditions.acIntensity,
        },
      };
    }
    case 'UPDATE_VEHICLE_FIELD':
      return {
        ...state,
        vehicle: { ...state.vehicle, ...action.payload },
      };
    case 'SET_CITY_PAIR': {
      const pairRoutes = SAMPLE_ROUTES.filter(r => r.pairId === action.payload);
      const firstRouteId = pairRoutes.length > 0 ? pairRoutes[0].id : state.selectedRouteId;
      return {
        ...state,
        selectedCityPairId: action.payload,
        selectedRouteId: firstRouteId,
        addedChargingStops: [],
      };
    }
    case 'SELECT_ROUTE':
      return {
        ...state,
        selectedRouteId: action.payload,
      };
    case 'SET_CONFIDENCE_TARGET':
      return {
        ...state,
        confidenceTarget: action.payload,
      };
    case 'UPDATE_CONDITIONS':
      return {
        ...state,
        conditions: { ...state.conditions, ...action.payload },
      };
    case 'SET_ROUTE_WEATHER': {
      const weather = action.payload.weather;
      const shouldApply = action.payload.applyToConditions ?? state.conditions.autoSyncWeather;
      return {
        ...state,
        routeWeather: weather,
        isWeatherLoading: false,
        weatherError: null,
        conditions: shouldApply
          ? {
              ...state.conditions,
              ambientTempC: weather.avgTempC,
              windSpeedKph: weather.avgWindSpeedKph,
              windDirectionDeg: weather.avgWindDirectionDeg,
              effectiveHeadwindKph: weather.effectiveHeadwindKph,
              crosswindKph: weather.crosswindKph,
              weatherCondition: weather.suggestedWeatherCondition,
            }
          : state.conditions,
      };
    }
    case 'SET_WEATHER_LOADING':
      return { ...state, isWeatherLoading: action.payload };
    case 'TOGGLE_AUTO_SYNC_WEATHER': {
      const enable = action.payload;
      if (enable && state.routeWeather) {
        return {
          ...state,
          conditions: {
            ...state.conditions,
            autoSyncWeather: true,
            ambientTempC: state.routeWeather.avgTempC,
            windSpeedKph: state.routeWeather.avgWindSpeedKph,
            windDirectionDeg: state.routeWeather.avgWindDirectionDeg,
            effectiveHeadwindKph: state.routeWeather.effectiveHeadwindKph,
            crosswindKph: state.routeWeather.crosswindKph,
            weatherCondition: state.routeWeather.suggestedWeatherCondition,
          },
        };
      }
      return {
        ...state,
        conditions: { ...state.conditions, autoSyncWeather: enable },
      };
    }
    case 'APPLY_LIVE_WEATHER': {
      if (!state.routeWeather) return state;
      return {
        ...state,
        conditions: {
          ...state.conditions,
          ambientTempC: state.routeWeather.avgTempC,
          windSpeedKph: state.routeWeather.avgWindSpeedKph,
          windDirectionDeg: state.routeWeather.avgWindDirectionDeg,
          effectiveHeadwindKph: state.routeWeather.effectiveHeadwindKph,
          crosswindKph: state.routeWeather.crosswindKph,
          weatherCondition: state.routeWeather.suggestedWeatherCondition,
        },
      };
    }
    case 'ADD_CHARGING_STOP': {
      const exists = state.addedChargingStops.some(s => s.stationId === action.payload.stationId);
      if (exists) return state;
      return {
        ...state,
        addedChargingStops: [...state.addedChargingStops, action.payload],
      };
    }
    case 'REMOVE_CHARGING_STOP':
      return {
        ...state,
        addedChargingStops: state.addedChargingStops.filter(s => s.stationId !== action.payload),
      };
    case 'SET_SIMULATOR_OVERRIDES':
      return {
        ...state,
        simulatorOverrides: {
          ...state.simulatorOverrides,
          enabled: true,
          ...action.payload,
        },
      };
    case 'RESET_SIMULATOR_OVERRIDES':
      return {
        ...state,
        simulatorOverrides: { enabled: false },
      };
    case 'SAVE_SCENARIO': {
      const newScenario: SavedScenario = {
        id: `scen-${Date.now()}`,
        name: action.payload.name || `Scenario ${state.savedScenarios.length + 1}`,
        timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) + ' IST',
        overrides: { ...state.simulatorOverrides },
        prediction: action.payload.prediction,
        confidence: action.payload.confidence,
      };
      return {
        ...state,
        savedScenarios: [newScenario, ...state.savedScenarios].slice(0, 4),
      };
    }
    case 'DELETE_SCENARIO':
      return {
        ...state,
        savedScenarios: state.savedScenarios.filter(s => s.id !== action.payload),
      };
    case 'LOAD_DEMO_SCENARIO': {
      if (action.payload === 'scooter_safe') {
        const p = VEHICLE_PRESETS.find(x => x.id === 'scooter-ather-450x')!;
        return {
          ...state,
          vehicle: {
            ...state.vehicle,
            type: 'two_wheeler',
            presetId: p.id,
            name: p.name,
            batteryCapacityKwh: p.batteryCapacityKwh,
            usableFraction: p.usableFraction,
            baselineWhPerKm: p.baselineWhPerKm,
            curbWeightKg: p.curbWeightKg,
            cdA: p.cdA,
            crrBaseline: p.crrBaseline,
            maxChargeKw: p.maxChargeKw,
            defaultRegenEfficiency: p.defaultRegenEfficiency,
            currentSocPct: 85,
          },
          selectedCityPairId: 'blr-commute',
          selectedRouteId: 'route-blr-commute-orr',
          conditions: {
            ...initialConditions,
            acIntensity: 'off',
            occupants: 1,
            luggageKg: 5,
            ambientTempC: 28,
            weatherCondition: 'clear',
            drivingMode: 'eco',
          },
          addedChargingStops: [],
          simulatorOverrides: { enabled: false },
        };
      }
      if (action.payload === 'mountain_risk') {
        const p = VEHICLE_PRESETS.find(x => x.id === 'car-windsor-ev')!;
        return {
          ...state,
          vehicle: {
            ...state.vehicle,
            type: 'car',
            presetId: p.id,
            name: p.name,
            batteryCapacityKwh: p.batteryCapacityKwh,
            usableFraction: p.usableFraction,
            baselineWhPerKm: p.baselineWhPerKm,
            curbWeightKg: p.curbWeightKg,
            cdA: p.cdA,
            crrBaseline: p.crrBaseline,
            maxChargeKw: p.maxChargeKw,
            defaultRegenEfficiency: p.defaultRegenEfficiency,
            currentSocPct: 48,
          },
          selectedCityPairId: 'bom-nsk',
          selectedRouteId: 'route-bom-nsk-nh160',
          conditions: {
            ...initialConditions,
            acIntensity: 'max',
            occupants: 4,
            luggageKg: 60,
            ambientTempC: 36,
            weatherCondition: 'hot_humid',
            drivingMode: 'sport',
          },
          addedChargingStops: [],
          simulatorOverrides: { enabled: false },
        };
      }
      if (action.payload === 'delhi_highway') {
        const p = VEHICLE_PRESETS.find(x => x.id === 'car-punch-ev')!;
        return {
          ...state,
          vehicle: {
            ...state.vehicle,
            type: 'car',
            presetId: p.id,
            name: p.name,
            batteryCapacityKwh: p.batteryCapacityKwh,
            usableFraction: p.usableFraction,
            baselineWhPerKm: p.baselineWhPerKm,
            curbWeightKg: p.curbWeightKg,
            cdA: p.cdA,
            crrBaseline: p.crrBaseline,
            maxChargeKw: p.maxChargeKw,
            defaultRegenEfficiency: p.defaultRegenEfficiency,
            currentSocPct: 75,
          },
          selectedCityPairId: 'del-jai',
          selectedRouteId: 'route-del-jai-expressway',
          conditions: {
            ...initialConditions,
            acIntensity: 'medium',
            occupants: 2,
            luggageKg: 20,
            ambientTempC: 38,
            weatherCondition: 'clear',
            drivingMode: 'normal',
          },
          addedChargingStops: [],
          simulatorOverrides: { enabled: false },
        };
      }
      // default
      return {
        ...initialState,
        showFirstRunGuide: false,
      };
    }
    case 'RESET_ALL':
      return {
        ...initialState,
        savedTrips: state.savedTrips,
        hasCheckedTrip: false,
        showFirstRunGuide: false,
      };
    default:
      return state;
  }
}

interface StoreContextValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  activeRoute: Route;
  activePrediction: EnergyPrediction;
  activeConfidence: ConfidenceEvaluation;
  alternateRouteEvaluations: RouteEvaluation[];
  routeChargers: Charger[];
  allCityPairs: RouteCityPair[];
  refreshWeather: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export const StoreProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Sync hash routing on load
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash.replace('#', '') as NavTab;
      if (['home', 'routes', 'chargers', 'about'].includes(hash)) {
        dispatch({ type: 'SET_NAV_TAB', payload: hash });
      }
      const onHashChange = () => {
        const h = window.location.hash.replace('#', '') as NavTab;
        if (['home', 'routes', 'chargers', 'about'].includes(h)) {
          dispatch({ type: 'SET_NAV_TAB', payload: h });
        }
      };
      window.addEventListener('hashchange', onHashChange);
      return () => window.removeEventListener('hashchange', onHashChange);
    }
  }, []);

  // Fetch real-time weather data for the selected corridor
  const refreshWeather = useCallback(async () => {
    dispatch({ type: 'SET_WEATHER_LOADING', payload: true });
    try {
      const weather = await fetchRouteWeather(state.selectedCityPairId, true);
      dispatch({ type: 'SET_ROUTE_WEATHER', payload: { weather } });
    } catch (err: any) {
      console.warn('Weather fetch error:', err);
      dispatch({ type: 'SET_WEATHER_LOADING', payload: false });
    }
  }, [state.selectedCityPairId]);

  // Initial and on-corridor-change real-time weather fetch
  useEffect(() => {
    let isMounted = true;
    dispatch({ type: 'SET_WEATHER_LOADING', payload: true });
    fetchRouteWeather(state.selectedCityPairId)
      .then(weather => {
        if (isMounted) {
          dispatch({ type: 'SET_ROUTE_WEATHER', payload: { weather } });
        }
      })
      .catch(err => {
        console.warn('Initial weather fetch error:', err);
        if (isMounted) {
          dispatch({ type: 'SET_WEATHER_LOADING', payload: false });
        }
      });
    return () => {
      isMounted = false;
    };
  }, [state.selectedCityPairId]);

  // Active selected Route
  const activeRoute = useMemo(() => {
    const found = SAMPLE_ROUTES.find(r => r.id === state.selectedRouteId);
    if (found) return found;
    const pairRoutes = SAMPLE_ROUTES.filter(r => r.pairId === state.selectedCityPairId);
    return pairRoutes[0] || SAMPLE_ROUTES[0];
  }, [state.selectedRouteId, state.selectedCityPairId]);

  // Compute energy prediction for the active trip
  const activePrediction = useMemo(() => {
    const isSimOverridden = state.simulatorOverrides.enabled;
    const sim = state.simulatorOverrides;

    // Apply simulator elevation mode if active
    let segmentsToUse = activeRoute.segments;
    if (isSimOverridden && sim.elevationMode === 'flat') {
      segmentsToUse = activeRoute.segments.map(s => ({
        ...s,
        startElevationM: 500,
        endElevationM: 500,
      }));
    } else if (isSimOverridden && sim.elevationMode === 'steep_hills') {
      segmentsToUse = activeRoute.segments.map((s, idx) => ({
        ...s,
        startElevationM: 300 + (idx % 2 === 0 ? 0 : 400),
        endElevationM: 300 + (idx % 2 === 0 ? 400 : 0),
      }));
    }

    const modelInputs: EnergyModelInputs = {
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
      currentSocPct: isSimOverridden && sim.currentSocPct !== undefined ? sim.currentSocPct : state.vehicle.currentSocPct,
      acIntensity: isSimOverridden && sim.acIntensity !== undefined ? sim.acIntensity : state.conditions.acIntensity,
      occupants: isSimOverridden && sim.occupants !== undefined ? sim.occupants : state.conditions.occupants,
      luggageKg: isSimOverridden && sim.luggageKg !== undefined ? sim.luggageKg : state.conditions.luggageKg,
      ambientTempC: isSimOverridden && sim.ambientTempC !== undefined ? sim.ambientTempC : state.conditions.ambientTempC,
      weatherCondition: state.conditions.weatherCondition,
      windSpeedKph: isSimOverridden && sim.windSpeedKph !== undefined ? sim.windSpeedKph : state.conditions.windSpeedKph,
      effectiveHeadwindKph: isSimOverridden && sim.effectiveHeadwindKph !== undefined ? sim.effectiveHeadwindKph : state.conditions.effectiveHeadwindKph,
      crosswindKph: state.conditions.crosswindKph,
      windDirectionDeg: state.conditions.windDirectionDeg,
      routeBearingDeg: activeRoute.coordinates?.approxBearingDeg,
      drivingMode: isSimOverridden && sim.drivingMode !== undefined ? sim.drivingMode : state.conditions.drivingMode,
      roadCondition: isSimOverridden && sim.roadCondition !== undefined ? sim.roadCondition : state.conditions.roadCondition,
      trafficLevel: isSimOverridden && sim.trafficLevel !== undefined ? sim.trafficLevel : state.conditions.trafficLevel,
      segments: segmentsToUse,
    };

    return predictEnergy(modelInputs);
  }, [state.vehicle, state.conditions, state.simulatorOverrides, activeRoute]);

  // Compute confidence evaluation
  const activeConfidence = useMemo(() => {
    const isSimOverridden = state.simulatorOverrides.enabled;
    const sim = state.simulatorOverrides;
    const soc = isSimOverridden && sim.currentSocPct !== undefined ? sim.currentSocPct : state.vehicle.currentSocPct;

    return evaluateConfidence({
      batteryCapacityKwh: state.vehicle.batteryCapacityKwh,
      usableFraction: state.vehicle.usableFraction,
      stateOfHealthPct: state.vehicle.stateOfHealthPct,
      currentSocPct: soc,
      confidenceTarget: state.confidenceTarget,
      prediction: activePrediction,
      customReservePct: state.customReservePct,
    });
  }, [state.vehicle, state.confidenceTarget, activePrediction, state.customReservePct, state.simulatorOverrides]);

  // Chargers along active corridor
  const routeChargers = useMemo(() => {
    const pairMatchers: Record<string, (cityLower: string) => boolean> = {
      'blr-mys': c => c.includes('mysuru'),
      'blr-maa': c => c.includes('bengaluru') && c.includes('chennai'),
      'pnq-bom': c => c.includes('pune') && c.includes('mumbai'),
      'bom-nsk': c => c.includes('mumbai') && c.includes('nashik'),
      'del-jai': c => c.includes('delhi') && c.includes('jaipur'),
      'del-ixc': c => c.includes('delhi') && c.includes('chandigarh'),
      'hyd-vga': c => c.includes('hyderabad') && c.includes('vijayawada'),
      'maa-pny': c => c.includes('chennai') && c.includes('pondicherry'),
      'blr-coorg': c => c.includes('coorg'),
      'blr-commute': c => c.includes('urban'),
    };

    const matcher = pairMatchers[state.selectedCityPairId];
    if (matcher) {
      return SAMPLE_CHARGERS.filter(c => matcher(c.cityOrRoute.toLowerCase()));
    }

    const originLower = activeRoute.origin.toLowerCase();
    const destLower = activeRoute.destination.toLowerCase();
    return SAMPLE_CHARGERS.filter(c => {
      const cityLower = c.cityOrRoute.toLowerCase();
      return cityLower.includes(originLower) && cityLower.includes(destLower);
    });
  }, [activeRoute, state.selectedCityPairId]);

  // Evaluate all alternative routes for the selected city pair
  const alternateRouteEvaluations = useMemo<RouteEvaluation[]>(() => {
    const pairRoutes = SAMPLE_ROUTES.filter(r => r.pairId === state.selectedCityPairId);

    const evaluated = pairRoutes.map(route => {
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
        windSpeedKph: state.conditions.windSpeedKph,
        effectiveHeadwindKph: state.conditions.effectiveHeadwindKph,
        crosswindKph: state.conditions.crosswindKph,
        windDirectionDeg: state.conditions.windDirectionDeg,
        routeBearingDeg: route.coordinates?.approxBearingDeg,
        drivingMode: state.conditions.drivingMode,
        roadCondition: state.conditions.roadCondition,
        trafficLevel: state.conditions.trafficLevel,
        segments: route.segments,
      });

      const conf = evaluateConfidence({
        batteryCapacityKwh: state.vehicle.batteryCapacityKwh,
        usableFraction: state.vehicle.usableFraction,
        stateOfHealthPct: state.vehicle.stateOfHealthPct,
        currentSocPct: state.vehicle.currentSocPct,
        confidenceTarget: state.confidenceTarget,
        prediction: pred,
      });

      // Charging stops recommendation if confidence target is not met
      const recommendedStops: RouteStopPlan[] = [];
      let whyNotRecommendedReason: string | undefined;

      if (!conf.meetsConfidenceTarget) {
        // Find best charger on this corridor
        const corridorPool = routeChargers.length > 0 ? routeChargers : SAMPLE_CHARGERS;
        const candidateChargers = corridorPool.filter(c =>
          c.operatingStatus === 'Operational (reported)' &&
          c.connectors.some(con => con.type === (state.vehicle.type === 'car' ? 'CCS2' : 'Ather Grid') || con.type === 'Type 2 AC')
        );

        // Pick one roughly halfway
        const halfwayKm = route.distanceKm * 0.55;
        const sortedByMidpoint = [...candidateChargers].sort(
          (a, b) => Math.abs(a.kmAlongRoute - halfwayKm) - Math.abs(b.kmAlongRoute - halfwayKm)
        );
        const bestCandidate = sortedByMidpoint[0] || corridorPool[0];

        if (bestCandidate) {
          const fallback = sortedByMidpoint[1] || bestCandidate;
          const plan = estimateChargeSession(
            state.vehicle.batteryCapacityKwh,
            state.vehicle.usableFraction,
            state.vehicle.maxChargeKw,
            60,
            20,
            80,
            bestCandidate.pricePerKwhInr
          );

          recommendedStops.push({
            station: bestCandidate,
            arrivalSocPct: 22,
            targetSocPct: 80,
            chargeTimeMin: plan.chargeTimeMinutes,
            addedCostInr: plan.costInr,
            planBDistanceKm: 28,
            fallbackStation: fallback,
          });
        }
        whyNotRecommendedReason = `Arrival probability ${conf.arrivalProbability.toFixed(0)}% < ${state.confidenceTarget}% confidence target`;
      }

      return {
        route,
        prediction: pred,
        confidence: conf,
        meetsTarget: conf.meetsConfidenceTarget,
        recommendedStops,
        whyNotRecommendedReason,
        isRecommended: false,
      };
    });

    // Route ranking logic:
    // 1. Fastest route that meets target without charging
    // 2. If none, fastest route with charging
    const candidatesMeetingTarget = evaluated.filter(e => e.meetsTarget);
    if (candidatesMeetingTarget.length > 0) {
      candidatesMeetingTarget.sort((a, b) => a.route.estMinutes - b.route.estMinutes);
      candidatesMeetingTarget[0].isRecommended = true;
    } else if (evaluated.length > 0) {
      // Pick fastest total duration (driving + charging)
      evaluated.sort((a, b) => {
        const totalA = a.route.estMinutes + (a.recommendedStops[0]?.chargeTimeMin || 60);
        const totalB = b.route.estMinutes + (b.recommendedStops[0]?.chargeTimeMin || 60);
        return totalA - totalB;
      });
      evaluated[0].isRecommended = true;
    }

    return evaluated;
  }, [state.selectedCityPairId, state.vehicle, state.conditions, state.confidenceTarget, routeChargers]);

  return (
    <StoreContext.Provider
      value={{
        state,
        dispatch,
        activeRoute,
        activePrediction,
        activeConfidence,
        alternateRouteEvaluations,
        routeChargers,
        allCityPairs: ROUTE_CITY_PAIRS,
        refreshWeather,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
}
