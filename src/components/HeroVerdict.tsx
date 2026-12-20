import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  CloudRain,
  CloudSnow,
  Droplets,
  ExternalLink,
  Gauge,
  Mountain,
  Snowflake,
  Sun,
  Thermometer,
  Wind,
} from 'lucide-react';
import { BENCHMARK_LOCATIONS, CORE_LOCATIONS, getLocationById } from '../config/locations';
import { MetroWeatherDataset } from '../types/weather';

interface HeroVerdictProps {
  dataset: MetroWeatherDataset;
  selectedLocationId: string;
  onSelectLocation: (id: string) => void;
}

interface DailyBarRow {
  dateKey: string;
  dayShort: string;
  dateNum: string;
  isEve: boolean;
  isDay: boolean;
  lowF: number;
  highF: number;
  precipProbPct: number;
  isSnowOrMix: boolean;
}

export const HeroVerdict: React.FC<HeroVerdictProps> = ({
  dataset,
  selectedLocationId,
  onSelectLocation,
}) => {
  const [showNwsNotes, setShowNwsNotes] = useState(false);

  const location = getLocationById(selectedLocationId);
  const bundle = dataset.locations[location.id];

  // Build 8-day Apple/Carrot/Hello-Weather daily range bar summary from NBM / ECMWF consensus
  const dailyRows = useMemo<DailyBarRow[]>(() => {
    if (!bundle) return [];
    const series = bundle.models['nbm'] ?? bundle.models['ecmwf'] ?? bundle.models['gfs'];
    if (!series) return [];

    const byDate = new Map<string, typeof series.hourly>();
    for (const pt of series.hourly) {
      if (pt.tempF === null) continue;
      const dk = pt.timeIso.slice(0, 10);
      const arr = byDate.get(dk) ?? [];
      arr.push(pt);
      byDate.set(dk, arr);
    }

    const rows: DailyBarRow[] = [];
    for (const [dk, pts] of byDate.entries()) {
      if (pts.length < 8) continue;
      const temps = pts.map((p) => p.tempF!).filter((v) => !Number.isNaN(v));
      const lowF = Math.round(Math.min(...temps));
      const highF = Math.round(Math.max(...temps));
      const totalPrecip = pts.reduce((s, p) => s + (p.precipIn ?? 0), 0);
      const totalSnow = pts.reduce((s, p) => s + (p.snowIn ?? 0), 0);
      const minWb = Math.min(...pts.map((p) => p.wetBulbF ?? p.tempF ?? 45));

      const isEve = dk === dataset.christmasEveDate;
      const isDay = dk === dataset.christmasDayDate;

      const ensBands = bundle.ensembleHourly.filter((b) => b.timeIso.startsWith(dk));
      const peakEnsSnow =
        ensBands.length > 0 ? Math.max(...ensBands.map((b) => b.hourlySnowProbPct)) : 0;

      const isSnowOrMix =
        (isEve && bundle.christmasEve.flakeProbPct >= 20) ||
        (isDay && bundle.christmasDay.flakeProbPct >= 20) ||
        totalSnow >= 0.05 ||
        (totalPrecip >= 0.04 && minWb <= 33.5);

      const precipProbPct = isEve
        ? bundle.christmasEve.flakeProbPct
        : isDay
          ? bundle.christmasDay.flakeProbPct
          : Math.min(95, Math.round(Math.max(peakEnsSnow, totalPrecip >= 0.25 ? 80 : totalPrecip * 300)));

      const d = new Date(`${dk}T12:00:00-08:00`);
      rows.push({
        dateKey: dk,
        dayShort: isEve ? 'Xmas Eve' : isDay ? 'Christmas' : d.toLocaleDateString('en-US', { weekday: 'short' }),
        dateNum: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        isEve,
        isDay,
        lowF,
        highF,
        precipProbPct,
        isSnowOrMix,
      });
    }
    return rows.slice(0, 8);
  }, [bundle, dataset.christmasEveDate, dataset.christmasDayDate]);

  if (!bundle) return null;

  const weekMin = dailyRows.length > 0 ? Math.min(...dailyRows.map((r) => r.lowF)) : 28;
  const weekMax = dailyRows.length > 0 ? Math.max(...dailyRows.map((r) => r.highF)) : 52;
  const tempSpan = Math.max(8, weekMax - weekMin);

  const eve = bundle.christmasEve;
  const day = bundle.christmasDay;
  const combined = bundle.combinedHolidayFlakeProbPct;

  // Dynamic Mercury-Weather sky card atmosphere based on snow odds
  const skyGradient =
    combined >= 45
      ? 'linear-gradient(155deg, #2b5876 0%, #1d3c5e 52%, #15253b 100%)'
      : combined >= 20
        ? 'linear-gradient(155deg, #24476b 0%, #19324d 55%, #132236 100%)'
        : 'linear-gradient(155deg, #1f3a58 0%, #162a40 55%, #121e2e 100%)';

  const primaryAnswer =
    combined >= 50
      ? 'Snow or wet mix is genuinely in play'
      : combined >= 22
        ? 'Small snow window, mostly on Christmas Eve'
        : 'Cold rain favored, slight outlier watch';

  const peakGorgeMb = eve.gorgeGradientMb ?? day.gorgeGradientMb ?? 0;

  return (
    <section className="space-y-4">
      {/* Top 2-Column Native Weather Layout: Mercury Sky Hero + Carrot/Hello Weather 8-Day Range Bars */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left (7 cols): Mercury Weather Style Drenched Atmospheric Sky Card */}
        <div
          className="flex flex-col justify-between rounded-[26px] p-6 text-white shadow-lg sm:p-7 lg:col-span-7"
          style={{ background: skyGradient }}
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  {location.name}
                </h1>
                <p className="tnum mt-0.5 text-sm text-sky-100/75">
                  {location.tagline} · {location.elevationFt.toLocaleString()} ft elevation
                </p>
              </div>

              <span className="tnum rounded-full bg-white/14 px-3 py-1 text-xs font-medium text-white/95 backdrop-blur-xs">
                Confidence: {bundle.confidenceLabel} ({bundle.confidenceScore}%)
              </span>
            </div>

            {/* Big Clean Mercury-Style Readout */}
            <div className="mt-7 flex flex-wrap items-baseline gap-4">
              <div className="tnum text-7xl font-semibold tracking-tighter text-white sm:text-8xl">
                {combined}%
              </div>
              <div className="max-w-xs">
                <div className="text-lg font-medium text-white leading-snug">{primaryAnswer}</div>
                <div className="mt-1 text-xs text-sky-100/80 leading-relaxed">
                  Chance of seeing snowflakes in the air on Dec 24 or Dec 25 across{' '}
                  {bundle.ensembleTotalMembers || 122} ensemble runs and 9 weather models.
                </div>
              </div>
            </div>

            {/* Plain-English Human Commentary (Acme / Dark Sky & Carrot tone) */}
            <p className="mt-5 max-w-2xl text-sm leading-relaxed text-sky-50/90">
              {location.microclimateNotes}
              {location.hillCallout ? ` (${location.hillCallout}.)` : ''}
            </p>
          </div>

          {/* Mercury-Style Bottom Inline 4-Column Stat Strip */}
          <div className="mt-7 grid grid-cols-2 gap-4 border-t border-white/14 pt-4 sm:grid-cols-4">
            <div>
              <div className="text-xs text-sky-100/70">Christmas Eve</div>
              <div className="tnum mt-0.5 text-lg font-semibold text-white">
                {eve.flakeProbPct}%{' '}
                <span className="text-xs font-normal text-sky-100/75">
                  ({eve.highTempF ?? '--'}°/{eve.lowTempF ?? '--'}°)
                </span>
              </div>
            </div>

            <div>
              <div className="text-xs text-sky-100/70">Christmas Day</div>
              <div className="tnum mt-0.5 text-lg font-semibold text-white">
                {day.flakeProbPct}%{' '}
                <span className="text-xs font-normal text-sky-100/75">
                  ({day.highTempF ?? '--'}°/{day.lowTempF ?? '--'}°)
                </span>
              </div>
            </div>

            <div>
              <div className="text-xs text-sky-100/70">Dusting (0.2&quot;+)</div>
              <div className="tnum mt-0.5 text-lg font-semibold text-white">
                {Math.max(eve.dustingProbPct, day.dustingProbPct)}%
              </div>
            </div>

            <div>
              <div className="text-xs text-sky-100/70">Gorge Gradient</div>
              <div className="tnum mt-0.5 text-lg font-semibold text-white">
                {peakGorgeMb >= 0 ? `+${peakGorgeMb.toFixed(1)}` : peakGorgeMb.toFixed(1)} mb
              </div>
            </div>
          </div>
        </div>

        {/* Right (5 cols): Carrot / Hello Weather 8-Day Temperature Range Card */}
        <div className="flex flex-col justify-between rounded-[26px] bg-[#17191e] p-5 sm:p-6 lg:col-span-5">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                8-Day Outlook &amp; Holiday Window
              </h2>
              <span className="text-[11px] text-zinc-500">NBM 2.5km + Ensemble</span>
            </div>

            <div className="divide-y divide-white/[0.05]">
              {dailyRows.map((row) => {
                const leftPct = ((row.lowF - weekMin) / tempSpan) * 100;
                const widthPct = Math.max(12, ((row.highF - row.lowF) / tempSpan) * 100);
                const isHoliday = row.isEve || row.isDay;

                // Bar gradient: cool ice blue on cold low end, soft teal/amber on mild end
                const barBg =
                  row.lowF <= 33
                    ? 'linear-gradient(90deg, #38bdf8 0%, #34d399 65%, #fbbf24 100%)'
                    : 'linear-gradient(90deg, #2dd4bf 0%, #a3e635 60%, #fb923c 100%)';

                return (
                  <div
                    key={row.dateKey}
                    className={`flex items-center gap-2.5 py-2.5 ${
                      isHoliday ? '-mx-2.5 rounded-xl bg-white/[0.04] px-2.5' : ''
                    }`}
                  >
                    {/* Day Name */}
                    <div className="w-[118px] shrink-0 whitespace-nowrap">
                      <span
                        className={`text-sm ${
                          isHoliday ? 'font-semibold text-white' : 'font-medium text-zinc-300'
                        }`}
                      >
                        {row.dayShort}
                      </span>
                      <span className="tnum ml-1.5 text-[11px] text-zinc-500">{row.dateNum}</span>
                    </div>

                    {/* Weather Icon + Precip/Snow % (Hello Weather style) */}
                    <div className="flex w-16 shrink-0 items-center gap-1.5">
                      {row.isSnowOrMix ? (
                        <CloudSnow className="h-4 w-4 shrink-0 text-sky-300" />
                      ) : row.precipProbPct >= 25 ? (
                        <CloudRain className="h-4 w-4 shrink-0 text-sky-400" />
                      ) : (
                        <Sun className="h-4 w-4 shrink-0 text-amber-300" />
                      )}
                      {row.precipProbPct >= 5 && (
                        <span
                          className={`tnum text-xs font-semibold ${
                            row.isSnowOrMix ? 'text-sky-300' : 'text-sky-400/90'
                          }`}
                        >
                          {row.precipProbPct}%
                        </span>
                      )}
                    </div>

                    {/* Low Temp */}
                    <span
                      className={`tnum w-8 shrink-0 text-right text-sm ${
                        row.lowF <= 33 ? 'font-semibold text-sky-300' : 'text-zinc-400'
                      }`}
                    >
                      {row.lowF}°
                    </span>

                    {/* Carrot / Apple Weather Proportional Range Pill */}
                    <div className="relative h-1.5 flex-1 rounded-full bg-zinc-800">
                      <div
                        className="absolute top-0 h-1.5 rounded-full"
                        style={{
                          left: `${Math.max(0, Math.min(88, leftPct))}%`,
                          width: `${Math.min(100 - leftPct, widthPct)}%`,
                          background: barBg,
                        }}
                      />
                    </div>

                    {/* High Temp */}
                    <span className="tnum w-8 shrink-0 text-right text-sm font-medium text-zinc-100">
                      {row.highF}°
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-3 pt-2 text-xs text-zinc-500">
            {bundle.confidenceReasoning}
          </div>
        </div>
      </div>

      {/* Carrot / Hello Weather Matte Detail Grid (Zero Nested Borders!) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-[20px] bg-[#17191e] p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-sky-400 uppercase">
            <Snowflake className="h-3.5 w-3.5" />
            <span>Dec 24 Eve</span>
          </div>
          <div className="tnum mt-2 text-2xl font-semibold text-white">{eve.flakeProbPct}%</div>
          <p className="mt-1 text-xs text-zinc-400">
            {eve.ensembleMembersWithFlakes} of {eve.ensembleMembersTotal} runs show flakes
          </p>
        </div>

        <div className="rounded-[20px] bg-[#17191e] p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-amber-400 uppercase">
            <Snowflake className="h-3.5 w-3.5" />
            <span>Dec 25 Day</span>
          </div>
          <div className="tnum mt-2 text-2xl font-semibold text-white">{day.flakeProbPct}%</div>
          <p className="mt-1 text-xs text-zinc-400">
            {day.ensembleMembersWithFlakes} of {day.ensembleMembersTotal} runs show flakes
          </p>
        </div>

        <div className="rounded-[20px] bg-[#17191e] p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-teal-400 uppercase">
            <Thermometer className="h-3.5 w-3.5" />
            <span>Min Wet-Bulb</span>
          </div>
          <div className="tnum mt-2 text-2xl font-semibold text-white">
            {eve.minWetBulbF !== null ? `${eve.minWetBulbF}°` : '--'}
          </div>
          <p className="mt-1 text-xs text-zinc-400">Needs 33.5° or lower for snow</p>
        </div>

        <div className="rounded-[20px] bg-[#17191e] p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-indigo-400 uppercase">
            <Mountain className="h-3.5 w-3.5" />
            <span>Snow Level</span>
          </div>
          <div className="tnum mt-2 text-2xl font-semibold text-white">
            {eve.minFreezingLevelFt !== null
              ? `${eve.minFreezingLevelFt.toLocaleString()} ft`
              : '--'}
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Station sits at {location.elevationFt.toLocaleString()} ft
          </p>
        </div>

        <div className="rounded-[20px] bg-[#17191e] p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-emerald-400 uppercase">
            <Wind className="h-3.5 w-3.5" />
            <span>Gorge Flow</span>
          </div>
          <div className="tnum mt-2 text-2xl font-semibold text-white">
            {peakGorgeMb >= 0 ? `+${peakGorgeMb.toFixed(1)}` : peakGorgeMb.toFixed(1)} mb
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            {peakGorgeMb >= 3.5
              ? 'Strong cold east outflow'
              : peakGorgeMb >= 1.2
                ? 'Light east Gorge breeze'
                : 'Milder west/valley flow'}
          </p>
        </div>

        <div className="rounded-[20px] bg-[#17191e] p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-blue-400 uppercase">
            <Droplets className="h-3.5 w-3.5" />
            <span>Snow Range</span>
          </div>
          <div className="tnum mt-2 text-2xl font-semibold text-white">
            {eve.snowRangeIn.median}&quot;–{Math.max(eve.snowRangeIn.p90, day.snowRangeIn.p90)}&quot;
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Outlier ceiling: {Math.max(eve.snowRangeIn.maxOutlier, day.snowRangeIn.maxOutlier)}&quot;
          </p>
        </div>
      </div>

      {/* EverythingWeather-Inspired Saved Locations Comparison Strip + NWS Portland Forecaster Note */}
      <div className="rounded-[24px] bg-[#17191e] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
            All Metro Locations · Christmas Eve &amp; Day Snow Chance
          </h2>
          {dataset.nwsDiscussion && (
            <button
              onClick={() => setShowNwsNotes((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300"
            >
              <span>NWS Portland Forecaster Discussion</span>
              {showNwsNotes ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
          {[...CORE_LOCATIONS, ...BENCHMARK_LOCATIONS].map((loc) => {
            const b = dataset.locations[loc.id];
            if (!b) return null;
            const active = loc.id === selectedLocationId;
            const isBench = loc.role === 'benchmark';

            return (
              <button
                key={loc.id}
                onClick={() => onSelectLocation(loc.id)}
                className={`flex flex-col justify-between rounded-2xl p-3 text-left transition ${
                  active
                    ? 'bg-[#262932] ring-1 ring-white/25'
                    : 'bg-[#1e2027] hover:bg-[#242730]'
                }`}
              >
                <div>
                  <div className="truncate text-xs font-semibold text-white">
                    {loc.shortName.replace(' (1,073 ft)', '')}
                  </div>
                  <div className="tnum text-[11px] text-zinc-400">
                    {isBench
                      ? loc.id === 'troutdale'
                        ? 'Gorge ref'
                        : '1,073 ft ref'
                      : `${loc.elevationFt} ft`}
                  </div>
                </div>

                <div className="mt-3 flex items-baseline justify-between">
                  <span
                    className={`tnum text-xl font-semibold ${
                      b.combinedHolidayFlakeProbPct >= 25 ? 'text-sky-300' : 'text-white'
                    }`}
                  >
                    {b.combinedHolidayFlakeProbPct}%
                  </span>
                  <span className="tnum text-[11px] text-zinc-400">
                    {b.christmasEve.lowTempF ?? '--'}°
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {showNwsNotes && dataset.nwsDiscussion && (
          <div className="mt-4 space-y-2 border-t border-white/[0.06] pt-4 text-xs leading-relaxed text-zinc-300">
            <div className="flex flex-wrap items-center justify-between gap-2 text-zinc-400">
              <span className="font-medium text-zinc-200">{dataset.nwsDiscussion.office}</span>
              <a
                href={dataset.nwsDiscussion.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-sky-400 hover:underline"
              >
                Read full Area Forecast Discussion <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <p>{dataset.nwsDiscussion.synopsisExcerpt}</p>
            {dataset.nwsDiscussion.holidayMentionExcerpt && (
              <p className="rounded-xl bg-[#1e2128] p-3 text-zinc-200">
                <span className="font-semibold text-sky-300">Extended snow / wind notes: </span>
                {dataset.nwsDiscussion.holidayMentionExcerpt}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
