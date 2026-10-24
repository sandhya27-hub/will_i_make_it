import React from 'react';

export interface SegmentOption<T extends string | number> {
  value: T;
  label: string;
  sublabel?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

interface SegmentedControlProps<T extends string | number> {
  name: string;
  options: SegmentOption<T>[];
  value: T;
  onChange: (val: T) => void;
  size?: 'sm' | 'md';
  className?: string;
}

export function SegmentedControl<T extends string | number>({
  name,
  options,
  value,
  onChange,
  size = 'md',
  className = '',
}: SegmentedControlProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={name}
      className={`inline-flex p-1 bg-stone-100/90 border border-[#E3E6E0] rounded-xl gap-1 w-full ${className}`}
    >
      {options.map(opt => {
        const isSelected = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            role="radio"
            aria-checked={isSelected}
            disabled={opt.disabled}
            onClick={() => onChange(opt.value)}
            className={`flex-1 flex items-center justify-center gap-1.5 transition-all duration-150 select-none rounded-lg font-medium ${
              size === 'sm' ? 'py-1 text-xs px-2' : 'py-1.5 text-xs px-3'
            } ${
              isSelected
                ? 'bg-white text-[#0F5D44] shadow-sm font-semibold border border-stone-200'
                : 'text-[#5A645F] hover:text-[#1D2421] hover:bg-stone-200/50'
            } ${opt.disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            {opt.icon && <span className="shrink-0">{opt.icon}</span>}
            <span className="truncate">{opt.label}</span>
            {opt.sublabel && (
              <span className="text-[10px] text-stone-500 hidden sm:inline">({opt.sublabel})</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
