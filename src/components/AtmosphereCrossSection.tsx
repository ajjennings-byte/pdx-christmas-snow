import React, { useMemo, useState } from 'react';
import { getLocationById } from '../config/locations';
import { WEATHER_MODELS } from '../config/models';
import { LocationForecastBundle } from '../types/weather';

interface AtmosphereCrossSectionProps {
  bundle: LocationForecastBundle;
  locationId: string;
  christmasEveDate: string;
  christmasDayDate: string;
}

const PROFILE_MODEL_IDS = ['ecmwf', 'nbm', 'gfs', 'icon', 'gem', 'ukmo'];
const MAX_ALT_FT = 10000;

export const AtmosphereCrossSection: React.FC<AtmosphereCrossSectionProps> = ({
  bundle,
  locationId,
  christmasEveDate,
  christmasDayDate,
}) => {
  const location = getLocationById(locationId);
  const [selectedModelId, setSelectedModelId] = useState<string>('ecmwf');

  const profileModels = useMemo(
    () => WEATHER_MODELS.filter((m) => PROFILE_MODEL_IDS.includes(m.id)),
    []
  );

  // Render active model big & clear, with 1-tap switching across all 6 physics models
  const activeMeta =
    profileModels.find((m) => m.id === selectedModelId) ?? profileModels[0];
  const series = bundle.models[activeMeta.id];
  const steps = useMemo(
    () =>
      series
        ? series.hourly.filter((_, idx) => idx % 3 === 0 && series.hourly[idx].tempF !== null)
        : [],
    [series]
  );

  if (!series || steps.length < 4) return null;

  const colW = 38;
  const chartW = steps.length * colW;
  const chartH = 220;

  const altToY = (ft: number) => {
    const clamped = Math.max(0, Math.min(MAX_ALT_FT, ft));
    return chartH - (clamped / MAX_ALT_FT) * chartH;
  };

  const freezingPath = steps
    .map((pt, i) => {
      const x = i * colW + colW / 2;
      const y = altToY(pt.freezingLevelFt ?? 4500);
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const locElevY = altToY(location.elevationFt);
  const councilCrestY = altToY(1073);

  let lastDay = '';

  return (
    <div className="space-y-3">
      {/* Model Selector + Clean Inline Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-full bg-[#111216] p-1">
          {profileModels.map((m) => (
            <button
              key={m.id}
              onClick={() => setSelectedModelId(m.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                activeMeta.id === m.id
                  ? 'bg-[#282b34] text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {m.shortName}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 bg-sky-400" /> 32°F Freezing Level
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 border-t border-dashed border-amber-400" />{' '}
            Council Crest (1,073 ft)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-sky-300" /> Snow
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-blue-500" /> Rain
          </span>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl bg-[#121418]">
        <div className="flex">
          {/* Left Altitude Labels */}
          <div className="tnum flex w-24 shrink-0 flex-col justify-between border-r border-white/[0.06] bg-[#14161b] py-3 pr-3 text-right text-[11px] text-zinc-400 select-none">
            <span>10,000 ft</span>
            <span>7,500 ft</span>
            <span>5,000 ft</span>
            <span>2,500 ft</span>
            <span className="text-amber-300/90">1,073 ft</span>
            <span className="text-sky-300">{location.elevationFt} ft</span>
          </div>

          <div className="clean-scroll flex-1 overflow-x-auto">
            <div style={{ width: `${chartW}px` }}>
              {/* Day Header */}
              <div className="flex h-7 items-center border-b border-white/[0.06] bg-[#14161b]">
                {steps.map((pt) => {
                  const dKey = pt.timeIso.slice(0, 10);
                  const isNew = dKey !== lastDay;
                  lastDay = dKey;
                  const isEve = dKey === christmasEveDate;
                  const isDay = dKey === christmasDayDate;
                  const label = new Date(`${pt.timeIso}:00-08:00`)
                    .toLocaleDateString('en-US', {
                      weekday: 'short',
                      day: 'numeric',
                    })
                    .toUpperCase();

                  return (
                    <div
                      key={pt.timeIso}
                      style={{ width: `${colW}px` }}
                      className={`h-full shrink-0 overflow-visible px-1.5 leading-7 whitespace-nowrap ${
                        isNew ? 'border-l border-white/[0.1]' : ''
                      }`}
                    >
                      {isNew && (
                        <span
                          className={`text-[10px] font-semibold tracking-wider ${
                            isEve
                              ? 'text-sky-300'
                              : isDay
                                ? 'text-amber-300'
                                : 'text-zinc-400'
                          }`}
                        >
                          {isEve ? 'THU 24 · EVE' : isDay ? 'FRI 25 · XMAS' : label}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* SVG Cross-Section */}
              <svg width={chartW} height={chartH} className="block bg-[#111318]">
                {steps.map((pt, i) => {
                  const dKey = pt.timeIso.slice(0, 10);
                  const isEve = dKey === christmasEveDate;
                  const isDay = dKey === christmasDayDate;
                  if (!isEve && !isDay) return null;
                  return (
                    <rect
                      key={`hl-${pt.timeIso}`}
                      x={i * colW}
                      y={0}
                      width={colW}
                      height={chartH}
                      fill={isDay ? 'rgba(251, 191, 36, 0.05)' : 'rgba(56, 189, 248, 0.05)'}
                    />
                  );
                })}

                {/* Cloud Density Bands */}
                {steps.map((pt, i) => {
                  const low = (pt.cloudLowPct ?? (pt.cloudTotalPct ?? 0) * 0.6) / 100;
                  const mid = (pt.cloudMidPct ?? (pt.cloudTotalPct ?? 0) * 0.5) / 100;
                  const high = (pt.cloudHighPct ?? (pt.cloudTotalPct ?? 0) * 0.4) / 100;
                  const x = i * colW;
                  return (
                    <g key={`cld-${pt.timeIso}`}>
                      {high > 0.08 && (
                        <rect
                          x={x}
                          y={altToY(9600)}
                          width={colW}
                          height={altToY(6500) - altToY(9600)}
                          fill={`rgba(212, 212, 216, ${(high * 0.16).toFixed(2)})`}
                        />
                      )}
                      {mid > 0.08 && (
                        <rect
                          x={x}
                          y={altToY(6500)}
                          width={colW}
                          height={altToY(3200) - altToY(6500)}
                          fill={`rgba(212, 212, 216, ${(mid * 0.22).toFixed(2)})`}
                        />
                      )}
                      {low > 0.08 && (
                        <rect
                          x={x}
                          y={altToY(3200)}
                          width={colW}
                          height={altToY(400) - altToY(3200)}
                          fill={`rgba(212, 212, 216, ${(low * 0.28).toFixed(2)})`}
                        />
                      )}
                    </g>
                  );
                })}

                {[2500, 5000, 7500].map((alt) => (
                  <line
                    key={alt}
                    x1={0}
                    x2={chartW}
                    y1={altToY(alt)}
                    y2={altToY(alt)}
                    stroke="rgba(255, 255, 255, 0.06)"
                    strokeWidth={1}
                  />
                ))}

                {/* Council Crest 1,073 ft */}
                <line
                  x1={0}
                  x2={chartW}
                  y1={councilCrestY}
                  y2={councilCrestY}
                  stroke="rgba(251, 191, 36, 0.45)"
                  strokeDasharray="4 4"
                  strokeWidth={1.2}
                />

                {/* Station Ground Elevation */}
                <line
                  x1={0}
                  x2={chartW}
                  y1={locElevY}
                  y2={locElevY}
                  stroke="rgba(56, 189, 248, 0.4)"
                  strokeWidth={1.2}
                />

                {/* Rain / Snow Bars */}
                {steps.map((pt, i) => {
                  const pr = (pt.precipIn ?? 0) * 3;
                  const sn = (pt.snowIn ?? 0) * 3;
                  if (pr < 0.01 && sn < 0.01) return null;
                  const isSnow =
                    sn >= 0.02 || ((pt.wetBulbF ?? pt.tempF ?? 40) <= 33.5 && pr >= 0.01);
                  const barH = Math.min(
                    84,
                    Math.max(6, isSnow ? Math.max(sn * 32, pr * 140) : pr * 140)
                  );
                  return (
                    <rect
                      key={`bar-${pt.timeIso}`}
                      x={i * colW + 8}
                      y={chartH - barH}
                      width={colW - 16}
                      height={barH}
                      rx={3}
                      fill={isSnow ? '#7dd3fc' : '#3b82f6'}
                    />
                  );
                })}

                {/* 32°F Freezing Level Curve */}
                <path
                  d={freezingPath}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>

      <p className="text-xs text-zinc-500">
        Snow typically reaches {location.shortName} ({location.elevationFt} ft) when the blue 32°F
        freezing level dips within 600 to 800 ft of the surface during active precipitation.
      </p>
    </div>
  );
};
