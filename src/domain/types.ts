export type Provenance = 'simulated' | 'external' | 'measured' | 'user-entered';

export type VehicleType = 'car' | 'two_wheeler';

export type DrivingMode = 'eco' | 'normal' | 'sport';

export type RoadCondition = 'smooth' | 'mixed' | 'rough';

export type TrafficLevel = 'free' | 'moderate' | 'heavy';

export type AcIntensity = 'off' | 'eco' | 'medium' | 'max';

export type WeatherCondition = 'clear' | 'hot_humid' | 'monsoon' | 'cool_winter';

export interface VehiclePreset {
  id: string;
  name: string;
  type: VehicleType;
  batteryCapacityKwh: number;
  usableFraction: number; // e.g. 0.92
  baselineWhPerKm: number;
  curbWeightKg: number;
  cdA: number; // Drag area (Cd * frontal area)
  crrBaseline: number; // Rolling resistance coefficient
  maxChargeKw: number;
  defaultRegenEfficiency: number; // 0.0 - 1.0
  notes: string;
  provenance: Provenance;
}

export interface Segment {
  id: string;
  name: string;
  distanceKm: number;
  startElevationM: number;
  endElevationM: number;
  avgSpeedKph: number;
  trafficLevel: TrafficLevel;
  roadCondition: RoadCondition;
  notes?: string;
}

export interface GeoCoordinate {
  lat: number;
  lng: number;
  name?: string;
}

export interface RouteCoordinates {
  origin: GeoCoordinate;
  destination: GeoCoordinate;
  midpoint: GeoCoordinate;
  approxBearingDeg: number; // 0° = North, 90° = East, 180° = South, 270° = West
}

export interface Route {
  id: string;
  name: string;
  pairId: string;
  origin: string;
  destination: string;
  distanceKm: number;
  estMinutes: number;
  elevationGainM: number;
  elevationDescentM: number;
  highwayType: 'expressway' | 'state_highway' | 'mixed' | 'ghat_hilly' | 'urban_arterial';
  segments: Segment[];
  tags: string[];
  description: string;
  coordinates?: RouteCoordinates;
  provenance: Provenance;
}

export type ConnectorType = 
  | 'CCS2' 
  | 'Type 2 AC' 
  | 'Bharat AC001' 
  | 'Bharat DC001' 
  | 'CHAdeMO' 
  | 'Ather Grid' 
  | 'Ola Hypercharger' 
  | '15A Socket';

export type OperatingStatus = 
  | 'Operational (reported)' 
  | 'Occupied (reported)' 
  | 'Faulty (reported)' 
  | 'Unknown';

export interface ConnectorInfo {
  type: ConnectorType;
  powerKw: number;
  count: number | 'unknown';
}

export interface Charger {
  id: string;
  name: string;
  operatorName: string;
  locationDescription: string;
  cityOrRoute: string;
  kmAlongRoute: number;
  offsetKm: number;
  lat: number;
  lng: number;
  connectors: ConnectorInfo[];
  operatingStatus: OperatingStatus;
  lastReportedAgoHours: number;
  lastReportedTimestamp: string;
  openingHours: string;
  accessibilityNotes: string;
  pricePerKwhInr: number;
  provenance: Provenance;
}

export interface ContributionBreakdown {
  baselineKwh: number;
  elevationGainKwh: number;
  elevationDescentKwh: number; // negative or 0
  trafficStopStartKwh: number;
  windAeroKwh: number; // Positive = headwind/crosswind drag, negative = tailwind assist
  ambientTempKwh: number;
  acLoadKwh: number;
  payloadKwh: number;
  roadRoughnessKwh: number;
  drivingStyleKwh: number;
  auxElectronicsKwh: number;
  netTotalKwh: number;
}

export interface LocationWeather {
  locationName: string;
  lat: number;
  lng: number;
  tempC: number;
  apparentTempC: number;
  humidityPct: number;
  windSpeedKph: number;
  windDirectionDeg: number;
  windGustsKph: number;
  weatherCode: number;
  conditionDescription: string;
}

export interface RouteWeatherData {
  originWeather: LocationWeather;
  destinationWeather: LocationWeather;
  midpointWeather: LocationWeather;
  avgTempC: number;
  avgWindSpeedKph: number;
  avgWindDirectionDeg: number;
  routeBearingDeg: number;
  effectiveHeadwindKph: number; // >0 is headwind, <0 is tailwind
  crosswindKph: number;
  windImpactVerdict: 'Headwind Resistance' | 'Tailwind Assist' | 'Neutral Wind' | 'Crosswind Drag';
  suggestedWeatherCondition: WeatherCondition;
  isLive: boolean;
  statusMessage: string;
  timestamp: string;
}

export interface SegmentPrediction {
  segmentId: string;
  name: string;
  distanceKm: number;
  elevationDeltaM: number;
  energyKwh: number;
  cumulativeEnergyKwh: number;
  projectedSocPct: number;
  breakdown: ContributionBreakdown;
}

export interface EnergyPrediction {
  meanKwh: number;
  stdKwh: number;
  p10Kwh: number;
  p50Kwh: number;
  p90Kwh: number;
  baselineTripKwh: number;
  breakdown: ContributionBreakdown;
  segmentPredictions: SegmentPrediction[];
  provenance: Provenance;
}

export type Verdict = 'SAFE TO GO' | 'GO WITH CAUTION' | 'CHARGING REQUIRED';

export interface ConfidenceEvaluation {
  arrivalProbability: number; // 0 - 100 (%)
  verdict: Verdict;
  verdictReason: string;
  usableEnergyKwh: number;
  nominalUsableKwh: number;
  remainingRangeBand: {
    minKm: number;
    likelyKm: number;
    maxKm: number;
  };
  arrivalSocBand: {
    p10Pct: number;
    p50Pct: number;
    p90Pct: number;
  };
  recommendedReservePct: number;
  recommendedReserveKwh: number;
  meetsConfidenceTarget: boolean;
  provenance: Provenance;
}

export interface ReliabilityFactor {
  name: string;
  impactScore: number; // e.g. -20 to +20
  status: 'positive' | 'warning' | 'negative' | 'neutral';
  explanation: string;
}

export interface ChargerReliabilityScore {
  score: number; // 0 - 100
  tier: 'High Trust' | 'Moderate Trust' | 'Low Trust' | 'Stale / Unknown';
  isStale: boolean;
  factors: ReliabilityFactor[];
  fallbackStationId?: string;
  provenance: Provenance;
}

export interface CalibrationStatus {
  isCalibrated: boolean;
  statusLabel: string;
  explanation: string;
  roadmapChecklist: Array<{
    id: string;
    title: string;
    description: string;
    completed: boolean;
  }>;
  provenance: Provenance;
}

export interface RouteStopPlan {
  station: Charger;
  arrivalSocPct: number;
  targetSocPct: number;
  chargeTimeMin: number;
  addedCostInr: number;
  planBDistanceKm: number;
  fallbackStation?: Charger;
}

export interface RouteEvaluation {
  route: Route;
  prediction: EnergyPrediction;
  confidence: ConfidenceEvaluation;
  meetsTarget: boolean;
  recommendedStops: RouteStopPlan[];
  whyNotRecommendedReason?: string;
  isRecommended: boolean;
}
