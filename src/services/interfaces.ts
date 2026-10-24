import { Route, Charger, ChargerReliabilityScore, CalibrationStatus } from '../domain/types';

// EXTENSION POINT: Replace SampleRouteProvider with Mapbox or Google Maps Directions API
export interface RouteProvider {
  getRoutes(origin?: string, destination?: string): Promise<Route[]>;
  getRouteById(id: string): Promise<Route | undefined>;
}

// EXTENSION POINT: Replace SampleChargerProvider with live OCPI 2.2 / Open Charge Map API
export interface ChargerProvider {
  getChargers(routeId?: string): Promise<Charger[]>;
  getChargerById(id: string): Promise<Charger | undefined>;
}

// EXTENSION POINT: Replace SampleTelemetryProvider with real OBD-II / CAN bus telemetry
export interface TelemetryProvider {
  getCalibration(): Promise<CalibrationStatus>;
}
