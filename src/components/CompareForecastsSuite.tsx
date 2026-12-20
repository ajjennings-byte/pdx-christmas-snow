import React, { useState } from 'react';
import { getLocationById } from '../config/locations';
import { MetroWeatherDataset } from '../types/weather';
import { AtmosphereCrossSection } from './AtmosphereCrossSection';
import { EnsemblePlumeChart } from './EnsemblePlumeChart';
import { MeteogramBasicGrid } from './MeteogramBasicGrid';

interface CompareForecastsSuiteProps {
  theme: 'dark' | 'light';
  dataset: MetroWeatherDataset;
  selectedLocationId: string;
  useWetBulb: boolean;
}

export const CompareForecastsSuite: React.FC<CompareForecastsSuiteProps> = ({
  theme,
  dataset,
  selectedLocationId,
  useWetBulb,
}) => {
  const [activeTab, setActiveTab] = useState<'basic' | 'clouds' | 'ensemble'>('basic');
  const location = getLocationById(selectedLocationId);
  const bundle = dataset.locations[selectedLocationId];

  if (!bundle) return null;

  return (
    <section className="wx-card rounded-[26px] p-5 sm:p-6">
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Model Comparison · {location.name}
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Compare all 9 operational models side-by-side, inspect freezing levels, or check the
            122-run ensemble spread
          </p>
        </div>

        <div
          className="flex flex-wrap items-center gap-1 rounded-full p-1"
          style={{ backgroundColor: 'var(--bg-seg-track)' }}
        >
          <button
            onClick={() => setActiveTab('basic')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              activeTab === 'basic'
                ? 'bg-[var(--bg-seg-thumb)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            9-Model Sheet
          </button>

          <button
            onClick={() => setActiveTab('clouds')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              activeTab === 'clouds'
                ? 'bg-[var(--bg-seg-thumb)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Freezing Level
          </button>

          <button
            onClick={() => setActiveTab('ensemble')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              activeTab === 'ensemble'
                ? 'bg-[var(--bg-seg-thumb)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Ensemble Spread
          </button>
        </div>
      </div>

      {activeTab === 'basic' && (
        <MeteogramBasicGrid
          theme={theme}
          bundle={bundle}
          locationId={selectedLocationId}
          christmasEveDate={dataset.christmasEveDate}
          christmasDayDate={dataset.christmasDayDate}
          useWetBulb={useWetBulb}
        />
      )}

      {activeTab === 'clouds' && (
        <AtmosphereCrossSection
          theme={theme}
          bundle={bundle}
          locationId={selectedLocationId}
          christmasEveDate={dataset.christmasEveDate}
          christmasDayDate={dataset.christmasDayDate}
        />
      )}

      {activeTab === 'ensemble' && (
        <EnsemblePlumeChart
          theme={theme}
          bundle={bundle}
          locationId={selectedLocationId}
          christmasEveDate={dataset.christmasEveDate}
          christmasDayDate={dataset.christmasDayDate}
        />
      )}
    </section>
  );
};
