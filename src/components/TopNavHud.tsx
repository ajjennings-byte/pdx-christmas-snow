import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  Compass,
  MapPin,
  RefreshCw,
  Share2,
  Snowflake,
  Sparkles,
  Thermometer,
} from 'lucide-react';
import { BENCHMARK_LOCATIONS, CORE_LOCATIONS } from '../config/locations';
import { MicroLocation } from '../types/weather';

interface TopNavHudProps {
  activePage: 'forecast' | 'models';
  onChangePage: (page: 'forecast' | 'models') => void;
  selectedLocationId: string;
  onSelectLocation: (id: string) => void;
  useWetBulb: boolean;
  onToggleWetBulb: () => void;
  snowFxEnabled: boolean;
  onToggleSnowFx: () => void;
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
  snowFxEnabled,
  onToggleSnowFx,
  fetchedAtIso,
  isRefreshing,
  onRefresh,
  locationProbs,
}) => {
  const [copiedToast, setCopiedToast] = useState(false);

  const activeLoc: MicroLocation =
    [...CORE_LOCATIONS, ...BENCHMARK_LOCATIONS].find((l) => l.id === selectedLocationId) ??
    CORE_LOCATIONS[0];

  const formattedUpdatedTime = fetchedAtIso
    ? new Date(fetchedAtIso).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      })
    : 'Loading...';

  const handleShare = async () => {
    const shareUrl = new URL(window.location.href);
    shareUrl.searchParams.set('loc', selectedLocationId);
    const prob = locationProbs?.[selectedLocationId];
    const shareText =
      prob !== undefined
        ? `${activeLoc.name} Christmas Eve/Day snow watch: ${prob}% chance of flakes across 8 models + 122 ensemble runs.`
        : `Live multi-model Christmas snow forecast for ${activeLoc.name}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `PDX & SW WA Christmas Snow Watch — ${activeLoc.shortName}`,
          text: shareText,
          url: shareUrl.toString(),
        });
        return;
      } catch {
        // user cancelled or fallback to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl.toString());
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2400);
    } catch {
      // ignore
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#080d16]/88 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-3 sm:px-6">
        {/* Top Row: Brand, Route Switcher, Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 py-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => onChangePage('forecast')}
              className="group flex items-center gap-2.5 text-left focus:outline-none"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/35 bg-gradient-to-br from-cyan-500/20 via-sky-500/10 to-amber-500/15 shadow-lg shadow-cyan-950/50 transition group-hover:border-cyan-300/60">
                <Snowflake className="h-5 w-5 text-cyan-300 transition-transform duration-500 group-hover:rotate-45" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-base font-bold tracking-tight text-white sm:text-lg">
                    PDX &amp; SW WA Snow Watch
                  </span>
                  <span className="hidden rounded-full border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 font-mono-num text-[10px] font-semibold tracking-wider text-amber-300 uppercase sm:inline-block">
                    Christmas &apos;26
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  9 Weather Models + 122 Ensemble Runs • Live Gorge Telemetry
                </p>
              </div>
            </button>
          </div>

          {/* Primary Page Tabs */}
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/80 p-1">
            <button
              onClick={() => onChangePage('forecast')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                activePage === 'forecast'
                  ? 'bg-cyan-500/20 text-cyan-200 shadow-inner ring-1 ring-cyan-400/40'
                  : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Forecast HQ</span>
            </button>
            <button
              onClick={() => onChangePage('models')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                activePage === 'models'
                  ? 'bg-amber-500/20 text-amber-200 shadow-inner ring-1 ring-amber-400/40'
                  : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Understanding Models</span>
            </button>
          </div>

          {/* Telemetry Actions */}
          <div className="flex items-center gap-2">
            {activePage === 'forecast' && (
              <button
                onClick={onToggleWetBulb}
                title="Wet-bulb temperature accounts for evaporative cooling in dry Gorge east winds—the true rain/snow line!"
                className={`hidden items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition md:flex ${
                  useWetBulb
                    ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-700/80 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                }`}
              >
                <Thermometer className="h-3.5 w-3.5 text-cyan-400" />
                <span>{useWetBulb ? 'Showing Wet-Bulb °F' : 'Air Temp °F'}</span>
              </button>
            )}

            <button
              onClick={onToggleSnowFx}
              title="Toggle ambient snow particles"
              className={`rounded-lg border p-1.5 transition ${
                snowFxEnabled
                  ? 'border-cyan-500/35 bg-cyan-500/10 text-cyan-300'
                  : 'border-slate-800 bg-slate-900/60 text-slate-500 hover:text-slate-300'
              }`}
            >
              <Sparkles className="h-4 w-4" />
            </button>

            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              title="Pull latest model runs from Open-Meteo & NWS Portland"
              className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/70 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-cyan-400/40 hover:text-white disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-cyan-400 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="hidden font-mono-num sm:inline">{formattedUpdatedTime}</span>
            </button>

            <button
              onClick={handleShare}
              className="flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-500/25"
            >
              {copiedToast ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-300" />
                  <span>Link Copied!</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5 text-cyan-300" />
                  <span className="hidden sm:inline">Share {activeLoc.shortName}</span>
                  <span className="sm:hidden">Share</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Second Row (Forecast HQ only): Micro-Location & Benchmark Switcher */}
        {activePage === 'forecast' && (
          <div className="meteogram-scroll flex items-center gap-1.5 overflow-x-auto border-t border-slate-800/60 py-2 lg:flex-wrap lg:overflow-visible">
            <span className="mr-1 flex shrink-0 items-center gap-1 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              <MapPin className="h-3 w-3 text-cyan-400" />
              Locations:
            </span>

            {CORE_LOCATIONS.map((loc) => {
              const isSelected = loc.id === selectedLocationId;
              const prob = locationProbs?.[loc.id];
              return (
                <button
                  key={loc.id}
                  onClick={() => onSelectLocation(loc.id)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    isSelected
                      ? 'border-cyan-400/60 bg-cyan-500/20 text-white shadow-sm shadow-cyan-950'
                      : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700 hover:bg-slate-800/70'
                  }`}
                >
                  <span>{loc.shortName}</span>
                  {prob !== undefined && (
                    <span
                      className={`rounded px-1.5 py-0.2 font-mono-num text-[10px] font-bold ${
                        prob >= 40
                          ? 'bg-cyan-400/25 text-cyan-200'
                          : prob >= 18
                            ? 'bg-sky-500/20 text-sky-300'
                            : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {prob}%
                    </span>
                  )}
                </button>
              );
            })}

            <div className="mx-1 h-4 w-px shrink-0 bg-slate-800" />
            <span className="shrink-0 text-[10px] font-semibold tracking-wider text-amber-400/80 uppercase">
              Benchmarks:
            </span>

            {BENCHMARK_LOCATIONS.map((loc) => {
              const isSelected = loc.id === selectedLocationId;
              const prob = locationProbs?.[loc.id];
              return (
                <button
                  key={loc.id}
                  onClick={() => onSelectLocation(loc.id)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg border border-dashed px-2.5 py-1 text-xs font-medium transition ${
                    isSelected
                      ? 'border-amber-400/70 bg-amber-500/20 text-amber-100'
                      : 'border-amber-500/25 bg-amber-950/20 text-amber-200/80 hover:border-amber-400/45 hover:text-amber-100'
                  }`}
                >
                  <span>{loc.shortName}</span>
                  {prob !== undefined && (
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.2 font-mono-num text-[10px] font-bold text-amber-200">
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
