import React from 'react';
import { Card } from '../../components/Card';
import { DataSourceTag } from '../../components/DataSourceTag';
import { Provenance } from '../../domain/types';

interface FactorCardProps {
  title: string;
  energyKwh: number;
  percentageOfBaseline: number;
  formula: string;
  assumption: string;
  provenance: Provenance | 'estimated';
  userControllable: boolean;
  notes: string;
}

export const FactorCard: React.FC<FactorCardProps> = ({
  title,
  energyKwh,
  percentageOfBaseline,
  formula,
  assumption,
  provenance,
  userControllable,
  notes,
}) => {
  const isNegative = energyKwh < 0;

  return (
    <Card className="flex flex-col justify-between text-xs space-y-3">
      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="font-bold text-[#1D2421] text-sm">{title}</span>
          <div className="flex items-center gap-1.5">
            {userControllable ? (
              <DataSourceTag provenance="user-entered" label="Directly Entered" />
            ) : (
              <DataSourceTag provenance={provenance} />
            )}
          </div>
        </div>

        <div className="flex items-baseline gap-2 mb-2">
          <span
            className={`font-mono font-extrabold text-base ${
              isNegative ? 'text-emerald-700' : 'text-[#1D2421]'
            }`}
          >
            {isNegative ? '' : '+'}{energyKwh.toFixed(2)} kWh
          </span>
          <span className="text-[11px] text-stone-500 font-mono">
            ({percentageOfBaseline > 0 ? '+' : ''}{percentageOfBaseline.toFixed(1)}% of baseline)
          </span>
        </div>

        <p className="text-stone-600 leading-relaxed text-[11px] mb-3">{notes}</p>
      </div>

      <div className="pt-2.5 border-t border-stone-100 space-y-1.5 bg-stone-50/70 -mx-5 -mb-5 p-3 rounded-b-2xl">
        <div className="flex items-start gap-1 font-mono text-[10px] text-stone-700">
          <span className="text-stone-400 font-sans">Formula:</span>
          <span className="bg-white px-1.5 py-0.5 rounded border border-stone-200 text-stone-800 font-semibold truncate">
            {formula}
          </span>
        </div>

        <div className="flex items-start gap-1 text-[10px] text-stone-500">
          <span className="text-stone-400">Assumption:</span>
          <span>{assumption}</span>
        </div>
      </div>
    </Card>
  );
};
