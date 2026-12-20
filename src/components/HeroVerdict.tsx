import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  CloudSnow,
  Droplets,
  ExternalLink,
  Gauge,
  Info,
  Minus,
  Mountain,
  Radio,
  ShieldCheck,
  ThermometerSnowflake,
  Wind,
} from 'lucide-react';
import { BENCHMARK_LOCATIONS, CORE_LOCATIONS, getLocationById } from '../config/locations';
import {
  HolidayDayVerdict,
  LocationForecastBundle,
  MetroWeatherDataset,
} from '../types/weather';

interface HeroVerdictProps {
  dataset: MetroWeatherDataset;
  selectedLocationId: string;
  onSelectLocation: (id: string) => void;
}

const IngredientBadge: React.FC<{
  icon: React.ReactNode;
  title: string;
  status: 'good' | 'marginal' | 'lacking';
  detail: string;
}> = ({ icon, title, status, detail }) => {
  const styles =
    status === 'good'
      ? 'border-cyan-400/40 bg-cyan-500/12 text-cyan-200'
      : status === 'marginal'
        ? 'border-amber-400/35 bg-amber-500/10 text-amber-200'
        : 'border-slate-800 bg-slate-900/70 text-slate-400';

  const dot =
    status === 'good'
      ? 'bg-cyan-400 shadow-[0_0_8px_#22d3ee]'
      : status === 'marginal'
        ? 'bg-amber-400'
        : 'bg-slate-600';

  return (
    <div className={`flex items-start gap-2.5 rounded-xl border p-2.5 ${styles}`}>
      <div className="mt-0.5 shrink-0 opacity-90">{icon}</div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold tracking-wide uppercase">{title}</span>
          <span className={`h-2 w-2 rounded-full ${dot}`} />
        </div>
        <p className="mt-0.5 text-xs leading-snug opacity-90">{detail}</p>
      </div>
    </div>
  );
};

const DayVerdictCard: React.FC<{
  verdict: HolidayDayVerdict;
  isChristmasDay?: boolean;
}> = ({ verdict, isChristmasDay }) => {
  const tierStyles = {
    'likely-snow': {
      border: 'border-cyan-400/50',
      glow: 'from-cyan-500/18 via-sky-500/8 to-transparent',
      badge: 'bg-cyan-400/20 text-cyan-200 border-cyan-400/40',
      probText: 'text-cyan-300',
      bar: 'bg-gradient-to-r from-cyan-400 via-sky-400 to-fuchsia-400',
    },
    'marginal-mix': {
      border: 'border-sky-400/40',
      glow: 'from-sky-500/14 via-indigo-500/6 to-transparent',
      badge: 'bg-sky-400/20 text-sky-200 border-sky-400/35',
      probText: 'text-sky-300',
      bar: 'bg-gradient-to-r from-teal-400 to-cyan-400',
    },
    'slight-watch': {
      border: 'border-amber-400/30',
      glow: 'from-amber-500/10 via-slate-900/20 to-transparent',
      badge: 'bg-amber-500/15 text-amber-200 border-amber-400/30',
      probText: 'text-amber-200',
      bar: 'bg-gradient-to-r from-amber-400 to-sky-400',
    },
    unlikely: {
      border: 'border-slate-800',
      glow: 'from-slate-800/35 via-transparent to-transparent',
      badge: 'bg-slate-800/90 text-slate-300 border-slate-700',
      probText: 'text-slate-200',
      bar: 'bg-gradient-to-r from-emerald-400/80 to-teal-400/80',
    },
  }[verdict.verdictTier];

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border ${tierStyles.border} bg-[#0d1524]/90 p-5 shadow-xl`}
    >
      <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${tierStyles.glow}`} />

      <div className="relative z-10">
        {/* Card Header */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wider uppercase ${
                  isChristmasDay
                    ? 'border-amber-400/45 bg-amber-500/15 text-amber-200'
                    : 'border-cyan-400/35 bg-cyan-500/12 text-cyan-200'
                }`}
              >
                {verdict.label}
              </span>
              <span className="font-mono-num text-xs font-medium text-slate-400">
                {verdict.subLabel}
              </span>
            </div>
            <h3 className="font-display mt-2 text-lg font-bold text-white sm:text-xl">
              {verdict.headline}
            </h3>
          </div>

          {/* 24h Trend Delta Chip */}
          {verdict.trendDeltaPct !== null && (
            <div
              title="Change vs. previous captured snapshot"
              className={`flex items-center gap-1 rounded-lg border px-2 py-1 font-mono-num text-xs font-semibold ${
                verdict.trendDeltaPct > 0
                  ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200'
                  : verdict.trendDeltaPct < 0
                    ? 'border-rose-400/30 bg-rose-500/10 text-rose-300'
                    : 'border-slate-700 bg-slate-800/70 text-slate-400'
              }`}
            >
              {verdict.trendDeltaPct > 0 ? (
                <ArrowUpRight className="h-3.5 w-3.5" />
              ) : verdict.trendDeltaPct < 0 ? (
                <ArrowDownRight className="h-3.5 w-3.5" />
              ) : (
                <Minus className="h-3.5 w-3.5" />
              )}
              <span>
                {verdict.trendDeltaPct > 0
                  ? `+${verdict.trendDeltaPct}%`
                  : verdict.trendDeltaPct < 0
                    ? `${verdict.trendDeltaPct}%`
                    : 'Steady'}
              </span>
            </div>
          )}
        </div>

        {/* Big Probability Trio */}
        <div className="mt-4 grid grid-cols-3 gap-2.5 rounded-xl border border-slate-800/90 bg-slate-950/55 p-3.5">
          <div>
            <div className="text-[11px] font-medium text-slate-400">Flakes in Air</div>
            <div className={`font-mono-num mt-0.5 text-2xl font-extrabold sm:text-3xl ${tierStyles.probText}`}>
              {verdict.flakeProbPct}%
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full ${tierStyles.bar}`}
                style={{ width: `${Math.max(4, verdict.flakeProbPct)}%` }}
              />
            </div>
          </div>

          <div className="border-l border-slate-800/80 pl-3">
            <div className="text-[11px] font-medium text-slate-400">Dusting (≥0.2&quot;)</div>
            <div className="font-mono-num mt-0.5 text-xl font-bold text-slate-100 sm:text-2xl">
              {verdict.dustingProbPct}%
            </div>
            <div className="mt-1 text-[11px] text-slate-500">Grass / rooftops</div>
          </div>

          <div className="border-l border-slate-800/80 pl-3">
            <div className="text-[11px] font-medium text-slate-400">1.0&quot;+ Snow</div>
            <div className="font-mono-num mt-0.5 text-xl font-bold text-slate-100 sm:text-2xl">
              {verdict.whiteChristmasProbPct}%
            </div>
            <div className="mt-1 text-[11px] text-slate-500">True accumulation</div>
          </div>
        </div>

        {/* Data-Backed Consensus Summary */}
        <p className="mt-3 text-xs leading-relaxed text-slate-300">{verdict.summary}</p>

        {/* Key Meteorological Metrics Strip */}
        <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-lg border border-slate-800/80 bg-slate-900/50 px-2.5 py-2">
            <span className="block text-[10px] tracking-wider text-slate-400 uppercase">
              High / Low
            </span>
            <span className="font-mono-num text-sm font-bold text-white">
              {verdict.highTempF ?? '--'}° / {verdict.lowTempF ?? '--'}°F
            </span>
          </div>

          <div className="rounded-lg border border-slate-800/80 bg-slate-900/50 px-2.5 py-2">
            <span className="block text-[10px] tracking-wider text-slate-400 uppercase">
              Min Wet-Bulb
            </span>
            <span
              className={`font-mono-num text-sm font-bold ${
                verdict.minWetBulbF !== null && verdict.minWetBulbF <= 33
                  ? 'text-cyan-300'
                  : 'text-slate-200'
              }`}
            >
              {verdict.minWetBulbF !== null ? `${verdict.minWetBulbF}°F` : '--'}
            </span>
          </div>

          <div className="rounded-lg border border-slate-800/80 bg-slate-900/50 px-2.5 py-2">
            <span className="block text-[10px] tracking-wider text-slate-400 uppercase">
              Min Snow Level
            </span>
            <span className="font-mono-num text-sm font-bold text-slate-200">
              {verdict.minFreezingLevelFt !== null
                ? `${verdict.minFreezingLevelFt.toLocaleString()} ft`
                : '--'}
            </span>
          </div>

          <div className="rounded-lg border border-slate-800/80 bg-slate-900/50 px-2.5 py-2">
            <span className="block text-[10px] tracking-wider text-slate-400 uppercase">
              Snow Spread (P50–P90)
            </span>
            <span className="font-mono-num text-sm font-bold text-cyan-200">
              {verdict.snowRangeIn.median}&quot; – {verdict.snowRangeIn.p90}&quot;
              {verdict.snowRangeIn.maxOutlier >= 0.5 && (
                <span className="ml-1 text-[10px] font-normal text-fuchsia-300">
                  (max {verdict.snowRangeIn.maxOutlier}&quot;)
                </span>
              )}
            </span>
          </div>
        </div>

        {/* 3 PNW Snow Ingredients */}
        <div className="mt-3.5 space-y-2">
          <IngredientBadge
            icon={<Droplets className="h-4 w-4" />}
            title="1. Pacific Moisture Timing"
            status={verdict.ingredients.moisture.status}
            detail={verdict.ingredients.moisture.detail}
          />
          <IngredientBadge
            icon={<ThermometerSnowflake className="h-4 w-4" />}
            title="2. Thermal & Wet-Bulb Profile"
            status={verdict.ingredients.coldAir.status}
            detail={verdict.ingredients.coldAir.detail}
          />
          <IngredientBadge
            icon={<Wind className="h-4 w-4" />}
            title="3. Columbia Gorge Outflow (KDLS→KTTD)"
            status={verdict.ingredients.gorgeOutflow.status}
            detail={verdict.ingredients.gorgeOutflow.detail}
          />
        </div>
      </div>
    </div>
  );
};

export const HeroVerdict: React.FC<HeroVerdictProps> = ({
  dataset,
  selectedLocationId,
  onSelectLocation,
}) => {
  const [showNwsDrawer, setShowNwsDrawer] = useState(false);

  const location = getLocationById(selectedLocationId);
  const bundle: LocationForecastBundle | undefined = dataset.locations[location.id];

  if (!bundle) return null;

  const confColor =
    bundle.confidenceLabel === 'High'
      ? 'text-emerald-300 border-emerald-400/40 bg-emerald-500/12'
      : bundle.confidenceLabel === 'Moderate'
        ? 'text-amber-200 border-amber-400/40 bg-amber-500/12'
        : 'text-rose-200 border-rose-400/40 bg-rose-500/12';

  return (
    <section className="relative z-10 space-y-4">
      {/* Host Welcome / Daily Briefing Banner */}
      {dataset.hostNote && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-500/25 bg-gradient-to-r from-cyan-950/45 via-slate-900/80 to-amber-950/25 px-4 py-3 backdrop-blur-md">
          <div className="flex items-start gap-2.5">
            <CloudSnow className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
            <p className="text-xs leading-relaxed text-slate-200 sm:text-sm">
              <span className="font-semibold text-cyan-200">{dataset.hostNote.title}: </span>
              {dataset.hostNote.message}
            </p>
          </div>
          {dataset.snapshots.length > 0 && (
            <span className="shrink-0 rounded-md border border-slate-700/80 bg-slate-900/90 px-2 py-1 font-mono-num text-[11px] text-slate-400">
              Baseline tracked ({dataset.snapshots.length}{' '}
              {dataset.snapshots.length === 1 ? 'snapshot' : 'snapshots'})
            </span>
          )}
        </div>
      )}

      {/* Selected Micro-Location Spotlight Header */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#0b1220]/90 p-5 shadow-2xl backdrop-blur-md">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {location.role === 'benchmark' ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/45 bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold tracking-wider text-amber-200 uppercase">
                  <Gauge className="h-3 w-3" />
                  {location.benchmarkTag}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-md border border-cyan-400/35 bg-cyan-500/12 px-2 py-0.5 text-[11px] font-bold tracking-wider text-cyan-300 uppercase">
                  Micro-Location Focus
                </span>
              )}

              <span className="inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-800/80 px-2 py-0.5 font-mono-num text-xs font-medium text-slate-300">
                <Mountain className="h-3 w-3 text-cyan-400" />
                Elev {location.elevationFt.toLocaleString()} ft
              </span>

              <span className="font-mono-num text-xs text-slate-500">
                {location.lat.toFixed(3)}°N, {Math.abs(location.lon).toFixed(3)}°W
              </span>
            </div>

            <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Will It Snow in <span className="text-cyan-300">{location.name}</span>?
            </h1>

            <p className="max-w-3xl text-xs leading-relaxed text-slate-300 sm:text-sm">
              {location.microclimateNotes}
            </p>

            {location.hillCallout && (
              <div className="mt-1 inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 text-xs text-amber-200">
                <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span>{location.hillCallout}</span>
              </div>
            )}
          </div>

          {/* Combined Holiday Odds + Confidence Meter Box */}
          <div className="flex flex-col gap-2.5 rounded-xl border border-slate-800 bg-slate-950/75 p-4 sm:flex-row sm:items-center lg:shrink-0">
            <div className="pr-2 sm:border-r sm:border-slate-800 sm:pr-4">
              <div className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Combined Dec 24–25 Flake Odds
              </div>
              <div className="mt-0.5 flex items-baseline gap-2">
                <span className="font-mono-num text-3xl font-extrabold text-cyan-300">
                  {bundle.combinedHolidayFlakeProbPct}%
                </span>
                <span className="text-xs text-slate-400">
                  ({bundle.ensembleTotalMembers || 122} ensemble runs)
                </span>
              </div>
            </div>

            <div className="max-w-xs">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                  Forecast Confidence:
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono-num text-xs font-bold ${confColor}`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {bundle.confidenceLabel} ({bundle.confidenceScore}/100)
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-slate-400">
                {bundle.confidenceReasoning}
              </p>
            </div>
          </div>
        </div>

        {/* Dual Christmas Eve & Christmas Day Verdict Cards */}
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <DayVerdictCard verdict={bundle.christmasEve} />
          <DayVerdictCard verdict={bundle.christmasDay} isChristmasDay />
        </div>

        {/* All 5 Neighborhoods + 2 Benchmarks Side-by-Side Comparison Matrix */}
        <div className="mt-5 border-t border-slate-800/80 pt-4">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold tracking-wider text-slate-300 uppercase">
              Metro Micro-Location Snow Odds Matrix (Dec 24 Eve / Dec 25 Day)
            </h2>
            <span className="text-[11px] text-slate-400">
              Click any neighborhood or benchmark to inspect its full 9-model meteograms
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
            {[...CORE_LOCATIONS, ...BENCHMARK_LOCATIONS].map((loc) => {
              const b = dataset.locations[loc.id];
              if (!b) return null;
              const isSelected = loc.id === selectedLocationId;
              const isBench = loc.role === 'benchmark';

              return (
                <button
                  key={loc.id}
                  onClick={() => onSelectLocation(loc.id)}
                  className={`group flex flex-col justify-between rounded-xl border p-2.5 text-left transition ${
                    isSelected
                      ? isBench
                        ? 'border-amber-400/70 bg-amber-500/15 ring-1 ring-amber-400/40'
                        : 'border-cyan-400/70 bg-cyan-500/15 ring-1 ring-cyan-400/40'
                      : isBench
                        ? 'border-dashed border-amber-500/25 bg-slate-950/55 hover:border-amber-400/50'
                        : 'border-slate-800/90 bg-slate-950/55 hover:border-slate-700 hover:bg-slate-900/80'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-xs font-bold text-white">
                        {loc.shortName.replace(' (1,073 ft)', '')}
                      </span>
                      <span className="font-mono-num text-[10px] text-slate-400">
                        {loc.elevationFt}&apos;
                      </span>
                    </div>
                    {isBench && (
                      <span className="mt-0.5 inline-block text-[9px] font-semibold tracking-wider text-amber-300/90 uppercase">
                        {loc.id === 'troutdale' ? 'East Wind' : 'Snow Level'}
                      </span>
                    )}
                  </div>

                  <div className="mt-2">
                    <div className="flex items-baseline justify-between">
                      <span className="text-[10px] text-slate-400">Holiday</span>
                      <span
                        className={`font-mono-num text-base font-extrabold ${
                          b.combinedHolidayFlakeProbPct >= 45
                            ? 'text-cyan-300'
                            : b.combinedHolidayFlakeProbPct >= 20
                              ? 'text-sky-300'
                              : 'text-slate-200'
                        }`}
                      >
                        {b.combinedHolidayFlakeProbPct}%
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between border-t border-slate-800/80 pt-1 font-mono-num text-[10px] text-slate-400">
                      <span>Eve {b.christmasEve.flakeProbPct}%</span>
                      <span>Day {b.christmasDay.flakeProbPct}%</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Collapsible Live NWS Portland Forecaster Discussion */}
        {dataset.nwsDiscussion && (
          <div className="mt-4 rounded-xl border border-slate-800/90 bg-slate-950/65">
            <button
              onClick={() => setShowNwsDrawer((v) => !v)}
              className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-xs font-semibold text-slate-200 hover:text-white"
            >
              <div className="flex items-center gap-2">
                <Radio className="h-3.5 w-3.5 text-emerald-400" />
                <span>Live Human Forecaster Context — {dataset.nwsDiscussion.office}</span>
                {dataset.nwsDiscussion.issuedAtIso && (
                  <span className="hidden font-mono-num text-[11px] font-normal text-slate-400 sm:inline">
                    (Issued{' '}
                    {new Date(dataset.nwsDiscussion.issuedAtIso).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                    )
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 text-cyan-300">
                <span>{showNwsDrawer ? 'Hide AFD' : 'Read Forecaster Notes'}</span>
                {showNwsDrawer ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </div>
            </button>

            {showNwsDrawer && (
              <div className="space-y-2.5 border-t border-slate-800/80 px-4 py-3 text-xs leading-relaxed text-slate-300">
                <div>
                  <span className="font-semibold text-cyan-300">Regional Synopsis: </span>
                  {dataset.nwsDiscussion.synopsisExcerpt}
                </div>
                {dataset.nwsDiscussion.holidayMentionExcerpt && (
                  <div className="rounded-lg border border-cyan-500/20 bg-cyan-950/25 p-2.5">
                    <span className="font-semibold text-amber-300">
                      Extended / Winter Weather Mentions:{' '}
                    </span>
                    {dataset.nwsDiscussion.holidayMentionExcerpt}
                  </div>
                )}
                <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
                  <span className="flex items-center gap-1">
                    <Info className="h-3.5 w-3.5 text-slate-500" />
                    Pulled live from NOAA/NWS Portland Area Forecast Discussion
                  </span>
                  <a
                    href={dataset.nwsDiscussion.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-cyan-300 hover:underline"
                  >
                    Full NWS Discussion <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
