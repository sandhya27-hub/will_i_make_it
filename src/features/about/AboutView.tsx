import React from 'react';
import { Card } from '../../components/Card';
import { DataSourceTag } from '../../components/DataSourceTag';
import { Badge } from '../../components/Badge';
import { CALIBRATION_STATUS, DATASET_PROVENANCE_INFO } from '../../data/calibrationRoadmap';
import { DEFAULT_ASSUMPTIONS } from '../../domain/energyModel';
import {
  ShieldAlert,
  CheckCircle2,
  Circle,
  FileCode2,
  HelpCircle,
  AlertTriangle,
  GitBranch,
  BookOpen,
} from 'lucide-react';

export const AboutView: React.FC = () => {
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-[#E3E6E0] space-y-2">
        <div className="flex items-center gap-2">
          <h2 className="text-xl font-bold text-[#1D2421]">Data &amp; Model Architecture Transparency</h2>
          <Badge variant="caution" size="sm">
            Uncalibrated v0
          </Badge>
          <DataSourceTag provenance="simulated" label="Transparent Spec" />
        </div>
        <p className="text-xs text-[#5A645F] leading-relaxed">
          "Will I Make It?" is designed on complete scientific honesty. We do not fabricate live telemetry, and we never present unverified statistical numbers as ground truth. Below is the complete physics specification, assumption parameter table, and calibration roadmap.
        </p>
      </div>

      {/* Model Calibration Status Panel */}
      <Card className="border-l-4 border-l-amber-500 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#E3E6E0]">
          <div>
            <span className="text-[10px] font-bold tracking-wider text-amber-800 uppercase">
              Current Calibration Status
            </span>
            <h3 className="text-base font-bold text-[#1D2421] mt-0.5">
              {CALIBRATION_STATUS.statusLabel}
            </h3>
          </div>
          <Badge variant="caution" size="md">
            Roadmap in Progress
          </Badge>
        </div>

        <p className="text-xs text-stone-700 leading-relaxed bg-amber-50/70 p-3.5 rounded-xl border border-amber-200">
          {CALIBRATION_STATUS.explanation}
        </p>

        {/* Roadmap Checklist */}
        <div>
          <h4 className="text-xs font-bold text-[#1D2421] uppercase tracking-wider mb-2.5">
            5-Stage Telemetry Calibration Roadmap (Planned Milestones)
          </h4>
          <div className="space-y-2">
            {CALIBRATION_STATUS.roadmapChecklist.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-start gap-3 p-3 bg-stone-50 rounded-xl border border-stone-200 text-xs"
              >
                <div className="mt-0.5 shrink-0 text-stone-400">
                  <Circle className="w-4 h-4 stroke-[2]" />
                </div>
                <div>
                  <div className="font-bold text-[#1D2421]">
                    Stage {idx + 1}: {item.title}
                  </div>
                  <div className="text-[11px] text-stone-600 mt-0.5 leading-relaxed">
                    {item.description}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Core Energy Equations Table */}
      <Card className="space-y-4">
        <div>
          <h3 className="text-sm font-bold text-[#1D2421]">
            Physics-Based Tractive Power Formulation (v0)
          </h3>
          <p className="text-xs text-[#5A645F]">
            Newtonian mechanics evaluated per route segment, then summed into an uncertainty distribution.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
          <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-1.5">
            <span className="font-bold text-[#1D2421] font-sans block">1. Rolling Resistance Force</span>
            <div className="bg-white p-2 rounded-lg border border-stone-200 text-stone-800 font-semibold text-center">
              F_rr = Crr · m_total · g · cos(θ)
            </div>
            <p className="text-[10px] text-stone-500 font-sans leading-normal">
              Scales directly with total vehicle curb weight plus passenger/luggage payload and road surface roughness.
            </p>
          </div>

          <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-1.5">
            <span className="font-bold text-[#1D2421] font-sans block">2. Aerodynamic Drag Force</span>
            <div className="bg-white p-2 rounded-lg border border-stone-200 text-stone-800 font-semibold text-center">
              F_aero = 0.5 · ρ_air · CdA · v²
            </div>
            <p className="text-[10px] text-stone-500 font-sans leading-normal">
              Speed squared (v²) aerodynamic penalty. Air density (ρ_air) adjusted by ambient temperature.
            </p>
          </div>

          <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-1.5">
            <span className="font-bold text-[#1D2421] font-sans block">3. Grade Potential Energy</span>
            <div className="bg-white p-2 rounded-lg border border-stone-200 text-stone-800 font-semibold text-center">
              E_grade = (m · g · Δh) / η_drive  [Climb]
            </div>
            <p className="text-[10px] text-stone-500 font-sans leading-normal">
              Downhill descents invert potential energy into pack recharge via regenerative efficiency (η_regen).
            </p>
          </div>

          <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-1.5">
            <span className="font-bold text-[#1D2421] font-sans block">4. Uncertainty CDF Formulation</span>
            <div className="bg-white p-2 rounded-lg border border-stone-200 text-stone-800 font-semibold text-center">
              P_arrival = Φ( (E_usable - E_reserve - μ) / σ )
            </div>
            <p className="text-[10px] text-stone-500 font-sans leading-normal">
              Gaussian CDF calculated using Abramowitz &amp; Stegun approximation with composite parameter variance.
            </p>
          </div>
        </div>
      </Card>

      {/* Assumptions Table */}
      <Card className="space-y-4">
        <div>
          <h3 className="text-sm font-bold text-[#1D2421]">
            Standard Model Assumptions (User Visible &amp; Transparent)
          </h3>
          <p className="text-xs text-[#5A645F]">
            Every parameter listed below is an assumed physical constant in v0.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-[#E3E6E0] text-[10px] text-stone-500 font-sans uppercase">
                <th className="py-2">Parameter</th>
                <th className="py-2">Value</th>
                <th className="py-2">Unit</th>
                <th className="py-2">Status</th>
                <th className="py-2 font-sans">Engineering Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              <tr>
                <td className="py-2 font-bold text-[#1D2421]">Drivetrain Efficiency</td>
                <td className="py-2">{DEFAULT_ASSUMPTIONS.drivetrainEfficiency}</td>
                <td className="py-2">Ratio</td>
                <td className="py-2"><span className="text-[10px] bg-stone-100 px-1.5 py-0.5 rounded text-stone-600">Assumed</span></td>
                <td className="py-2 font-sans text-stone-600">Inverter, motor, and single-speed reduction gear losses.</td>
              </tr>
              <tr>
                <td className="py-2 font-bold text-[#1D2421]">Car Regen Efficiency</td>
                <td className="py-2">{DEFAULT_ASSUMPTIONS.regenEfficiencyCar}</td>
                <td className="py-2">Ratio</td>
                <td className="py-2"><span className="text-[10px] bg-stone-100 px-1.5 py-0.5 rounded text-stone-600">Assumed</span></td>
                <td className="py-2 font-sans text-stone-600">Kinetic conversion minus battery acceptance rate limit.</td>
              </tr>
              <tr>
                <td className="py-2 font-bold text-[#1D2421]">2-Wheeler Regen Efficiency</td>
                <td className="py-2">{DEFAULT_ASSUMPTIONS.regenEfficiency2W}</td>
                <td className="py-2">Ratio</td>
                <td className="py-2"><span className="text-[10px] bg-stone-100 px-1.5 py-0.5 rounded text-stone-600">Assumed</span></td>
                <td className="py-2 font-sans text-stone-600">Reduced regen on 2W rear wheels to prevent rear-wheel lockup.</td>
              </tr>
              <tr>
                <td className="py-2 font-bold text-[#1D2421]">HVAC Power (Medium)</td>
                <td className="py-2">{DEFAULT_ASSUMPTIONS.hvacPowerKw.medium}</td>
                <td className="py-2">kW</td>
                <td className="py-2"><span className="text-[10px] bg-stone-100 px-1.5 py-0.5 rounded text-stone-600">Assumed</span></td>
                <td className="py-2 font-sans text-stone-600">Scroll compressor + cabin blower draw at 32°C ambient.</td>
              </tr>
              <tr>
                <td className="py-2 font-bold text-[#1D2421]">Rough Road Crr Multiplier</td>
                <td className="py-2">{DEFAULT_ASSUMPTIONS.crrMultiplier.rough}x</td>
                <td className="py-2">Factor</td>
                <td className="py-2"><span className="text-[10px] bg-stone-100 px-1.5 py-0.5 rounded text-stone-600">Assumed</span></td>
                <td className="py-2 font-sans text-stone-600">Potholed and unpaved Indian highway sections.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      {/* Dataset Provenance Table */}
      <Card className="space-y-4">
        <div>
          <h3 className="text-sm font-bold text-[#1D2421]">Data Sources &amp; Provenance Registry</h3>
          <p className="text-xs text-[#5A645F]">
            Explicit breakdown of current sample data versus upcoming live API integration replacements.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E3E6E0] text-[10px] text-stone-500 uppercase">
                <th className="py-2">Dataset</th>
                <th className="py-2">Current Provenance</th>
                <th className="py-2">Underlying Source</th>
                <th className="py-2">Future Live Replacement API</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {DATASET_PROVENANCE_INFO.map(ds => (
                <tr key={ds.name}>
                  <td className="py-2.5 font-bold text-[#1D2421]">{ds.name}</td>
                  <td className="py-2.5">
                    <DataSourceTag provenance="simulated" label={ds.provenance} />
                  </td>
                  <td className="py-2.5 text-stone-600 text-[11px]">{ds.source}</td>
                  <td className="py-2.5 text-emerald-900 font-medium text-[11px]">{ds.replaceableWith}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Known Limitations List */}
      <Card className="space-y-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-700" />
          <h3 className="text-sm font-bold text-[#1D2421]">Known v0 Limitations</h3>
        </div>

        <ul className="text-xs text-stone-600 space-y-1.5 list-disc pl-5 leading-relaxed">
          <li><strong>No Live CAN-bus Telemetry:</strong> Arrival probabilities are parametric models, not empirical fits on your specific battery chemistry.</li>
          <li><strong>Simplified Battery Thermal Model:</strong> Internal resistance is modeled with piecewise ambient temperature heuristics, without dynamic internal pack temperature differential equations.</li>
          <li><strong>Static Highway Traffic Profiles:</strong> Stop-and-go congestion is modeled via segment traffic tiers rather than live satellite vehicle speed probes.</li>
          <li><strong>Charger Status:</strong> Charger availability is synthesized sample data; do not rely on it as live real-time station occupancy.</li>
        </ul>
      </Card>
    </div>
  );
};
