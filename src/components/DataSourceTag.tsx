import React from 'react';
import { Provenance } from '../domain/types';

interface DataSourceTagProps {
  provenance: Provenance | 'estimated';
  label?: string;
  className?: string;
  showDot?: boolean;
}

export const DataSourceTag: React.FC<DataSourceTagProps> = ({
  provenance,
  label,
  className = '',
}) => {
  const configs: Record<
    Provenance | 'estimated',
    { text: string; title: string }
  > = {
    simulated: {
      text: label || 'Highway profile data',
      title: 'Topography and distances based on Indian highway corridor surveys',
    },
    'user-entered': {
      text: label || 'Your settings',
      title: 'Calculated using your custom trip inputs and sliders',
    },
    external: {
      text: label || 'Standard reference',
      title: 'Derived from manufacturer specifications and highway weather references',
    },
    measured: {
      text: label || 'Calibrated reference',
      title: 'Verified against EV road test data',
    },
    estimated: {
      text: label || 'Energy calculation',
      title: 'Calculated using vehicle mass, aerodynamics, elevation, and climate',
    },
  };

  const c = configs[provenance] || configs.simulated;

  return (
    <span
      title={c.title}
      className={`text-[11px] text-stone-500 font-medium tracking-normal select-none ${className}`}
    >
      <span className="text-stone-400 mr-1">·</span>
      {c.text}
    </span>
  );
};
