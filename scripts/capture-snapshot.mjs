#!/usr/bin/env node
/**
 * Captures a daily multi-model & 122-member ensemble Christmas snow probability snapshot
 * for all 7 Portland / SW Washington micro-locations & benchmarks, appending to public/data/snapshots.json.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SNAPSHOT_PATH = path.resolve(__dirname, '../public/data/snapshots.json');

const LOCATIONS = [
  { id: 'downtown-pdx', lat: 45.5152, lon: -122.6784, elev: 50 },
  { id: 'st-johns', lat: 45.5902, lon: -122.7534, elev: 110 },
  { id: 'camas', lat: 45.5875, lon: -122.4005, elev: 85 },
  { id: 'downtown-vancouver', lat: 45.628, lon: -122.6739, elev: 85 },
  { id: 'felida', lat: 45.7093, lon: -122.7059, elev: 235 },
  { id: 'forest-grove', lat: 45.5198, lon: -123.1107, elev: 175 },
  { id: 'damascus', lat: 45.4148, lon: -122.459, elev: 710 },
  { id: 'troutdale', lat: 45.5494, lon: -122.3895, elev: 39 },
  { id: 'council-crest', lat: 45.4989, lon: -122.7088, elev: 1073 },
];

const DET_MODELS = [
  { slug: 'ncep_nbm_conus', weight: 1.45 },
  { slug: 'ecmwf_ifs', weight: 1.5 },
  { slug: 'ecmwf_aifs025_single', weight: 1.15 },
  { slug: 'gfs_seamless', weight: 1.2 },
  { slug: 'ukmo_seamless', weight: 1.2 },
  { slug: 'icon_seamless', weight: 1.25 },
  { slug: 'gem_seamless', weight: 1.2 },
  { slug: 'jma_seamless', weight: 1.05 },
];

function getTargetDates() {
  const now = new Date();
  let year = now.getFullYear();
  if (now.getMonth() === 11 && now.getDate() > 27) year += 1;
  return { eveDate: `${year}-12-24`, dayDate: `${year}-12-25` };
}

function toInches(val, unit) {
  if (val === null || val === undefined || Number.isNaN(val)) return 0;
  if (unit === 'cm') return val / 2.54;
  if (unit === 'mm') return val / 25.4;
  return val;
}

async function main() {
  const { eveDate, dayDate } = getTargetDates();
  const lats = LOCATIONS.map((l) => l.lat.toFixed(4)).join(',');
  const lons = LOCATIONS.map((l) => l.lon.toFixed(4)).join(',');

  console.log(`Fetching 122-member ensembles & deterministic models for ${eveDate} / ${dayDate}...`);

  const ensUrl =
    `https://ensemble-api.open-meteo.com/v1/ensemble?latitude=${lats}&longitude=${lons}` +
    `&hourly=temperature_2m,precipitation,snowfall&models=ecmwf_ifs025,gfs025,icon_seamless` +
    `&temperature_unit=fahrenheit&precipitation_unit=inch&timezone=America%2FLos_Angeles&forecast_days=10`;

  const [ensRes, ...detResponses] = await Promise.all([
    fetch(ensUrl).then((r) => (r.ok ? r.json() : null)),
    ...DET_MODELS.map((m) =>
      fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}` +
          `&hourly=temperature_2m,precipitation,snowfall&models=${m.slug}` +
          `&temperature_unit=fahrenheit&precipitation_unit=inch&timezone=America%2FLos_Angeles&forecast_days=10`
      )
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null)
    ),
  ]);

  const ensArr = Array.isArray(ensRes) ? ensRes : ensRes ? [ensRes] : [];
  const locationsSummary = {};

  for (let i = 0; i < LOCATIONS.length; i++) {
    const loc = LOCATIONS[i];
    const calcForDate = (dateKey) => {
      // Ensemble probability
      let ensFlake = 0;
      let ensDusting = 0;
      let ensTotal = 0;
      const ensLoc = ensArr[i];
      if (ensLoc?.hourly?.time) {
        const times = ensLoc.hourly.time;
        const indices = [];
        times.forEach((t, idx) => {
          if (t.startsWith(dateKey)) indices.push(idx);
        });
        const snowKeys = Object.keys(ensLoc.hourly).filter((k) => k.startsWith('snowfall_'));
        ensTotal = snowKeys.length;
        for (const sk of snowKeys) {
          const suffix = sk.slice('snowfall_'.length);
          const sArr = ensLoc.hourly[sk] || [];
          const pArr = ensLoc.hourly[`precipitation_${suffix}`] || [];
          const tArr = ensLoc.hourly[`temperature_2m_${suffix}`] || [];
          const sUnit = ensLoc.hourly_units?.[sk] || 'inch';
          let sn = 0;
          let pr = 0;
          let minT = 999;
          for (const idx of indices) {
            sn += toInches(sArr[idx], sUnit);
            pr += pArr[idx] || 0;
            if (tArr[idx] !== null && tArr[idx] !== undefined && tArr[idx] < minT) minT = tArr[idx];
          }
          if (sn >= 0.04 || (pr >= 0.03 && minT <= 33.8)) ensFlake++;
          if (sn >= 0.2) ensDusting++;
        }
      }

      // Deterministic probability
      let detWTotal = 0;
      let detWFlake = 0;
      let detWDust = 0;
      DET_MODELS.forEach((m, mIdx) => {
        const batch = detResponses[mIdx];
        const locObj = Array.isArray(batch) ? batch[i] : batch;
        if (!locObj?.hourly?.time) return;
        const times = locObj.hourly.time;
        const sArr = locObj.hourly.snowfall || locObj.hourly[`snowfall_${m.slug}`] || [];
        const pArr = locObj.hourly.precipitation || locObj.hourly[`precipitation_${m.slug}`] || [];
        const tArr = locObj.hourly.temperature_2m || locObj.hourly[`temperature_2m_${m.slug}`] || [];
        const sUnit =
          locObj.hourly_units?.snowfall || locObj.hourly_units?.[`snowfall_${m.slug}`] || 'inch';
        let sn = 0;
        let pr = 0;
        let minT = 999;
        let validCount = 0;
        times.forEach((tm, idx) => {
          if (tm.startsWith(dateKey) && tArr[idx] !== null && tArr[idx] !== undefined) {
            validCount++;
            sn += toInches(sArr[idx], sUnit);
            pr += pArr[idx] || 0;
            if (tArr[idx] < minT) minT = tArr[idx];
          }
        });
        if (validCount < 12) return;
        detWTotal += m.weight;
        if (sn >= 0.05) detWFlake += m.weight;
        else if (pr >= 0.02 && minT <= 34.2) detWFlake += m.weight * 0.55;
        else if (pr >= 0.05 && minT <= 35.5) detWFlake += m.weight * 0.16;

        if (sn >= 0.2) detWDust += m.weight;
        else if (sn >= 0.08) detWDust += m.weight * 0.4;
      });

      const detFlakePct = detWTotal > 0 ? (detWFlake / detWTotal) * 100 : 5;
      const detDustPct = detWTotal > 0 ? (detWDust / detWTotal) * 100 : 0;
      const ensFlakePct = ensTotal > 0 ? (ensFlake / ensTotal) * 100 : detFlakePct;
      const ensDustPct = ensTotal > 0 ? (ensDusting / ensTotal) * 100 : detDustPct;

      const flakeProbPct = Math.min(
        98,
        Math.max(1, Math.round(ensTotal > 0 ? ensFlakePct * 0.65 + detFlakePct * 0.35 : detFlakePct))
      );
      const dustingProbPct = Math.min(
        flakeProbPct,
        Math.max(0, Math.round(ensTotal > 0 ? ensDustPct * 0.68 + detDustPct * 0.32 : detDustPct))
      );
      return { flakeProbPct, dustingProbPct };
    };

    const eve = calcForDate(eveDate);
    const day = calcForDate(dayDate);
    const pEve = eve.flakeProbPct / 100;
    const pDay = day.flakeProbPct / 100;
    const union = 1 - (1 - pEve) * (1 - pDay);
    const combinedFlakeProbPct = Math.min(
      99,
      Math.round((Math.max(pEve, pDay) * 0.4 + union * 0.6) * 100)
    );

    locationsSummary[loc.id] = {
      eveFlakeProbPct: eve.flakeProbPct,
      dayFlakeProbPct: day.flakeProbPct,
      combinedFlakeProbPct,
      eveDustingProbPct: eve.dustingProbPct,
      dayDustingProbPct: day.dustingProbPct,
    };
  }

  let existing = [];
  try {
    const raw = await fs.readFile(SNAPSHOT_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    existing = Array.isArray(parsed.snapshots) ? parsed.snapshots : [];
  } catch {
    existing = [];
  }

  const now = new Date();
  const capturedAtIso = now.toISOString();
  const dateLabel = now.toLocaleDateString('en-US', {
    timeZone: 'America/Los_Angeles',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  // Replace if already captured within the last 2 hours, otherwise append (keep last 20 snapshots)
  const twoHoursAgo = now.getTime() - 2 * 3600 * 1000;
  const filtered = existing.filter((s) => new Date(s.capturedAtIso).getTime() < twoHoursAgo);
  filtered.push({
    capturedAtIso,
    dateLabel,
    locations: locationsSummary,
  });

  const finalPayload = {
    updatedAtIso: capturedAtIso,
    snapshots: filtered.slice(-20),
  };

  await fs.mkdir(path.dirname(SNAPSHOT_PATH), { recursive: true });
  await fs.writeFile(SNAPSHOT_PATH, JSON.stringify(finalPayload, null, 2) + '\n', 'utf8');
  console.log(`Saved snapshot (${dateLabel}) to ${SNAPSHOT_PATH}`);
}

main().catch((err) => {
  console.error('Failed to capture snapshot:', err);
  process.exit(1);
});
