import React, { useState } from 'react';
import { Target, Zap, ShieldCheck, ArrowRight, X } from 'lucide-react';

interface FirstRunGuideProps {
  onDismiss: () => void;
}

export const FirstRunGuide: React.FC<FirstRunGuideProps> = ({ onDismiss }) => {
  const [step, setStep] = useState(1);

  const steps = [
    {
      icon: <Target className="w-5 h-5 text-[#0F5D44]" />,
      title: '1. Probability, Not a Single Range Number',
      content:
        'Standard dashboard range numbers lie because real conditions fluctuate. "Will I Make It?" computes arrival probability as a confidence distribution, accounting for hills, headwind, traffic, and reserve margins.',
    },
    {
      icon: <Zap className="w-5 h-5 text-[#0F5D44]" />,
      title: '2. Physics-Based Indian Corridors',
      content:
        'From the Western Ghat climbs to hot highway expressways, every trip segment tracks rolling resistance, aerodynamic drag, cabin AC, payload, and regenerative braking along realistic Indian highway profiles.',
    },
    {
      icon: <ShieldCheck className="w-5 h-5 text-[#0F5D44]" />,
      title: '3. Complete Transparency & Provenance',
      content:
        'Every number indicates whether it is User-Entered, Model Estimated, or Simulated Data. No paid APIs, no fabricated live telemetry—an honest engineering tool built for Indian EV drivers.',
    },
  ];

  const current = steps[step - 1];

  return (
    <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-4 sm:p-5 mb-6 text-[#1D2421] transition-all">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-emerald-100 rounded-xl shrink-0">{current.icon}</div>
          <h4 className="text-sm font-bold text-[#0F5D44]">{current.title}</h4>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss first-run guide"
          className="text-stone-400 hover:text-stone-700 p-1 rounded-lg hover:bg-emerald-100/50"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs text-stone-700 mt-2 leading-relaxed pl-1 sm:pl-10">
        {current.content}
      </p>

      <div className="flex items-center justify-between mt-3 pt-2 border-t border-emerald-100 sm:pl-10">
        <div className="flex gap-1.5">
          {steps.map((_, idx) => (
            <span
              key={idx}
              className={`w-2 h-2 rounded-full transition-colors ${
                step === idx + 1 ? 'bg-[#0F5D44]' : 'bg-emerald-200'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep(s => s + 1)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F5D44] hover:text-[#0b4734] px-2.5 py-1 rounded-lg hover:bg-emerald-100"
            >
              <span>Next</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onDismiss}
              className="text-xs font-bold bg-[#0F5D44] text-white px-3 py-1 rounded-lg hover:bg-[#0b4734] shadow-xs"
            >
              Got it
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
