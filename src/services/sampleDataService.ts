import { Route, Charger, CalibrationStatus } from '../domain/types';
import { RouteProvider, ChargerProvider, TelemetryProvider } from './interfaces';
import { SAMPLE_ROUTES } from '../data/routes';
import { SAMPLE_CHARGERS } from '../data/chargers';
import { CALIBRATION_STATUS } from '../data/calibrationRoadmap';

export class SampleRouteService implements RouteProvider {
  async getRoutes(origin?: string, destination?: string): Promise<Route[]> {
    if (!origin || !destination) {
      return [...SAMPLE_ROUTES];
    }
    return SAMPLE_ROUTES.filter(
      r => r.origin.toLowerCase().includes(origin.toLowerCase()) &&
           r.destination.toLowerCase().includes(destination.toLowerCase())
    );
  }

  async getRouteById(id: string): Promise<Route | undefined> {
    return SAMPLE_ROUTES.find(r => r.id === id);
  }
}

export class SampleChargerService implements ChargerProvider {
  async getChargers(routeId?: string): Promise<Charger[]> {
    // In future or for specific corridors, filter by corridor match
    return [...SAMPLE_CHARGERS];
  }

  async getChargerById(id: string): Promise<Charger | undefined> {
    return SAMPLE_CHARGERS.find(c => c.id === id);
  }
}

export class SampleTelemetryService implements TelemetryProvider {
  async getCalibration(): Promise<CalibrationStatus> {
    return { ...CALIBRATION_STATUS };
  }
}

export const sampleRouteService = new SampleRouteService();
export const sampleChargerService = new SampleChargerService();
export const sampleTelemetryService = new SampleTelemetryService();
