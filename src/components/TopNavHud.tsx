import React, { useState } from 'react';
import { Check, Moon, RefreshCw, Share, Sun } from 'lucide-react';
import { BENCHMARK_LOCATIONS, CORE_LOCATIONS } from '../config/locations';
import { MicroLocation } from '../types/weather';

interface TopNavHudProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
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
  theme,
  onToggleTheme,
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
  const isLight = theme === 'light';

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
    <header
      className="sticky top-0 z-40 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'var(--bg-nav)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Clean Native App Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
          <button
            onClick={() => onChangePage('forecast')}
            className="text-left focus:outline-none"
          >
            <div className="text-[15px] font-semibold tracking-tight text-[var(--text-primary)] sm:text-base">
              Portland &amp; SW WA Christmas Weather
            </div>
            <div className="tnum text-xs text-[var(--text-muted)]">
              Dec 24 &amp; 25 snow outlook{updatedLabel ? ` · Updated ${updatedLabel}` : ''}
            </div>
          </button>

          <div className="flex items-center gap-2">
            {/* iOS-style Segmented Control */}
            <div
              className="flex items-center rounded-full p-1"
              style={{ backgroundColor: 'var(--bg-seg-track)' }}
            >
              <button
                onClick={() => onChangePage('forecast')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  activePage === 'forecast'
                    ? 'bg-[var(--bg-seg-thumb)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Forecast
              </button>
              <button
                onClick={() => onChangePage('models')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  activePage === 'models'
                    ? 'bg-[var(--bg-seg-thumb)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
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
                    ? 'bg-sky-600 text-white'
                    : 'bg-[var(--bg-pill)] text-[var(--text-secondary)] hover:bg-[var(--bg-pill-hover)]'
                }`}
              >
                {useWetBulb ? 'Wet-Bulb °F' : 'Air Temp °F'}
              </button>
            )}

            {/* Light Mode vs Dark Mode Toggle Button */}
            <button
              onClick={onToggleTheme}
              title={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
              aria-label={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
              className="flex h-8 items-center gap-1.5 rounded-full bg-[var(--bg-pill)] px-3 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-pill-hover)] hover:text-[var(--text-primary)]"
            >
              {isLight ? (
                <>
                  <Moon className="h-3.5 w-3.5 text-slate-700" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-300" />
                  <span className="hidden sm:inline">Light</span>
                </>
              )}
            </button>

            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              title="Refresh model data"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-pill)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-pill-hover)] hover:text-[var(--text-primary)] disabled:opacity-40"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>

            <button
              onClick={handleShare}
              title={`Share ${activeLoc.shortName} link`}
              className="flex h-8 items-center gap-1.5 rounded-full bg-[var(--bg-pill)] px-3 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-pill-hover)] hover:text-[var(--text-primary)]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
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

        {/* Clean Location Pill Strip */}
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
                      ? isLight
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'bg-white text-zinc-950 shadow-xs'
                      : 'bg-[var(--bg-pill)] text-[var(--text-secondary)] hover:bg-[var(--bg-pill-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span>{loc.shortName}</span>
                  {prob !== undefined && (
                    <span
                      className={`text-[11px] ${
                        isSelected
                          ? isLight
                            ? 'font-semibold text-sky-300'
                            : 'font-semibold text-sky-700'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {prob}%
                    </span>
                  )}
                </button>
              );
            })}

            <div
              className="mx-1 h-3.5 w-px shrink-0"
              style={{ backgroundColor: 'var(--border-strong)' }}
            />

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
                      ? 'bg-amber-400 text-zinc-950 shadow-xs'
                      : 'bg-[var(--bg-pill)] text-[var(--text-muted)] hover:bg-[var(--bg-pill-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span>{cleanLabel}</span>
                  {prob !== undefined && (
                    <span
                      className={
                        isSelected ? 'font-semibold text-zinc-900' : 'text-[var(--text-faint)]'
                      }
                    >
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
