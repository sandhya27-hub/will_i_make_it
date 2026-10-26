import React, { ReactNode } from 'react';

interface StatProps {
  label: string;
  value: ReactNode;
  unit?: string;
  subtext?: string;
  provenance?: string;
  icon?: ReactNode;
  variant?: 'default' | 'positive' | 'warning' | 'negative';
}

export const Stat: React.FC<StatProps> = ({
  label,
  value,
  unit,
  subtext,
  icon,
  variant = 'default',
}) => {
  const valueColor = {
    default: 'text-stone-900',
    positive: 'text-[#0F5D44]',
    warning: 'text-amber-800',
    negative: 'text-rose-700',
  }[variant];

  return (
    <div className="flex flex-col bg-white p-3 rounded-xl border border-stone-200 shadow-xs">
      <div className="flex items-center text-xs text-stone-500 font-medium mb-1 gap-1">
        {icon && <span className="text-stone-400">{icon}</span>}
        <span className="truncate">{label}</span>
      </div>
      <div className="flex items-baseline gap-1 mt-0.5">
        <span className={`text-xl sm:text-2xl font-bold tracking-tight font-mono ${valueColor}`}>
          {value}
        </span>
        {unit && <span className="text-xs text-stone-500 font-medium">{unit}</span>}
      </div>
      {subtext && <div className="text-[11px] text-stone-500 mt-1 leading-normal">{subtext}</div>}
    </div>
  );
};
