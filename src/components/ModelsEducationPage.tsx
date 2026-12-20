import React, { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { ENSEMBLE_SYSTEMS_INFO, WEATHER_MODELS } from '../config/models';
import { ModelCategory } from '../types/weather';

interface ModelsEducationPageProps {
  christmasEveDate: string;
  onBackToForecast: () => void;
}

export const ModelsEducationPage: React.FC<ModelsEducationPageProps> = ({
  christmasEveDate,
  onBackToForecast,
}) => {
  const [gridDemoMode, setGridDemoMode] = useState<'25km' | '3km'>('25km');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ModelCategory>('all');

  const hoursToChristmasEve = useMemo(() => {
    const targetMs = new Date(`${christmasEveDate}T08:00:00-08:00`).getTime();
    return Math.max(0, Math.round((targetMs - Date.now()) / 3600000));
  }, [christmasEveDate]);

  const filteredModels = useMemo(() => {
    if (categoryFilter === 'all') return WEATHER_MODELS;
    return WEATHER_MODELS.filter((m) => m.category === categoryFilter);
  }, [categoryFilter]);

  const formatCountdown = (hoursRemaining: number) => {
    if (hoursRemaining <= 0) return 'In range now';
    const d = Math.floor(hoursRemaining / 24);
    const h = hoursRemaining % 24;
    return d > 0 ? `Enters range in ${d}d ${h}h` : `Enters range in ${h}h`;
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Clean Editorial Intro */}
      <div className="rounded-[26px] bg-[#17191e] p-6 sm:p-8">
        <button
          onClick={onBackToForecast}
          className="mb-5 inline-flex items-center gap-1.5 rounded-full bg-[#22252d] px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-[#2c303a] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Forecast</span>
        </button>

        <h1 className="max-w-2xl text-2xl font-semibold tracking-tight text-white sm:text-3xl">
          How Weather Models Work (and Why Portland Snow Is So Hard to Predict)
        </h1>
        <p className="mt-3 max-w-[68ch] text-sm leading-relaxed text-zinc-300 sm:text-[15px]">
          Most phone weather apps show a single icon six days out, hiding how uncertain marginal
          Pacific Northwest snow setups really are. Forecasters combine four distinct tools:
          global physics supercomputers, neural AI models, short-range terrain models, and 120+
          perturbed ensemble runs.
        </p>

        <div className="mt-6 grid gap-6 border-t border-white/[0.06] pt-6 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <h3 className="text-sm font-semibold text-white">Global Physics</h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              ECMWF, GFS, UKMO, ICON, GEM, and JMA divide the globe into 9 to 22 km boxes and solve
              fluid and thermodynamic equations 7 to 16 days ahead.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Neural AI</h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              ECMWF AIFS learned atmospheric dynamics from 40+ years of historical reanalysis,
              often outscoring traditional physics on 5 to 9 day Pacific trough placement.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Short-Range Mesoscale</h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              NOAA HRRR runs on a tight 3 km grid updated every hour. It only sees 48 hours ahead,
              but it resolves narrow canyon winds through the Columbia River Gorge.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Ensembles &amp; Blends</h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              Centers re-run global models 30 to 50 times with tiny starting tweaks to measure real
              odds, while NOAA&apos;s NBM blends 30+ models onto a 2.5 km elevation map.
            </p>
          </div>
        </div>
      </div>

      {/* Accuracy Over Time */}
      <div className="rounded-[26px] bg-[#17191e] p-6 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold text-white">Accuracy by Lead Time</h2>
          <span className="tnum text-xs text-zinc-400">
            Christmas Eve is {hoursToChristmasEve} hours ({(hoursToChristmasEve / 24).toFixed(1)}{' '}
            days) away
          </span>
        </div>
        <p className="mt-1 max-w-[68ch] text-xs leading-relaxed text-zinc-400 sm:text-sm">
          A single operational model run a week out will swing wildly from run to run. Different
          models take the lead as the forecast window narrows.
        </p>

        <div className="mt-5 divide-y divide-white/[0.06]">
          {[
            {
              window: 'Days 6 to 10',
              active: hoursToChristmasEve > 132,
              primary: '122-Member Ensembles & ECMWF AIFS',
              notes:
                'Ignore exact inch totals from single runs. Focus on what fraction of the 122 ensemble runs show a cold Pacific trough rather than mild onshore flow.',
              unlockHours: 240,
            },
            {
              window: 'Days 3.5 to 6',
              active: hoursToChristmasEve > 84 && hoursToChristmasEve <= 132,
              primary: 'ECMWF 9km, NOAA NBM 2.5km, UKMO 10km, DWD ICON & CMC GEM',
              notes:
                'Offshore low-pressure tracks come into focus. Canadian GEM tracks interior BC cold air; ICON and NBM refine valley snow levels.',
              unlockHours: 144,
            },
            {
              window: 'Days 2 to 3.5',
              active: hoursToChristmasEve > 48 && hoursToChristmasEve <= 84,
              primary: 'Regional Mesoscale + NBM 2.5km + ECMWF 9km',
              notes:
                'Pressure gradients between The Dalles (KDLS) and Troutdale (KTTD) sharpen, revealing whether dry east winds will cool Camas and Vancouver.',
              unlockHours: 84,
            },
            {
              window: 'Under 48 Hours',
              active: hoursToChristmasEve <= 48,
              primary: 'NOAA HRRR 3km + Live Gorge Pressure Observations',
              notes:
                'HRRR assimilates live radar and aircraft soundings every hour on a 3 km grid, pinpointing 1°F wet-bulb differences across St. Johns, Felida, and Downtown.',
              unlockHours: 48,
            },
          ].map((row) => {
            const waitHours = Math.max(0, hoursToChristmasEve - row.unlockHours);
            return (
              <div
                key={row.window}
                className={`grid gap-2 py-4 sm:grid-cols-12 sm:items-baseline sm:gap-4 ${
                  row.active ? '-mx-3 rounded-xl bg-white/[0.03] px-3' : ''
                }`}
              >
                <div className="sm:col-span-3">
                  <span className="text-sm font-semibold text-white">{row.window}</span>
                  {row.active && (
                    <span className="ml-2 rounded-full bg-sky-500/20 px-2 py-0.5 text-[11px] font-medium text-sky-300">
                      Current window
                    </span>
                  )}
                  <div className="tnum mt-0.5 text-xs text-zinc-500">
                    {formatCountdown(waitHours)}
                  </div>
                </div>

                <div className="sm:col-span-4">
                  <div className="text-xs font-medium text-zinc-200">{row.primary}</div>
                </div>

                <div className="sm:col-span-5">
                  <p className="text-xs leading-relaxed text-zinc-400">{row.notes}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Accuracy by Location: Gorge Resolution Cross-Section */}
      <div className="rounded-[26px] bg-[#17191e] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Accuracy by Location: The Columbia River Gorge Blind Spot
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400 sm:text-sm">
              Why a 25 km global grid misses shallow cold air in Camas, Vancouver, and St. Johns
            </p>
          </div>

          <div className="flex items-center rounded-full bg-[#101115] p-1">
            <button
              onClick={() => setGridDemoMode('25km')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                gridDemoMode === '25km'
                  ? 'bg-[#2a2d36] text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              25 km Global Grid
            </button>
            <button
              onClick={() => setGridDemoMode('3km')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                gridDemoMode === '3km'
                  ? 'bg-[#2a2d36] text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              3 km High-Res Grid
            </button>
          </div>
        </div>

        <div className="mt-5 overflow-hidden rounded-2xl bg-[#111317] p-4">
          <div className="clean-scroll overflow-x-auto">
            <svg viewBox="0 0 880 240" className="min-w-[660px] w-full">
              <defs>
                <linearGradient id="gorgeCold" x1="1" y1="0" x2="0" y2="0">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.35" />
                  <stop offset="70%" stopColor="#38bdf8" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              <path
                d="M 45 44 Q 360 30 720 48"
                fill="none"
                stroke="rgba(147, 197, 253, 0.5)"
                strokeWidth={1.5}
                strokeDasharray="5 5"
              />
              <text x="50" y="30" fill="#93c5fd" fontSize={11} fontWeight={500}>
                Pacific moisture overrunning aloft (34–38°F at 3,500 ft)
              </text>

              {gridDemoMode === '25km' ? (
                <g>
                  {[
                    { x: 0, w: 176, h: 90 },
                    { x: 176, w: 176, h: 46 },
                    { x: 352, w: 176, h: 50 },
                    { x: 528, w: 176, h: 108 },
                    { x: 704, w: 176, h: 76 },
                  ].map((box, idx) => (
                    <g key={idx}>
                      <rect
                        x={box.x}
                        y={212 - box.h}
                        width={box.w - 2}
                        height={box.h}
                        fill="rgba(255, 255, 255, 0.05)"
                        stroke="rgba(255, 255, 255, 0.22)"
                        strokeWidth={1.2}
                      />
                    </g>
                  ))}

                  <rect
                    x={704}
                    y={88}
                    width={174}
                    height={48}
                    fill="rgba(56, 189, 248, 0.22)"
                    rx={4}
                  />
                  <text x={716} y={108} fill="#bae6fd" fontSize={11} fontWeight={600}>
                    26°F Basin Cold Pool
                  </text>
                  <text x={716} y={124} fill="#a1a1aa" fontSize={10}>
                    Dammed east of Cascades
                  </text>

                  <text x={524} y={62} fill="#fbbf24" fontSize={11} fontWeight={600}>
                    2-mile Gorge slot smoothed away
                  </text>
                  <text x={524} y={78} fill="#a1a1aa" fontSize={10}>
                    Coarse 25 km pixel averages Cascade peaks across
                  </text>
                  <text x={524} y={92} fill="#a1a1aa" fontSize={10}>
                    the river canyon, forecasting 38°F rain in Camas.
                  </text>
                </g>
              ) : (
                <g>
                  <path
                    d="M 880 120 L 700 120 L 545 150 L 220 170 L 220 212 L 880 212 Z"
                    fill="url(#gorgeCold)"
                  />
                  <path
                    d="M 830 160 L 490 180 L 285 187"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth={2.5}
                    className="gorge-flow-line"
                  />
                  <text x={485} y={138} fill="#7dd3fc" fontSize={11} fontWeight={600}>
                    3 km grid resolves sea-level Gorge gap
                  </text>
                  <text x={485} y={154} fill="#cbd5e1" fontSize={10}>
                    Cold east wind flows through Troutdale, Camas, Vancouver &amp; St. Johns
                  </text>

                  <path
                    d="M 0 212 L 0 116 Q 75 92 145 150 L 195 126 L 225 108 L 265 192 L 325 184 L 395 176 L 465 188 L 535 192 L 610 190 L 690 180 L 785 166 L 880 160 L 880 212 Z"
                    fill="#181b22"
                    stroke="rgba(255, 255, 255, 0.35)"
                    strokeWidth={1.6}
                  />
                  <path
                    d="M 520 188 L 575 74 L 635 98 L 695 80 L 745 170"
                    fill="none"
                    stroke="rgba(255, 255, 255, 0.16)"
                    strokeDasharray="4 4"
                    strokeWidth={1.2}
                  />
                  <text x={555} y={66} fill="#71717a" fontSize={10}>
                    Cascade walls (3,500 ft+) behind sea-level river canyon
                  </text>

                  <circle cx={225} cy={108} r={4} fill="#7dd3fc" />
                  <text x={165} y={95} fill="#bae6fd" fontSize={10} fontWeight={600}>
                    Council Crest (1,073 ft) sticks first
                  </text>
                </g>
              )}

              <g fontSize={10} fill="#a1a1aa" fontWeight={500}>
                <text x={45} y={230}>Coast Range</text>
                <text x={185} y={230} fill="#e4e4e7">Council Crest</text>
                <text x={275} y={230}>PDX / St. Johns</text>
                <text x={382} y={230}>Felida / Vanc.</text>
                <text x={485} y={230} fill="#7dd3fc">Camas / KTTD</text>
                <text x={605} y={230}>Columbia Gorge</text>
                <text x={755} y={230}>The Dalles</text>
              </g>
            </svg>
          </div>
        </div>
      </div>

      {/* Model Reference Directory */}
      <div className="rounded-[26px] bg-[#17191e] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="text-lg font-semibold text-white">Model Reference Directory</h2>

          <div className="flex flex-wrap gap-1 rounded-full bg-[#101115] p-1">
            {(
              [
                { id: 'all', label: 'All (9)' },
                { id: 'global-physics', label: 'Global' },
                { id: 'ai-ml', label: 'AI' },
                { id: 'mesoscale', label: 'High-Res' },
                { id: 'blend', label: 'Blend' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setCategoryFilter(tab.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  categoryFilter === tab.id
                    ? 'bg-[#2a2d36] text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 divide-y divide-white/[0.06]">
          {filteredModels.map((m) => (
            <div
              key={m.id}
              className="grid gap-2 py-4 sm:grid-cols-12 sm:items-baseline sm:gap-4"
            >
              <div className="sm:col-span-3">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: m.accentColor }}
                  />
                  <span className="text-sm font-semibold text-white">{m.name}</span>
                </div>
                <div className="tnum mt-0.5 pl-4 text-xs text-zinc-500">
                  {m.agency} · {m.resolutionKm} · {m.horizonHours}h
                </div>
              </div>

              <div className="sm:col-span-4">
                <p className="text-xs leading-relaxed text-zinc-300">{m.strengths}</p>
              </div>

              <div className="sm:col-span-5">
                <p className="text-xs leading-relaxed text-zinc-400">{m.pnwQuirks}</p>
                <div className="tnum mt-1 text-[11px] text-zinc-500">
                  Updates: {m.updateSchedulePst}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 border-t border-white/[0.06] pt-6">
          <h3 className="text-sm font-semibold text-white">
            Ensemble Systems (122 Combined Simulation Runs)
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {ENSEMBLE_SYSTEMS_INFO.map((ens) => (
              <div key={ens.id} className="rounded-2xl bg-[#1e2027] p-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-semibold text-white">{ens.name}</span>
                  <span className="tnum text-xs font-medium text-sky-400">{ens.members} runs</span>
                </div>
                <div className="tnum mt-0.5 text-xs text-zinc-500">
                  {ens.agency} · {ens.resolution}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400">{ens.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
