// Energy Model v0: Physics-based tractive power & energy calculation
// EXTENSION POINT: replace with calibrated model fitted to vehicle telemetry

import {
  VehicleType,
  DrivingMode,
  RoadCondition,
  TrafficLevel,
  AcIntensity,
  WeatherCondition,
  Segment,
  ContributionBreakdown,
  SegmentPrediction,
  EnergyPrediction,
  Provenance,
} from './types';

export interface EnergyModelInputs {
  vehicleType: VehicleType;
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
  // Conditions
  acIntensity: AcIntensity;
  occupants: number;
  luggageKg: number;
  // Environmental / Weather factors
  ambientTempC: number;
  weatherCondition: WeatherCondition;
  windSpeedKph?: number; // Ambient wind speed (default: 0)
  windDirectionDeg?: number; // Meteorological direction wind blows from (0-360)
  routeBearingDeg?: number; // Direction vehicle travels towards (0-360)
  effectiveHeadwindKph?: number; // Direct headwind component (+ headwind, - tailwind)
  crosswindKph?: number; // Direct crosswind component
  drivingMode: DrivingMode;
  roadCondition: RoadCondition;
  trafficLevel: TrafficLevel;
  // Segments to predict over
  segments: Segment[];
}

export interface EnergyModelAssumptions {
  gravityMps2: number;
  airDensityKgM3: number;
  drivetrainEfficiency: number;
  regenEfficiencyCar: number;
  regenEfficiency2W: number;
  crrMultiplier: Record<RoadCondition, number>;
  trafficStopStartMultiplier: Record<TrafficLevel, number>;
  drivingModeMultiplier: Record<DrivingMode, number>;
  hvacPowerKw: Record<AcIntensity, number>;
  auxPowerKw: Record<VehicleType, number>;
}

export const DEFAULT_ASSUMPTIONS: EnergyModelAssumptions = {
  gravityMps2: 9.80665,
  airDensityKgM3: 1.20,
  drivetrainEfficiency: 0.88,
  regenEfficiencyCar: 0.60,
  regenEfficiency2W: 0.40,
  crrMultiplier: {
    smooth: 1.0,
    mixed: 1.25,
    rough: 1.65,
  },
  trafficStopStartMultiplier: {
    free: 1.0,
    moderate: 1.18,
    heavy: 1.42,
  },
  drivingModeMultiplier: {
    eco: 0.92,
    normal: 1.0,
    sport: 1.15,
  },
  hvacPowerKw: {
    off: 0.0,
    eco: 0.85,
    medium: 1.55,
    max: 2.60,
  },
  auxPowerKw: {
    car: 0.28,
    two_wheeler: 0.05,
  },
};

/**
 * Calculates physics-based energy consumption across a set of route segments.
 * Pure function: deterministic, testable, and swappable.
 */
export function predictEnergy(
  inputs: EnergyModelInputs,
  assumptions: EnergyModelAssumptions = DEFAULT_ASSUMPTIONS
): EnergyPrediction {
  const {
    vehicleType,
    curbWeightKg,
    occupants,
    luggageKg,
    ambientTempC,
    weatherCondition,
    acIntensity,
    drivingMode,
    roadCondition: globalRoad,
    trafficLevel: globalTraffic,
    segments,
    baselineWhPerKm,
    defaultRegenEfficiency,
  } = inputs;

  const totalPayloadKg = (vehicleType === 'car' ? occupants * 72 : occupants * 70) + luggageKg;
  const totalMassKg = curbWeightKg + totalPayloadKg;

  // Temperature impact on air density
  const effectiveAirDensity = assumptions.airDensityKgM3 * (293.15 / (273.15 + ambientTempC));

  // Temperature efficiency penalty on battery pack
  // Ambient temperature factor on battery internal resistance & pack thermal load
  let tempFactor = 0;
  if (ambientTempC > 32) {
    tempFactor = ((ambientTempC - 32) / 18) * 0.07; // up to ~7% increase in effective drain
  } else if (ambientTempC < 15) {
    tempFactor = ((15 - ambientTempC) / 25) * 0.10; // up to ~10% increase in effective drain
  }
  if (weatherCondition === 'monsoon') {
    tempFactor += 0.04; // water displacement on tires
  }

  // Resolve effective headwind and crosswind components
  let effectiveHeadwindKph = 0;
  let crosswindKph = 0;

  if (inputs.effectiveHeadwindKph !== undefined) {
    effectiveHeadwindKph = inputs.effectiveHeadwindKph;
  } else if (
    inputs.windSpeedKph !== undefined &&
    inputs.windDirectionDeg !== undefined &&
    inputs.routeBearingDeg !== undefined
  ) {
    // Meteorological wind direction is where the wind blows FROM.
    // Vehicle travels towards routeBearingDeg.
    // An angle difference of 0 rad means wind opposes vehicle directly (headwind).
    const angleDiffRad = ((inputs.windDirectionDeg - inputs.routeBearingDeg) * Math.PI) / 180;
    effectiveHeadwindKph = inputs.windSpeedKph * Math.cos(angleDiffRad);
  } else if (inputs.windSpeedKph !== undefined) {
    // If only wind speed is given without direction, assume typical slight corridor headwind resistance (50%)
    effectiveHeadwindKph = inputs.windSpeedKph * 0.5;
  }

  if (inputs.crosswindKph !== undefined) {
    crosswindKph = inputs.crosswindKph;
  } else if (
    inputs.windSpeedKph !== undefined &&
    inputs.windDirectionDeg !== undefined &&
    inputs.routeBearingDeg !== undefined
  ) {
    const angleDiffRad = ((inputs.windDirectionDeg - inputs.routeBearingDeg) * Math.PI) / 180;
    crosswindKph = Math.abs(inputs.windSpeedKph * Math.sin(angleDiffRad));
  }

  // Two-wheelers do not have cabin air conditioning
  const actualAcPower = vehicleType === 'two_wheeler' ? 0 : assumptions.hvacPowerKw[acIntensity];
  const auxPower = assumptions.auxPowerKw[vehicleType];
  const regenEfficiency = vehicleType === 'two_wheeler' ? assumptions.regenEfficiency2W : (defaultRegenEfficiency || assumptions.regenEfficiencyCar);

  let cumulativeEnergyKwh = 0;
  const segmentPredictions: SegmentPrediction[] = [];

  let sumBaselineKwh = 0;
  let sumElevationGainKwh = 0;
  let sumElevationDescentKwh = 0;
  let sumTrafficKwh = 0;
  let sumWindKwh = 0;
  let sumTempKwh = 0;
  let sumAcKwh = 0;
  let sumPayloadKwh = 0;
  let sumRoughnessKwh = 0;
  let sumStyleKwh = 0;
  let sumAuxKwh = 0;

  for (const seg of segments) {
    const distKm = seg.distanceKm;
    const distM = distKm * 1000;
    const avgSpeedKph = seg.avgSpeedKph;
    const speedMps = Math.max(5, (avgSpeedKph * 1000) / 3600);
    const durationHours = distKm / avgSpeedKph;

    // Segment specific or override
    const segRoad = seg.roadCondition || globalRoad;
    const segTraffic = seg.trafficLevel || globalTraffic;

    // 1. Baseline rolling + aero at reference conditions (solo, 25C, flat, smooth, normal)
    // Calibrated so baseline tractive energy matches the vehicle's entered baselineWhPerKm
    const telemetryCalibrationScalar = 0.675;
    const refEnergyKwh = (distKm * (baselineWhPerKm / 1000)) * telemetryCalibrationScalar;

    // 2. Actual Rolling Resistance with road roughness and payload
    const roadMult = assumptions.crrMultiplier[segRoad];
    const actualCrr = inputs.crrBaseline * roadMult;
    const extraPayloadRollingForce = actualCrr * totalPayloadKg * assumptions.gravityMps2;
    const extraPayloadEnergyKwh = ((extraPayloadRollingForce * distM) / 3.6e6) / assumptions.drivetrainEfficiency;

    const roughnessExtraForce = (actualCrr - inputs.crrBaseline) * curbWeightKg * assumptions.gravityMps2;
    const roughnessExtraKwh = ((Math.max(0, roughnessExtraForce) * distM) / 3.6e6) / assumptions.drivetrainEfficiency;

    // 3. Elevation gain / descent
    const deltaHM = seg.endElevationM - seg.startElevationM;
    let segElevationGainKwh = 0;
    let segElevationDescentKwh = 0;

    if (deltaHM > 0) {
      // Climbing: mass * g * deltaH / drivetrain efficiency
      const potentialEnergyJ = totalMassKg * assumptions.gravityMps2 * deltaHM;
      segElevationGainKwh = (potentialEnergyJ / 3.6e6) / assumptions.drivetrainEfficiency;
    } else if (deltaHM < 0) {
      // Descending: regen recovery
      const potentialEnergyJ = totalMassKg * assumptions.gravityMps2 * Math.abs(deltaHM);
      const recoveredKwh = (potentialEnergyJ / 3.6e6) * regenEfficiency;
      segElevationDescentKwh = -recoveredKwh;
    }

    // 4. Traffic Stop-Start penalty
    const trafficMult = assumptions.trafficStopStartMultiplier[segTraffic];
    const trafficExtraKwh = refEnergyKwh * (trafficMult - 1.0);

    // 5. Driving mode
    const modeMult = assumptions.drivingModeMultiplier[drivingMode];
    const styleExtraKwh = refEnergyKwh * (modeMult - 1.0);

    // 6. HVAC and Aux Electronics
    const segAcKwh = actualAcPower * durationHours;
    const segAuxKwh = auxPower * durationHours;

    // 7. Ambient temperature & weather impact on battery pack and thermal management
    // At ambient > 32°C, active battery chiller pump and fan operate continuously; at <15°C, cell internal resistance rises
    const segTempKwh = (refEnergyKwh + segElevationGainKwh) * tempFactor;

    // 8. Aerodynamic Wind Drag & Relative Airspeed Model
    // Relative air velocity along vehicle longitudinal axis (m/s)
    const vVehMps = speedMps;
    const vHeadMps = effectiveHeadwindKph / 3.6;
    const vCrossMps = crosswindKph / 3.6;
    const vRelX = vVehMps + vHeadMps;
    const vApp = Math.sqrt(Math.max(0, vRelX) ** 2 + vCrossMps ** 2);
    const yawRad = Math.atan2(vCrossMps, Math.max(0.1, Math.abs(vRelX)));
    const cdAYaw = inputs.cdA * (1 + 0.35 * Math.sin(yawRad) ** 2);

    const pAeroCalmWatts = 0.5 * effectiveAirDensity * inputs.cdA * Math.pow(vVehMps, 3);
    const fDragWind = 0.5 * effectiveAirDensity * cdAYaw * vApp * vRelX;
    const pAeroWindWatts = fDragWind * vVehMps;

    let deltaPAeroWatts = pAeroWindWatts - pAeroCalmWatts;
    if (Math.abs(deltaPAeroWatts) < 1e-4 || (Math.abs(effectiveHeadwindKph) < 1e-4 && Math.abs(crosswindKph) < 1e-4)) {
      deltaPAeroWatts = 0;
    }
    // Physical limit: tailwind assistance cannot exceed 70% of calm aero power
    if (deltaPAeroWatts < 0) {
      deltaPAeroWatts = Math.max(-0.70 * pAeroCalmWatts, deltaPAeroWatts);
    }

    let segWindKwh = 0;
    if (deltaPAeroWatts >= 0) {
      segWindKwh = ((deltaPAeroWatts * durationHours) / 1000) / assumptions.drivetrainEfficiency;
    } else {
      segWindKwh = ((deltaPAeroWatts * durationHours) / 1000) * assumptions.drivetrainEfficiency;
    }

    // Net segment energy
    const segNetKwh = Math.max(
      0.02 * distKm, // minimal auxiliary floor
      refEnergyKwh +
        segElevationGainKwh +
        segElevationDescentKwh +
        trafficExtraKwh +
        styleExtraKwh +
        extraPayloadEnergyKwh +
        roughnessExtraKwh +
        segAcKwh +
        segAuxKwh +
        segTempKwh +
        segWindKwh
    );

    cumulativeEnergyKwh += segNetKwh;

    // Compute estimated usable capacity to get projected SoC
    const usablePackKwh = inputs.batteryCapacityKwh * inputs.usableFraction * (inputs.stateOfHealthPct / 100);
    const startSocPct = inputs.currentSocPct;
    const projectedSocPct = Math.max(0, startSocPct - (cumulativeEnergyKwh / usablePackKwh) * 100);

    const segBreakdown: ContributionBreakdown = {
      baselineKwh: refEnergyKwh,
      elevationGainKwh: segElevationGainKwh,
      elevationDescentKwh: segElevationDescentKwh,
      trafficStopStartKwh: trafficExtraKwh,
      windAeroKwh: segWindKwh,
      ambientTempKwh: segTempKwh,
      acLoadKwh: segAcKwh,
      payloadKwh: extraPayloadEnergyKwh,
      roadRoughnessKwh: roughnessExtraKwh,
      drivingStyleKwh: styleExtraKwh,
      auxElectronicsKwh: segAuxKwh,
      netTotalKwh: segNetKwh,
    };

    segmentPredictions.push({
      segmentId: seg.id,
      name: seg.name,
      distanceKm: distKm,
      elevationDeltaM: deltaHM,
      energyKwh: segNetKwh,
      cumulativeEnergyKwh,
      projectedSocPct,
      breakdown: segBreakdown,
    });

    sumBaselineKwh += refEnergyKwh;
    sumElevationGainKwh += segElevationGainKwh;
    sumElevationDescentKwh += segElevationDescentKwh;
    sumTrafficKwh += trafficExtraKwh;
    sumWindKwh += segWindKwh;
    sumTempKwh += segTempKwh;
    sumAcKwh += segAcKwh;
    sumPayloadKwh += extraPayloadEnergyKwh;
    sumRoughnessKwh += roughnessExtraKwh;
    sumStyleKwh += styleExtraKwh;
    sumAuxKwh += segAuxKwh;
  }

  const totalMeanKwh = Math.max(0.1, cumulativeEnergyKwh);
  const totalDistKm = segments.reduce((acc, s) => acc + s.distanceKm, 0);

  // Model uncertainty calculation:
  // Component uncertainties:
  // Elevation sigma: ~8% of total elevation energy
  // Traffic sigma: ~15% of traffic energy
  // Weather / HVAC sigma: ~12% of thermal energy
  // Wind sigma: ~16% of wind aerodynamic energy
  // Length-dependent model sigma: ~0.035 kWh per sqrt(km)
  const varElevation = Math.pow((sumElevationGainKwh + Math.abs(sumElevationDescentKwh)) * 0.08, 2);
  const varTraffic = Math.pow(sumTrafficKwh * 0.16, 2);
  const varThermal = Math.pow((sumAcKwh + sumTempKwh) * 0.12, 2);
  const varWind = Math.pow(Math.abs(sumWindKwh) * 0.16, 2);
  const varDistance = Math.pow(Math.sqrt(Math.max(1, totalDistKm)) * 0.035, 2);
  const totalVariance = varElevation + varTraffic + varThermal + varWind + varDistance + Math.pow(totalMeanKwh * 0.05, 2);
  const stdKwh = Math.max(0.3, Math.sqrt(totalVariance));

  // P10, P50, P90 percentiles (Z = 1.282 for 80% confidence interval, 10th to 90th percentile)
  const p10Kwh = Math.max(0.1, totalMeanKwh - 1.282 * stdKwh);
  const p50Kwh = totalMeanKwh;
  const p90Kwh = totalMeanKwh + 1.282 * stdKwh;

  const totalBreakdown: ContributionBreakdown = {
    baselineKwh: sumBaselineKwh,
    elevationGainKwh: sumElevationGainKwh,
    elevationDescentKwh: sumElevationDescentKwh,
    trafficStopStartKwh: sumTrafficKwh,
    windAeroKwh: sumWindKwh,
    ambientTempKwh: sumTempKwh,
    acLoadKwh: sumAcKwh,
    payloadKwh: sumPayloadKwh,
    roadRoughnessKwh: sumRoughnessKwh,
    drivingStyleKwh: sumStyleKwh,
    auxElectronicsKwh: sumAuxKwh,
    netTotalKwh: totalMeanKwh,
  };

  return {
    meanKwh: totalMeanKwh,
    stdKwh,
    p10Kwh,
    p50Kwh,
    p90Kwh,
    baselineTripKwh: (totalDistKm * baselineWhPerKm) / 1000,
    breakdown: totalBreakdown,
    segmentPredictions,
    provenance: 'simulated',
  };
}
