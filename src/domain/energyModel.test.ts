import test from 'node:test';
import assert from 'node:assert/strict';
import { predictEnergy, DEFAULT_ASSUMPTIONS } from './energyModel';
import { evaluateConfidence, normalCdf } from './confidence';
import { calculateReliabilityScore, estimateChargeSession } from './chargerReliability';
import { Segment, Charger } from './types';

const mockSegments: Segment[] = [
  {
    id: 'seg-1',
    name: 'Bengaluru Outer Ring to NICE Road',
    distanceKm: 25,
    startElevationM: 920,
    endElevationM: 880,
    avgSpeedKph: 55,
    trafficLevel: 'moderate',
    roadCondition: 'smooth',
  },
  {
    id: 'seg-2',
    name: 'Bengaluru-Mysuru Expressway Section',
    distanceKm: 90,
    startElevationM: 880,
    endElevationM: 740,
    avgSpeedKph: 85,
    trafficLevel: 'free',
    roadCondition: 'smooth',
  },
  {
    id: 'seg-3',
    name: 'Mysuru City Entry',
    distanceKm: 25,
    startElevationM: 740,
    endElevationM: 760,
    avgSpeedKph: 40,
    trafficLevel: 'moderate',
    roadCondition: 'mixed',
  },
];

test('energyModel: predicts realistic mean energy and non-zero standard deviation', () => {
  const prediction = predictEnergy({
    vehicleType: 'car',
    batteryCapacityKwh: 40.5,
    usableFraction: 0.93,
    baselineWhPerKm: 135,
    curbWeightKg: 1400,
    cdA: 0.74,
    crrBaseline: 0.012,
    maxChargeKw: 50,
    defaultRegenEfficiency: 0.60,
    stateOfHealthPct: 96,
    currentSocPct: 65,
    acIntensity: 'medium',
    occupants: 3,
    luggageKg: 30,
    ambientTempC: 34,
    weatherCondition: 'clear',
    drivingMode: 'normal',
    roadCondition: 'smooth',
    trafficLevel: 'moderate',
    segments: mockSegments,
  });

  assert.ok(prediction.meanKwh > 12, 'Mean energy should be reasonable for 140 km');
  assert.ok(prediction.meanKwh < 32, 'Mean energy should not exceed full battery for moderate car');
  assert.ok(prediction.stdKwh > 0.5, 'Std deviation should reflect uncertainty');
  assert.ok(prediction.p90Kwh > prediction.meanKwh, 'P90 should exceed mean');
  assert.ok(prediction.p10Kwh < prediction.meanKwh, 'P10 should be less than mean');
  assert.equal(prediction.segmentPredictions.length, 3);
  assert.ok(prediction.breakdown.elevationDescentKwh <= 0, 'Elevation descent should be non-positive (regen)');
});

test('confidenceEngine: computes arrival probability and verdicts consistently', () => {
  const prediction = predictEnergy({
    vehicleType: 'car',
    batteryCapacityKwh: 40.5,
    usableFraction: 0.93,
    baselineWhPerKm: 135,
    curbWeightKg: 1400,
    cdA: 0.74,
    crrBaseline: 0.012,
    maxChargeKw: 50,
    defaultRegenEfficiency: 0.60,
    stateOfHealthPct: 96,
    currentSocPct: 95, // High charge -> safe
    acIntensity: 'off',
    occupants: 1,
    luggageKg: 0,
    ambientTempC: 25,
    weatherCondition: 'clear',
    drivingMode: 'eco',
    roadCondition: 'smooth',
    trafficLevel: 'free',
    segments: mockSegments,
  });

  const highSocEval = evaluateConfidence({
    batteryCapacityKwh: 40.5,
    usableFraction: 0.93,
    stateOfHealthPct: 96,
    currentSocPct: 95,
    confidenceTarget: 90,
    prediction,
  });

  assert.equal(highSocEval.verdict, 'SAFE TO GO');
  assert.ok(highSocEval.arrivalProbability >= 90);
  assert.equal(highSocEval.meetsConfidenceTarget, true);

  const lowSocEval = evaluateConfidence({
    batteryCapacityKwh: 40.5,
    usableFraction: 0.93,
    stateOfHealthPct: 96,
    currentSocPct: 35, // Low charge -> charging required
    confidenceTarget: 90,
    prediction,
  });

  assert.equal(lowSocEval.verdict, 'CHARGING REQUIRED');
  assert.ok(lowSocEval.arrivalProbability < 80);
  assert.equal(lowSocEval.meetsConfidenceTarget, false);
});

test('chargerReliability: scores operating status, stale reports, and connectors', () => {
  const freshHub: Charger = {
    id: 'ch-1',
    name: 'Sample Expressway Hub Ramanagara',
    operatorName: 'Jio-bp Pulse Sample',
    locationDescription: 'Food Court Plaza KM 62',
    cityOrRoute: 'Bengaluru - Mysuru Expressway',
    kmAlongRoute: 62,
    offsetKm: 0.2,
    lat: 12.72,
    lng: 77.28,
    connectors: [
      { type: 'CCS2', powerKw: 60, count: 2 },
      { type: 'CCS2', powerKw: 120, count: 2 },
    ],
    operatingStatus: 'Operational (reported)',
    lastReportedAgoHours: 0.5,
    lastReportedTimestamp: '10 mins ago (IST)',
    openingHours: '24/7',
    accessibilityNotes: 'Highway food plaza, washrooms, lit area',
    pricePerKwhInr: 21,
    provenance: 'simulated',
  };

  const freshScore = calculateReliabilityScore(freshHub);
  assert.equal(freshScore.tier, 'High Trust');
  assert.ok(freshScore.score >= 80);
  assert.equal(freshScore.isStale, false);

  const staleStation: Charger = {
    ...freshHub,
    id: 'ch-2',
    operatingStatus: 'Unknown',
    lastReportedAgoHours: 14,
  };

  const staleScore = calculateReliabilityScore(staleStation);
  assert.equal(staleScore.tier, 'Stale / Unknown');
  assert.equal(staleScore.isStale, true);
});

test('estimateChargeSession: computes charge time and cost with curve taper', () => {
  const session = estimateChargeSession(40.5, 0.93, 50, 60, 20, 80, 22);
  assert.ok(session.chargeTimeMinutes > 25 && session.chargeTimeMinutes < 60, 'Charge time should be realistic for 20->80%');
  assert.ok(session.costInr > 400 && session.costInr < 700, 'Cost should be realistic (approx ₹500)');
});
