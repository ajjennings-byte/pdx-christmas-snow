import React, { useState } from 'react';
import { getLocationById } from '../config/locations';
import { MetroWeatherDataset } from '../types/weather';
import { AtmosphereCrossSection } from './AtmosphereCrossSection';
import { EnsemblePlumeChart } from './EnsemblePlumeChart';
import { MeteogramBasicGrid } from './MeteogramBasicGrid';

interface CompareForecastsSuiteProps {
  dataset: MetroWeatherDataset;
  selectedLocationId: string;
  useWetBulb: boolean;
}

export const CompareForecastsSuite: React.FC<CompareForecastsSuiteProps> = ({
  dataset,
  selectedLocationId,
  useWetBulb,
}) => {
  const [activeTab, setActiveTab] = useState<'basic' | 'clouds' | 'ensemble'>('basic');
  const location = getLocationById(selectedLocationId);
  const bundle = dataset.locations[selectedLocationId];

  if (!bundle) return null;

  return (
    <section className="rounded-[26px] bg-[#17191e] p-5 sm:p-6">
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-white">
            Model Comparison · {location.name}
          </h2>
          <p className="text-xs text-zinc-400">
            Compare all 9 operational models side-by-side, inspect freezing levels, or check the
            122-run ensemble spread
          </p>
        </div>

        {/* Clean Ventusky / iOS Segmented Tab Bar */}
        <div className="flex flex-wrap items-center gap-1 rounded-full bg-[#101115] p-1">
          <button
            onClick={() => setActiveTab('basic')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              activeTab === 'basic'
                ? 'bg-[#2a2d36] text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            9-Model Sheet
          </button>

          <button
            onClick={() => setActiveTab('clouds')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              activeTab === 'clouds'
                ? 'bg-[#2a2d36] text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Freezing Level
          </button>

          <button
            onClick={() => setActiveTab('ensemble')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              activeTab === 'ensemble'
                ? 'bg-[#2a2d36] text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Ensemble Spread
          </button>
        </div>
      </div>

      {activeTab === 'basic' && (
        <MeteogramBasicGrid
          bundle={bundle}
          locationId={selectedLocationId}
          christmasEveDate={dataset.christmasEveDate}
          christmasDayDate={dataset.christmasDayDate}
          useWetBulb={useWetBulb}
        />
      )}

      {activeTab === 'clouds' && (
        <AtmosphereCrossSection
          bundle={bundle}
          locationId={selectedLocationId}
          christmasEveDate={dataset.christmasEveDate}
          christmasDayDate={dataset.christmasDayDate}
        />
      )}

      {activeTab === 'ensemble' && (
        <EnsemblePlumeChart
          bundle={bundle}
          locationId={selectedLocationId}
          christmasEveDate={dataset.christmasEveDate}
          christmasDayDate={dataset.christmasDayDate}
        />
      )}
    </section>
  );
};
