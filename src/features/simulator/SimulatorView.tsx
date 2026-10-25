import React, { useState, useMemo } from 'react';
import { useStore } from '../../state/storeContext';
import { Card } from '../../components/Card';
import { Badge } from '../../components/Badge';
import { Slider } from '../../components/Slider';
import { SegmentedControl } from '../../components/SegmentedControl';
import { DataSourceTag } from '../../components/DataSourceTag';
import { TornadoChart, TornadoItem } from './TornadoChart';
import { predictEnergy, EnergyModelInputs } from '../../domain/energyModel';
import { evaluateConfidence } from '../../domain/confidence';
import {
  Sparkles,
  RotateCcw,
  Sliders,
  BookmarkPlus,
  Trash2,
  CheckCircle,
  HelpCircle,
  TrendingDown,
  TrendingUp,
  ArrowRight,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { formatSigned } from '../../domain/format';

export const SimulatorView: React.FC = () => {
  const {
    state,
    dispatch,
    activeRoute,
    activePrediction: baselinePrediction,
    activeConfidence: baselineConfidence,
  } = useStore();

  const [scenarioNameInput, setScenarioNameInput] = useState('');

  // Active overrides
  const isEnabled = state.simulatorOverrides.enabled;
  const sim = state.simulatorOverrides;

  // Active overridden values or fallback to baseline
  const activeAc = isEnabled && sim.acIntensity !== undefined ? sim.acIntensity : state.conditions.acIntensity;
  const activeOccupants = isEnabled && sim.occupants !== undefined ? sim.occupants : state.conditions.occupants;
  const activeLuggage = isEnabled && sim.luggageKg !== undefined ? sim.luggageKg : state.conditions.luggageKg;
  const activeTemp = isEnabled && sim.ambientTempC !== undefined ? sim.ambientTempC : state.conditions.ambientTempC;
  const activeHeadwind = isEnabled && sim.effectiveHeadwindKph !== undefined ? sim.effectiveHeadwindKph : state.conditions.effectiveHeadwindKph;
  const activeMode = isEnabled && sim.drivingMode !== undefined ? sim.drivingMode : state.conditions.drivingMode;
  const activeTraffic = isEnabled && sim.trafficLevel !== undefined ? sim.trafficLevel : state.conditions.trafficLevel;
  const activeRoad = isEnabled && sim.roadCondition !== undefined ? sim.roadCondition : state.conditions.roadCondition;
  const activeSoc = isEnabled && sim.currentSocPct !== undefined ? sim.currentSocPct : state.vehicle.currentSocPct;
  const activeElevationMode = isEnabled && sim.elevationMode !== undefined ? sim.elevationMode : 'baseline';

  // Compute overridden prediction and confidence
  const { simPrediction, simConfidence } = useMemo(() => {
    let segmentsToUse = activeRoute.segments;
    if (activeElevationMode === 'flat') {
      segmentsToUse = activeRoute.segments.map(s => ({
        ...s,
        startElevationM: 400,
        endElevationM: 400,
      }));
    } else if (activeElevationMode === 'steep_hills') {
      segmentsToUse = activeRoute.segments.map((s, idx) => ({
        ...s,
        startElevationM: 200 + (idx % 2 === 0 ? 0 : 350),
        endElevationM: 200 + (idx % 2 === 0 ? 350 : 0),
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
      currentSocPct: activeSoc,
      acIntensity: activeAc,
      occupants: activeOccupants,
      luggageKg: activeLuggage,
      ambientTempC: activeTemp,
      weatherCondition: state.conditions.weatherCondition,
      windSpeedKph: state.conditions.windSpeedKph,
      effectiveHeadwindKph: activeHeadwind,
      crosswindKph: state.conditions.crosswindKph,
      windDirectionDeg: state.conditions.windDirectionDeg,
      routeBearingDeg: activeRoute.coordinates?.approxBearingDeg,
      drivingMode: activeMode,
      roadCondition: activeRoad,
      trafficLevel: activeTraffic,
      segments: segmentsToUse,
    };

    const pred = predictEnergy(modelInputs);
    const conf = evaluateConfidence({
      batteryCapacityKwh: state.vehicle.batteryCapacityKwh,
      usableFraction: state.vehicle.usableFraction,
      stateOfHealthPct: state.vehicle.stateOfHealthPct,
      currentSocPct: activeSoc,
      confidenceTarget: state.confidenceTarget,
      prediction: pred,
    });

    return { simPrediction: pred, simConfidence: conf };
  }, [
    activeRoute,
    state.vehicle,
    state.conditions,
    state.confidenceTarget,
    activeAc,
    activeOccupants,
    activeLuggage,
    activeTemp,
    activeHeadwind,
    activeMode,
    activeTraffic,
    activeRoad,
    activeSoc,
    activeElevationMode,
  ]);

  // Deltas vs baseline
  const energyDeltaKwh = simPrediction.meanKwh - baselinePrediction.meanKwh;
  const probDeltaPts = simConfidence.arrivalProbability - baselineConfidence.arrivalProbability;
  const arrivalSocDelta = simConfidence.arrivalSocBand.p50Pct - baselineConfidence.arrivalSocBand.p50Pct;

  // Live Tornado Sensitivity Data calculation
  const tornadoItems = useMemo<TornadoItem[]>(() => {
    const baseProb = baselineConfidence.arrivalProbability;

    // Helper to evaluate prob with one override
    const evalWith = (overrides: Partial<EnergyModelInputs>): number => {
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
        drivingMode: state.conditions.drivingMode,
        roadCondition: state.conditions.roadCondition,
        trafficLevel: state.conditions.trafficLevel,
        segments: activeRoute.segments,
        ...overrides,
      });

      const conf = evaluateConfidence({
        batteryCapacityKwh: state.vehicle.batteryCapacityKwh,
        usableFraction: state.vehicle.usableFraction,
        stateOfHealthPct: state.vehicle.stateOfHealthPct,
        currentSocPct: overrides.currentSocPct || state.vehicle.currentSocPct,
        confidenceTarget: state.confidenceTarget,
        prediction: pred,
      });
      return conf.arrivalProbability;
    };

    return [
      {
        variable: 'Cabin A/C Setting',
        lowLabel: 'Max Cooling (-)',
        highLabel: 'A/C Off (+)',
        probDeltaLow: evalWith({ acIntensity: 'max' }) - baseProb,
        probDeltaHigh: evalWith({ acIntensity: 'off' }) - baseProb,
      },
      {
        variable: 'Driving Mode',
        lowLabel: 'Sport Mode (-)',
        highLabel: 'Eco Mode (+)',
        probDeltaLow: evalWith({ drivingMode: 'sport' }) - baseProb,
        probDeltaHigh: evalWith({ drivingMode: 'eco' }) - baseProb,
      },
      {
        variable: 'Starting Battery SoC',
        lowLabel: '-10% SoC (-)',
        highLabel: '+10% SoC (+)',
        probDeltaLow: evalWith({ currentSocPct: Math.max(10, state.vehicle.currentSocPct - 10) }) - baseProb,
        probDeltaHigh: evalWith({ currentSocPct: Math.min(100, state.vehicle.currentSocPct + 10) }) - baseProb,
      },
      {
        variable: 'Traffic Congestion',
        lowLabel: 'Heavy Stop & Go (-)',
        highLabel: 'Free-Flowing (+)',
        probDeltaLow: evalWith({ trafficLevel: 'heavy' }) - baseProb,
        probDeltaHigh: evalWith({ trafficLevel: 'free' }) - baseProb,
      },
      {
        variable: 'Vehicle Payload (Pax/Luggage)',
        lowLabel: '4 Pax + 80kg Luggage (-)',
        highLabel: 'Solo Driver Only (+)',
        probDeltaLow: evalWith({ occupants: 4, luggageKg: 80 }) - baseProb,
        probDeltaHigh: evalWith({ occupants: 1, luggageKg: 0 }) - baseProb,
      },
      {
        variable: 'Ambient Temperature',
        lowLabel: '42°C Summer Peak (-)',
        highLabel: '24°C Ideal Thermal (+)',
        probDeltaLow: evalWith({ ambientTempC: 42 }) - baseProb,
        probDeltaHigh: evalWith({ ambientTempC: 24 }) - baseProb,
      },
      {
        variable: 'Aerodynamic Wind Vector',
        lowLabel: '+25 km/h Headwind (-)',
        highLabel: '-20 km/h Tailwind (+)',
        probDeltaLow: evalWith({ effectiveHeadwindKph: 25 }) - baseProb,
        probDeltaHigh: evalWith({ effectiveHeadwindKph: -20 }) - baseProb,
      },
    ];
  }, [state.vehicle, state.conditions, activeRoute, baselineConfidence.arrivalProbability, state.confidenceTarget]);

  // "What would it take?" advice generator
  const whatWouldItTakeAdvice = useMemo(() => {
    if (simConfidence.arrivalProbability >= state.confidenceTarget) {
      return {
        reached: true,
        text: `Target met! Your simulated setup achieves ${simConfidence.arrivalProbability.toFixed(0)}% arrival probability, comfortably meeting your ${state.confidenceTarget}% confidence target.`,
      };
    }

    // Search single variable changes to meet target
    const deficit = state.confidenceTarget - simConfidence.arrivalProbability;
    const suggestions: string[] = [];

    if (activeAc !== 'off') {
      suggestions.push('Turn off cabin A/C (or switch to Eco) to save ~1.5–2.2 kWh');
    }
    if (activeMode !== 'eco') {
      suggestions.push('Switch driving mode to Eco to reduce high-speed drag');
    }
    const neededSocIncrease = Math.min(25, Math.ceil((deficit / 100) * 15 + 4));
    suggestions.push(`Add a ~10-minute fast top-up before departure (+${neededSocIncrease}% battery)`);

    return {
      reached: false,
      text: `To bridge the ${deficit.toFixed(0)}% probability deficit: ${suggestions[0]}. Alternatively, ${suggestions[suggestions.length - 1]}.`,
    };
  }, [simConfidence.arrivalProbability, state.confidenceTarget, activeAc, activeMode]);

  return (
    <div className="space-y-6">
      {/* Header & Preset Scenario Buttons */}
      <div className="bg-white p-5 rounded-2xl border border-[#E3E6E0] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E3E6E0] pb-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-[#1D2421]">Trip What-If Simulator</h2>
              <Badge variant={isEnabled ? 'caution' : 'neutral'} size="sm">
                {isEnabled ? 'Overrides Active' : 'Baseline Active'}
              </Badge>
              <DataSourceTag provenance="simulated" label="Interactive Sandbox" />
            </div>
            <p className="text-xs text-[#5A645F] mt-0.5">
              Layer environmental overrides on {activeRoute.name} without altering your baseline vehicle setup.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => dispatch({ type: 'RESET_SIMULATOR_OVERRIDES' })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 rounded-xl transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset to Baseline</span>
            </button>
          </div>
        </div>

        {/* Quick Paired Scenario Presets */}
        <div>
          <span className="text-[11px] font-bold text-[#5A645F] uppercase tracking-wider block mb-2">
            Preset Paired Scenarios:
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => dispatch({ type: 'SET_SIMULATOR_OVERRIDES', payload: { acIntensity: 'off', drivingMode: 'eco' } })}
              className="px-3 py-1.5 text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 rounded-xl transition-colors cursor-pointer"
            >
              🌱 Ultra Eco (AC Off + Eco Mode)
            </button>

            <button
              type="button"
              onClick={() => dispatch({ type: 'SET_SIMULATOR_OVERRIDES', payload: { acIntensity: 'max', drivingMode: 'sport', ambientTempC: 42 } })}
              className="px-3 py-1.5 text-xs font-semibold bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 rounded-xl transition-colors cursor-pointer"
            >
              🔥 Hot Summer Rush (Max AC + Sport + 42°C)
            </button>

            <button
              type="button"
              onClick={() => dispatch({ type: 'SET_SIMULATOR_OVERRIDES', payload: { occupants: 4, luggageKg: 80, trafficLevel: 'heavy' } })}
              className="px-3 py-1.5 text-xs font-semibold bg-stone-100 hover:bg-stone-200 border border-stone-300 text-stone-800 rounded-xl transition-colors cursor-pointer"
            >
              👨‍👩‍👧‍👦 Heavy Family Load + Stop-Go
            </button>

            <button
              type="button"
              onClick={() => dispatch({ type: 'SET_SIMULATOR_OVERRIDES', payload: { elevationMode: 'flat', trafficLevel: 'free' } })}
              className="px-3 py-1.5 text-xs font-semibold bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-900 rounded-xl transition-colors cursor-pointer"
            >
              🛣️ Flat &amp; Free-Flowing Highway
            </button>

            <button
              type="button"
              onClick={() => dispatch({ type: 'SET_SIMULATOR_OVERRIDES', payload: { elevationMode: 'steep_hills', roadCondition: 'rough' } })}
              className="px-3 py-1.5 text-xs font-semibold bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-900 rounded-xl transition-colors cursor-pointer"
            >
              ⛰️ Steep Hills &amp; Rough Ghat Road
            </button>

            <button
              type="button"
              onClick={() => dispatch({ type: 'SET_SIMULATOR_OVERRIDES', payload: { effectiveHeadwindKph: 28 } })}
              className="px-3 py-1.5 text-xs font-semibold bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 rounded-xl transition-colors cursor-pointer"
            >
              💨 28 km/h Highway Headwind
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Left Controls, Right Comparison & Tornado */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Overrides Controls (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="space-y-4">
            <h3 className="text-sm font-bold text-[#1D2421] border-b border-[#E3E6E0] pb-2">
              Scenario Overrides
            </h3>

            {/* Starting SoC Override */}
            <Slider
              id="sim-soc-slider"
              label="Starting Battery SoC"
              value={activeSoc}
              min={10}
              max={100}
              step={1}
              unit="%"
              onChange={val => dispatch({ type: 'SET_SIMULATOR_OVERRIDES', payload: { currentSocPct: val } })}
            />

            {/* AC Level Override */}
            <div>
              <label className="text-xs font-semibold text-[#1D2421] block mb-1">Cabin A/C</label>
              <SegmentedControl
                name="sim-ac"
                size="sm"
                value={activeAc}
                onChange={val => dispatch({ type: 'SET_SIMULATOR_OVERRIDES', payload: { acIntensity: val } })}
                options={[
                  { value: 'off', label: 'Off' },
                  { value: 'eco', label: 'Eco' },
                  { value: 'medium', label: 'Med' },
                  { value: 'max', label: 'Max' },
                ]}
              />
            </div>

            {/* Driving Mode Override */}
            <div>
              <label className="text-xs font-semibold text-[#1D2421] block mb-1">Driving Mode</label>
              <SegmentedControl
                name="sim-mode"
                size="sm"
                value={activeMode}
                onChange={val => dispatch({ type: 'SET_SIMULATOR_OVERRIDES', payload: { drivingMode: val } })}
                options={[
                  { value: 'eco', label: 'Eco' },
                  { value: 'normal', label: 'Normal' },
                  { value: 'sport', label: 'Sport' },
                ]}
              />
            </div>

            {/* Traffic & Road Roughness */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#1D2421] block mb-1">Traffic Level</label>
                <SegmentedControl
                  name="sim-traffic"
                  size="sm"
                  value={activeTraffic}
                  onChange={val => dispatch({ type: 'SET_SIMULATOR_OVERRIDES', payload: { trafficLevel: val } })}
                  options={[
                    { value: 'free', label: 'Free' },
                    { value: 'moderate', label: 'Med' },
                    { value: 'heavy', label: 'Heavy' },
                  ]}
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#1D2421] block mb-1">Road Pavement</label>
                <SegmentedControl
                  name="sim-road"
                  size="sm"
                  value={activeRoad}
                  onChange={val => dispatch({ type: 'SET_SIMULATOR_OVERRIDES', payload: { roadCondition: val } })}
                  options={[
                    { value: 'smooth', label: 'Smooth' },
                    { value: 'mixed', label: 'Mixed' },
                    { value: 'rough', label: 'Rough' },
                  ]}
                />
              </div>
            </div>

            {/* Elevation Mode Override */}
            <div>
              <label className="text-xs font-semibold text-[#1D2421] block mb-1">Terrain Profile</label>
              <SegmentedControl
                name="sim-elev"
                size="sm"
                value={activeElevationMode}
                onChange={val => dispatch({ type: 'SET_SIMULATOR_OVERRIDES', payload: { elevationMode: val } })}
                options={[
                  { value: 'flat', label: 'Flat Plains' },
                  { value: 'baseline', label: 'Actual Route Profile' },
                  { value: 'steep_hills', label: 'Steep Ghat Hills' },
                ]}
              />
            </div>

            {/* Ambient Temp & Payload */}
            <div className="grid grid-cols-2 gap-3">
              <Slider
                id="sim-temp-slider"
                label="Ambient Temp"
                value={activeTemp}
                min={10}
                max={48}
                step={1}
                unit="°C"
                onChange={val => dispatch({ type: 'SET_SIMULATOR_OVERRIDES', payload: { ambientTempC: val } })}
              />

              <Slider
                id="sim-payload-slider"
                label="Passengers"
                value={activeOccupants}
                min={1}
                max={state.vehicle.type === 'car' ? 6 : 2}
                step={1}
                unit="pax"
                onChange={val => dispatch({ type: 'SET_SIMULATOR_OVERRIDES', payload: { occupants: val } })}
              />
            </div>

            {/* Aerodynamic Wind Vector Override */}
            <Slider
              id="sim-headwind-slider"
              label="Effective Headwind / Tailwind"
              value={activeHeadwind}
              min={-30}
              max={45}
              step={1}
              unit=" km/h"
              helperText={activeHeadwind >= 0 ? '+ Headwind (adds aero drag)' : '- Tailwind (aero assist)'}
              onChange={val => dispatch({ type: 'SET_SIMULATOR_OVERRIDES', payload: { effectiveHeadwindKph: val } })}
            />
          </Card>
        </div>

        {/* Right Column: Live Comparison & Sensitivity (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Side-by-Side Comparison Panel (Baseline A vs Simulated B) */}
          <Card className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#E3E6E0] pb-2">
              <h3 className="text-sm font-bold text-[#1D2421]">
                Side-by-Side Outcome: Baseline vs Simulated
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-stone-600">
                  Target: <strong>{state.confidenceTarget}%</strong>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Box A: Baseline */}
              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#5A645F] uppercase text-[10px] tracking-wider">
                    Baseline Trip (A)
                  </span>
                  <Badge
                    variant={
                      baselineConfidence.verdict === 'SAFE TO GO'
                        ? 'safe'
                        : baselineConfidence.verdict === 'GO WITH CAUTION'
                        ? 'caution'
                        : 'danger'
                    }
                    size="sm"
                  >
                    {baselineConfidence.verdict}
                  </Badge>
                </div>

                <div className="pt-1">
                  <span className="text-2xl font-mono font-extrabold text-[#1D2421]">
                    {baselineConfidence.arrivalProbability.toFixed(0)}%
                  </span>
                  <span className="text-[11px] text-stone-500 block">Arrival Probability</span>
                </div>

                <div className="pt-2 border-t border-stone-200 space-y-1 font-mono text-[11px] text-stone-700">
                  <div className="flex justify-between">
                    <span>Mean Energy:</span>
                    <strong>{baselinePrediction.meanKwh.toFixed(1)} kWh</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Arrival SoC:</span>
                    <strong>~{baselineConfidence.arrivalSocBand.p50Pct}%</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Range Band:</span>
                    <span>{baselineConfidence.remainingRangeBand.likelyKm} km</span>
                  </div>
                </div>
              </div>

              {/* Box B: Simulated Override */}
              <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-300 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0F5D44] uppercase text-[10px] tracking-wider">
                    Simulated (B)
                  </span>
                  <Badge
                    variant={
                      simConfidence.verdict === 'SAFE TO GO'
                        ? 'safe'
                        : simConfidence.verdict === 'GO WITH CAUTION'
                        ? 'caution'
                        : 'danger'
                    }
                    size="sm"
                  >
                    {simConfidence.verdict}
                  </Badge>
                </div>

                <div className="pt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-mono font-extrabold text-[#0F5D44]">
                    {simConfidence.arrivalProbability.toFixed(0)}%
                  </span>
                  <span className={`text-xs font-mono font-bold ${
                    probDeltaPts >= 0 ? 'text-emerald-700' : 'text-rose-700'
                  }`}>
                    {formatSigned(probDeltaPts, '% pts', 1)}
                  </span>
                </div>

                <div className="pt-2 border-t border-emerald-200 space-y-1 font-mono text-[11px] text-stone-700">
                  <div className="flex justify-between">
                    <span>Mean Energy:</span>
                    <strong className={energyDeltaKwh <= 0 ? 'text-emerald-800' : 'text-amber-800'}>
                      {simPrediction.meanKwh.toFixed(1)} kWh ({formatSigned(energyDeltaKwh, 'kWh')})
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Arrival SoC:</span>
                    <strong>~{simConfidence.arrivalSocBand.p50Pct}% ({formatSigned(arrivalSocDelta, '%')})</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Range Band:</span>
                    <span>{simConfidence.remainingRangeBand.likelyKm} km</span>
                  </div>
                </div>
              </div>
            </div>

            {/* "What would it take?" Helper Callout */}
            <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-amber-900">
                <Sparkles className="w-4 h-4 text-amber-700" />
                <span>What Would It Take to Meet {state.confidenceTarget}% Confidence?</span>
              </div>
              <p className="text-stone-700 text-[11px] leading-relaxed">
                {whatWouldItTakeAdvice.text}
              </p>
            </div>

            {/* Snapshot in-session save action */}
            <div className="pt-3 border-t border-[#E3E6E0] flex items-center justify-between gap-3">
              <input
                type="text"
                placeholder="Scenario label (e.g. Eco mode solo)..."
                value={scenarioNameInput}
                onChange={e => setScenarioNameInput(e.target.value)}
                className="text-xs bg-stone-50 border border-[#E3E6E0] rounded-xl px-3 py-1.5 flex-1 focus:outline-none focus:ring-1 focus:ring-[#0F5D44]"
              />
              <button
                type="button"
                onClick={() => {
                  dispatch({
                    type: 'SAVE_SCENARIO',
                    payload: {
                      name: scenarioNameInput || 'Custom Scenario',
                      prediction: simPrediction,
                      confidence: simConfidence,
                    },
                  });
                  setScenarioNameInput('');
                }}
                className="px-3 py-1.5 bg-[#0F5D44] hover:bg-[#0b4734] text-white text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                <span>Save Snapshot ({state.savedScenarios.length}/4)</span>
              </button>
            </div>
          </Card>

          {/* Saved Scenarios Comparison Table (if any saved) */}
          {state.savedScenarios.length > 0 && (
            <Card className="space-y-3">
              <h4 className="text-xs font-bold text-[#1D2421] uppercase tracking-wider">
                Saved In-Session Scenarios ({state.savedScenarios.length})
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead>
                    <tr className="border-b border-[#E3E6E0] text-[10px] text-stone-500 font-sans uppercase">
                      <th className="py-1.5">Name</th>
                      <th className="py-1.5">Energy</th>
                      <th className="py-1.5">Probability</th>
                      <th className="py-1.5">Arrival SoC</th>
                      <th className="py-1.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.savedScenarios.map(sc => (
                      <tr key={sc.id} className="border-b border-stone-100 last:border-none">
                        <td className="py-2 font-sans font-bold text-[#1D2421]">{sc.name}</td>
                        <td className="py-2 text-stone-700">{sc.prediction.meanKwh.toFixed(1)} kWh</td>
                        <td className="py-2">
                          <span className={`font-bold ${
                            sc.confidence.arrivalProbability >= state.confidenceTarget ? 'text-[#0F5D44]' : 'text-[#B3402D]'
                          }`}>
                            {sc.confidence.arrivalProbability.toFixed(0)}%
                          </span>
                        </td>
                        <td className="py-2 text-stone-700">~{sc.confidence.arrivalSocBand.p50Pct}%</td>
                        <td className="py-2 text-right">
                          <button
                            type="button"
                            onClick={() => dispatch({ type: 'DELETE_SCENARIO', payload: sc.id })}
                            aria-label={`Delete scenario ${sc.name}`}
                            className="p-1 text-stone-400 hover:text-rose-600 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* Tornado Chart Sensitivity Analysis */}
          <Card>
            <div className="mb-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[#1D2421]">
                  Sensitivity Analysis (Tornado Chart)
                </h4>
                <DataSourceTag provenance="estimated" />
              </div>
              <p className="text-xs text-[#5A645F]">
                Ranks which variable swings your arrival probability the most on this corridor.
              </p>
            </div>

            <TornadoChart items={tornadoItems} />
          </Card>
        </div>
      </div>
    </div>
  );
};
