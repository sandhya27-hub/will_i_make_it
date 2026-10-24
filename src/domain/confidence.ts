// Confidence Engine v0: Arrival Probability & Verdict determination
// EXTENSION POINT: swap in Bayesian or empirical confidence estimation

import {
  ConfidenceEvaluation,
  EnergyPrediction,
  Verdict,
  Provenance,
} from './types';

// Standard normal cumulative distribution function approximation (Abramowitz & Stegun)
export function normalCdf(z: number): number {
  if (z < -7) return 0;
  if (z > 7) return 1;

  const b1 = 0.319381530;
  const b2 = -0.356563782;
  const b3 = 1.781477937;
  const b4 = -1.821255978;
  const b5 = 1.330274429;
  const p = 0.2316419;
  const c = 0.39894228;

  if (z >= 0) {
    const t = 1.0 / (1.0 + p * z);
    return 1.0 - c * Math.exp(-z * z / 2.0) * t *
      (t * (t * (t * (t * b5 + b4) + b3) + b2) + b1);
  } else {
    const t = 1.0 / (1.0 - p * z);
    return c * Math.exp(-z * z / 2.0) * t *
      (t * (t * (t * (t * b5 + b4) + b3) + b2) + b1);
  }
}

export interface ConfidenceEngineInputs {
  batteryCapacityKwh: number;
  usableFraction: number;
  stateOfHealthPct: number;
  currentSocPct: number;
  confidenceTarget: number; // 80, 90, 95
  prediction: EnergyPrediction;
  customReservePct?: number; // optional override
}

export function evaluateConfidence(inputs: ConfidenceEngineInputs): ConfidenceEvaluation {
  const {
    batteryCapacityKwh,
    usableFraction,
    stateOfHealthPct,
    currentSocPct,
    confidenceTarget,
    prediction,
    customReservePct,
  } = inputs;

  // Usable full pack energy
  const nominalUsableKwh = batteryCapacityKwh * usableFraction * (stateOfHealthPct / 100);
  // Energy available right now
  const availableEnergyKwh = nominalUsableKwh * (currentSocPct / 100);

  // Recommended arrival reserve: 8% buffer minimum or 1.28 * stdKwh
  const recommendedReserveKwh = Math.max(
    nominalUsableKwh * 0.08,
    1.282 * prediction.stdKwh
  );
  const recommendedReservePct = Math.min(25, Math.round((recommendedReserveKwh / nominalUsableKwh) * 100));

  const activeReserveKwh = customReservePct !== undefined
    ? (customReservePct / 100) * nominalUsableKwh
    : recommendedReserveKwh;

  // Effective budget for the trip
  const allowableEnergyKwh = availableEnergyKwh - activeReserveKwh;

  // Z-score for arrival with reserve intact
  // Z = (allowableEnergy - mean) / std
  let arrivalProbability = 0;
  if (prediction.stdKwh > 0.001) {
    const zScore = (allowableEnergyKwh - prediction.meanKwh) / prediction.stdKwh;
    arrivalProbability = Math.round(normalCdf(zScore) * 1000) / 10; // e.g. 87.4%
  } else {
    arrivalProbability = allowableEnergyKwh >= prediction.meanKwh ? 100 : 0;
  }

  // Clamp probability between 0 and 99.9% (never 100% in real-world driving)
  arrivalProbability = Math.min(99.5, Math.max(0.5, arrivalProbability));

  // Verdict logic
  let verdict: Verdict;
  let verdictReason: string;

  const cautionThreshold = confidenceTarget - 10; // e.g. 80% for a 90% target

  if (arrivalProbability >= confidenceTarget) {
    verdict = 'SAFE TO GO';
    const marginKwh = Math.max(0, allowableEnergyKwh - prediction.meanKwh);
    verdictReason = `${arrivalProbability.toFixed(0)}% arrival probability meets your ${confidenceTarget}% confidence target with approx ${marginKwh.toFixed(1)} kWh buffer beyond reserve.`;
  } else if (arrivalProbability >= cautionThreshold) {
    verdict = 'GO WITH CAUTION';
    verdictReason = `${arrivalProbability.toFixed(0)}% arrival probability is below your ${confidenceTarget}% target. Aggressive driving, headwinds, or AC could erode your buffer.`;
  } else {
    verdict = 'CHARGING REQUIRED';
    const shortfallKwh = Math.max(0.5, prediction.meanKwh - allowableEnergyKwh);
    verdictReason = `Only ${arrivalProbability.toFixed(0)}% probability of reaching destination. Expected shortfall is approx ${shortfallKwh.toFixed(1)} kWh without a charging stop.`;
  }

  // Projected Arrival SoC Band
  // P90 best case (low consumption), P50 likely, P10 conservative (high consumption)
  const remainingP90Kwh = Math.max(0, availableEnergyKwh - prediction.p10Kwh);
  const remainingP50Kwh = Math.max(0, availableEnergyKwh - prediction.meanKwh);
  const remainingP10Kwh = Math.max(0, availableEnergyKwh - prediction.p90Kwh);

  const p10SocPct = Math.max(0, Math.round((remainingP10Kwh / nominalUsableKwh) * 100));
  const p50SocPct = Math.max(0, Math.round((remainingP50Kwh / nominalUsableKwh) * 100));
  const p90SocPct = Math.max(0, Math.round((remainingP90Kwh / nominalUsableKwh) * 100));

  // Remaining range band under current vehicle condition
  // Wh/km average from this trip
  const distKm = prediction.segmentPredictions.reduce((acc, s) => acc + s.distanceKm, 0);
  const effectiveWhPerKm = distKm > 0 ? (prediction.meanKwh / distKm) * 1000 : 130;
  const optimisticWhPerKm = effectiveWhPerKm * 0.88;
  const conservativeWhPerKm = effectiveWhPerKm * 1.18;

  const likelyKm = Math.round((availableEnergyKwh * 1000) / effectiveWhPerKm);
  const minKm = Math.round((availableEnergyKwh * 1000) / conservativeWhPerKm);
  const maxKm = Math.round((availableEnergyKwh * 1000) / optimisticWhPerKm);

  return {
    arrivalProbability,
    verdict,
    verdictReason,
    usableEnergyKwh: Math.round(availableEnergyKwh * 10) / 10,
    nominalUsableKwh: Math.round(nominalUsableKwh * 10) / 10,
    remainingRangeBand: {
      minKm: Math.max(0, minKm),
      likelyKm: Math.max(0, likelyKm),
      maxKm: Math.max(0, maxKm),
    },
    arrivalSocBand: {
      p10Pct: p10SocPct,
      p50Pct: p50SocPct,
      p90Pct: p90SocPct,
    },
    recommendedReservePct,
    recommendedReserveKwh: Math.round(recommendedReserveKwh * 10) / 10,
    meetsConfidenceTarget: arrivalProbability >= confidenceTarget,
    provenance: 'simulated',
  };
}
