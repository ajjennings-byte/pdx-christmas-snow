import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BrainCircuit,
  Clock,
  Cpu,
  Globe2,
  Layers,
  Lock,
  MountainSnow,
  Radar,
  Unlock,
} from 'lucide-react';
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
    if (hoursRemaining <= 0) return 'Active Now!';
    const d = Math.floor(hoursRemaining / 24);
    const h = hoursRemaining % 24;
    return d > 0 ? `Unlocks in ${d}d ${h}h` : `Unlocks in ${h}h`;
  };

  return (
    <div className="relative z-10 space-y-6 pb-12">
      {/* Top Hero Card */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#0b1220]/92 p-6 shadow-2xl">
        <button
          onClick={onBackToForecast}
          className="mb-4 inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/12 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Live Christmas Snow Forecast</span>
        </button>

        <div className="max-w-4xl space-y-2.5">
          <span className="inline-block rounded-full border border-amber-400/35 bg-amber-500/12 px-3 py-0.5 font-mono-num text-[11px] font-bold tracking-wider text-amber-200 uppercase">
            Field Guide • Numerical &amp; AI Weather Prediction
          </span>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
            Understanding Weather Models: Who Builds Them &amp; Why Portland Snow Is So Tricky
          </h1>
          <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
            When your phone&apos;s default weather app shows a single snowflake icon 6 days before
            Christmas, it&apos;s hiding huge scientific nuance. Modern forecasting relies on
            competing international supercomputers, neural AI networks, high-resolution terrain
            snipers, and 120+ perturbed ensemble universes—each with distinct strengths across{' '}
            <strong className="text-cyan-300">lead time</strong> and{' '}
            <strong className="text-amber-300">Pacific Northwest geography</strong>.
          </p>
        </div>

        {/* 4 Paradigms Grid */}
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-slate-950/65 p-4">
            <Globe2 className="h-5 w-5 text-emerald-400" />
            <h3 className="font-display mt-2 text-sm font-bold text-white">
              1. Global Physics Models
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Supercomputers (ECMWF, GFS, ICON, GEM) divide the whole Earth into 9–22 km 3D boxes and
              solve fluid dynamics, radiation, and cloud microphysics out to 10–16 days.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/65 p-4">
            <BrainCircuit className="h-5 w-5 text-purple-400" />
            <h3 className="font-display mt-2 text-sm font-bold text-white">
              2. Neural AI Weather Models
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Google DeepMind&apos;s <strong>GraphCast</strong> and Europe&apos;s{' '}
              <strong>AIFS</strong> learned atmospheric patterns from 40+ years of historical data,
              often beating physics models on 5–8 day Pacific storm tracks!
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/65 p-4">
            <Radar className="h-5 w-5 text-cyan-400" />
            <h3 className="font-display mt-2 text-sm font-bold text-white">
              3. Mesoscale Terrain Snipers
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              High-res regional models (<strong>HRRR 3km</strong>, <strong>NAM 3–12km</strong>) only
              run 48–84 hours ahead because 3 km math is huge—but they explicitly see the narrow
              Columbia River Gorge!
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/65 p-4">
            <Layers className="h-5 w-5 text-amber-400" />
            <h3 className="font-display mt-2 text-sm font-bold text-white">
              4. Ensembles &amp; Super-Blends
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Because tiny butterfly-effect errors grow after Day 4, centers tweak initial readings
              50+ times (<strong>Ensembles</strong>) or blend 30+ models onto a 2.5 km terrain map (
              <strong>NOAA NBM</strong>).
            </p>
          </div>
        </div>
      </div>

      {/* Section 2: Accuracy in TIME (Lead-Time Skill Curve + Live Christmas Countdown) */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#0b1220]/92 p-6 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Clock className="h-5 w-5 text-cyan-400" />
            <h2 className="font-display text-xl font-extrabold text-white">
              Accuracy Across Time: Which Model Should You Trust Today?
            </h2>
          </div>
          <span className="rounded-lg border border-cyan-400/35 bg-cyan-500/12 px-3 py-1 font-mono-num text-xs font-bold text-cyan-200">
            Christmas Eve ({christmasEveDate}) is ~{hoursToChristmasEve}h (
            {(hoursToChristmasEve / 24).toFixed(1)} days) away
          </span>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
          A single deterministic model run 7 days before Christmas can flip from a 6-inch blizzard to
          46°F rain and back on the very next update (&ldquo;windshield-wipering&rdquo;). Forecasters
          shift weight across model tiers as the target date gets closer:
        </p>

        {/* Lead-Time Horizon Progression Cards */}
        <div className="mt-5 grid gap-3 md:grid-cols-4">
          {[
            {
              range: 'Days 6 – 10 Out (144–240h)',
              isCurrent: hoursToChristmasEve > 132,
              trust: '122-Member Ensembles + ECMWF AIFS / GraphCast',
              avoid: 'Don’t trust exact snow totals from any single GFS or Euro operational run.',
              why: 'Chaos theory dominates small-scale lows; look only at what % of the 122 ensemble runs show cold air + troughing.',
              unlockHours: 240,
            },
            {
              range: 'Days 3.5 – 6 Out (84–132h)',
              isCurrent: hoursToChristmasEve > 84 && hoursToChristmasEve <= 132,
              trust: 'ECMWF IFS 9km + NOAA NBM 2.5km + CMC GEM + DWD ICON',
              avoid: 'Mesoscale models (NAM & HRRR) cannot even see Christmas yet!',
              why: 'Pacific storm track locks in here. GEM tracks Canadian Arctic air in BC; ICON & ECMWF refine freezing levels.',
              unlockHours: 144,
            },
            {
              range: 'Days 2 – 3.5 Out (48–84h)',
              isCurrent: hoursToChristmasEve > 48 && hoursToChristmasEve <= 84,
              trust: 'NOAA NAM (3–12km) + NBM 2.5km + ECMWF IFS',
              avoid: 'Global models alone if Gorge east winds are involved.',
              why: 'NAM unlocks! First high-resolution look at whether cold Columbia Basin air funnels through the Gorge into Camas & Vancouver.',
              unlockHours: 84,
            },
            {
              range: 'Inside 48 Hours (0–48h)',
              isCurrent: hoursToChristmasEve <= 48,
              trust: 'NOAA HRRR 3km + NAM 3km + Live KTTD/KDLS Barometers',
              avoid: 'Coarse 25 km AI grids for neighborhood rain/snow lines.',
              why: 'HRRR updates every hour with live radar & aircraft soundings, nailing 1°F wet-bulb shifts between Downtown PDX, St. Johns & Felida.',
              unlockHours: 48,
            },
          ].map((stage) => {
            const unlocked = hoursToChristmasEve <= stage.unlockHours;
            const waitHours = Math.max(0, hoursToChristmasEve - stage.unlockHours);

            return (
              <div
                key={stage.range}
                className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                  stage.isCurrent
                    ? 'border-cyan-400/70 bg-cyan-500/12 ring-1 ring-cyan-400/40'
                    : 'border-slate-800 bg-slate-950/65'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-[11px] font-bold text-slate-300">
                      {stage.range}
                    </span>
                    {stage.isCurrent && (
                      <span className="rounded bg-cyan-400/25 px-1.5 py-0.5 text-[10px] font-extrabold text-cyan-200 uppercase">
                        We Are Here
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5">
                    <span className="text-[10px] font-bold tracking-wider text-emerald-300 uppercase">
                      Best To Trust:
                    </span>
                    <p className="mt-0.5 text-xs font-semibold text-white">{stage.trust}</p>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-slate-400">{stage.why}</p>
                </div>

                <div className="mt-3 border-t border-slate-800/80 pt-2.5">
                  <div
                    className={`inline-flex items-center gap-1.5 font-mono-num text-[11px] font-semibold ${
                      unlocked ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {unlocked ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                    <span>{unlocked ? 'Active for Christmas Eve' : formatCountdown(waitHours)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 3: Accuracy in LOCATION — Interactive Columbia Gorge Grid Visualizer */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#0b1220]/92 p-6 shadow-2xl">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div className="flex items-center gap-2.5">
            <MountainSnow className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="font-display text-xl font-extrabold text-white">
                Accuracy Across Location: &ldquo;The Columbia River Gorge Blind Spot&rdquo;
              </h2>
              <p className="text-xs text-slate-400">
                Toggle grid resolution below to see why Camas, St. Johns, Vancouver &amp; Felida
                behave so differently from a coarse global model
              </p>
            </div>
          </div>

          {/* Interactive Resolution Toggle */}
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950 p-1">
            <button
              onClick={() => setGridDemoMode('25km')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                gridDemoMode === '25km'
                  ? 'bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Coarse 22–25 km Grid (GFS / AI)
            </button>
            <button
              onClick={() => setGridDemoMode('3km')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                gridDemoMode === '3km'
                  ? 'bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              High-Res 2.5–3 km Grid (HRRR / NBM / NAM)
            </button>
          </div>
        </div>

        {/* Interactive SVG West-to-East Topographic Cross-Section */}
        <div className="mt-4 overflow-hidden rounded-xl border border-slate-800 bg-[#080f1c] p-4">
          <div className="meteogram-scroll overflow-x-auto">
            <svg viewBox="0 0 880 250" className="min-w-[680px] w-full">
              {/* Sky / Upper Moisture Flow */}
              <defs>
                <linearGradient id="coldPool" x1="1" y1="0" x2="0" y2="0">
                  <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.45" />
                  <stop offset="65%" stopColor="#38bdf8" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.03" />
                </linearGradient>
              </defs>

              {/* Mild Pacific Moisture Aloft Arrow */}
              <path
                d="M 40 48 Q 360 32 720 52"
                fill="none"
                stroke="#60a5fa"
                strokeWidth={2}
                strokeDasharray="6 5"
              />
              <text x="55" y="34" fill="#93c5fd" fontSize={11} fontWeight={600}>
                🌊 Mild Pacific Moisture Overrunning Aloft (34–38°F at 3,500 ft) ➔
              </text>

              {gridDemoMode === '25km' ? (
                /* Coarse 25km stair-step smeared terrain blocks */
                <g>
                  {/* Coarse Grid Columns */}
                  {[
                    { x: 0, w: 176, h: 95, label: 'Grid Box 1: Coast Range (~900 ft avg)' },
                    { x: 176, w: 176, h: 48, label: 'Grid Box 2: PDX + West Hills Smeared (~320 ft)' },
                    { x: 352, w: 176, h: 52, label: 'Grid Box 3: Vancouver / Felida / Camas (~350 ft)' },
                    {
                      x: 528,
                      w: 176,
                      h: 108,
                      label: 'Grid Box 4: Cascades Dam Up Gorge Gap! (~2,400 ft)',
                    },
                    { x: 704, w: 176, h: 80, label: 'Grid Box 5: The Dalles Cold Basin' },
                  ].map((box, idx) => (
                    <g key={idx}>
                      <rect
                        x={box.x}
                        y={220 - box.h}
                        width={box.w - 2}
                        height={box.h}
                        fill="rgba(245, 158, 11, 0.16)"
                        stroke="#f59e0b"
                        strokeWidth={1.5}
                      />
                      <line
                        x1={box.x}
                        x2={box.x}
                        y1={15}
                        y2={220}
                        stroke="rgba(245, 158, 11, 0.18)"
                        strokeDasharray="3 3"
                      />
                    </g>
                  ))}

                  {/* Trapped Cold Air East of Cascades because 25km grid walls off the 2-mile Gorge! */}
                  <rect
                    x={704}
                    y={92}
                    width={174}
                    height={48}
                    fill="rgba(34, 211, 238, 0.3)"
                    rx={4}
                  />
                  <text x={716} y={114} fill="#67e8f9" fontSize={11} fontWeight={700}>
                    ❄️ 26°F Basin Cold Pool
                  </text>
                  <text x={716} y={130} fill="#fde68a" fontSize={10}>
                    Blocked by 25km grid wall!
                  </text>

                  <text x={515} y={56} fill="#fbbf24" fontSize={11} fontWeight={700}>
                    ⚠️ Gorge Canyon Invisible!
                  </text>
                  <text x={515} y={71} fill="#cbd5e1" fontSize={10}>
                    25 km pixel averages Cascade foothills
                  </text>
                  <text x={515} y={84} fill="#cbd5e1" fontSize={10}>
                    across the 2-mile river gap—predicting
                  </text>
                  <text x={515} y={98} fill="#fda4af" fontSize={10} fontWeight={700}>
                    too-warm 38°F rain in Camas &amp; PDX!
                  </text>
                </g>
              ) : (
                /* Sharp 3km high-resolution terrain + Sea-Level Columbia Gorge Gap + Cold Outflow Jet */
                <g>
                  {/* Shallow Sub-Freezing Gorge Outflow Jet */}
                  <path
                    d="M 880 125 L 700 125 L 545 155 L 220 175 L 220 220 L 880 220 Z"
                    fill="url(#coldPool)"
                  />
                  <path
                    d="M 830 165 L 490 185 L 290 192"
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth={3}
                    className="gorge-flow-line"
                  />
                  <text x={485} y={144} fill="#67e8f9" fontSize={11} fontWeight={700}>
                    💨 3 km Grid Resolves Sea-Level Gorge Gap!
                  </text>
                  <text x={485} y={160} fill="#bae6fd" fontSize={9.5}>
                    28–31°F East Wind Jets: Troutdale → Camas → Vancouver → St. Johns
                  </text>

                  {/* Actual Real Topography Silhouette */}
                  <path
                    d="M 0 220 L 0 120 Q 75 95 145 155 L 195 130 L 225 112 L 265 198 L 325 190 L 395 182 L 465 194 L 535 198 L 610 196 L 690 185 L 785 170 L 880 165 L 880 220 Z"
                    fill="rgba(30, 41, 59, 0.9)"
                    stroke="#38bdf8"
                    strokeWidth={2}
                  />
                  {/* Background Cascade Mountains silhouette behind the narrow Gorge slot */}
                  <path
                    d="M 520 195 L 575 78 L 635 102 L 695 85 L 745 175"
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.35)"
                    strokeDasharray="4 3"
                    strokeWidth={1.5}
                  />
                  <text x={555} y={72} fill="#94a3b8" fontSize={10}>
                    3,500&apos; Cascade Walls (Behind Gorge Slot)
                  </text>

                  {/* Council Crest Snow Cap */}
                  <circle cx={225} cy={112} r={5} fill="#22d3ee" />
                  <text x={170} y={98} fill="#67e8f9" fontSize={10} fontWeight={700}>
                    ❄️ Council Crest (1,073&apos;) Sticks First
                  </text>
                </g>
              )}

              {/* Bottom Geographic Labels */}
              <g fontFamily="Plus Jakarta Sans, sans-serif" fontSize={10} fill="#e2e8f0" fontWeight={600}>
                <text x={45} y={238}>Coast Range</text>
                <text x={185} y={238} fill="#fde68a">Council Crest</text>
                <text x={275} y={238}>PDX / St. Johns</text>
                <text x={382} y={238}>Felida / Vanc.</text>
                <text x={485} y={238} fill="#67e8f9">Camas / KTTD</text>
                <text x={605} y={238}>Columbia Gorge</text>
                <text x={755} y={238}>The Dalles (KDLS)</text>
              </g>
            </svg>
          </div>

          <div className="mt-3 grid gap-3 border-t border-slate-800/80 pt-3 text-xs text-slate-300 md:grid-cols-3">
            <div>
              <strong className="text-cyan-300">Why Camas &amp; Troutdale Cool First:</strong> Dry
              east winds pouring out of the Gorge have low dewpoints. When Pacific rain falls into dry
              air, <em>evaporative cooling</em> rapidly drops the air to its{' '}
              <strong>Wet-Bulb Temperature</strong>—turning 37°F dry air into 31°F heavy snow!
            </div>
            <div>
              <strong className="text-cyan-300">Why Felida &amp; St. Johns Beat South PDX:</strong>{' '}
              Gorge outflow hugs the Columbia River corridor westward across Camas, Vancouver, and St.
              Johns, while Felida&apos;s ~235 ft terrace adds another ~0.6°F of cooling over the 50 ft
              downtown riverfront.
            </div>
            <div>
              <strong className="text-amber-300">Why Council Crest Is the Canary:</strong> Sitting at
              1,073 ft right above Downtown Portland, Council Crest cools ~3.3°F below sea level—so it
              almost always reveals whether a storm&apos;s snow level is flirting with the valley
              floor.
            </div>
          </div>
        </div>
      </div>

      {/* Section 4: Complete Operational Model & Ensemble Scouting Directory */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#0b1220]/92 p-6 shadow-2xl">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <Cpu className="h-5 w-5 text-cyan-400" />
            <h2 className="font-display text-xl font-extrabold text-white">
              Meet the 9 Weather Models + 3 Super-Ensembles Powering This App
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'All (9)' },
                { id: 'global-physics', label: 'Global Physics' },
                { id: 'ai-ml', label: 'Neural AI' },
                { id: 'mesoscale', label: 'High-Res Mesoscale' },
                { id: 'blend', label: 'NWS Super-Blend' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setCategoryFilter(tab.id)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  categoryFilter === tab.id
                    ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid gap-3.5 md:grid-cols-2 lg:grid-cols-3">
          {filteredModels.map((m) => (
            <div
              key={m.id}
              className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-slate-950/70 p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: m.accentColor }}
                    />
                    <h3 className="font-display text-base font-bold text-white">{m.name}</h3>
                  </div>
                  <span className="shrink-0 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono-num text-[10px] text-slate-300">
                    {m.resolutionKm}
                  </span>
                </div>

                <div className="mt-1.5 text-[11px] text-slate-400">
                  <strong className="text-slate-300">Built by:</strong> {m.agency} ({m.country})
                </div>

                <div className="mt-3 space-y-2 text-xs leading-relaxed">
                  <div>
                    <span className="font-semibold text-emerald-300">Core Strength: </span>
                    <span className="text-slate-300">{m.strengths}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-cyan-300">Portland / SW WA Behavior: </span>
                    <span className="text-slate-300">{m.pnwQuirks}</span>
                  </div>
                </div>
              </div>

              <div className="mt-3.5 border-t border-slate-800/80 pt-2.5 font-mono-num text-[10px] text-slate-400">
                <div>Max Horizon: {m.horizonHours}h ({(m.horizonHours / 24).toFixed(1)} days)</div>
                <div className="mt-0.5 text-slate-300">Drops: {m.updateSchedulePst}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Ensemble Systems Strip */}
        <div className="mt-6 border-t border-slate-800/80 pt-5">
          <h3 className="font-display text-base font-bold text-white">
            Plus: 122 Perturbed Ensemble Simulations (For Confidence &amp; Probability)
          </h3>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {ENSEMBLE_SYSTEMS_INFO.map((ens) => (
              <div
                key={ens.id}
                className="rounded-xl border border-cyan-500/20 bg-cyan-950/15 p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-bold text-cyan-200">{ens.name}</span>
                  <span className="rounded bg-cyan-500/20 px-2 py-0.5 font-mono-num text-xs font-bold text-cyan-200">
                    {ens.members} runs
                  </span>
                </div>
                <div className="mt-1 font-mono-num text-[11px] text-slate-400">
                  {ens.agency} • {ens.resolution} grid
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">{ens.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
