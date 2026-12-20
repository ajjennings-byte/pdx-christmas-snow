import {
  EnsembleHourlyBand,
  GorgePressurePoint,
  HolidayDayVerdict,
  HourlyModelPoint,
  MicroLocation,
  ModelForecastSeries,
  SnapshotEntry,
} from '../types/weather';
import { WEATHER_MODELS } from '../config/models';

/**
 * Stull (2011) empirical wet-bulb formula.
 * Accurate within ~0.3°C across normal atmospheric temperatures & humidities.
 */
export function computeWetBulbF(tempF: number | null, rhPct: number | null): number | null {
  if (tempF === null || Number.isNaN(tempF)) return null;
  const rh = rhPct !== null && !Number.isNaN(rhPct) ? Math.min(100, Math.max(5, rhPct)) : 78;
  const T = ((tempF - 32) * 5) / 9;
  const Tw =
    T * Math.atan(0.151977 * Math.sqrt(rh + 8.313659)) +
    Math.atan(T + rh) -
    Math.atan(rh - 1.676331) +
    0.00391838 * Math.pow(rh, 1.5) * Math.atan(0.023101 * rh) -
    4.686035;
  return Math.round(((Tw * 9) / 5 + 32) * 10) / 10;
}

/**
 * Estimate freezing level above sea level (ft) from surface temp & station elevation
 * if an AI model omits native freezing_level_height (~3.3°F per 1,000 ft moist lapse rate).
 */
export function estimateFreezingLevelFt(tempF: number | null, elevationFt: number): number | null {
  if (tempF === null || Number.isNaN(tempF)) return null;
  if (tempF <= 32) return Math.max(0, Math.round(elevationFt - (32 - tempF) * 180));
  return Math.round(elevationFt + ((tempF - 32) / 3.3) * 1000);
}

export function percentile(sortedValues: number[], p: number): number {
  if (sortedValues.length === 0) return 0;
  if (sortedValues.length === 1) return sortedValues[0];
  const idx = (p / 100) * (sortedValues.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sortedValues[lo];
  const frac = idx - lo;
  return sortedValues[lo] * (1 - frac) + sortedValues[hi] * frac;
}

/**
 * Windy-inspired continuous thermal background color for meteogram cells.
 */
export function getWindyTempBg(tempF: number | null, alpha = 0.28): string {
  if (tempF === null) return 'rgba(30, 41, 59, 0.25)';
  if (tempF <= 26) return `rgba(168, 85, 247, ${alpha + 0.1})`; // Deep Arctic violet
  if (tempF <= 32) return `rgba(56, 189, 248, ${alpha + 0.1})`; // Sub-freezing ice cyan
  if (tempF <= 35) return `rgba(34, 211, 238, ${alpha})`; // Marginal snow/slush teal-cyan
  if (tempF <= 40) return `rgba(45, 212, 191, ${alpha})`; // Chilly emerald-teal
  if (tempF <= 46) return `rgba(74, 222, 128, ${alpha})`; // Cool PNW green (matches Windy screenshot!)
  if (tempF <= 53) return `rgba(163, 230, 53, ${alpha})`; // Mild lime-green
  return `rgba(250, 204, 21, ${alpha})`; // Warm amber-yellow
}

export function getWindyWindBg(mph: number | null): string {
  if (mph === null || mph < 6) return 'transparent';
  if (mph < 12) return 'rgba(45, 212, 191, 0.22)';
  if (mph < 18) return 'rgba(34, 197, 94, 0.32)';
  if (mph < 25) return 'rgba(250, 204, 21, 0.36)';
  return 'rgba(249, 115, 22, 0.44)';
}

export function getWeatherIconKind(
  point: HourlyModelPoint,
  elevationFt: number
): 'snow' | 'mix' | 'rain' | 'drizzle' | 'fog' | 'cloudy' | 'partly' | 'clear' {
  const snow = point.snowIn ?? 0;
  const precip = point.precipIn ?? 0;
  const wb = point.wetBulbF ?? point.tempF ?? 40;
  const fz = point.freezingLevelFt ?? 4000;

  if (snow >= 0.02 || (precip >= 0.015 && wb <= 32.3)) return 'snow';
  if (snow > 0.003 || (precip >= 0.01 && (wb <= 34.2 || fz <= elevationFt + 650))) return 'mix';
  if (precip >= 0.04) return 'rain';
  if (precip >= 0.005) return 'drizzle';
  if (point.weatherCode === 45 || point.weatherCode === 48) return 'fog';
  const clouds = point.cloudTotalPct ?? 50;
  if (clouds >= 78) return 'cloudy';
  if (clouds >= 32) return 'partly';
  return 'clear';
}

interface RawMemberDaySummary {
  family: 'ecmwf' | 'gfs' | 'icon';
  daySnowIn: number;
  dayPrecipIn: number;
  minTempF: number;
}

export function buildHolidayDayVerdict(params: {
  dateKey: string;
  label: string;
  subLabel: string;
  location: MicroLocation;
  models: Record<string, ModelForecastSeries>;
  ensembleHourly: EnsembleHourlyBand[];
  rawMemberDaySummaries: RawMemberDaySummary[];
  gorgeGradientSeries: GorgePressurePoint[];
  previousSnapshotProbPct: number | null;
}): HolidayDayVerdict {
  const {
    dateKey,
    label,
    subLabel,
    location,
    models,
    rawMemberDaySummaries,
    gorgeGradientSeries,
    previousSnapshotProbPct,
  } = params;

  // Evaluate deterministic models covering this date
  const activeModels: {
    id: string;
    shortName: string;
    weight: number;
    snowTotalIn: number;
    marginalSnowPotential: boolean;
    precipTotalIn: number;
    highF: number;
    lowF: number;
    minWetBulbF: number;
    minFreezingFt: number;
  }[] = [];

  for (const meta of WEATHER_MODELS) {
    const series = models[meta.id];
    if (!series) continue;
    const dayPts = series.hourly.filter((h) => h.timeIso.startsWith(dateKey));
    const validTempPts = dayPts.filter((h) => h.tempF !== null);
    if (validTempPts.length < 12) continue; // Model doesn't reach or cover full day yet

    let snowSum = 0;
    let precipSum = 0;
    let highF = -999;
    let lowF = 999;
    let minWb = 999;
    let minFz = 99999;
    let hasMarginalWindow = false;

    for (const pt of dayPts) {
      const sn = pt.snowIn ?? 0;
      const pr = pt.precipIn ?? 0;
      const tf = pt.tempF;
      const wb = pt.wetBulbF ?? tf;
      const fz = pt.freezingLevelFt;

      snowSum += sn;
      precipSum += pr;
      if (tf !== null) {
        if (tf > highF) highF = tf;
        if (tf < lowF) lowF = tf;
      }
      if (wb !== null && wb < minWb) minWb = wb;
      if (fz !== null && fz < minFz) minFz = fz;

      // Check marginal wet-bulb / snow-level crossover while moisture is falling
      if (
        pr >= 0.01 &&
        ((wb !== null && wb <= 33.8) || (fz !== null && fz <= location.elevationFt + 700))
      ) {
        hasMarginalWindow = true;
      }
    }

    activeModels.push({
      id: meta.id,
      shortName: meta.shortName,
      weight: meta.weight,
      snowTotalIn: Math.round(snowSum * 100) / 100,
      marginalSnowPotential: snowSum >= 0.02 || hasMarginalWindow,
      precipTotalIn: Math.round(precipSum * 100) / 100,
      highF: highF > -500 ? Math.round(highF) : 42,
      lowF: lowF < 500 ? Math.round(lowF) : 34,
      minWetBulbF: minWb < 500 ? Math.round(minWb * 10) / 10 : 35,
      minFreezingFt: minFz < 50000 ? Math.round(minFz) : 3500,
    });
  }

  const modelsShowingFlakes = activeModels
    .filter((m) => m.snowTotalIn >= 0.03 || m.marginalSnowPotential)
    .map((m) => m.shortName);

  // Weighted deterministic probability
  let detWeightTotal = 0;
  let detFlakeWeight = 0;
  let detDustingWeight = 0;
  let detWhiteWeight = 0;

  for (const m of activeModels) {
    detWeightTotal += m.weight;
    if (m.snowTotalIn >= 0.05) {
      detFlakeWeight += m.weight * 1.0;
    } else if (m.marginalSnowPotential) {
      detFlakeWeight += m.weight * 0.55;
    } else if (m.precipTotalIn >= 0.05 && m.minWetBulbF <= 35.2) {
      detFlakeWeight += m.weight * 0.16;
    }

    if (m.snowTotalIn >= 0.2) detDustingWeight += m.weight;
    else if (m.snowTotalIn >= 0.08) detDustingWeight += m.weight * 0.4;

    if (m.snowTotalIn >= 1.0) detWhiteWeight += m.weight;
    else if (m.snowTotalIn >= 0.5) detWhiteWeight += m.weight * 0.35;
  }

  const detFlakeProb = detWeightTotal > 0 ? (detFlakeWeight / detWeightTotal) * 100 : 0;
  const detDustingProb = detWeightTotal > 0 ? (detDustingWeight / detWeightTotal) * 100 : 0;
  const detWhiteProb = detWeightTotal > 0 ? (detWhiteWeight / detWeightTotal) * 100 : 0;

  // Ensemble member statistics (122 members across ECMWF, GFS, ICON)
  const totalEns = rawMemberDaySummaries.length;
  let ensFlakeCount = 0;
  let ensDustingCount = 0;
  let ensWhiteCount = 0;
  const memberSnowTotals: number[] = [];

  for (const mem of rawMemberDaySummaries) {
    memberSnowTotals.push(mem.daySnowIn);
    const marginalMember = mem.dayPrecipIn >= 0.03 && mem.minTempF <= 33.8;
    if (mem.daySnowIn >= 0.04 || marginalMember) ensFlakeCount++;
    if (mem.daySnowIn >= 0.2) ensDustingCount++;
    if (mem.daySnowIn >= 1.0) ensWhiteCount++;
  }

  memberSnowTotals.sort((a, b) => a - b);

  // Also fold in deterministic snow totals if ensemble array is empty
  const snowDistSource =
    memberSnowTotals.length > 0
      ? memberSnowTotals
      : activeModels.map((m) => m.snowTotalIn).sort((a, b) => a - b);

  const ensFlakeProb = totalEns > 0 ? (ensFlakeCount / totalEns) * 100 : detFlakeProb;
  const ensDustingProb = totalEns > 0 ? (ensDustingCount / totalEns) * 100 : detDustingProb;
  const ensWhiteProb = totalEns > 0 ? (ensWhiteCount / totalEns) * 100 : detWhiteProb;

  // Blend 65% 122-member ensemble + 35% high-res/AI deterministic consensus
  const rawFlakeProb = totalEns > 0 ? ensFlakeProb * 0.65 + detFlakeProb * 0.35 : detFlakeProb;
  const rawDustingProb =
    totalEns > 0 ? ensDustingProb * 0.68 + detDustingProb * 0.32 : detDustingProb;
  const rawWhiteProb = totalEns > 0 ? ensWhiteProb * 0.7 + detWhiteProb * 0.3 : detWhiteProb;

  const flakeProbPct = Math.min(98, Math.max(1, Math.round(rawFlakeProb)));
  const dustingProbPct = Math.min(flakeProbPct, Math.max(0, Math.round(rawDustingProb)));
  const whiteChristmasProbPct = Math.min(dustingProbPct, Math.max(0, Math.round(rawWhiteProb)));

  // Aggregate daily thermal & precip metrics across active deterministic models
  const highTempF =
    activeModels.length > 0
      ? Math.round(activeModels.reduce((s, m) => s + m.highF, 0) / activeModels.length)
      : null;
  const lowTempF =
    activeModels.length > 0
      ? Math.round(activeModels.reduce((s, m) => s + m.lowF, 0) / activeModels.length)
      : null;
  const minWetBulbF =
    activeModels.length > 0
      ? Math.round(
          (activeModels.reduce((s, m) => s + m.minWetBulbF, 0) / activeModels.length) * 10
        ) / 10
      : null;
  const minFreezingLevelFt =
    activeModels.length > 0
      ? Math.round(activeModels.reduce((s, m) => s + m.minFreezingFt, 0) / activeModels.length)
      : null;
  const totalPrecipMeanIn =
    activeModels.length > 0
      ? Math.round(
          (activeModels.reduce((s, m) => s + m.precipTotalIn, 0) / activeModels.length) * 100
        ) / 100
      : 0;

  // Gorge pressure gradient on this day (KDLS - KTTD, positive = cold east outflow)
  const dayGorgePts = gorgeGradientSeries.filter(
    (g) => g.timeIso.startsWith(dateKey) && g.eastOutflowDeltaMb !== null
  );
  const peakEastDelta =
    dayGorgePts.length > 0
      ? Math.round(Math.max(...dayGorgePts.map((g) => g.eastOutflowDeltaMb ?? -99)) * 10) / 10
      : null;

  // Evaluate the 3 classic PNW snow ingredients
  const moistureStatus: 'good' | 'marginal' | 'lacking' =
    totalPrecipMeanIn >= 0.12 ? 'good' : totalPrecipMeanIn >= 0.03 ? 'marginal' : 'lacking';
  const moistureDetail =
    totalPrecipMeanIn >= 0.12
      ? `Active Pacific moisture (~${totalPrecipMeanIn.toFixed(2)}" liquid eq.)`
      : totalPrecipMeanIn >= 0.03
        ? `Light showery moisture (~${totalPrecipMeanIn.toFixed(2)}" liquid eq.)`
        : `Mostly dry slot (${totalPrecipMeanIn.toFixed(2)}" mean precip)`;

  const coldStatus: 'good' | 'marginal' | 'lacking' =
    minWetBulbF !== null && minWetBulbF <= 32.5
      ? 'good'
      : (minWetBulbF !== null && minWetBulbF <= 35.5) ||
          (minFreezingLevelFt !== null && minFreezingLevelFt <= location.elevationFt + 1100)
        ? 'marginal'
        : 'lacking';
  const coldDetail =
    minWetBulbF !== null
      ? `Min wet-bulb ${minWetBulbF.toFixed(1)}°F • Snow level ~${(minFreezingLevelFt ?? 2500).toLocaleString()} ft`
      : 'Awaiting thermal profile';

  const gorgeStatus: 'good' | 'marginal' | 'lacking' =
    peakEastDelta !== null && peakEastDelta >= 4.0
      ? 'good'
      : peakEastDelta !== null && peakEastDelta >= 1.5
        ? 'marginal'
        : 'lacking';
  const gorgeDetail =
    peakEastDelta !== null
      ? peakEastDelta >= 4.0
        ? `Strong East Gorge outflow (+${peakEastDelta.toFixed(1)} mb KDLS→KTTD)`
        : peakEastDelta >= 1.5
          ? `Light East Gorge breeze (+${peakEastDelta.toFixed(1)} mb KDLS→KTTD)`
          : `Onshore / milder valley flow (${peakEastDelta >= 0 ? '+' : ''}${peakEastDelta.toFixed(1)} mb)`
      : 'Gradient neutral';

  // Verdict tier & human-friendly data-backed headline
  let verdictTier: HolidayDayVerdict['verdictTier'] = 'unlikely';
  let headline = 'Chilly PNW Rain or Dry Breaks Favored';
  if (flakeProbPct >= 55) {
    verdictTier = 'likely-snow';
    headline =
      whiteChristmasProbPct >= 35
        ? 'Accumulating Holiday Snow in Play!'
        : 'High Chance of Seeing Snowflakes or Wet Mix';
  } else if (flakeProbPct >= 25) {
    verdictTier = 'marginal-mix';
    headline = 'Marginal Rain/Snow Mix Window — Watch Wet-Bulb Temps';
  } else if (flakeProbPct >= 10) {
    verdictTier = 'slight-watch';
    headline = 'Low-Probability Snow Watch (Outlier Runs Still Alive)';
  }

  const summary =
    totalEns > 0
      ? `${ensFlakeCount} of ${totalEns} ensemble runs (${Math.round(ensFlakeProb)}%) and ${modelsShowingFlakes.length} of ${activeModels.length} operational models bring snow or wet-bulb mix near ${location.shortName} (${location.elevationFt} ft).`
      : `${modelsShowingFlakes.length} of ${activeModels.length} operational models show snow or marginal mix near ${location.shortName}.`;

  const trendDeltaPct =
    previousSnapshotProbPct !== null ? flakeProbPct - previousSnapshotProbPct : null;

  return {
    dateKey,
    label,
    subLabel,
    flakeProbPct,
    dustingProbPct,
    whiteChristmasProbPct,
    trendDeltaPct,
    headline,
    verdictTier,
    summary,
    highTempF,
    lowTempF,
    minWetBulbF,
    minFreezingLevelFt,
    totalPrecipMeanIn,
    snowRangeIn: {
      p10: Math.round(percentile(snowDistSource, 10) * 10) / 10,
      median: Math.round(percentile(snowDistSource, 50) * 10) / 10,
      p90: Math.round(percentile(snowDistSource, 90) * 10) / 10,
      maxOutlier:
        snowDistSource.length > 0
          ? Math.round(snowDistSource[snowDistSource.length - 1] * 10) / 10
          : 0,
    },
    modelsShowingFlakes,
    modelsTotalActive: activeModels.length,
    ensembleMembersWithFlakes: ensFlakeCount,
    ensembleMembersTotal: totalEns,
    gorgeGradientMb: peakEastDelta,
    ingredients: {
      moisture: { status: moistureStatus, detail: moistureDetail },
      coldAir: { status: coldStatus, detail: coldDetail },
      gorgeOutflow: { status: gorgeStatus, detail: gorgeDetail },
    },
  };
}

export function computeOverallConfidence(params: {
  eve: HolidayDayVerdict;
  day: HolidayDayVerdict;
  ensembleHourly: EnsembleHourlyBand[];
  christmasEveDate: string;
}): {
  score: number;
  label: 'Low' | 'Moderate' | 'High';
  reasoning: string;
} {
  const { eve, day, ensembleHourly, christmasEveDate } = params;
  const nowMs = Date.now();
  const eveMs = new Date(`${christmasEveDate}T12:00:00-08:00`).getTime();
  const hoursOut = Math.max(0, (eveMs - nowMs) / 3600000);

  // Lead-time base ceiling: 6 days out (~144h) caps around ~74%, <48h allows up to 94%
  const leadTimeFactor =
    hoursOut > 168 ? 55 : hoursOut > 120 ? 68 : hoursOut > 72 ? 78 : hoursOut > 48 ? 85 : 93;

  // Ensemble thermal spread on Dec 24-25
  const holidayBands = ensembleHourly.filter(
    (b) => b.timeIso.startsWith(eve.dateKey) || b.timeIso.startsWith(day.dateKey)
  );
  const avgTempSpread =
    holidayBands.length > 0
      ? holidayBands.reduce((s, b) => s + (b.tempP90F - b.tempP10F), 0) / holidayBands.length
      : 9;

  // Spread penalty: tight 4°F 10-90th spread = small penalty; wide 14°F spread = big penalty
  const spreadPenalty = Math.min(28, Math.max(0, (avgTempSpread - 5) * 2.4));

  // Consensus bonus when probabilities are strongly decisive (<12% or >78%) vs 40-60% knife-edge
  const peakProb = Math.max(eve.flakeProbPct, day.flakeProbPct);
  const knifeEdgePenalty = peakProb >= 25 && peakProb <= 68 ? 10 : 0;

  const score = Math.round(
    Math.min(95, Math.max(25, leadTimeFactor - spreadPenalty - knifeEdgePenalty + 8))
  );
  const label: 'Low' | 'Moderate' | 'High' =
    score >= 74 ? 'High' : score >= 52 ? 'Moderate' : 'Low';

  const daysOutText =
    hoursOut >= 24 ? `${(hoursOut / 24).toFixed(1)} days out` : `${Math.round(hoursOut)}h out`;
  const mesoscaleStatus =
    hoursOut > 84
      ? 'high-res mesoscale models (NAM 84h & HRRR 48h) have not unlocked the Christmas window yet'
      : hoursOut > 48
        ? 'NAM is now in range while HRRR 3km unlocks inside 48 hours'
        : 'both NAM and HRRR 3km Gorge-resolving models are now active';

  const reasoning = `Forecast is ${daysOutText} with a ±${(avgTempSpread / 2).toFixed(1)}°F ensemble temperature spread (P10–P90); ${mesoscaleStatus}.`;

  return { score, label, reasoning };
}

export function findPreviousSnapshotForTrends(
  snapshots: SnapshotEntry[],
  currentDateIso: string
): SnapshotEntry | null {
  if (!snapshots || snapshots.length === 0) return null;
  const sorted = [...snapshots].sort(
    (a, b) => new Date(b.capturedAtIso).getTime() - new Date(a.capturedAtIso).getTime()
  );
  const nowDay = currentDateIso.slice(0, 10);
  // Prefer the most recent snapshot from an earlier date; otherwise earliest baseline snapshot
  const priorDaySnap = sorted.find((s) => s.capturedAtIso.slice(0, 10) < nowDay);
  if (priorDaySnap) return priorDaySnap;
  return sorted[sorted.length - 1] ?? null;
}
