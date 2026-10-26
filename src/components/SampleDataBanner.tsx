import React, { useState } from 'react';
import { Info, X, CheckCircle2 } from 'lucide-react';

export const SampleDataBanner: React.FC = () => {
  const [showPopover, setShowPopover] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setShowPopover(!showPopover)}
        aria-expanded={showPopover}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-stone-100 hover:bg-stone-200/80 text-stone-700 border border-stone-200 transition-colors cursor-pointer"
        title="View data transparency notes"
      >
        <Info className="w-3.5 h-3.5 text-stone-500" />
        <span>Trip &amp; Model Info</span>
      </button>

      {showPopover && (
        <div
          role="dialog"
          aria-label="Trip and Model Data Transparency"
          className="absolute right-0 top-full mt-2 w-84 p-4 bg-white rounded-xl border border-stone-200 shadow-xl z-50 text-xs text-[#1D2421]"
        >
          <div className="flex items-center justify-between pb-2 border-b border-stone-100 mb-2.5">
            <div className="flex items-center gap-2 font-bold text-stone-900">
              <CheckCircle2 className="w-4 h-4 text-[#0F5D44]" />
              <span>Transparent Highway Energy Model</span>
            </div>
            <button
              type="button"
              onClick={() => setShowPopover(false)}
              aria-label="Close data notice"
              className="text-stone-400 hover:text-stone-700 p-1 rounded-md transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-stone-600 leading-relaxed mb-3">
            This tool provides realistic EV range estimations for major Indian highway corridors using transparent physics and terrain elevation data:
          </p>

          <ul className="space-y-1.5 text-[11px] text-stone-600 list-disc pl-4 mb-3">
            <li>
              <strong>Vehicle profiles:</strong> Realistic battery capacities and baseline consumption for popular Indian EVs (Tata Nexon, Punch, MG ZS, Ather, etc.).
            </li>
            <li>
              <strong>Highway topography:</strong> Actual elevation profiles across ghat sections (such as Western Ghats, Lonavala Ghat, Coorg).
            </li>
            <li>
              <strong>Weather &amp; A/C:</strong> Real-time Indian ambient temperatures and wind conditions factoring into cabin cooling and aerodynamic drag.
            </li>
            <li>
              <strong>Privacy first:</strong> Pure client-side calculations with zero invasive GPS or CAN-bus tracking.
            </li>
          </ul>

          <div className="bg-emerald-50 rounded-lg p-2.5 border border-emerald-200 text-emerald-900 text-[11px] font-medium">
            Designed for realistic highway trip planning with reliable safety buffers.
          </div>
        </div>
      )}
    </div>
  );
};
