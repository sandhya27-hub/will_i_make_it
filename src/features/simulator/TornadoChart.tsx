import React from 'react';

export interface TornadoItem {
  variable: string;
  lowLabel: string;
  highLabel: string;
  probDeltaLow: number;  // e.g. -12.4
  probDeltaHigh: number; // e.g. +8.2
}

interface TornadoChartProps {
  items: TornadoItem[];
}

export const TornadoChart: React.FC<TornadoChartProps> = ({ items }) => {
  // Sort items by total swing range descending
  const sorted = [...items].sort((a, b) => {
    const rangeA = Math.abs(a.probDeltaHigh - a.probDeltaLow);
    const rangeB = Math.abs(b.probDeltaHigh - b.probDeltaLow);
    return rangeB - rangeA;
  });

  const maxSwing = Math.max(
    ...sorted.flatMap(i => [Math.abs(i.probDeltaLow), Math.abs(i.probDeltaHigh)]),
    10
  );

  return (
    <div className="w-full space-y-3">
      <div className="flex items-center justify-between text-xs text-[#5A645F] pb-1 border-b border-[#E3E6E0]">
        <span className="font-semibold text-[#1D2421]">Controllable Factor</span>
        <div className="flex items-center gap-8 font-mono text-[11px]">
          <span className="text-[#B3402D]">&larr; Worst Case Loss</span>
          <span className="text-[#0F5D44]">Best Case Gain &rarr;</span>
        </div>
      </div>

      <div className="space-y-2">
        {sorted.map(item => {
          // Negative swing (left from 50% centerline)
          const leftWidthPct = (Math.abs(Math.min(0, item.probDeltaLow)) / maxSwing) * 50;
          // Positive swing (right from 50% centerline)
          const rightWidthPct = (Math.max(0, item.probDeltaHigh) / maxSwing) * 50;

          return (
            <div key={item.variable} className="p-2.5 bg-stone-50 rounded-xl border border-stone-200 text-xs">
              <div className="flex items-center justify-between mb-1.5 font-medium">
                <span className="font-bold text-[#1D2421]">{item.variable}</span>
                <span className="text-[11px] font-mono text-stone-600">
                  <span className="text-rose-700">{item.probDeltaLow.toFixed(1)}%</span>
                  {' to '}
                  <span className="text-emerald-700">+{item.probDeltaHigh.toFixed(1)}% pts</span>
                </span>
              </div>

              {/* Tornado Diverging Bar */}
              <div className="relative w-full h-4 bg-stone-200/70 rounded-md overflow-hidden flex items-center">
                {/* Center zero line */}
                <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-stone-400 z-10" />

                {/* Left bar (adverse swing) */}
                <div className="w-1/2 flex justify-end h-full">
                  <div
                    className="h-full bg-rose-500 rounded-l-xs transition-all duration-300"
                    style={{ width: `${leftWidthPct}%` }}
                    title={`${item.lowLabel}: ${item.probDeltaLow.toFixed(1)}% probability change`}
                  />
                </div>

                {/* Right bar (favorable swing) */}
                <div className="w-1/2 flex justify-start h-full">
                  <div
                    className="h-full bg-[#10B981] rounded-r-xs transition-all duration-300"
                    style={{ width: `${rightWidthPct}%` }}
                    title={`${item.highLabel}: +${item.probDeltaHigh.toFixed(1)}% probability change`}
                  />
                </div>
              </div>

              <div className="flex justify-between text-[10px] text-stone-500 mt-1">
                <span>{item.lowLabel}</span>
                <span>{item.highLabel}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
