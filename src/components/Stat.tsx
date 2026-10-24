import React, { ReactNode } from 'react';
import { DataSourceTag } from './DataSourceTag';
import { Provenance } from '../domain/types';

interface StatProps {
  label: string;
  value: ReactNode;
  unit?: string;
  subtext?: string;
  provenance?: Provenance | 'estimated';
  icon?: ReactNode;
  variant?: 'default' | 'positive' | 'warning' | 'negative';
}

export const Stat: React.FC<StatProps> = ({
  label,
  value,
  unit,
  subtext,
  provenance,
  icon,
  variant = 'default',
}) => {
  const valueColor = {
    default: 'text-[#1D2421]',
    positive: 'text-[#0F5D44]',
    warning: 'text-amber-800',
    negative: 'text-[#B3402D]',
  }[variant];

  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center justify-between text-xs text-[#5A645F] font-medium mb-1 gap-1">
        <span className="flex items-center gap-1.5 truncate max-w-[140px]">
          {icon && <span className="text-[#5A645F]">{icon}</span>}
          {label}
        </span>
        {provenance && <DataSourceTag provenance={provenance} className="scale-90 origin-right" />}
      </div>
      <div className="flex items-baseline gap-1">
        <span className={`text-2xl font-bold tracking-tight font-mono ${valueColor}`}>
          {value}
        </span>
        {unit && <span className="text-xs text-[#5A645F] font-medium">{unit}</span>}
      </div>
      {subtext && <div className="text-[11px] text-[#5A645F] mt-1 leading-normal">{subtext}</div>}
    </div>
  );
};
