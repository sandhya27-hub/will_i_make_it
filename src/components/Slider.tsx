import React from 'react';

interface SliderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  helperText?: string;
  onChange: (val: number) => void;
  disabled?: boolean;
  className?: string;
}

export const Slider: React.FC<SliderProps> = ({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  helperText,
  onChange,
  disabled = false,
  className = '',
}) => {
  const percentage = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = parseFloat(e.target.value);
    if (!isNaN(raw)) {
      const clamped = Math.min(max, Math.max(min, raw));
      onChange(clamped);
    }
  };

  return (
    <div className={`flex flex-col gap-1.5 ${disabled ? 'opacity-50 pointer-events-none' : ''} ${className}`}>
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-xs font-semibold text-[#1D2421]">
          {label}
        </label>
        <div className="flex items-center gap-1">
          <input
            type="number"
            id={`${id}-num`}
            value={value}
            min={min}
            max={max}
            step={step}
            onChange={handleInputChange}
            disabled={disabled}
            aria-label={`${label} numeric value`}
            className="w-16 px-1.5 py-0.5 text-right font-mono text-xs font-bold bg-stone-50 border border-[#E3E6E0] rounded-md focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0F5D44]"
          />
          {unit && <span className="text-xs text-[#5A645F] font-medium">{unit}</span>}
        </div>
      </div>

      <div className="relative flex items-center h-5">
        <input
          type="range"
          id={id}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={e => onChange(parseFloat(e.target.value))}
          disabled={disabled}
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          className="w-full h-1.5 bg-[#E3E6E0] rounded-lg appearance-none cursor-pointer accent-[#0F5D44] focus:outline-none focus:ring-2 focus:ring-[#0F5D44]/30"
          style={{
            background: `linear-gradient(to right, #0F5D44 0%, #0F5D44 ${percentage}%, #E3E6E0 ${percentage}%, #E3E6E0 100%)`,
          }}
        />
      </div>

      <div className="flex justify-between items-center text-[10px] text-[#5A645F]">
        <span>{min}{unit}</span>
        {helperText && <span className="text-stone-500 italic">{helperText}</span>}
        <span>{max}{unit}</span>
      </div>
    </div>
  );
};
