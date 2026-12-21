import React, { useMemo, useState } from 'react';
import {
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
import { MetroWeatherDataset } from '../types/weather';
import { getWeatherIconKind } from '../utils/snowConfidence';

interface HolidayHourlyCurveProps {
  theme: 'dark' | 'light';
  dataset: MetroWeatherDataset;
  selectedLocationId: string;
}

type CurveMetric = 'temp' | 'wetbulb' | 'snowProb' | 'snowLevel';

export const HolidayHourlyCurve: React.FC<HolidayHourlyCurveProps> = ({
  theme,
  dataset,
  selectedLocationId,
}) => {
  const [metric, setMetric] = useState<CurveMetric>('snowProb');
  const isLight = theme === 'light';
  const location = getLocationById(selectedLocationId);
  const bundle = dataset.locations[selectedLocationId];

  const steps = useMemo(() => {
    if (!bundle) return [];
    const series = bundle.models['nbm'] ?? bundle.models['ecmwf'] ?? bundle.models['gfs'];
    if (!series) return [];

    const ensMap = new Map(bundle.ensembleHourly.map((e) => [e.timeIso, e]));

    const holidayPts = series.hourly.filter(
      (h, idx) =>
        idx % 3 === 0 &&
        h.tempF !== null &&
        (h.timeIso.startsWith(dataset.christmasEveDate) ||
          h.timeIso.startsWith(dataset.christmasDayDate))
    );

    return holidayPts.map((pt) => {
      const d = new Date(`${pt.timeIso}:00-08:00`);
      const hr = d.getHours();
      const timeLabel =
        hr === 0 ? '12a' : hr === 12 ? '12p' : hr > 12 ? `${hr - 12}p` : `${hr}a`;
      const isEve = pt.timeIso.startsWith(dataset.christmasEveDate);
      const ens = ensMap.get(pt.timeIso);

      return {
        timeIso: pt.timeIso,
        timeLabel,
        dayTag: hr === 0 || hr <= 2 ? (isEve ? 'Dec 24 Eve' : 'Dec 25 Xmas') : '',
        isEve,
        point: pt,
        snowProbPct: ens?.hourlySnowProbPct ?? ((pt.snowIn ?? 0) > 0 ? 45 : 4),
      };
    });
  }, [bundle, dataset.christmasEveDate, dataset.christmasDayDate]);

  if (!bundle || steps.length < 4) return null;

  const values = steps.map((s) => {
    if (metric === 'temp') return Math.round(s.point.tempF ?? 40);
    if (metric === 'wetbulb')
      return Math.round((s.point.wetBulbF ?? s.point.tempF ?? 38) * 10) / 10;
    if (metric === 'snowProb') return s.snowProbPct;
    return Math.round(s.point.freezingLevelFt ?? 2500);
  });

  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const span = Math.max(metric === 'snowLevel' ? 800 : 6, maxVal - minVal);

  const colW = 64;
  const svgW = steps.length * colW;
  const svgH = 148;
  const topPad = 56;
  const botPad = 24;
  const trackH = svgH - topPad - botPad;

  const getY = (v: number) => topPad + trackH * (1 - (v - minVal) / span);

  const linePath = values
    .map((v, i) => {
      const x = i * colW + colW / 2;
      const y = getY(v);
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const strokeColor =
    metric === 'snowProb'
      ? isLight
        ? '#0284c7'
        : '#38bdf8'
      : metric === 'wetbulb'
        ? isLight
          ? '#0d9488'
          : '#2dd4bf'
        : metric === 'snowLevel'
          ? isLight
            ? '#4f46e5'
            : '#818cf8'
          : isLight
            ? '#ea580c'
            : '#f59e0b';

  const formatNodeValue = (v: number) => {
    if (metric === 'temp' || metric === 'wetbulb') return `${Math.round(v)}°`;
    if (metric === 'snowProb') return `${Math.round(v)}%`;
    return `${(v / 1000).toFixed(1)}k'`;
  };

  const renderSkyIcon = (pt: (typeof steps)[number]['point']) => {
    const kind = getWeatherIconKind(pt, location.elevationFt);
    switch (kind) {
      case 'snow':
        return <Snowflake className="h-4 w-4 text-sky-500 dark:text-sky-300" />;
      case 'mix':
        return <CloudSnow className="h-4 w-4 text-sky-500 dark:text-sky-300" />;
      case 'rain':
        return <CloudRain className="h-4 w-4 text-sky-500 dark:text-sky-400" />;
      case 'drizzle':
        return <CloudDrizzle className="h-4 w-4 text-sky-500/80 dark:text-sky-400/80" />;
      case 'fog':
        return <CloudFog className="h-4 w-4 text-[var(--text-muted)]" />;
      case 'cloudy':
        return <Cloud className="h-4 w-4 text-[var(--text-muted)]" />;
      case 'partly':
        return <CloudSun className="h-4 w-4 text-amber-500 dark:text-amber-300" />;
      case 'clear':
        return <Sun className="h-4 w-4 text-amber-500 dark:text-amber-300" />;
    }
  };

  return (
    <section className="wx-card rounded-[24px] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            48-Hour Christmas Window · Dec 24 &amp; Dec 25
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-faint)]">
            {metric === 'snowProb'
              ? `3-hour chance of seeing snowflakes (%) in ${location.shortName}`
              : metric === 'temp'
                ? `3-hour air temperature (°F) in ${location.shortName}`
                : metric === 'wetbulb'
                  ? `3-hour wet-bulb temperature (°F · needs ≤33.5° for snow) in ${location.shortName}`
                  : `3-hour 32°F freezing-level altitude (ft) over ${location.shortName}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'snowProb', label: 'Snow Chance' },
              { id: 'temp', label: 'Temp' },
              { id: 'wetbulb', label: 'Wet-Bulb' },
              { id: 'snowLevel', label: 'Snow Level' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setMetric(tab.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                metric === tab.id
                  ? 'bg-sky-600 text-white dark:bg-sky-500'
                  : 'bg-[var(--bg-pill)] text-[var(--text-muted)] hover:bg-[var(--bg-pill-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="clean-scroll mt-4 overflow-x-auto pb-1">
        <div style={{ width: `${svgW}px` }} className="relative">
          <div className="flex">
            {steps.map((s) => (
              <div
                key={s.timeIso}
                style={{ width: `${colW}px` }}
                className={`flex shrink-0 flex-col items-center ${
                  s.dayTag ? 'border-l border-[var(--border-strong)]' : ''
                }`}
              >
                <div className="h-4 w-full overflow-visible pl-1.5 text-left text-[10px] leading-4 font-semibold whitespace-nowrap text-sky-600 dark:text-sky-400">
                  {s.dayTag}
                </div>
                <div className="tnum text-xs text-[var(--text-muted)]">{s.timeLabel}</div>
                <div className="mt-2">{renderSkyIcon(s.point)}</div>
              </div>
            ))}
          </div>

          <svg width={svgW} height={svgH} className="block">
            {(metric === 'temp' || metric === 'wetbulb') && minVal <= 35 && maxVal >= 31 && (
              <line
                x1={16}
                x2={svgW - 16}
                y1={getY(32)}
                y2={getY(32)}
                stroke={isLight ? 'rgba(2, 132, 199, 0.35)' : 'rgba(56, 189, 248, 0.28)'}
                strokeDasharray="4 4"
                strokeWidth={1}
              />
            )}

            <path
              d={linePath}
              fill="none"
              stroke={strokeColor}
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {values.map((val, i) => {
              const x = i * colW + colW / 2;
              const y = getY(val);
              return (
                <g key={steps[i].timeIso}>
                  <circle
                    cx={x}
                    cy={y}
                    r={4}
                    fill={isLight ? '#ffffff' : '#17191e'}
                    stroke={strokeColor}
                    strokeWidth={2.5}
                  />
                  <text
                    x={x}
                    y={y - 11}
                    textAnchor="middle"
                    fill={isLight ? '#0f172a' : '#f4f4f5'}
                    fontSize={12}
                    fontWeight={600}
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {formatNodeValue(val)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </section>
  );
};
