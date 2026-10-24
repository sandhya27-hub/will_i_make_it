// Charger Reliability Scoring v0 & Charging Plan Engine
// EXTENSION POINT: replace with crowdsourced live status & Bayesian uptime scoring

import {
  Charger,
  ChargerReliabilityScore,
  ReliabilityFactor,
  RouteStopPlan,
} from './types';

export function calculateReliabilityScore(charger: Charger): ChargerReliabilityScore {
  let score = 50; // base prior
  const factors: ReliabilityFactor[] = [];
  const isStale = charger.lastReportedAgoHours > 6;

  // 1. Operating Status (Reported)
  if (charger.operatingStatus === 'Operational (reported)') {
    score += 24;
    factors.push({
      name: 'Reported Operational',
      impactScore: +24,
      status: 'positive',
      explanation: 'Recent check-in confirmed charger operational and dispensing power.',
    });
  } else if (charger.operatingStatus === 'Occupied (reported)') {
    score += 12;
    factors.push({
      name: 'Currently Occupied',
      impactScore: +12,
      status: 'neutral',
      explanation: 'Charger is functioning but may have a wait queue upon arrival.',
    });
  } else if (charger.operatingStatus === 'Faulty (reported)') {
    score -= 38;
    factors.push({
      name: 'Reported Faulty / Offline',
      impactScore: -38,
      status: 'negative',
      explanation: 'Previous EV driver or network ping reported hardware error or power outage.',
    });
  } else {
    factors.push({
      name: 'Status Unknown',
      impactScore: 0,
      status: 'warning',
      explanation: 'No recent telemetry or driver check-in received.',
    });
  }

  // 2. Telemetry Recency
  if (charger.lastReportedAgoHours <= 1) {
    score += 14;
    factors.push({
      name: 'Fresh Telemetry (< 1 hr)',
      impactScore: +14,
      status: 'positive',
      explanation: `Verified ${charger.lastReportedAgoHours}h ago via network heartbeat.`,
    });
  } else if (charger.lastReportedAgoHours <= 4) {
    score += 6;
    factors.push({
      name: 'Recent Telemetry (1–4 hrs)',
      impactScore: +6,
      status: 'neutral',
      explanation: `Verified within the last ${charger.lastReportedAgoHours} hours.`,
    });
  } else if (charger.lastReportedAgoHours > 12) {
    score -= 18;
    factors.push({
      name: 'Stale Report (> 12 hrs)',
      impactScore: -18,
      status: 'warning',
      explanation: `Last status update was ${charger.lastReportedAgoHours} hours ago. Trust degraded.`,
    });
  } else if (charger.lastReportedAgoHours > 6) {
    score -= 10;
    factors.push({
      name: 'Aging Telemetry (> 6 hrs)',
      impactScore: -10,
      status: 'warning',
      explanation: `Last status update was ${charger.lastReportedAgoHours} hours ago.`,
    });
  }

  // 3. Redundancy (Number of gun connectors)
  const totalGuns = charger.connectors.reduce((acc, c) => (typeof c.count === 'number' ? acc + c.count : acc + 1), 0);
  if (totalGuns >= 4) {
    score += 12;
    factors.push({
      name: 'High Redundancy (4+ Guns)',
      impactScore: +12,
      status: 'positive',
      explanation: 'Multiple dispensers prevent single-point-of-failure bottlenecks.',
    });
  } else if (totalGuns >= 2) {
    score += 6;
    factors.push({
      name: 'Dual Dispenser',
      impactScore: +6,
      status: 'neutral',
      explanation: '2 guns provide a fallback if one connector fails.',
    });
  } else {
    score -= 8;
    factors.push({
      name: 'Single Dispenser Risk',
      impactScore: -8,
      status: 'warning',
      explanation: 'Only 1 gun installed; if blocked or broken, no on-site backup.',
    });
  }

  // 4. Power Class & Dedicated Facility
  const maxKw = Math.max(...charger.connectors.map(c => c.powerKw), 0);
  if (maxKw >= 60) {
    score += 8;
    factors.push({
      name: 'High-Power DC Fast Hub',
      impactScore: +8,
      status: 'positive',
      explanation: `${maxKw} kW rated equipment with active liquid cooling and grid backup.`,
    });
  } else if (maxKw < 25) {
    score -= 4;
    factors.push({
      name: 'Slow AC / Moderate Output',
      impactScore: -4,
      status: 'neutral',
      explanation: `${maxKw} kW charging requires extended dwell time.`,
    });
  }

  // 5. Accessibility & Opening Hours
  if (charger.openingHours.includes('24/7') || charger.openingHours.includes('24x7')) {
    score += 5;
    factors.push({
      name: '24x7 Unrestricted Access',
      impactScore: +5,
      status: 'positive',
      explanation: 'Open round the clock with highway or plaza illumination.',
    });
  } else {
    score -= 5;
    factors.push({
      name: 'Restricted Hours',
      impactScore: -5,
      status: 'warning',
      explanation: `Subject to operating schedule (${charger.openingHours}).`,
    });
  }

  // Clamp score
  const finalScore = Math.max(5, Math.min(98, score));

  let tier: ChargerReliabilityScore['tier'] = 'Moderate Trust';
  if (isStale || charger.operatingStatus === 'Unknown') {
    tier = 'Stale / Unknown';
  } else if (finalScore >= 75) {
    tier = 'High Trust';
  } else if (finalScore >= 50) {
    tier = 'Moderate Trust';
  } else {
    tier = 'Low Trust';
  }

  return {
    score: finalScore,
    tier,
    isStale,
    factors,
    provenance: 'simulated',
  };
}

/**
 * Calculates estimated charge duration and cost using a tiered charge curve approximation.
 */
export function estimateChargeSession(
  batteryCapacityKwh: number,
  usableFraction: number,
  vehicleMaxKw: number,
  stationMaxKw: number,
  arrivalSocPct: number,
  targetSocPct: number,
  tariffInrPerKwh: number
): { chargeTimeMinutes: number; energyAddedKwh: number; costInr: number } {
  if (targetSocPct <= arrivalSocPct) {
    return { chargeTimeMinutes: 0, energyAddedKwh: 0, costInr: 0 };
  }

  const effectiveCapacity = batteryCapacityKwh * usableFraction;
  const energyAddedKwh = ((targetSocPct - arrivalSocPct) / 100) * effectiveCapacity;
  const costInr = energyAddedKwh * tariffInrPerKwh;

  const peakPowerKw = Math.min(vehicleMaxKw, stationMaxKw);

  // Approximate charge curve:
  // 0 -> 70% : 95% of peak power
  // 70 -> 85%: 65% of peak power (taper)
  // 85 -> 100%: 30% of peak power (trickle)
  let totalHours = 0;
  let cur = arrivalSocPct;

  while (cur < targetSocPct) {
    const nextStep = Math.min(targetSocPct, cur + 5);
    const stepDeltaPct = nextStep - cur;
    const stepEnergyKwh = (stepDeltaPct / 100) * effectiveCapacity;

    let powerRate = peakPowerKw;
    if (cur >= 85) {
      powerRate = peakPowerKw * 0.32;
    } else if (cur >= 70) {
      powerRate = peakPowerKw * 0.65;
    } else {
      powerRate = peakPowerKw * 0.95;
    }
    powerRate = Math.max(3.3, powerRate); // floor for standard AC

    totalHours += stepEnergyKwh / powerRate;
    cur = nextStep;
  }

  // Add 4 minutes overhead for handshake, RFID authorization, cable connection
  const chargeTimeMinutes = Math.round(totalHours * 60 + 4);

  return {
    chargeTimeMinutes,
    energyAddedKwh: Math.round(energyAddedKwh * 10) / 10,
    costInr: Math.round(costInr),
  };
}
