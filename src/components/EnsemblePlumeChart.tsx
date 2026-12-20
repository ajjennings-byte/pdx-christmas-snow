import React, { useMemo } from 'react';
import { getLocationById } from '../config/locations';
import { LocationForecastBundle } from '../types/weather';

interface EnsemblePlumeChartProps {
  bundle: LocationForecastBundle;
  locationId: string;
  christmasEveDate: string;
  christmasDayDate: string;
}

export const EnsemblePlumeChart: React.FC<EnsemblePlumeChartProps> = ({
  bundle,
  locationId,
  christmasEveDate,
  christmasDayDate,
}) => {
  const location = getLocationById(locationId);
  const bands = useMemo(
    () => bundle.ensembleHourly.filter((_, i) => i % 3 === 0),
    [bundle.ensembleHourly]
  );

  if (bands.length < 4) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-6 text-center text-sm text-slate-400">
        Ensemble member plume data is currently refreshing for {location.name}.
      </div>
    );
  }

  const width = 920;
  const snowH = 210;
  const tempH = 170;
  const padL = 48;
  const padR = 20;
  const padT = 18;
  const padB = 26;
  const plotW = width - padL - padR;

  const maxSnowY = Math.max(
    1.5,
    Math.ceil(Math.max(...bands.map((b) => b.cumSnowMaxIn)) * 1.15 * 2) / 2
  );

  const minTempY = Math.min(20, Math.floor(Math.min(...bands.map((b) => b.tempP10F)) - 3));
  const maxTempY = Math.max(54, Math.ceil(Math.max(...bands.map((b) => b.tempP90F)) + 3));

  const xAt = (i: number) => padL + (i / (bands.length - 1)) * plotW;
  const ySnow = (val: number) =>
    padT + (snowH - padT - padB) * (1 - Math.min(maxSnowY, Math.max(0, val)) / maxSnowY);
  const yTemp = (val: number) =>
    padT + (tempH - padT - padB) * (1 - (val - minTempY) / (maxTempY - minTempY));

  const buildAreaPath = (
    topFn: (b: (typeof bands)[number]) => number,
    botFn: (b: (typeof bands)[number]) => number,
    yMapper: (v: number) => number
  ) => {
    const forward = bands
      .map((b, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yMapper(topFn(b)).toFixed(1)}`)
      .join(' ');
    const backward = [...bands]
      .reverse()
      .map((b, revIdx) => {
        const i = bands.length - 1 - revIdx;
        return `L ${xAt(i).toFixed(1)} ${yMapper(botFn(b)).toFixed(1)}`;
      })
      .join(' ');
    return `${forward} ${backward} Z`;
  };

  const buildLinePath = (
    valFn: (b: (typeof bands)[number]) => number,
    yMapper: (v: number) => number
  ) =>
    bands
      .map((b, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yMapper(valFn(b)).toFixed(1)}`)
      .join(' ');

  // Holiday window X bounds
  const eveIndices = bands
    .map((b, i) => (b.timeIso.startsWith(christmasEveDate) ? i : -1))
    .filter((i) => i >= 0);
  const dayIndices = bands
    .map((b, i) => (b.timeIso.startsWith(christmasDayDate) ? i : -1))
    .filter((i) => i >= 0);

  const dayTicks: Array<{ idx: number; label: string; isHoliday: boolean }> = [];
  let prevD = '';
  bands.forEach((b, i) => {
    const dk = b.timeIso.slice(0, 10);
    if (dk !== prevD) {
      prevD = dk;
      const d = new Date(`${b.timeIso}:00-08:00`);
      dayTicks.push({
        idx: i,
        label: d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' }),
        isHoliday: dk === christmasEveDate || dk === christmasDayDate,
      });
    }
  });

  return (
    <div className="space-y-4">
      {/* Header Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-950/75 px-4 py-3 text-xs">
        <div>
          <span className="font-bold text-white">
            {bundle.ensembleTotalMembers}-Member Super-Ensemble Plume ({location.shortName})
          </span>
          <span className="ml-2 text-slate-400">
            ECMWF EPS ({bundle.ensembleFamilyCounts.ecmwf}) + NOAA GEFS (
            {bundle.ensembleFamilyCounts.gfs}) + DWD ICON-EPS ({bundle.ensembleFamilyCounts.icon})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-3 rounded-sm bg-cyan-400/25 ring-1 ring-cyan-400/50" />
            P10–P90 Spread
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 bg-cyan-300" />
            Median (P50)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 border-t border-dashed border-fuchsia-400" />
            Max Snow Outlier
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 bg-emerald-400" />
            ECMWF Mean
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 bg-blue-400" />
            GFS Mean
          </span>
        </div>
      </div>

      {/* Cumulative Snow Plume SVG */}
      <div className="overflow-hidden rounded-xl border border-slate-800/90 bg-[#0b1322]/95 p-3">
        <div className="mb-1 flex items-center justify-between px-2 text-xs">
          <span className="font-semibold text-cyan-200">
            10-Day Cumulative Snowfall Distribution (inches)
          </span>
          <span className="font-mono-num text-[11px] text-slate-400">
            Max Single Member Outlier:{' '}
            <strong className="text-fuchsia-300">
              {bands[bands.length - 1]?.cumSnowMaxIn.toFixed(1)}&quot;
            </strong>
          </span>
        </div>

        <div className="meteogram-scroll overflow-x-auto">
          <svg viewBox={`0 0 ${width} ${snowH}`} className="min-w-[700px] w-full">
            {/* Christmas Eve & Day Vertical Highlight Bands */}
            {eveIndices.length > 1 && (
              <rect
                x={xAt(eveIndices[0])}
                y={padT}
                width={xAt(eveIndices[eveIndices.length - 1]) - xAt(eveIndices[0])}
                height={snowH - padT - padB}
                fill="rgba(56, 189, 248, 0.08)"
              />
            )}
            {dayIndices.length > 1 && (
              <rect
                x={xAt(dayIndices[0])}
                y={padT}
                width={xAt(dayIndices[dayIndices.length - 1]) - xAt(dayIndices[0])}
                height={snowH - padT - padB}
                fill="rgba(245, 158, 11, 0.08)"
              />
            )}

            {/* Horizontal Y Grid */}
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const val = maxSnowY * frac;
              const y = ySnow(val);
              return (
                <g key={frac}>
                  <line
                    x1={padL}
                    x2={width - padR}
                    y1={y}
                    y2={y}
                    stroke="rgba(148, 163, 184, 0.14)"
                  />
                  <text
                    x={padL - 8}
                    y={y + 3}
                    textAnchor="end"
                    fill="#94a3b8"
                    fontSize={10}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {val.toFixed(1)}&quot;
                  </text>
                </g>
              );
            })}

            {/* P10-P90 Fan */}
            <path
              d={buildAreaPath((b) => b.cumSnowP90In, (b) => b.cumSnowP10In, ySnow)}
              fill="rgba(56, 189, 248, 0.16)"
            />
            {/* P25-P75 Inner Core */}
            <path
              d={buildAreaPath((b) => b.cumSnowP75In, (b) => b.cumSnowP25In, ySnow)}
              fill="rgba(56, 189, 248, 0.28)"
            />

            {/* Family Means */}
            <path
              d={buildLinePath((b) => b.byFamily.ecmwfMeanCumSnowIn, ySnow)}
              fill="none"
              stroke="#34d399"
              strokeWidth={1.6}
            />
            <path
              d={buildLinePath((b) => b.byFamily.gfsMeanCumSnowIn, ySnow)}
              fill="none"
              stroke="#60a5fa"
              strokeWidth={1.6}
            />

            {/* Max Outlier Member */}
            <path
              d={buildLinePath((b) => b.cumSnowMaxIn, ySnow)}
              fill="none"
              stroke="#e879f9"
              strokeDasharray="4 4"
              strokeWidth={1.6}
            />

            {/* Overall Median P50 */}
            <path
              d={buildLinePath((b) => b.cumSnowP50In, ySnow)}
              fill="none"
              stroke="#67e8f9"
              strokeWidth={2.4}
            />

            {/* Day Ticks */}
            {dayTicks.map((t) => (
              <g key={t.idx}>
                <line
                  x1={xAt(t.idx)}
                  x2={xAt(t.idx)}
                  y1={padT}
                  y2={snowH - padB}
                  stroke="rgba(148, 163, 184, 0.15)"
                />
                <text
                  x={xAt(t.idx) + 4}
                  y={snowH - 8}
                  fill={t.isHoliday ? '#fde68a' : '#94a3b8'}
                  fontWeight={t.isHoliday ? 700 : 500}
                  fontSize={10}
                >
                  {t.isHoliday ? `🎄 ${t.label}` : t.label}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>

      {/* 2m Temperature Spread Plume vs 32°F Freezing Threshold */}
      <div className="overflow-hidden rounded-xl border border-slate-800/90 bg-[#0b1322]/95 p-3">
        <div className="mb-1 flex items-center justify-between px-2 text-xs">
          <span className="font-semibold text-slate-200">
            Ensemble 2m Temperature Spread (P10 Cold Tail / P50 Median / P90 Mild Tail)
          </span>
          <span className="font-mono-num text-[11px] text-cyan-300">
            Dashed Cyan Line = 32°F Freezing Threshold
          </span>
        </div>

        <div className="meteogram-scroll overflow-x-auto">
          <svg viewBox={`0 0 ${width} ${tempH}`} className="min-w-[700px] w-full">
            {eveIndices.length > 1 && (
              <rect
                x={xAt(eveIndices[0])}
                y={padT}
                width={xAt(eveIndices[eveIndices.length - 1]) - xAt(eveIndices[0])}
                height={tempH - padT - padB}
                fill="rgba(56, 189, 248, 0.08)"
              />
            )}
            {dayIndices.length > 1 && (
              <rect
                x={xAt(dayIndices[0])}
                y={padT}
                width={xAt(dayIndices[dayIndices.length - 1]) - xAt(dayIndices[0])}
                height={tempH - padT - padB}
                fill="rgba(245, 158, 11, 0.08)"
              />
            )}

            {[minTempY, 32, 40, maxTempY].map((val, idx) => {
              const y = yTemp(val);
              const isFreeze = val === 32;
              return (
                <g key={`${val}-${idx}`}>
                  <line
                    x1={padL}
                    x2={width - padR}
                    y1={y}
                    y2={y}
                    stroke={isFreeze ? '#22d3ee' : 'rgba(148, 163, 184, 0.14)'}
                    strokeDasharray={isFreeze ? '5 4' : undefined}
                    strokeWidth={isFreeze ? 1.5 : 1}
                  />
                  <text
                    x={padL - 8}
                    y={y + 3}
                    textAnchor="end"
                    fill={isFreeze ? '#22d3ee' : '#94a3b8'}
                    fontSize={10}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {val}°F
                  </text>
                </g>
              );
            })}

            <path
              d={buildAreaPath((b) => b.tempP90F, (b) => b.tempP10F, yTemp)}
              fill="rgba(52, 211, 153, 0.18)"
            />
            <path
              d={buildLinePath((b) => b.tempP10F, yTemp)}
              fill="none"
              stroke="#38bdf8"
              strokeDasharray="3 3"
              strokeWidth={1.4}
            />
            <path
              d={buildLinePath((b) => b.tempP50F, yTemp)}
              fill="none"
              stroke="#34d399"
              strokeWidth={2.2}
            />

            {dayTicks.map((t) => (
              <text
                key={t.idx}
                x={xAt(t.idx) + 4}
                y={tempH - 8}
                fill={t.isHoliday ? '#fde68a' : '#94a3b8'}
                fontWeight={t.isHoliday ? 700 : 500}
                fontSize={10}
              >
                {t.isHoliday ? `🎄 ${t.label}` : t.label}
              </text>
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
};
