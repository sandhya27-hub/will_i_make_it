import React, { useState } from 'react';
import { Database, ShieldAlert, X } from 'lucide-react';

export const SampleDataBanner: React.FC = () => {
  const [showPopover, setShowPopover] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setShowPopover(!showPopover)}
        aria-expanded={showPopover}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-stone-100 hover:bg-stone-200 border border-stone-300 text-stone-700 transition-colors cursor-pointer"
      >
        <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
        <span>Sample Data Mode</span>
      </button>

      {showPopover && (
        <div
          role="dialog"
          aria-label="Sample Data Mode Details"
          className="absolute right-0 top-full mt-2 w-80 p-4 bg-white rounded-2xl border border-[#E3E6E0] shadow-xl z-50 text-xs text-[#1D2421]"
        >
          <div className="flex items-center justify-between pb-2 border-b border-stone-100 mb-2.5">
            <div className="flex items-center gap-1.5 font-bold text-stone-800">
              <ShieldAlert className="w-4 h-4 text-amber-600 stroke-[2]" />
              <span>Sample Data Integrity Notice</span>
            </div>
            <button
              type="button"
              onClick={() => setShowPopover(false)}
              aria-label="Close sample data notice"
              className="text-stone-400 hover:text-stone-700 p-0.5 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-stone-600 leading-relaxed mb-3">
            This application runs in an honest, self-contained environment without paid APIs or external telemetry tracking:
          </p>

          <ul className="space-y-1.5 text-[11px] text-stone-600 list-disc pl-4 mb-3">
            <li>
              <strong>Vehicle specs:</strong> Approximate typical pack capacities and baselines for popular Indian EVs.
            </li>
            <li>
              <strong>Topography & routes:</strong> Representative elevations and distances for major corridors.
            </li>
            <li>
              <strong>Charger status:</strong> Synthesized station operational states (never implied to be live data).
            </li>
            <li>
              <strong>Arrival probability:</strong> Derived from a parametric physics model (uncalibrated to real CAN bus data).
            </li>
          </ul>

          <div className="bg-amber-50 rounded-xl p-2.5 border border-amber-200 text-amber-900 text-[11px]">
            No live telemetry is active. All components carry visible provenance tags.
          </div>
        </div>
      )}
    </div>
  );
};
