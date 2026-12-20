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
      <div className="rounded-2xl bg-[#121418] p-6 text-center text-sm text-zinc-400">
        Ensemble runs are currently refreshing for {location.name}.
      </div>
    );
  }

  const width = 900;
  const snowH = 200;
  const tempH = 165;
  const padL = 46;
  const padR = 18;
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
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
        <div>
          <span className="font-medium text-zinc-200">
            {bundle.ensembleTotalMembers} individual ensemble members:
          </span>{' '}
          ECMWF ({bundle.ensembleFamilyCounts.ecmwf}) · NOAA GEFS ({bundle.ensembleFamilyCounts.gfs}) ·
          DWD ICON ({bundle.ensembleFamilyCounts.icon})
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-3 rounded-xs bg-sky-400/25" /> 10th–90th %
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 bg-sky-300" /> Median
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 border-t border-dashed border-amber-300" />{' '}
            Coldest Snow Outlier
          </span>
        </div>
      </div>

      {/* Cumulative Snowfall Spread */}
      <div className="rounded-2xl bg-[#121418] p-4">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-medium text-zinc-200">Cumulative Snowfall Spread (inches)</span>
          <span className="tnum text-zinc-400">
            Max single run: {bands[bands.length - 1]?.cumSnowMaxIn.toFixed(1)}&quot;
          </span>
        </div>

        <div className="clean-scroll overflow-x-auto">
          <svg viewBox={`0 0 ${width} ${snowH}`} className="min-w-[660px] w-full">
            {eveIndices.length > 1 && (
              <rect
                x={xAt(eveIndices[0])}
                y={padT}
                width={xAt(eveIndices[eveIndices.length - 1]) - xAt(eveIndices[0])}
                height={snowH - padT - padB}
                fill="rgba(56, 189, 248, 0.06)"
              />
            )}
            {dayIndices.length > 1 && (
              <rect
                x={xAt(dayIndices[0])}
                y={padT}
                width={xAt(dayIndices[dayIndices.length - 1]) - xAt(dayIndices[0])}
                height={snowH - padT - padB}
                fill="rgba(251, 191, 36, 0.06)"
              />
            )}

            {[0, 0.5, 1].map((frac) => {
              const val = maxSnowY * frac;
              const y = ySnow(val);
              return (
                <g key={frac}>
                  <line
                    x1={padL}
                    x2={width - padR}
                    y1={y}
                    y2={y}
                    stroke="rgba(255, 255, 255, 0.07)"
                  />
                  <text
                    x={padL - 8}
                    y={y + 3}
                    textAnchor="end"
                    fill="#71717a"
                    fontSize={10}
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {val.toFixed(1)}&quot;
                  </text>
                </g>
              );
            })}

            <path
              d={buildAreaPath((b) => b.cumSnowP90In, (b) => b.cumSnowP10In, ySnow)}
              fill="rgba(56, 189, 248, 0.16)"
            />
            <path
              d={buildAreaPath((b) => b.cumSnowP75In, (b) => b.cumSnowP25In, ySnow)}
              fill="rgba(56, 189, 248, 0.28)"
            />
            <path
              d={buildLinePath((b) => b.cumSnowMaxIn, ySnow)}
              fill="none"
              stroke="#fcd34d"
              strokeDasharray="4 4"
              strokeWidth={1.5}
            />
            <path
              d={buildLinePath((b) => b.cumSnowP50In, ySnow)}
              fill="none"
              stroke="#7dd3fc"
              strokeWidth={2.2}
            />

            {dayTicks.map((t) => (
              <g key={t.idx}>
                <line
                  x1={xAt(t.idx)}
                  x2={xAt(t.idx)}
                  y1={padT}
                  y2={snowH - padB}
                  stroke="rgba(255, 255, 255, 0.06)"
                />
                <text
                  x={xAt(t.idx) + 4}
                  y={snowH - 8}
                  fill={t.isHoliday ? '#f4f4f5' : '#71717a'}
                  fontWeight={t.isHoliday ? 600 : 400}
                  fontSize={10}
                >
                  {t.label}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>

      {/* Temperature Spread vs 32°F */}
      <div className="rounded-2xl bg-[#121418] p-4">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-medium text-zinc-200">
            Temperature Spread (10th to 90th Percentile)
          </span>
          <span className="text-sky-400">Dashed line = 32°F freezing</span>
        </div>

        <div className="clean-scroll overflow-x-auto">
          <svg viewBox={`0 0 ${width} ${tempH}`} className="min-w-[660px] w-full">
            {eveIndices.length > 1 && (
              <rect
                x={xAt(eveIndices[0])}
                y={padT}
                width={xAt(eveIndices[eveIndices.length - 1]) - xAt(eveIndices[0])}
                height={tempH - padT - padB}
                fill="rgba(56, 189, 248, 0.06)"
              />
            )}
            {dayIndices.length > 1 && (
              <rect
                x={xAt(dayIndices[0])}
                y={padT}
                width={xAt(dayIndices[dayIndices.length - 1]) - xAt(dayIndices[0])}
                height={tempH - padT - padB}
                fill="rgba(251, 191, 36, 0.06)"
              />
            )}

            {[minTempY, 32, 42, maxTempY].map((val, idx) => {
              const y = yTemp(val);
              const isFreeze = val === 32;
              return (
                <g key={`${val}-${idx}`}>
                  <line
                    x1={padL}
                    x2={width - padR}
                    y1={y}
                    y2={y}
                    stroke={isFreeze ? 'rgba(56, 189, 248, 0.65)' : 'rgba(255, 255, 255, 0.07)'}
                    strokeDasharray={isFreeze ? '5 4' : undefined}
                    strokeWidth={isFreeze ? 1.4 : 1}
                  />
                  <text
                    x={padL - 8}
                    y={y + 3}
                    textAnchor="end"
                    fill={isFreeze ? '#38bdf8' : '#71717a'}
                    fontSize={10}
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {val}°
                  </text>
                </g>
              );
            })}

            <path
              d={buildAreaPath((b) => b.tempP90F, (b) => b.tempP10F, yTemp)}
              fill="rgba(52, 211, 153, 0.16)"
            />
            <path
              d={buildLinePath((b) => b.tempP10F, yTemp)}
              fill="none"
              stroke="#38bdf8"
              strokeDasharray="3 3"
              strokeWidth={1.3}
            />
            <path
              d={buildLinePath((b) => b.tempP50F, yTemp)}
              fill="none"
              stroke="#34d399"
              strokeWidth={2}
            />

            {dayTicks.map((t) => (
              <text
                key={t.idx}
                x={xAt(t.idx) + 4}
                y={tempH - 8}
                fill={t.isHoliday ? '#f4f4f5' : '#71717a'}
                fontWeight={t.isHoliday ? 600 : 400}
                fontSize={10}
              >
                {t.label}
              </text>
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
};
