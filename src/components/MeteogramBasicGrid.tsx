import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudRain,
  CloudSnow,
  CloudSun,
  Snowflake,
  Sun,
} from 'lucide-react';
import { getLocationById } from '../config/locations';
import { WEATHER_MODELS } from '../config/models';
import { HourlyModelPoint, LocationForecastBundle } from '../types/weather';
import {
  getWeatherIconKind,
  getWindyTempBg,
  getWindyWindBg,
} from '../utils/snowConfidence';

interface MeteogramBasicGridProps {
  theme: 'dark' | 'light';
  bundle: LocationForecastBundle;
  locationId: string;
  christmasEveDate: string;
  christmasDayDate: string;
  useWetBulb: boolean;
}

type MatrixMode = 'overview' | 'snow' | 'wind' | 'detailed';

const ConditionMiniIcon: React.FC<{
  kind: ReturnType<typeof getWeatherIconKind>;
}> = ({ kind }) => {
  switch (kind) {
    case 'snow':
      return <Snowflake className="h-3.5 w-3.5 text-sky-600 dark:text-sky-300" />;
    case 'mix':
      return <CloudSnow className="h-3.5 w-3.5 text-sky-600 dark:text-sky-300" />;
    case 'rain':
      return <CloudRain className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />;
    case 'drizzle':
      return <CloudDrizzle className="h-3.5 w-3.5 text-sky-500 dark:text-sky-400/80" />;
    case 'fog':
      return <CloudFog className="h-3.5 w-3.5 text-[var(--text-muted)]" />;
    case 'cloudy':
      return <Cloud className="h-3.5 w-3.5 text-[var(--text-muted)]" />;
    case 'partly':
      return <CloudSun className="h-3.5 w-3.5 text-amber-500 dark:text-amber-300" />;
    case 'clear':
      return <Sun className="h-3.5 w-3.5 text-amber-500 dark:text-amber-300" />;
  }
};

export const MeteogramBasicGrid: React.FC<MeteogramBasicGridProps> = ({
  theme,
  bundle,
  locationId,
  christmasEveDate,
  christmasDayDate,
  useWetBulb,
}) => {
  const isLight = theme === 'light';
  const location = getLocationById(locationId);
  const [mode, setMode] = useState<MatrixMode>('overview');
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const masterTimeline = useMemo(() => {
    const refSeries = bundle.models['ecmwf'] ?? bundle.models['gfs'] ?? bundle.models['nbm'];
    if (!refSeries) return [];
    const out: string[] = [];
    for (let i = 0; i < refSeries.hourly.length; i += 3) {
      out.push(refSeries.hourly[i].timeIso);
    }
    return out;
  }, [bundle.models]);

  const headerCols = useMemo(() => {
    let prevDate = '';
    return masterTimeline.map((iso) => {
      const dateKey = iso.slice(0, 10);
      const isFirstOfDay = dateKey !== prevDate;
      prevDate = dateKey;
      const d = new Date(`${iso}:00-08:00`);
      const hr = d.getHours();
      const hourLabel =
        hr === 0 ? '12a' : hr === 12 ? '12p' : hr > 12 ? `${hr - 12}p` : `${hr}a`;
      const isEve = dateKey === christmasEveDate;
      const isDay = dateKey === christmasDayDate;
      const dayLabel = isEve
        ? 'THU 24 · XMAS EVE'
        : isDay
          ? 'FRI 25 · CHRISTMAS'
          : d
              .toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' })
              .toUpperCase();

      return {
        iso,
        dateKey,
        isFirstOfDay,
        hourLabel,
        dayLabel,
        isEve,
        isDay,
      };
    });
  }, [masterTimeline, christmasEveDate, christmasDayDate]);

  const scrollToDate = (datePrefix: string, smooth = true) => {
    const colIdx = masterTimeline.findIndex((iso) => iso.startsWith(datePrefix));
    if (colIdx < 0 || !scrollContainerRef.current) return;
    const colWidth = 48;
    scrollContainerRef.current.scrollTo({
      left: Math.max(0, colIdx * colWidth - 48),
      behavior: smooth ? 'smooth' : 'auto',
    });
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      scrollToDate(christmasEveDate, false);
    }, 60);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [christmasEveDate]);

  return (
    <div className="space-y-3">
      {/* Sub-controls: Metric lens + Jump buttons */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="flex flex-wrap items-center gap-1 rounded-full p-1"
          style={{ backgroundColor: 'var(--bg-seg-track)' }}
        >
          {(
            [
              { id: 'overview', label: 'Temp & Sky' },
              { id: 'snow', label: 'Snow & Rain' },
              { id: 'wind', label: 'Wind' },
              { id: 'detailed', label: 'Full Rows' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => setMode(item.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                mode === item.id
                  ? 'bg-[var(--bg-seg-thumb)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => scrollContainerRef.current?.scrollTo({ left: 0, behavior: 'smooth' })}
            className="rounded-full bg-[var(--bg-pill)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-pill-hover)]"
          >
            Today
          </button>
          <button
            onClick={() => scrollToDate(christmasEveDate, true)}
            className="rounded-full bg-sky-600 px-3 py-1 text-xs font-medium text-white hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400"
          >
            Dec 24 &amp; 25
          </button>
        </div>
      </div>

      {/* Unified Windy-Style Single Comparison Sheet */}
      <div className="wx-inset overflow-hidden rounded-2xl border border-[var(--border-subtle)]">
        <div className="flex">
          {/* Sticky Left Model Names Column */}
          <div
            className="w-32 shrink-0 border-r border-[var(--border-subtle)] sm:w-36"
            style={{ backgroundColor: 'var(--bg-header-cell)' }}
          >
            <div className="flex h-12 flex-col justify-end border-b border-[var(--border-subtle)] px-3 pb-1.5">
              <span className="text-[11px] font-medium text-[var(--text-muted)]">
                {useWetBulb ? 'Wet-Bulb °F' : 'Model / Grid'}
              </span>
            </div>

            {WEATHER_MODELS.map((meta) => {
              const series = bundle.models[meta.id];
              let holidaySnow = 0;
              if (series) {
                for (const h of series.hourly) {
                  if (
                    h.timeIso.startsWith(christmasEveDate) ||
                    h.timeIso.startsWith(christmasDayDate)
                  ) {
                    holidaySnow += h.snowIn ?? 0;
                  }
                }
              }

              const rowHeight = mode === 'detailed' ? 'h-[104px]' : 'h-[50px]';

              return (
                <div
                  key={meta.id}
                  className={`flex ${rowHeight} flex-col justify-center border-b border-[var(--border-subtle)] px-3`}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: meta.accentColor }}
                    />
                    <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                      {meta.shortName}
                    </span>
                  </div>
                  <div className="tnum mt-0.5 pl-3.5 text-[11px]">
                    {series?.reachesChristmasEve ? (
                      holidaySnow >= 0.05 ? (
                        <span className="font-semibold text-sky-600 dark:text-sky-300">
                          {holidaySnow.toFixed(1)}&quot; Xmas snow
                        </span>
                      ) : (
                        <span className="text-[var(--text-faint)]">0.0&quot; snow</span>
                      )
                    ) : (
                      <span className="text-[var(--text-faint)]">{meta.horizonHours}h horizon</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Shared Horizontal Scroll Grid */}
          <div ref={scrollContainerRef} className="clean-scroll flex-1 overflow-x-auto">
            <div style={{ width: `${headerCols.length * 48}px` }}>
              <div
                className="flex h-12 flex-col border-b border-[var(--border-subtle)]"
                style={{ backgroundColor: 'var(--bg-header-cell)' }}
              >
                <div className="flex h-[26px] items-center">
                  {headerCols.map((col) => (
                    <div
                      key={`d-${col.iso}`}
                      className={`h-full w-12 shrink-0 overflow-visible px-1.5 leading-[26px] whitespace-nowrap ${
                        col.isFirstOfDay ? 'border-l border-[var(--border-strong)]' : ''
                      } ${
                        col.isEve
                          ? 'bg-sky-500/10'
                          : col.isDay
                            ? 'bg-amber-500/10'
                            : ''
                      }`}
                    >
                      {col.isFirstOfDay && (
                        <span
                          className={`text-[10px] font-semibold tracking-wider ${
                            col.isEve
                              ? 'text-sky-600 dark:text-sky-300'
                              : col.isDay
                                ? 'text-amber-600 dark:text-amber-300'
                                : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {col.dayLabel}
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex h-[22px] items-center">
                  {headerCols.map((col) => (
                    <div
                      key={`h-${col.iso}`}
                      className={`tnum w-12 shrink-0 text-center text-[10px] text-[var(--text-faint)] ${
                        col.isFirstOfDay ? 'border-l border-[var(--border-strong)]' : ''
                      } ${
                        col.isEve
                          ? 'bg-sky-500/10'
                          : col.isDay
                            ? 'bg-amber-500/10'
                            : ''
                      }`}
                    >
                      {col.hourLabel}
                    </div>
                  ))}
                </div>
              </div>

              {WEATHER_MODELS.map((meta) => {
                const series = bundle.models[meta.id];
                const hourlyMap = new Map<string, number>();
                series?.hourly.forEach((pt, idx) => hourlyMap.set(pt.timeIso, idx));

                const rowHeight = mode === 'detailed' ? 'h-[104px]' : 'h-[50px]';

                return (
                  <div
                    key={meta.id}
                    className={`flex ${rowHeight} border-b border-[var(--border-subtle)]`}
                  >
                    {headerCols.map((col) => {
                      const idx = hourlyMap.get(col.iso);
                      const pt: HourlyModelPoint | null =
                        idx !== undefined && series && series.hourly[idx]?.tempF !== null
                          ? series.hourly[idx]
                          : null;

                      const holidayTint = col.isEve
                        ? 'bg-sky-500/[0.05]'
                        : col.isDay
                          ? 'bg-amber-500/[0.05]'
                          : '';

                      if (!pt) {
                        return (
                          <div
                            key={col.iso}
                            className={`flex w-12 shrink-0 items-center justify-center text-[10px] text-[var(--text-faint)] opacity-45 ${
                              col.isFirstOfDay ? 'border-l border-[var(--border-subtle)]' : ''
                            }`}
                          >
                            ·
                          </div>
                        );
                      }

                      let precip3h = 0;
                      let snow3h = 0;
                      if (idx !== undefined && series) {
                        for (const off of [0, 1, 2]) {
                          const sub = series.hourly[idx + off];
                          if (sub) {
                            precip3h += sub.precipIn ?? 0;
                            snow3h += sub.snowIn ?? 0;
                          }
                        }
                      }

                      const tempVal = useWetBulb ? (pt.wetBulbF ?? pt.tempF) : pt.tempF;
                      const iconKind = getWeatherIconKind(pt, location.elevationFt);
                      const windMph = pt.windMph;
                      const windDir = pt.windDirDeg ?? 0;

                      if (mode === 'overview') {
                        return (
                          <div
                            key={col.iso}
                            className={`flex w-12 shrink-0 flex-col items-center justify-between py-1 ${
                              col.isFirstOfDay ? 'border-l border-[var(--border-subtle)]' : ''
                            } ${holidayTint}`}
                            style={{
                              backgroundColor: getWindyTempBg(tempVal, isLight ? 0.24 : 0.22),
                            }}
                          >
                            <ConditionMiniIcon kind={iconKind} />
                            <span className="tnum text-xs font-semibold text-[var(--text-primary)]">
                              {tempVal !== null ? `${Math.round(tempVal)}°` : '--'}
                            </span>
                          </div>
                        );
                      }

                      if (mode === 'snow') {
                        const hasSnow = snow3h >= 0.02;
                        const hasRain = precip3h >= 0.01;
                        return (
                          <div
                            key={col.iso}
                            className={`tnum flex w-12 shrink-0 flex-col items-center justify-center gap-0.5 ${
                              col.isFirstOfDay ? 'border-l border-[var(--border-subtle)]' : ''
                            } ${
                              hasSnow
                                ? 'bg-sky-500/20 text-sky-700 dark:text-sky-200'
                                : hasRain
                                  ? 'bg-blue-500/10 text-blue-600 dark:text-blue-300'
                                  : holidayTint
                            }`}
                          >
                            {hasSnow ? (
                              <>
                                <Snowflake className="h-3 w-3 text-sky-600 dark:text-sky-300" />
                                <span className="text-[11px] font-bold">
                                  {snow3h.toFixed(2)}&quot;
                                </span>
                              </>
                            ) : hasRain ? (
                              <>
                                <span className="text-[10px]">
                                  {precip3h.toFixed(2)}&quot;
                                </span>
                                <span className="text-[9px] text-[var(--text-muted)]">rain</span>
                              </>
                            ) : (
                              <span className="text-[10px] text-[var(--text-faint)]">–</span>
                            )}
                          </div>
                        );
                      }

                      if (mode === 'wind') {
                        return (
                          <div
                            key={col.iso}
                            className={`tnum flex w-12 shrink-0 flex-col items-center justify-center gap-0.5 ${
                              col.isFirstOfDay ? 'border-l border-[var(--border-subtle)]' : ''
                            } ${holidayTint}`}
                            style={{ backgroundColor: getWindyWindBg(windMph) }}
                          >
                            <ArrowUp
                              className="h-3 w-3 text-[var(--text-secondary)]"
                              style={{ transform: `rotate(${(windDir + 180) % 360}deg)` }}
                            />
                            <span className="text-xs font-medium text-[var(--text-primary)]">
                              {windMph ?? '--'}
                            </span>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={col.iso}
                          className={`tnum flex w-12 shrink-0 flex-col items-center justify-between py-1.5 ${
                            col.isFirstOfDay ? 'border-l border-[var(--border-subtle)]' : ''
                          } ${holidayTint}`}
                        >
                          <ConditionMiniIcon kind={iconKind} />
                          <div
                            className="flex h-6 w-full items-center justify-center text-xs font-semibold text-[var(--text-primary)]"
                            style={{
                              backgroundColor: getWindyTempBg(tempVal, isLight ? 0.28 : 0.28),
                            }}
                          >
                            {tempVal !== null ? `${Math.round(tempVal)}°` : '--'}
                          </div>
                          <div className="h-4 text-[10px] leading-4">
                            {snow3h >= 0.02 ? (
                              <span className="rounded bg-sky-500/20 px-1 font-bold text-sky-700 dark:text-sky-200">
                                {snow3h.toFixed(1)}&quot;
                              </span>
                            ) : precip3h >= 0.01 ? (
                              <span className="text-sky-600 dark:text-sky-400/85">
                                {precip3h.toFixed(2)}
                              </span>
                            ) : (
                              ''
                            )}
                          </div>
                          <div className="flex items-center gap-0.5 text-[10px] text-[var(--text-muted)]">
                            {windMph !== null && (
                              <>
                                <ArrowUp
                                  className="h-2.5 w-2.5"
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
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
