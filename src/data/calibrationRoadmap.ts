import { CalibrationStatus } from '../domain/types';

export const CALIBRATION_STATUS: CalibrationStatus = {
  isCalibrated: false,
  statusLabel: 'Not calibrated (Parametric Physics Model v0)',
  explanation:
    'No real-vehicle trip telemetry has been used yet. Arrival probability is an illustrative estimate derived from a parametric uncertainty model with Newtonian physics, aerodynamic drag, rolling resistance, and assumed component variances.',
  roadmapChecklist: [
    {
      id: 'step-1',
      title: 'Real-World OBD-II & CAN Telemetry Ingestion',
      description: 'Stream instantaneous power (kW), SoC (%), pack temperature (°C), and battery voltage under diverse ambient conditions.',
      completed: false,
    },
    {
      id: 'step-2',
      title: 'Per-Vehicle Empirical Parameter Fitting',
      description: 'Fit true effective drag area (CdA), rolling resistance (Crr), drivetrain conversion efficiency, and HVAC power curves via non-linear regression.',
      completed: false,
    },
    {
      id: 'step-3',
      title: 'Held-Out Trip Cross-Validation',
      description: 'Benchmark predicted kWh versus actual consumed kWh on over 5,000 km of diverse Indian highway and urban routes.',
      completed: false,
    },
    {
      id: 'step-4',
      title: 'Statistical Calibration & Reliability Diagrams',
      description: 'Generate empirical reliability diagrams (e.g. trips predicted with 90% arrival probability must arrive with reserve at least 90% of the time).',
      completed: false,
    },
    {
      id: 'step-5',
      title: 'Live OCPI / Open Charger Status Integration',
      description: 'Connect live Open Charge Point Interface (OCPI) protocol feeds from Indian CPOs (Charge Point Operators) to replace simulated station status.',
      completed: false,
    },
  ],
  provenance: 'simulated',
};

export const DATASET_PROVENANCE_INFO = [
  {
    name: 'Vehicle Specifications',
    provenance: 'simulated / user-entered',
    source: 'Approximate OEM public brochures (Tata, MG, Ather, Ola); user-editable',
    freshness: 'Static baseline',
    replaceableWith: 'Direct CAN bus / OBD-II or OEM Cloud API (Tata ZConnect, Ather Connect)',
  },
  {
    name: 'Route Geography & Elevation',
    provenance: 'simulated',
    source: 'Representative Indian highway digital terrain models (SRTM elevation approximation)',
    freshness: 'Static topographical baseline',
    replaceableWith: 'Mapbox / Google Maps Elevation & Direction API',
  },
  {
    name: 'Charging Stations & Occupancy',
    provenance: 'simulated',
    source: 'Simulated corridor stations modeled on typical Indian highway charging plazas',
    freshness: 'Simulated timestamped check-ins',
    replaceableWith: 'Real-time OCPI 2.2 / Open Charge Map Indian CPO aggregation feeds',
  },
  {
    name: 'Traffic & Stop-Start Congestion',
    provenance: 'simulated',
    source: 'Corridor speed profile heuristics based on typical Indian urban and tollway congestion',
    freshness: 'Scenario-based presets',
    replaceableWith: 'Real-time live traffic matrix feed (TomTom / Google Traffic)',
  },
  {
    name: 'Weather & Ambient Temperature',
    provenance: 'simulated / user-entered',
    source: 'User-specified slider or climatic regional average',
    freshness: 'Interactive slider override',
    replaceableWith: 'Open-Meteo / IMD (India Meteorological Department) hourly weather API',
  },
];
