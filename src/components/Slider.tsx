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
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = parseFloat(e.target.value);
    if (!isNaN(raw)) {
      const clamped = Math.min(max, Math.max(min, raw));
      onChange(clamped);
    }
  };

  return (
    <div className={`flex flex-col gap-1.5 ${disabled ? 'opacity-50 pointer-events-none' : ''} ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-gray-800">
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
            aria-label={`${label} value`}
            className="w-16 px-2 py-1 text-right text-sm font-semibold text-gray-900 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-700/30 focus:border-green-700"
          />
          {unit && <span className="text-sm text-gray-600">{unit}</span>}
        </div>
      </div>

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
        className="w-full h-2 bg-gray-200 rounded-md cursor-pointer accent-green-700"
      />

      <div className="flex justify-between items-center text-xs text-gray-500">
        <span>{min}{unit}</span>
        {helperText && <span>{helperText}</span>}
        <span>{max}{unit}</span>
      </div>
    </div>
  );
};
