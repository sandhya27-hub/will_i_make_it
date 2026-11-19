import React from 'react';
import { Card } from '../../components/Card';

export const AboutView: React.FC = () => {
  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">About Will I Make It?</h1>
        <p className="text-sm text-gray-600 mt-1">
          A straightforward trip range checker built for Indian electric car and two-wheeler drivers.
        </p>
      </div>

      <Card className="space-y-3 text-sm text-gray-700 leading-relaxed">
        <h2 className="text-base font-bold text-gray-900">Why this app exists</h2>
        <p>
          Dashboard range estimates often assume flat roads and ideal temperatures. On Indian highways, steep ghat climbs, summer heat, air conditioning, passengers, and headwinds all change how much battery you actually use.
        </p>
        <p>
          This app gives a realistic estimate of whether you can reach your destination with a safe battery buffer—or if you should plan a quick charging stop on the way.
        </p>
      </Card>

      <Card className="space-y-3 text-sm text-gray-700">
        <h2 className="text-base font-bold text-gray-900">What it takes into account</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong>Vehicle battery &amp; efficiency:</strong> Typical pack size and Wh/km consumption for popular Indian EVs.</li>
          <li><strong>Hills &amp; ghats:</strong> Extra energy needed on uphill climbs, and battery recovered via regenerative braking downhill.</li>
          <li><strong>Live route weather:</strong> Real-time temperature and wind speed along the corridor fetched from the Open-Meteo API.</li>
          <li><strong>AC &amp; passenger load:</strong> Cooling compressor power and total vehicle weight.</li>
        </ul>
      </Card>

      <Card className="space-y-2 text-sm text-gray-700">
        <h2 className="text-base font-bold text-gray-900">Data note</h2>
        <p>
          Live temperature and wind come from Open-Meteo. Vehicle specs, highway routes, and charging station statuses use a representative sample dataset for trip planning and should always be verified against your dashboard before driving.
        </p>
      </Card>
    </div>
  );
};
