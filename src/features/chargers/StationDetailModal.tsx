import React, { useState } from 'react';
import { Charger } from '../../domain/types';
import { Modal } from '../../components/Modal';
import { Slider } from '../../components/Slider';
import { estimateChargeSession } from '../../domain/chargerReliability';
import { formatInr, formatMinutes } from '../../domain/format';

interface StationDetailModalProps {
  charger: Charger | null;
  onClose: () => void;
  onAddStop: (stationId: string, targetSoc: number) => void;
  onRemoveStop: (stationId: string) => void;
  isAddedAsStop: boolean;
  vehicleBatteryCapacityKwh: number;
  vehicleUsableFraction: number;
  vehicleMaxChargeKw: number;
  arrivalSocAtStationPct: number;
}

export const StationDetailModal: React.FC<StationDetailModalProps> = ({
  charger,
  onClose,
  onAddStop,
  onRemoveStop,
  isAddedAsStop,
  vehicleBatteryCapacityKwh,
  vehicleUsableFraction,
  vehicleMaxChargeKw,
  arrivalSocAtStationPct,
}) => {
  const [targetSocPct, setTargetSocPct] = useState(80);

  if (!charger) return null;

  const maxStationKw = Math.max(...charger.connectors.map(c => c.powerKw), 0);

  const session = estimateChargeSession(
    vehicleBatteryCapacityKwh,
    vehicleUsableFraction,
    vehicleMaxChargeKw,
    maxStationKw,
    arrivalSocAtStationPct,
    targetSocPct,
    charger.pricePerKwhInr
  );

  return (
    <Modal
      isOpen={!!charger}
      onClose={onClose}
      title={charger.name}
      subtitle={`${charger.operatorName} · KM ${charger.kmAlongRoute}`}
      maxWidth="md"
    >
      <div className="space-y-4 text-sm">
        <div className="p-3 bg-gray-50 border border-gray-200 rounded-md space-y-1 text-xs text-gray-700">
          <div><strong>Location:</strong> {charger.locationDescription}</div>
          <div><strong>Open Hours:</strong> {charger.openingHours}</div>
          <div><strong>Price:</strong> {formatInr(charger.pricePerKwhInr)} / kWh</div>
          {charger.accessibilityNotes && (
            <div><strong>Notes:</strong> {charger.accessibilityNotes}</div>
          )}
        </div>

        <div className="space-y-3 p-3.5 border border-gray-200 rounded-md">
          <h4 className="text-sm font-bold text-gray-900">Estimate Charging Time &amp; Cost</h4>
          <p className="text-xs text-gray-600">
            Estimated battery when you reach this station: <strong>~{arrivalSocAtStationPct}%</strong>
          </p>

          <Slider
            id="target-soc-slider"
            label="Charge Battery Up To"
            value={targetSocPct}
            min={Math.max(25, arrivalSocAtStationPct + 5)}
            max={100}
            step={5}
            unit="%"
            helperText="80% is usually fastest on DC fast chargers"
            onChange={setTargetSocPct}
          />

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
              <span className="text-xs text-gray-500 block">Estimated Time</span>
              <span className="text-base font-bold text-green-700">
                {formatMinutes(session.chargeTimeMinutes)}
              </span>
            </div>

            <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
              <span className="text-xs text-gray-500 block">Estimated Cost</span>
              <span className="text-base font-bold text-gray-900">
                {formatInr(session.costInr)}
              </span>
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-gray-200 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium text-gray-700 border border-gray-300 bg-white hover:bg-gray-50 rounded-md cursor-pointer"
          >
            Close
          </button>

          {isAddedAsStop ? (
            <button
              type="button"
              onClick={() => {
                onRemoveStop(charger.id);
                onClose();
              }}
              className="px-3.5 py-2 text-xs font-semibold bg-red-600 hover:bg-red-700 text-white rounded-md cursor-pointer"
            >
              Remove Stop
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onAddStop(charger.id, targetSocPct);
                onClose();
              }}
              className="px-3.5 py-2 text-xs font-semibold bg-green-700 hover:bg-green-800 text-white rounded-md cursor-pointer"
            >
              Add Charging Stop
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
};
