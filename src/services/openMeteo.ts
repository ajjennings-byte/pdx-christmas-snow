import { MICRO_LOCATIONS, THE_DALLES_REFERENCE } from '../config/locations';
import { WEATHER_MODELS } from '../config/models';
import {
  EnsembleHourlyBand,
  GorgePressurePoint,
  HostNote,
  HourlyModelPoint,
  LocationForecastBundle,
  MetroWeatherDataset,
  ModelForecastSeries,
  SnapshotEntry,
} from '../types/weather';
import {
  buildHolidayDayVerdict,
  computeOverallConfidence,
  computeWetBulbF,
  estimateFreezingLevelFt,
  findPreviousSnapshotForTrends,
  percentile,
} from '../utils/snowConfidence';
import { fetchNwsPortlandDiscussion } from './nws';

const CACHE_KEY = 'pdx_christmas_snow_dataset_v6';
const CACHE_TTL_MS = 20 * 60 * 1000; // 20 minutes

const DETERMINISTIC_HOURLY_VARS = [
  'temperature_2m',
  'relative_humidity_2m',
  'wet_bulb_temperature_2m',
  'precipitation',
  'rain',
  'snowfall',
  'snow_depth',
  'freezing_level_height',
  'cloud_cover',
  'cloud_cover_low',
  'cloud_cover_mid',
  'cloud_cover_high',
  'wind_speed_10m',
  'wind_gusts_10m',
  'wind_direction_10m',
  'pressure_msl',
  'weather_code',
].join(',');

// Simpler variable set fallback for AI models (AIFS / GraphCast) if full atmospheric set returns 400
const AI_FALLBACK_HOURLY_VARS = [
  'temperature_2m',
  'relative_humidity_2m',
  'precipitation',
  'snowfall',
  'cloud_cover',
  'wind_speed_10m',
  'wind_direction_10m',
  'pressure_msl',
  'weather_code',
].join(',');

function determineTargetChristmasDates(): {
  year: number;
  eveDate: string;
  dayDate: string;
} {
  const now = new Date();
  let year = now.getFullYear();
  // If after Dec 27, look ahead to next year; otherwise target current December
  if (now.getMonth() === 11 && now.getDate() > 27) {
    year += 1;
  }
  return {
    year,
    eveDate: `${year}-12-24`,
    dayDate: `${year}-12-25`,
  };
}

function toFeet(val: number | null | undefined, unit: string | undefined): number | null {
  if (val === null || val === undefined || Number.isNaN(val)) return null;
  if (!unit || unit === 'm') return Math.round(val * 3.28084);
  return Math.round(val);
}

function toInches(val: number | null | undefined, unit: string | undefined): number | null {
  if (val === null || val === undefined || Number.isNaN(val)) return null;
  if (unit === 'cm') return Math.round((val / 2.54) * 100) / 100;
  if (unit === 'mm') return Math.round((val / 25.4) * 100) / 100;
  if (unit === 'm') return Math.round(val * 39.3701 * 100) / 100;
  if (unit === 'ft') return Math.round(val * 12 * 100) / 100;
  return Math.round(val * 100) / 100; // already 'inch'
}

async function fetchAllModelsSingleBatch(
  latsCsv: string,
  lonsCsv: string
): Promise<Array<{
  hourly: Record<string, (number | string | null)[]>;
  hourly_units?: Record<string, string>;
}> | null> {
  const slugsCsv = WEATHER_MODELS.map((m) => m.openMeteoSlug).join(',');
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${latsCsv}&longitude=${lonsCsv}` +
    `&hourly=${DETERMINISTIC_HOURLY_VARS}&models=${slugsCsv}` +
    `&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch` +
    `&timezone=America%2FLos_Angeles&forecast_days=10`;

  try {
    let res = await fetch(url);
    if (!res.ok) {
      await new Promise((r) => setTimeout(r, 900));
      res = await fetch(url);
    }
    if (!res.ok) return null;
    const json = await res.json();
    if (json?.error) return null;
    return Array.isArray(json) ? json : [json];
  } catch {
    return null;
  }
}

async function fetchEnsembleForAllLocations(latsCsv: string, lonsCsv: string) {
  const url =
    `https://ensemble-api.open-meteo.com/v1/ensemble?latitude=${latsCsv}&longitude=${lonsCsv}` +
    `&hourly=temperature_2m,precipitation,snowfall` +
    `&models=ecmwf_ifs025,gfs025,icon_seamless` +
    `&temperature_unit=fahrenheit&precipitation_unit=inch` +
    `&timezone=America%2FLos_Angeles&forecast_days=10`;

  try {
    let res = await fetch(url);
    if (!res.ok) {
      await new Promise((r) => setTimeout(r, 900));
      res = await fetch(url);
    }
    if (!res.ok) return null;
    const json = await res.json();
    if (json?.error) return null;
    return Array.isArray(json) ? json : [json];
  } catch {
    return null;
  }
}

async function fetchStaticSnapshots(): Promise<SnapshotEntry[]> {
  try {
    const res = await fetch('/data/snapshots.json', { cache: 'no-cache' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.snapshots) ? data.snapshots : Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

async function fetchHostNote(): Promise<HostNote | null> {
  try {
    const res = await fetch('/data/host-note.json', { cache: 'no-cache' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

function readHourlyArray(
  hourlyObj: Record<string, (number | string | null)[]>,
  baseKey: string,
  slug: string
): (number | null)[] | null {
  const direct = hourlyObj[baseKey];
  if (Array.isArray(direct)) return direct as (number | null)[];
  const suffixed = hourlyObj[`${baseKey}_${slug}`];
  if (Array.isArray(suffixed)) return suffixed as (number | null)[];
  return null;
}

export async function loadMetroWeatherDataset(forceRefresh = false): Promise<MetroWeatherDataset> {
  if (!forceRefresh && typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { savedAtMs: number; dataset: MetroWeatherDataset };
        if (
          Date.now() - parsed.savedAtMs < CACHE_TTL_MS &&
          parsed.dataset &&
          parsed.dataset.locations?.['downtown-pdx']?.christmasEve?.highTempF !== null
        ) {
          return { ...parsed.dataset, fromCache: true };
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  const { year, eveDate, dayDate } = determineTargetChristmasDates();

  // Coordinate batch: 7 micro-locations + 1 The Dalles pressure reference at index 7
  const allPoints = [
    ...MICRO_LOCATIONS.map((l) => ({ id: l.id, lat: l.lat, lon: l.lon, elev: l.elevationFt })),
    {
      id: THE_DALLES_REFERENCE.id,
      lat: THE_DALLES_REFERENCE.lat,
      lon: THE_DALLES_REFERENCE.lon,
      elev: 243,
    },
  ];

  const allLatsCsv = allPoints.map((p) => p.lat.toFixed(4)).join(',');
  const allLonsCsv = allPoints.map((p) => p.lon.toFixed(4)).join(',');

  const locOnlyLatsCsv = MICRO_LOCATIONS.map((l) => l.lat.toFixed(4)).join(',');
  const locOnlyLonsCsv = MICRO_LOCATIONS.map((l) => l.lon.toFixed(4)).join(',');

  const [multiModelLocs, ensembleLocs, nwsDiscussion, snapshots, hostNote] = await Promise.all([
    fetchAllModelsSingleBatch(allLatsCsv, allLonsCsv),
    fetchEnsembleForAllLocations(locOnlyLatsCsv, locOnlyLonsCsv),
    fetchNwsPortlandDiscussion(),
    fetchStaticSnapshots(),
    fetchHostNote(),
  ]);

  if (!multiModelLocs || multiModelLocs.length === 0) {
    throw new Error('Weather model servers are momentarily busy. Tap Try Again in a moment.');
  }

  const fetchedAtIso = new Date().toISOString();
  const priorSnap = findPreviousSnapshotForTrends(snapshots, fetchedAtIso);

  // Compute Troutdale (index 5) vs The Dalles (index 7) pressure gradient from ECMWF IFS 9km / GFS consensus
  const troutdaleIdx = MICRO_LOCATIONS.findIndex((l) => l.id === 'troutdale');
  const theDallesIdx = MICRO_LOCATIONS.length; // index 7

  const gorgeGradientSeries: GorgePressurePoint[] = [];
  if (multiModelLocs && multiModelLocs[troutdaleIdx] && multiModelLocs[theDallesIdx]) {
    const times = (multiModelLocs[troutdaleIdx].hourly?.time ?? []) as string[];
    const ttdPress =
      readHourlyArray(multiModelLocs[troutdaleIdx].hourly, 'pressure_msl', 'ecmwf_ifs') ??
      readHourlyArray(multiModelLocs[troutdaleIdx].hourly, 'pressure_msl', 'gfs_seamless');
    const dlsPress =
      readHourlyArray(multiModelLocs[theDallesIdx].hourly, 'pressure_msl', 'ecmwf_ifs') ??
      readHourlyArray(multiModelLocs[theDallesIdx].hourly, 'pressure_msl', 'gfs_seamless');

    for (let i = 0; i < times.length; i++) {
      const ttd = ttdPress?.[i] ?? null;
      const dls = dlsPress?.[i] ?? null;
      const delta =
        ttd !== null && dls !== null ? Math.round((dls - ttd) * 10) / 10 : null;
      gorgeGradientSeries.push({
        timeIso: times[i],
        troutdaleMb: ttd !== null ? Math.round(ttd * 10) / 10 : null,
        theDallesMb: dls !== null ? Math.round(dls * 10) / 10 : null,
        eastOutflowDeltaMb: delta,
      });
    }
  }

  const holidayGorgePts = gorgeGradientSeries.filter(
    (p) =>
      (p.timeIso.startsWith(eveDate) || p.timeIso.startsWith(dayDate)) &&
      p.eastOutflowDeltaMb !== null
  );
  const peakChristmasGorgeDeltaMb =
    holidayGorgePts.length > 0
      ? Math.max(...holidayGorgePts.map((p) => p.eastOutflowDeltaMb ?? -99))
      : null;

  const nowMs = Date.now();
  const christmasEveStartMs = new Date(`${eveDate}T06:00:00-08:00`).getTime();

  const locationsRecord: Record<string, LocationForecastBundle> = {};

  for (let locIdx = 0; locIdx < MICRO_LOCATIONS.length; locIdx++) {
    const loc = MICRO_LOCATIONS[locIdx];
    const locModels: Record<string, ModelForecastSeries> = {};

    for (const meta of WEATHER_MODELS) {
      const locPayload = multiModelLocs?.[locIdx];
      if (!locPayload?.hourly?.time) continue;

      const times = locPayload.hourly.time as string[];
      const units = locPayload.hourly_units ?? {};
      const slug = meta.openMeteoSlug;

      const tempArr = readHourlyArray(locPayload.hourly, 'temperature_2m', slug);
      const rhArr = readHourlyArray(locPayload.hourly, 'relative_humidity_2m', slug);
      const wbArr = readHourlyArray(locPayload.hourly, 'wet_bulb_temperature_2m', slug);
      const precipArr = readHourlyArray(locPayload.hourly, 'precipitation', slug);
      const rainArr = readHourlyArray(locPayload.hourly, 'rain', slug);
      const snowArr = readHourlyArray(locPayload.hourly, 'snowfall', slug);
      const depthArr = readHourlyArray(locPayload.hourly, 'snow_depth', slug);
      const fzArr = readHourlyArray(locPayload.hourly, 'freezing_level_height', slug);
      const cldTotArr = readHourlyArray(locPayload.hourly, 'cloud_cover', slug);
      const cldLowArr = readHourlyArray(locPayload.hourly, 'cloud_cover_low', slug);
      const cldMidArr = readHourlyArray(locPayload.hourly, 'cloud_cover_mid', slug);
      const cldHighArr = readHourlyArray(locPayload.hourly, 'cloud_cover_high', slug);
      const windArr = readHourlyArray(locPayload.hourly, 'wind_speed_10m', slug);
      const gustArr = readHourlyArray(locPayload.hourly, 'wind_gusts_10m', slug);
      const dirArr = readHourlyArray(locPayload.hourly, 'wind_direction_10m', slug);
      const pressArr = readHourlyArray(locPayload.hourly, 'pressure_msl', slug);
      const codeArr = readHourlyArray(locPayload.hourly, 'weather_code', slug);

      const fzUnit = units['freezing_level_height'] ?? units[`freezing_level_height_${slug}`];
      const snowUnit = units['snowfall'] ?? units[`snowfall_${slug}`];
      const depthUnit = units['snow_depth'] ?? units[`snow_depth_${slug}`];

      const hourlyPoints: HourlyModelPoint[] = [];
      let lastValidIso: string | null = null;

      for (let i = 0; i < times.length; i++) {
        const tempF = tempArr?.[i] ?? null;
        const rhPct = rhArr?.[i] ?? null;
        if (tempF !== null) {
          lastValidIso = times[i];
        }

        const rawWb = wbArr?.[i] ?? null;
        const wetBulbF =
          rawWb !== null ? Math.round(rawWb * 10) / 10 : computeWetBulbF(tempF, rhPct);

        const rawFz = toFeet(fzArr?.[i], fzUnit);
        const freezingLevelFt = rawFz ?? estimateFreezingLevelFt(tempF, loc.elevationFt);

        const precipIn = toInches(precipArr?.[i], 'inch');
        let snowIn = toInches(snowArr?.[i], snowUnit);

        // If an AI model omits snowfall or under-reports marginal wet-bulb snow, derive wet snow estimate
        if (
          (snowIn === null || snowIn === 0) &&
          precipIn !== null &&
          precipIn > 0 &&
          wetBulbF !== null &&
          wetBulbF <= 32.6
        ) {
          snowIn = Math.round(precipIn * 8.5 * 100) / 100;
        }

        hourlyPoints.push({
          timeIso: times[i],
          timestampMs: new Date(`${times[i]}:00-08:00`).getTime(),
          tempF: tempF !== null ? Math.round(tempF * 10) / 10 : null,
          wetBulbF,
          rhPct,
          precipIn,
          rainIn: toInches(rainArr?.[i], 'inch'),
          snowIn,
          snowDepthIn: toInches(depthArr?.[i], depthUnit),
          freezingLevelFt,
          cloudTotalPct: cldTotArr?.[i] ?? null,
          cloudLowPct: cldLowArr?.[i] ?? null,
          cloudMidPct: cldMidArr?.[i] ?? null,
          cloudHighPct: cldHighArr?.[i] ?? null,
          windMph: windArr?.[i] !== null && windArr?.[i] !== undefined ? Math.round(windArr[i]!) : null,
          windGustMph:
            gustArr?.[i] !== null && gustArr?.[i] !== undefined ? Math.round(gustArr[i]!) : null,
          windDirDeg: dirArr?.[i] ?? null,
          pressureMb: pressArr?.[i] ?? null,
          weatherCode: codeArr?.[i] ?? null,
        });
      }

      const validEveCount = hourlyPoints.filter(
        (h) => h.timeIso.startsWith(eveDate) && h.tempF !== null
      ).length;
      const validDayCount = hourlyPoints.filter(
        (h) => h.timeIso.startsWith(dayDate) && h.tempF !== null
      ).length;

      const hoursUntilEve = Math.max(0, (christmasEveStartMs - nowMs) / 3600000);
      const unlocksInHours = Math.max(0, Math.round(hoursUntilEve - meta.horizonHours));

      locModels[meta.id] = {
        modelId: meta.id,
        availableThroughIso: lastValidIso,
        reachesChristmasEve: validEveCount >= 12,
        reachesChristmasDay: validDayCount >= 12,
        unlocksChristmasEveInHours: validEveCount >= 12 ? 0 : unlocksInHours,
        hourly: hourlyPoints,
      };
    }

    // Parse 122-member Ensemble payload for this location
    const ensLoc = ensembleLocs?.[locIdx];
    const ensembleHourly: EnsembleHourlyBand[] = [];
    let ensembleTotalMembers = 0;
    const familyCounts = { ecmwf: 0, gfs: 0, icon: 0 };

    const eveMemberSummaries: Array<{
      family: 'ecmwf' | 'gfs' | 'icon';
      daySnowIn: number;
      dayPrecipIn: number;
      minTempF: number;
    }> = [];
    const dayMemberSummaries: Array<{
      family: 'ecmwf' | 'gfs' | 'icon';
      daySnowIn: number;
      dayPrecipIn: number;
      minTempF: number;
    }> = [];

    if (ensLoc?.hourly?.time) {
      const ensTimes = ensLoc.hourly.time as string[];
      const ensUnits = ensLoc.hourly_units ?? {};
      const keys = Object.keys(ensLoc.hourly);

      // Match every snowfall key (control + member01..member50 across ecmwf_ifs025, gfs025, icon_seamless)
      const snowKeys = keys.filter((k) => k.startsWith('snowfall_'));
      const memberMeta = snowKeys.map((sk) => {
        const suffix = sk.slice('snowfall_'.length);
        const family: 'ecmwf' | 'gfs' | 'icon' = suffix.includes('ecmwf')
          ? 'ecmwf'
          : suffix.includes('gfs') || suffix.includes('gefs') || suffix.includes('ncep')
            ? 'gfs'
            : 'icon';
        const tempKey = `temperature_2m_${suffix}`;
        const precipKey = `precipitation_${suffix}`;
        const snowUnit = ensUnits[sk] ?? 'inch';
        return {
          family,
          snowArr: (ensLoc.hourly[sk] ?? []) as (number | null)[],
          tempArr: (ensLoc.hourly[tempKey] ?? []) as (number | null)[],
          precipArr: (ensLoc.hourly[precipKey] ?? []) as (number | null)[],
          snowUnit,
        };
      });

      ensembleTotalMembers = memberMeta.length;
      for (const m of memberMeta) {
        familyCounts[m.family]++;
      }

      // Track cumulative snow per member across the 10-day window
      const cumSnowByMember = new Array<number>(memberMeta.length).fill(0);

      for (let t = 0; t < ensTimes.length; t++) {
        const stepCumTotals: number[] = [];
        const stepTemps: number[] = [];
        let snowingCount = 0;
        let ecmwfCumSum = 0;
        let gfsCumSum = 0;
        let iconCumSum = 0;

        for (let mIdx = 0; mIdx < memberMeta.length; mIdx++) {
          const m = memberMeta[mIdx];
          const hrSnow = toInches(m.snowArr[t], m.snowUnit) ?? 0;
          const hrTemp = m.tempArr[t];
          const hrPrecip = m.precipArr[t] ?? 0;

          // Also count near-freezing precip as marginal wet snow if member temp <= 32.8°F
          const effectiveSnow =
            hrSnow > 0
              ? hrSnow
              : hrPrecip >= 0.01 && hrTemp !== null && hrTemp <= 32.8
                ? hrPrecip * 7
                : 0;

          if (effectiveSnow >= 0.01) snowingCount++;
          cumSnowByMember[mIdx] += effectiveSnow;
          stepCumTotals.push(cumSnowByMember[mIdx]);

          if (m.family === 'ecmwf') ecmwfCumSum += cumSnowByMember[mIdx];
          else if (m.family === 'gfs') gfsCumSum += cumSnowByMember[mIdx];
          else iconCumSum += cumSnowByMember[mIdx];

          if (hrTemp !== null && !Number.isNaN(hrTemp)) {
            stepTemps.push(hrTemp);
          }
        }

        stepCumTotals.sort((a, b) => a - b);
        stepTemps.sort((a, b) => a - b);

        ensembleHourly.push({
          timeIso: ensTimes[t],
          timestampMs: new Date(`${ensTimes[t]}:00-08:00`).getTime(),
          snowMemberCount: snowingCount,
          totalMembers: ensembleTotalMembers,
          hourlySnowProbPct:
            ensembleTotalMembers > 0 ? Math.round((snowingCount / ensembleTotalMembers) * 100) : 0,
          cumSnowP10In: Math.round(percentile(stepCumTotals, 10) * 100) / 100,
          cumSnowP25In: Math.round(percentile(stepCumTotals, 25) * 100) / 100,
          cumSnowP50In: Math.round(percentile(stepCumTotals, 50) * 100) / 100,
          cumSnowP75In: Math.round(percentile(stepCumTotals, 75) * 100) / 100,
          cumSnowP90In: Math.round(percentile(stepCumTotals, 90) * 100) / 100,
          cumSnowMaxIn:
            stepCumTotals.length > 0
              ? Math.round(stepCumTotals[stepCumTotals.length - 1] * 100) / 100
              : 0,
          tempP10F: Math.round(percentile(stepTemps, 10) * 10) / 10,
          tempP50F: Math.round(percentile(stepTemps, 50) * 10) / 10,
          tempP90F: Math.round(percentile(stepTemps, 90) * 10) / 10,
          byFamily: {
            ecmwfMeanCumSnowIn:
              familyCounts.ecmwf > 0
                ? Math.round((ecmwfCumSum / familyCounts.ecmwf) * 100) / 100
                : 0,
            gfsMeanCumSnowIn:
              familyCounts.gfs > 0 ? Math.round((gfsCumSum / familyCounts.gfs) * 100) / 100 : 0,
            iconMeanCumSnowIn:
              familyCounts.icon > 0
                ? Math.round((iconCumSum / familyCounts.icon) * 100) / 100
                : 0,
          },
        });
      }

      // Summarize Christmas Eve & Christmas Day per member
      const eveIndices: number[] = [];
      const dayIndices: number[] = [];
      ensTimes.forEach((iso, idx) => {
        if (iso.startsWith(eveDate)) eveIndices.push(idx);
        if (iso.startsWith(dayDate)) dayIndices.push(idx);
      });

      for (const m of memberMeta) {
        if (eveIndices.length > 0) {
          let sn = 0;
          let pr = 0;
          let minT = 999;
          for (const idx of eveIndices) {
            sn += toInches(m.snowArr[idx], m.snowUnit) ?? 0;
            pr += m.precipArr[idx] ?? 0;
            const tf = m.tempArr[idx];
            if (tf !== null && tf < minT) minT = tf;
          }
          eveMemberSummaries.push({
            family: m.family,
            daySnowIn: Math.round(sn * 100) / 100,
            dayPrecipIn: Math.round(pr * 100) / 100,
            minTempF: minT < 500 ? minT : 40,
          });
        }

        if (dayIndices.length > 0) {
          let sn = 0;
          let pr = 0;
          let minT = 999;
          for (const idx of dayIndices) {
            sn += toInches(m.snowArr[idx], m.snowUnit) ?? 0;
            pr += m.precipArr[idx] ?? 0;
            const tf = m.tempArr[idx];
            if (tf !== null && tf < minT) minT = tf;
          }
          dayMemberSummaries.push({
            family: m.family,
            daySnowIn: Math.round(sn * 100) / 100,
            dayPrecipIn: Math.round(pr * 100) / 100,
            minTempF: minT < 500 ? minT : 40,
          });
        }
      }
    }

    const prevLocSnap = priorSnap?.locations?.[loc.id] ?? null;

    const christmasEve = buildHolidayDayVerdict({
      dateKey: eveDate,
      label: 'Christmas Eve',
      subLabel: 'Thu, Dec 24',
      location: loc,
      models: locModels,
      ensembleHourly,
      rawMemberDaySummaries: eveMemberSummaries,
      gorgeGradientSeries,
      previousSnapshotProbPct: prevLocSnap ? prevLocSnap.eveFlakeProbPct : null,
    });

    const christmasDay = buildHolidayDayVerdict({
      dateKey: dayDate,
      label: 'Christmas Day',
      subLabel: 'Fri, Dec 25',
      location: loc,
      models: locModels,
      ensembleHourly,
      rawMemberDaySummaries: dayMemberSummaries,
      gorgeGradientSeries,
      previousSnapshotProbPct: prevLocSnap ? prevLocSnap.dayFlakeProbPct : null,
    });

    // Combined P(Eve OR Day) with partial day-to-day correlation
    const pEve = christmasEve.flakeProbPct / 100;
    const pDay = christmasDay.flakeProbPct / 100;
    const independentUnion = 1 - (1 - pEve) * (1 - pDay);
    const maxSingle = Math.max(pEve, pDay);
    const combinedHolidayFlakeProbPct = Math.min(
      99,
      Math.round((maxSingle * 0.4 + independentUnion * 0.6) * 100)
    );

    const conf = computeOverallConfidence({
      eve: christmasEve,
      day: christmasDay,
      ensembleHourly,
      christmasEveDate: eveDate,
    });

    locationsRecord[loc.id] = {
      locationId: loc.id,
      models: locModels,
      ensembleHourly,
      ensembleTotalMembers,
      ensembleFamilyCounts: familyCounts,
      christmasEve,
      christmasDay,
      combinedHolidayFlakeProbPct,
      confidenceScore: conf.score,
      confidenceLabel: conf.label,
      confidenceReasoning: conf.reasoning,
    };
  }

  const dataset: MetroWeatherDataset = {
    fetchedAtIso,
    fromCache: false,
    targetYear: year,
    christmasEveDate: eveDate,
    christmasDayDate: dayDate,
    locations: locationsRecord,
    gorgeGradientSeries,
    peakChristmasGorgeDeltaMb,
    nwsDiscussion,
    snapshots,
    hostNote,
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        CACHE_KEY,
        JSON.stringify({ savedAtMs: Date.now(), dataset })
      );
    } catch {
      // ignore storage quota
    }
  }

  return dataset;
}
