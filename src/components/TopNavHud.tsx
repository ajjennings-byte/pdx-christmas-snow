import React, { useState } from 'react';
import { Check, RefreshCw, Share } from 'lucide-react';
import { BENCHMARK_LOCATIONS, CORE_LOCATIONS } from '../config/locations';
import { MicroLocation } from '../types/weather';

interface TopNavHudProps {
  activePage: 'forecast' | 'models';
  onChangePage: (page: 'forecast' | 'models') => void;
  selectedLocationId: string;
  onSelectLocation: (id: string) => void;
  useWetBulb: boolean;
  onToggleWetBulb: () => void;
  fetchedAtIso: string | null;
  isRefreshing: boolean;
  onRefresh: () => void;
  locationProbs?: Record<string, number>;
}

export const TopNavHud: React.FC<TopNavHudProps> = ({
  activePage,
  onChangePage,
  selectedLocationId,
  onSelectLocation,
  useWetBulb,
  onToggleWetBulb,
  fetchedAtIso,
  isRefreshing,
  onRefresh,
  locationProbs,
}) => {
  const [copied, setCopied] = useState(false);

  const activeLoc: MicroLocation =
    [...CORE_LOCATIONS, ...BENCHMARK_LOCATIONS].find((l) => l.id === selectedLocationId) ??
    CORE_LOCATIONS[0];

  const updatedLabel = fetchedAtIso
    ? new Date(fetchedAtIso).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';

  const handleShare = async () => {
    const shareUrl = new URL(window.location.href);
    shareUrl.searchParams.set('loc', selectedLocationId);
    const prob = locationProbs?.[selectedLocationId];
    const text =
      prob !== undefined
        ? `${activeLoc.name}: ${prob}% chance of seeing snow over Christmas Eve & Christmas Day.`
        : `Christmas weather forecast for ${activeLoc.name}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${activeLoc.shortName} Christmas Weather`,
          text,
          url: shareUrl.toString(),
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl.toString());
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0e0f12]/90 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Clean Native App Top Bar */}
        <div className="flex items-center justify-between gap-3 py-3.5">
          <button
            onClick={() => onChangePage('forecast')}
            className="text-left focus:outline-none"
          >
            <div className="text-[15px] font-semibold tracking-tight text-white sm:text-base">
              Portland &amp; SW WA Christmas Weather
            </div>
            <div className="tnum text-xs text-zinc-400">
              Dec 24 &amp; 25 snow outlook{updatedLabel ? ` · Updated ${updatedLabel}` : ''}
            </div>
          </button>

          <div className="flex items-center gap-2">
            {/* iOS-style Segmented Control */}
            <div className="flex items-center rounded-full bg-[#1a1c21] p-1">
              <button
                onClick={() => onChangePage('forecast')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  activePage === 'forecast'
                    ? 'bg-[#2c2f37] text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Forecast
              </button>
              <button
                onClick={() => onChangePage('models')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  activePage === 'models'
                    ? 'bg-[#2c2f37] text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Models Guide
              </button>
            </div>

            {activePage === 'forecast' && (
              <button
                onClick={onToggleWetBulb}
                title="Wet-bulb accounts for evaporative cooling in dry east winds"
                className={`hidden rounded-full px-3 py-1.5 text-xs font-medium transition md:inline-flex ${
                  useWetBulb
                    ? 'bg-sky-500 text-white'
                    : 'bg-[#1a1c21] text-zinc-300 hover:bg-[#24272e]'
                }`}
              >
                {useWetBulb ? 'Wet-Bulb °F' : 'Air Temp °F'}
              </button>
            )}

            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              title="Refresh model data"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1a1c21] text-zinc-300 transition hover:bg-[#252830] hover:text-white disabled:opacity-40"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>

            <button
              onClick={handleShare}
              title={`Share ${activeLoc.shortName} link`}
              className="flex h-8 items-center gap-1.5 rounded-full bg-[#1a1c21] px-3 text-xs font-medium text-zinc-200 transition hover:bg-[#252830] hover:text-white"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Share className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Share</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Clean Location Pill Strip (Foreca / Hello Weather style) */}
        {activePage === 'forecast' && (
          <div className="clean-scroll flex items-center gap-1.5 overflow-x-auto pb-3 lg:flex-wrap">
            {CORE_LOCATIONS.map((loc) => {
              const isSelected = loc.id === selectedLocationId;
              const prob = locationProbs?.[loc.id];
              return (
                <button
                  key={loc.id}
                  onClick={() => onSelectLocation(loc.id)}
                  className={`tnum flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    isSelected
                      ? 'bg-white text-zinc-950 shadow-sm'
                      : 'bg-[#181a1f] text-zinc-300 hover:bg-[#22252c] hover:text-white'
                  }`}
                >
                  <span>{loc.shortName}</span>
                  {prob !== undefined && (
                    <span
                      className={`text-[11px] ${
                        isSelected ? 'font-semibold text-sky-700' : 'text-zinc-400'
                      }`}
                    >
                      {prob}%
                    </span>
                  )}
                </button>
              );
            })}

            <div className="mx-1 h-3.5 w-px shrink-0 bg-zinc-800" />

            {BENCHMARK_LOCATIONS.map((loc) => {
              const isSelected = loc.id === selectedLocationId;
              const prob = locationProbs?.[loc.id];
              const cleanLabel =
                loc.id === 'troutdale' ? 'Troutdale · Gorge' : 'Council Crest · 1,073 ft';
              return (
                <button
                  key={loc.id}
                  onClick={() => onSelectLocation(loc.id)}
                  className={`tnum flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    isSelected
                      ? 'bg-amber-400 text-zinc-950 shadow-sm'
                      : 'bg-[#181a1f] text-zinc-400 hover:bg-[#22252c] hover:text-zinc-200'
                  }`}
                >
                  <span>{cleanLabel}</span>
                  {prob !== undefined && (
                    <span className={isSelected ? 'font-semibold text-zinc-900' : 'text-zinc-500'}>
                      {prob}%
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </header>
  );
};
