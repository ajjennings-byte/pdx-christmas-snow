import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudRain,
  CloudSnow,
  CloudSun,
  EyeOff,
  Lock,
  Pin,
  RotateCcw,
  Snowflake,
  Sparkles,
  Sun,
} from 'lucide-react';
import { getLocationById } from '../config/locations';
import { WEATHER_MODELS } from '../config/models';
import { HourlyModelPoint, LocationForecastBundle, WeatherModelMeta } from '../types/weather';
import {
  getWeatherIconKind,
  getWindyTempBg,
  getWindyWindBg,
} from '../utils/snowConfidence';

interface MeteogramBasicGridProps {
  bundle: LocationForecastBundle;
  locationId: string;
  christmasEveDate: string;
  christmasDayDate: string;
  useWetBulb: boolean;
}

interface ThreeHourCell {
  timeIso: string;
  dateKey: string;
  hourLabel: string;
  dayHeaderLabel: string;
  isFirstOfDay: boolean;
  isChristmasEve: boolean;
  isChristmasDay: boolean;
  point: HourlyModelPoint | null;
  precip3hIn: number;
  snow3hIn: number;
}

const ConditionIcon: React.FC<{
  kind: ReturnType<typeof getWeatherIconKind>;
}> = ({ kind }) => {
  switch (kind) {
    case 'snow':
      return <Snowflake className="h-4 w-4 text-cyan-300 drop-shadow-[0_0_6px_rgba(34,211,238,0.7)]" />;
    case 'mix':
      return <CloudSnow className="h-4 w-4 text-fuchsia-300" />;
    case 'rain':
      return <CloudRain className="h-4 w-4 text-sky-400" />;
    case 'drizzle':
      return <CloudDrizzle className="h-4 w-4 text-sky-300/80" />;
    case 'fog':
      return <CloudFog className="h-4 w-4 text-slate-400" />;
    case 'cloudy':
      return <Cloud className="h-4 w-4 text-slate-400" />;
    case 'partly':
      return <CloudSun className="h-4 w-4 text-amber-200/90" />;
    case 'clear':
      return <Sun className="h-4 w-4 text-amber-300" />;
  }
};

export const MeteogramBasicGrid: React.FC<MeteogramBasicGridProps> = ({
  bundle,
  locationId,
  christmasEveDate,
  christmasDayDate,
  useWetBulb,
}) => {
  const location = getLocationById(locationId);
  const [pinnedIds, setPinnedIds] = useState<string[]>(['nbm', 'ecmwf']);
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const scrollRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const isSyncingScroll = useRef(false);

  // Sync horizontal scrolling across all stacked model rows (just like Windy's Compare Forecasts!)
  const handleRowScroll = (sourceId: string, scrollLeft: number) => {
    if (isSyncingScroll.current) return;
    isSyncingScroll.current = true;
    for (const [id, el] of Object.entries(scrollRefs.current)) {
      if (id !== sourceId && el && Math.abs(el.scrollLeft - scrollLeft) > 1) {
        el.scrollLeft = scrollLeft;
      }
    }
    requestAnimationFrame(() => {
      isSyncingScroll.current = false;
    });
  };

  // Master 3-hour timeline derived from GFS or ECMWF (full 10 days)
  const masterTimeline = useMemo(() => {
    const refSeries = bundle.models['ecmwf'] ?? bundle.models['gfs'] ?? bundle.models['nbm'];
    if (!refSeries) return [];
    const indices: number[] = [];
    for (let i = 1; i < refSeries.hourly.length; i += 3) {
      indices.push(i);
    }
    return indices.map((idx) => refSeries.hourly[idx].timeIso);
  }, [bundle.models]);

  const scrollToDate = (datePrefix: string) => {
    const colIdx = masterTimeline.findIndex((iso) => iso.startsWith(datePrefix));
    if (colIdx < 0) return;
    const targetLeft = Math.max(0, colIdx * 46 - 40);
    for (const el of Object.values(scrollRefs.current)) {
      if (el) el.scrollTo({ left: targetLeft, behavior: 'smooth' });
    }
  };

  const togglePin = (id: string) => {
    setPinnedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev]));
  };

  const hideModel = (id: string) => {
    setHiddenIds((prev) => [...prev, id]);
  };

  const orderedModels: WeatherModelMeta[] = useMemo(() => {
    const visible = WEATHER_MODELS.filter((m) => !hiddenIds.includes(m.id));
    return [
      ...visible.filter((m) => pinnedIds.includes(m.id)),
      ...visible.filter((m) => !pinnedIds.includes(m.id)),
    ];
  }, [pinnedIds, hiddenIds]);

  return (
    <div className="space-y-3">
      {/* Quick Navigation & Hidden Models Restore Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-slate-950/70 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-400">Jump timeline:</span>
          <button
            onClick={() => {
              for (const el of Object.values(scrollRefs.current)) {
                if (el) el.scrollTo({ left: 0, behavior: 'smooth' });
              }
            }}
            className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:border-slate-700"
          >
            Today (Start)
          </button>
          <button
            onClick={() => scrollToDate(christmasEveDate)}
            className="flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-3 py-1 text-xs font-bold text-cyan-200 transition hover:bg-cyan-500/25"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span>Snap to Dec 24–25 Christmas Window</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-400">
          <span>
            Showing <strong className="text-slate-200">{useWetBulb ? 'Wet-Bulb °F' : '2m Air Temp °F'}</strong>{' '}
            • 3h intervals
          </span>
          {hiddenIds.length > 0 && (
            <button
              onClick={() => setHiddenIds([])}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2 py-0.5 text-xs text-cyan-300 hover:text-white"
            >
              <RotateCcw className="h-3 w-3" />
              Restore {hiddenIds.length} hidden
            </button>
          )}
        </div>
      </div>

      {/* Stacked Model Rows */}
      <div className="space-y-3">
        {orderedModels.map((meta) => {
          const series = bundle.models[meta.id];
          const isPinned = pinnedIds.includes(meta.id);

          // Build 3-hour cells aligned to masterTimeline
          const hourlyMap = new Map<string, number>();
          series?.hourly.forEach((pt, i) => hourlyMap.set(pt.timeIso, i));

          let prevDate = '';
          const cells: ThreeHourCell[] = masterTimeline.map((iso) => {
            const dateKey = iso.slice(0, 10);
            const isFirstOfDay = dateKey !== prevDate;
            prevDate = dateKey;

            const d = new Date(`${iso}:00-08:00`);
            const hourLabel = String(d.getHours());
            const dayHeaderLabel = d.toLocaleDateString('en-US', {
              weekday: 'short',
              day: 'numeric',
            });

            const idx = hourlyMap.get(iso);
            const pt = idx !== undefined && series ? series.hourly[idx] : null;
            const validPt = pt && pt.tempF !== null ? pt : null;

            // Sum 3-hour precipitation and snow around idx-1, idx, idx+1
            let precip3h = 0;
            let snow3h = 0;
            if (idx !== undefined && series) {
              for (const offset of [-1, 0, 1]) {
                const sub = series.hourly[idx + offset];
                if (sub) {
                  precip3h += sub.precipIn ?? 0;
                  snow3h += sub.snowIn ?? 0;
                }
              }
            }

            return {
              timeIso: iso,
              dateKey,
              hourLabel,
              dayHeaderLabel,
              isFirstOfDay,
              isChristmasEve: dateKey === christmasEveDate,
              isChristmasDay: dateKey === christmasDayDate,
              point: validPt,
              precip3hIn: Math.round(precip3h * 100) / 100,
              snow3hIn: Math.round(snow3h * 100) / 100,
            };
          });

          // Calculate Christmas Eve + Day snow total for this specific model badge
          const xmasSnowSum = cells
            .filter((c) => c.isChristmasEve || c.isChristmasDay)
            .reduce((s, c) => s + c.snow3hIn, 0);

          return (
            <div
              key={meta.id}
              className="overflow-hidden rounded-xl border border-slate-800/95 bg-[#0c1424]/95 shadow-lg"
            >
              {/* Model Title Bar (matches Windy screenshot row header!) */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-950/80 px-3.5 py-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: meta.accentColor }}
                  />
                  <span className="font-display text-sm font-bold text-white">{meta.shortName}</span>
                  <span className="rounded border border-slate-700/80 bg-slate-900 px-1.5 py-0.5 font-mono-num text-[10px] text-slate-300">
                    {meta.badgeText}
                  </span>

                  <button
                    onClick={() => togglePin(meta.id)}
                    className={`inline-flex items-center gap-1 text-[11px] transition ${
                      isPinned ? 'text-amber-300' : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <Pin className="h-3 w-3" />
                    <span>{isPinned ? 'Pinned' : 'Pin to top'}</span>
                  </button>

                  <button
                    onClick={() => hideModel(meta.id)}
                    className="inline-flex items-center gap-1 text-[11px] text-slate-500 transition hover:text-slate-300"
                  >
                    <EyeOff className="h-3 w-3" />
                    <span>Hide</span>
                  </button>
                </div>

                {/* Right-side Holiday Snow Callout for this model */}
                <div className="flex items-center gap-2 text-xs">
                  {series?.reachesChristmasEve ? (
                    <span
                      className={`rounded-md border px-2 py-0.5 font-mono-num text-[11px] font-bold ${
                        xmasSnowSum >= 0.2
                          ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                          : xmasSnowSum > 0.02
                            ? 'border-sky-400/35 bg-sky-500/15 text-sky-200'
                            : 'border-slate-800 bg-slate-900 text-slate-400'
                      }`}
                    >
                      Dec 24–25 Snow: {xmasSnowSum > 0 ? `${xmasSnowSum.toFixed(1)}"` : '0.0"'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 font-mono-num text-[11px] text-amber-200">
                      <Lock className="h-3 w-3" />
                      Unlocks Dec 24 in ~{series?.unlocksChristmasEveInHours ?? '--'}h ({meta.horizonHours}h max)
                    </span>
                  )}
                </div>
              </div>

              {/* Meteogram Body: Sticky Left Legend + Synced Horizontal Scroll Grid */}
              <div className="flex">
                {/* Sticky Row Labels Column */}
                <div className="flex w-24 shrink-0 flex-col justify-between border-r border-slate-800/90 bg-[#09101d] py-1.5 pr-2 pl-3 text-right text-[11px] text-slate-400 select-none">
                  <div className="h-5 leading-5 font-semibold text-slate-500">Day</div>
                  <div className="h-5 leading-5">Hours</div>
                  <div className="h-6 leading-6">Sky</div>
                  <div className="h-7 leading-7 font-semibold text-slate-300">
                    {useWetBulb ? 'Wet-Bulb' : 'Temp °F'}
                  </div>
                  <div className="h-6 leading-6 text-sky-300">Precip in</div>
                  <div className="h-6 leading-6 text-cyan-300 font-semibold">Snow in</div>
                  <div className="h-6 leading-6">Wind mph</div>
                </div>

                {/* Horizontally Scrollable 3h Cells */}
                <div
                  ref={(el) => {
                    scrollRefs.current[meta.id] = el;
                  }}
                  onScroll={(e) => handleRowScroll(meta.id, e.currentTarget.scrollLeft)}
                  className="meteogram-scroll flex overflow-x-auto py-1.5"
                >
                  {cells.map((cell) => {
                    const holidayBg = cell.isChristmasDay
                      ? 'bg-amber-500/[0.07]'
                      : cell.isChristmasEve
                        ? 'bg-cyan-500/[0.07]'
                        : '';
                    const dayDivider = cell.isFirstOfDay ? 'border-l border-slate-700/80' : '';

                    if (!cell.point) {
                      return (
                        <div
                          key={cell.timeIso}
                          className={`flex w-[46px] shrink-0 flex-col items-center justify-between text-center ${dayDivider} ${holidayBg}`}
                        >
                          <div className="h-5 w-full truncate px-1 text-left text-[10px] font-bold text-slate-500">
                            {cell.isFirstOfDay ? cell.dayHeaderLabel : ''}
                          </div>
                          <div className="h-5 font-mono-num text-[10px] text-slate-600">
                            {cell.hourLabel}
                          </div>
                          <div className="flex h-[124px] w-full items-center justify-center bg-slate-950/50 text-[10px] text-slate-700">
                            ·
                          </div>
                        </div>
                      );
                    }

                    const tempVal = useWetBulb
                      ? (cell.point.wetBulbF ?? cell.point.tempF)
                      : cell.point.tempF;
                    const iconKind = getWeatherIconKind(cell.point, location.elevationFt);
                    const windMph = cell.point.windMph;
                    const windDir = cell.point.windDirDeg ?? 0;

                    return (
                      <div
                        key={cell.timeIso}
                        className={`flex w-[46px] shrink-0 flex-col items-center text-center ${dayDivider} ${holidayBg}`}
                      >
                        {/* Day Banner */}
                        <div className="h-5 w-full overflow-visible px-1 text-left whitespace-nowrap">
                          {cell.isFirstOfDay && (
                            <span
                              className={`inline-block rounded px-1 text-[10px] font-bold ${
                                cell.isChristmasDay
                                  ? 'bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50'
                                  : cell.isChristmasEve
                                    ? 'bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/50'
                                    : 'text-slate-300'
                              }`}
                            >
                              {cell.isChristmasEve
                                ? '🎄 Thu 24 Eve'
                                : cell.isChristmasDay
                                  ? '🎄 Fri 25 Xmas'
                                  : cell.dayHeaderLabel}
                            </span>
                          )}
                        </div>

                        {/* 3h Hour Label */}
                        <div className="h-5 font-mono-num text-[10px] leading-5 text-slate-400">
                          {cell.hourLabel}
                        </div>

                        {/* Weather Icon */}
                        <div className="flex h-6 items-center justify-center">
                          <ConditionIcon kind={iconKind} />
                        </div>

                        {/* Windy Thermal Ribbon Cell */}
                        <div
                          className="flex h-7 w-full items-center justify-center font-mono-num text-xs font-bold text-white"
                          style={{ backgroundColor: getWindyTempBg(tempVal, 0.36) }}
                        >
                          {tempVal !== null ? `${Math.round(tempVal)}°` : '--'}
                        </div>

                        {/* Liquid Rain / Precip Row */}
                        <div className="flex h-6 w-full items-center justify-center font-mono-num text-[10px] text-sky-300/90">
                          {cell.precip3hIn >= 0.01 ? cell.precip3hIn.toFixed(2) : ''}
                        </div>

                        {/* Glowing Cyan Snow Row */}
                        <div className="flex h-6 w-full items-center justify-center font-mono-num text-[10px]">
                          {cell.snow3hIn >= 0.02 ? (
                            <span className="rounded bg-cyan-400/25 px-1 font-bold text-cyan-200 ring-1 ring-cyan-400/40">
                              {cell.snow3hIn.toFixed(2)}
                            </span>
                          ) : iconKind === 'mix' ? (
                            <span className="text-[9px] font-semibold text-fuchsia-300">mix</span>
                          ) : (
                            ''
                          )}
                        </div>

                        {/* Wind Speed + Directional Arrow */}
                        <div
                          className="flex h-6 w-full items-center justify-center gap-0.5 font-mono-num text-[10px] text-slate-200"
                          style={{ backgroundColor: getWindyWindBg(windMph) }}
                        >
                          {windMph !== null && (
                            <>
                              <ArrowUp
                                className="h-2.5 w-2.5 shrink-0 opacity-75"
                                style={{ transform: `rotate(${(windDir + 180) % 360}deg)` }}
                              />
                              <span>{windMph}</span>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
