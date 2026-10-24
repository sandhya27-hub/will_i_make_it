import React, { useState } from 'react';
import { Info } from 'lucide-react';

interface TooltipProps {
  content: React.ReactNode;
  title?: string;
  children?: React.ReactNode;
}

export const Tooltip: React.FC<TooltipProps> = ({ content, title, children }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <span className="relative inline-flex items-center ml-1">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        onMouseEnter={() => setIsOpen(true)}
        onMouseLeave={() => setIsOpen(false)}
        aria-label={title || 'More information'}
        className="text-[#5A645F] hover:text-[#0F5D44] p-0.5 rounded focus:outline-none focus:ring-1 focus:ring-[#0F5D44]"
      >
        {children || <Info className="w-3.5 h-3.5 stroke-[2]" />}
      </button>

      {isOpen && (
        <div
          role="tooltip"
          className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3 bg-[#1D2421] text-white text-xs rounded-xl shadow-xl border border-stone-700 pointer-events-none transition-all duration-150 animate-in fade-in"
        >
          {title && <div className="font-semibold text-emerald-300 mb-1">{title}</div>}
          <div className="leading-relaxed text-stone-200">{content}</div>
          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[#1D2421]" />
        </div>
      )}
    </span>
  );
};
