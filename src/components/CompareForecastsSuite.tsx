import React, { useState } from 'react';
import { BarChart3, CloudRainWind, Layers, Table2 } from 'lucide-react';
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
    <section className="relative z-10 rounded-2xl border border-slate-800/90 bg-[#0b1220]/92 p-4 shadow-2xl sm:p-5">
      {/* Windy-Inspired "Compare forecasts: [Location]" Header */}
      <div className="mb-4 flex flex-col justify-between gap-3 border-b border-slate-800/80 pb-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-cyan-400" />
            <h2 className="font-display text-lg font-extrabold text-white sm:text-xl">
              Compare Forecasts: <span className="text-cyan-300">{location.name}</span>
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Side-by-side operational weather models, vertical freezing-level cross-sections &amp;
            122-member probabilistic plumes
          </p>
        </div>

        {/* Windy-Style Mode Pills */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/90 p-1">
          <button
            onClick={() => setActiveTab('basic')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === 'basic'
                ? 'bg-rose-600/90 text-white shadow'
                : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            <span>Basic (9 Models)</span>
          </button>

          <button
            onClick={() => setActiveTab('clouds')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === 'clouds'
                ? 'bg-rose-600/90 text-white shadow'
                : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            <CloudRainWind className="h-3.5 w-3.5" />
            <span>Clouds, Snow &amp; Freezing Level</span>
          </button>

          <button
            onClick={() => setActiveTab('ensemble')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === 'ensemble'
                ? 'bg-cyan-600/90 text-white shadow'
                : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>122-Member Ensemble Plume</span>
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
