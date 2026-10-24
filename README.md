# Will I Make It? — Indian EV Range & Arrival Probability Engine

A routing and energy-prediction product for Indian electric vehicle drivers (cars and two-wheelers) that expresses reachability as an **arrival probability** rather than an optimistic single dashboard range number.

## Core Architectural Principle
Never present a route as safe merely because its mean energy requirement is below the available battery energy. Safety is judged by the statistical **arrival probability** against the user's chosen confidence target (e.g. 90% or 95%).

---

## Extension Points & Next Implementation Stages

All domain logic, service providers, and models are isolated in `/src/domain` and `/src/services` behind typed asynchronous interfaces. The next implementation stages are designed to swap in without rebuilding the frontend:

### 1. Calibrated Energy Model from Real-World Telemetry
- **File**: `/src/domain/energyModel.ts`
- **Extension Point**: `telemetryCalibrationScalar` and regression parameters
- **Next Stage**: Ingest CAN bus / OBD-II telemetry streams (voltage, instantaneous power, pack temperature) across varied ambient conditions. Fit empirical Drag Area ($C_d A$), Rolling Resistance ($C_{rr}$), drivetrain conversion efficiency, and HVAC power curves via non-linear regression.

### 2. Confidence-Based Multi-Stop Route Optimization
- **File**: `/src/state/storeContext.tsx` & `/src/domain/confidence.ts`
- **Extension Point**: `RouteStopPlan` generator
- **Next Stage**: Multi-leg dynamic programming optimization that automatically calculates optimal charging stops, arrival SoC, and departure targets so every leg meets the user's confidence target while minimizing total trip time (driving + charging).

### 3. Crowdsourced Charger Reliability Scoring (OCPI 2.2)
- **File**: `/src/domain/chargerReliability.ts` & `/src/services/interfaces.ts`
- **Extension Point**: `ChargerProvider` & `calculateReliabilityScore`
- **Next Stage**: Replace static sample dataset with Open Charge Point Interface (OCPI 2.2) feeds and crowdsourced community check-ins from Indian CPOs (Tata Power, Jio-bp Pulse, Statiq, Zeon, Ather Grid, Bolt.Earth). Apply Bayesian uptime scoring based on live connector heartbeat history.

### 4. Real Map & Routing Provider Integration
- **File**: `/src/services/sampleDataService.ts`
- **Extension Point**: `RouteProvider.getRoutes()`
- **Next Stage**: Connect live routing engines (e.g., Mapbox Directions API, Google Maps Platform Routes API) with live digital terrain elevation profiles (SRTM/Mapbox Terrain RGB) to generate high-resolution segment gradients dynamically.

### 5. Live Weather & Traffic Feeds
- **File**: `/src/domain/energyModel.ts`
- **Extension Point**: `WeatherCondition` & `TrafficLevel` ingestion
- **Next Stage**: Connect Open-Meteo or IMD (India Meteorological Department) hourly weather APIs (ambient temperature, wind speed, relative humidity) and real-time traffic congestion matrix APIs (TomTom / Google Traffic) to dynamically scale tractive resistance per segment.

---

## Running and Verifying
- Dev server: `npm run dev` (Port 3000)
- Unit tests: `npx --yes tsx --test src/domain/energyModel.test.ts`
- Typecheck & Build: `npm run build`
