import React, { useMemo } from 'react';
import { getLocationById } from '../config/locations';
import { WEATHER_MODELS } from '../config/models';
import { LocationForecastBundle } from '../types/weather';

interface AtmosphereCrossSectionProps {
  bundle: LocationForecastBundle;
  locationId: string;
  christmasEveDate: string;
  christmasDayDate: string;
}

const PROFILE_MODEL_IDS = ['ecmwf', 'nbm', 'gfs', 'icon', 'gem'];
const MAX_ALT_FT = 10000;

export const AtmosphereCrossSection: React.FC<AtmosphereCrossSectionProps> = ({
  bundle,
  locationId,
  christmasEveDate,
  christmasDayDate,
}) => {
  const location = getLocationById(locationId);

  const profileModels = useMemo(
    () => WEATHER_MODELS.filter((m) => PROFILE_MODEL_IDS.includes(m.id)),
    []
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-slate-950/75 px-4 py-2.5 text-xs text-slate-300">
        <div>
          <strong className="text-white">Vertical Clouds, Snow Level &amp; Phase Profile</strong> —
          Altitude from sea level (<span className="font-mono-num">0 ft</span>) up to{' '}
          <span className="font-mono-num">10,000 ft</span>. Snow reaches{' '}
          <strong className="text-cyan-300">{location.shortName}</strong> when the glowing{' '}
          <span className="font-semibold text-cyan-300">32°F Freezing Level curve</span> dips within
          ~500–800 ft of ground elevation (<span className="font-mono-num">{location.elevationFt} ft</span>).
        </div>
        <div className="flex items-center gap-3 text-[11px]">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-sky-500" /> Rain
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-cyan-300" /> Snow / Wet Mix
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 bg-cyan-300" /> 32°F Freezing Level
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 border-t border-dashed border-amber-400" />{' '}
            Council Crest (1,073&apos;)
          </span>
        </div>
      </div>

      {profileModels.map((meta) => {
        const series = bundle.models[meta.id];
        if (!series || series.hourly.length === 0) return null;

        // Sample every 3 hours for crisp SVG rendering
        const steps = series.hourly.filter((_, idx) => idx % 3 === 0 && series.hourly[idx].tempF !== null);
        if (steps.length < 4) return null;

        const colW = 36;
        const chartW = steps.length * colW;
        const chartH = 175;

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
          <div
            key={meta.id}
            className="overflow-hidden rounded-xl border border-slate-800/90 bg-[#0b1322]/95 shadow-lg"
          >
            <div className="flex items-center justify-between border-b border-slate-800/80 bg-slate-950/80 px-3.5 py-2">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: meta.accentColor }}
                />
                <span className="font-display text-sm font-bold text-white">{meta.name}</span>
                <span className="font-mono-num text-[11px] text-slate-400">
                  ({meta.resolutionKm})
                </span>
              </div>
              <span className="font-mono-num text-[11px] text-slate-400">
                Altitude Cross-Section (0 – 10,000 ft ASL)
              </span>
            </div>

            <div className="flex">
              {/* Left Altitude Scale */}
              <div className="flex w-20 shrink-0 flex-col justify-between border-r border-slate-800/90 bg-[#080e1a] py-2 pr-2 text-right font-mono-num text-[10px] text-slate-400 select-none">
                <span>10,000 ft</span>
                <span>7,500 ft</span>
                <span>5,000 ft</span>
                <span>2,500 ft</span>
                <span className="text-amber-300/90">1,073&apos; CC</span>
                <span className="text-cyan-300">{location.elevationFt}&apos; Sfc</span>
              </div>

              {/* Scrollable Cross-Section Canvas */}
              <div className="meteogram-scroll overflow-x-auto">
                <div style={{ width: `${chartW}px` }} className="relative">
                  {/* Day Header Row */}
                  <div className="flex h-6 items-center border-b border-slate-800/70 bg-slate-950/60">
                    {steps.map((pt) => {
                      const dKey = pt.timeIso.slice(0, 10);
                      const isNew = dKey !== lastDay;
                      lastDay = dKey;
                      const isEve = dKey === christmasEveDate;
                      const isDay = dKey === christmasDayDate;
                      const label = new Date(`${pt.timeIso}:00-08:00`).toLocaleDateString('en-US', {
                        weekday: 'short',
                        day: 'numeric',
                      });

                      return (
                        <div
                          key={pt.timeIso}
                          style={{ width: `${colW}px` }}
                          className={`h-full shrink-0 overflow-visible px-1 leading-6 whitespace-nowrap ${
                            isNew ? 'border-l border-slate-700/70' : ''
                          }`}
                        >
                          {isNew && (
                            <span
                              className={`text-[10px] font-bold ${
                                isDay
                                  ? 'text-amber-300'
                                  : isEve
                                    ? 'text-cyan-300'
                                    : 'text-slate-300'
                              }`}
                            >
                              {isEve ? '🎄 Thu 24 Eve' : isDay ? '🎄 Fri 25 Xmas' : label}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* SVG Vertical Profile */}
                  <svg width={chartW} height={chartH} className="block bg-[#09111f]">
                    {/* Holiday Day Highlights */}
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
                          fill={isDay ? 'rgba(245, 158, 11, 0.07)' : 'rgba(56, 189, 248, 0.07)'}
                        />
                      );
                    })}

                    {/* Cloud Layers (High 6.5k-10k, Mid 3.2k-6.5k, Low 400-3.2k ft) */}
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
                              fill={`rgba(148, 163, 184, ${(high * 0.34).toFixed(2)})`}
                            />
                          )}
                          {mid > 0.08 && (
                            <rect
                              x={x}
                              y={altToY(6500)}
                              width={colW}
                              height={altToY(3200) - altToY(6500)}
                              fill={`rgba(148, 163, 184, ${(mid * 0.44).toFixed(2)})`}
                            />
                          )}
                          {low > 0.08 && (
                            <rect
                              x={x}
                              y={altToY(3200)}
                              width={colW}
                              height={altToY(400) - altToY(3200)}
                              fill={`rgba(148, 163, 184, ${(low * 0.52).toFixed(2)})`}
                            />
                          )}
                        </g>
                      );
                    })}

                    {/* Horizontal Reference Grid Lines */}
                    {[2500, 5000, 7500].map((alt) => (
                      <line
                        key={alt}
                        x1={0}
                        x2={chartW}
                        y1={altToY(alt)}
                        y2={altToY(alt)}
                        stroke="rgba(148, 163, 184, 0.12)"
                        strokeWidth={1}
                      />
                    ))}

                    {/* Council Crest 1,073 ft Benchmark Line */}
                    <line
                      x1={0}
                      x2={chartW}
                      y1={councilCrestY}
                      y2={councilCrestY}
                      stroke="rgba(251, 191, 36, 0.45)"
                      strokeDasharray="4 4"
                      strokeWidth={1.2}
                    />

                    {/* Selected Location Ground Elevation Line */}
                    <line
                      x1={0}
                      x2={chartW}
                      y1={locElevY}
                      y2={locElevY}
                      stroke="rgba(56, 189, 248, 0.45)"
                      strokeWidth={1.2}
                    />

                    {/* Precip Bars Anchored at Bottom */}
                    {steps.map((pt, i) => {
                      const pr = (pt.precipIn ?? 0) * 3; // 3-hr scaled height visual
                      const sn = (pt.snowIn ?? 0) * 3;
                      if (pr < 0.01 && sn < 0.01) return null;
                      const isSnow =
                        sn >= 0.02 ||
                        ((pt.wetBulbF ?? pt.tempF ?? 40) <= 33.5 && pr >= 0.01);
                      const barH = Math.min(72, Math.max(6, (isSnow ? Math.max(sn * 28, pr * 130) : pr * 130)));
                      return (
                        <rect
                          key={`bar-${pt.timeIso}`}
                          x={i * colW + 7}
                          y={chartH - barH}
                          width={colW - 14}
                          height={barH}
                          rx={2}
                          fill={isSnow ? '#22d3ee' : '#3b82f6'}
                          fillOpacity={0.88}
                        />
                      );
                    })}

                    {/* 32°F Freezing Level Curve */}
                    <path
                      d={freezingPath}
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth={2.2}
                    />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
