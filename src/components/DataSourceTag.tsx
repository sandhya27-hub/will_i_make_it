import React from 'react';
import { Provenance } from '../domain/types';

interface DataSourceTagProps {
  provenance: Provenance | 'estimated';
  label?: string;
  className?: string;
}

export const DataSourceTag: React.FC<DataSourceTagProps> = ({
  provenance,
  label,
  className = '',
}) => {
  const configs: Record<
    Provenance | 'estimated',
    { text: string; bg: string; textCol: string; border: string; title: string }
  > = {
    simulated: {
      text: label || 'Simulated Data',
      bg: 'bg-stone-100',
      textCol: 'text-stone-600',
      border: 'border-stone-300',
      title: 'Synthesized parametric scenario data for demonstration (uncalibrated)',
    },
    'user-entered': {
      text: label || 'User Entered',
      bg: 'bg-emerald-50',
      textCol: 'text-emerald-800',
      border: 'border-emerald-200',
      title: 'Configured directly by you via slider or input field',
    },
    external: {
      text: label || 'External Reference',
      bg: 'bg-blue-50',
      textCol: 'text-blue-700',
      border: 'border-blue-200',
      title: 'Derived from manufacturer brochures or highway topographical references',
    },
    measured: {
      text: label || 'Measured Telemetry',
      bg: 'bg-purple-50',
      textCol: 'text-purple-700',
      border: 'border-purple-200',
      title: 'Measured directly on physical vehicle hardware',
    },
    estimated: {
      text: label || 'Model Estimate',
      bg: 'bg-amber-50',
      textCol: 'text-amber-800',
      border: 'border-amber-200',
      title: 'Predicted by physics-based tractive power energy model v0',
    },
  };

  const c = configs[provenance] || configs.simulated;

  return (
    <span
      title={c.title}
      className={`inline-flex items-center text-[10px] uppercase font-mono tracking-wider px-1.5 py-0.5 rounded border ${c.bg} ${c.textCol} ${c.border} shrink-0 select-none ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full mr-1 bg-current opacity-70" />
      {c.text}
    </span>
  );
};
