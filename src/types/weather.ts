export type LocationRole = 'core' | 'benchmark';

export interface MicroLocation {
  id: string;
  name: string;
  shortName: string;
  state: 'OR' | 'WA';
  role: LocationRole;
  benchmarkTag?: string;
  lat: number;
  lon: number;
  elevationFt: number;
  hillCallout?: string;
  tagline: string;
  microclimateNotes: string;
  snowAdvantageScore: number; // Relative 1-10 regional snow favorability
}

export type ModelCategory = 'blend' | 'global-physics' | 'ai-ml' | 'mesoscale';

export interface WeatherModelMeta {
  id: string;
  openMeteoSlug: string;
  name: string;
  shortName: string;
  agency: string;
  country: string;
  category: ModelCategory;
  resolutionKm: string;
  horizonHours: number;
  updateScheduleUtc: string;
  updateSchedulePst: string;
  accentColor: string;
  badgeText: string;
  strengths: string;
  pnwQuirks: string;
  weight: number; // Relative skill weight for multi-model consensus
}

export interface HourlyModelPoint {
  timeIso: string; // Local America/Los_Angeles ISO string YYYY-MM-DDTHH:mm
  timestampMs: number;
  tempF: number | null;
  wetBulbF: number | null;
  rhPct: number | null;
  precipIn: number | null;
  rainIn: number | null;
  snowIn: number | null;
  snowDepthIn: number | null;
  freezingLevelFt: number | null;
  cloudTotalPct: number | null;
  cloudLowPct: number | null;
  cloudMidPct: number | null;
  cloudHighPct: number | null;
  windMph: number | null;
  windGustMph: number | null;
  windDirDeg: number | null;
  pressureMb: number | null;
  weatherCode: number | null;
}

export interface ModelForecastSeries {
  modelId: string;
  availableThroughIso: string | null;
  reachesChristmasEve: boolean;
  reachesChristmasDay: boolean;
  unlocksChristmasEveInHours: number;
  hourly: HourlyModelPoint[];
}

export interface EnsembleHourlyBand {
  timeIso: string;
  timestampMs: number;
  snowMemberCount: number;
  totalMembers: number;
  hourlySnowProbPct: number;
  cumSnowP10In: number;
  cumSnowP25In: number;
  cumSnowP50In: number;
  cumSnowP75In: number;
  cumSnowP90In: number;
  cumSnowMaxIn: number;
  tempP10F: number;
  tempP50F: number;
  tempP90F: number;
  byFamily: {
    ecmwfMeanCumSnowIn: number;
    gfsMeanCumSnowIn: number;
    iconMeanCumSnowIn: number;
  };
}

export interface HolidayDayVerdict {
  dateKey: string; // e.g. '2026-12-24' or '2026-12-25'
  label: string; // 'Christmas Eve' | 'Christmas Day'
  subLabel: string; // 'Thu, Dec 24' | 'Fri, Dec 25'
  flakeProbPct: number; // Chance of seeing snow/mix in the air
  dustingProbPct: number; // >= 0.2 in
  whiteChristmasProbPct: number; // >= 1.0 in
  trendDeltaPct: number | null; // vs previous snapshot
  headline: string;
  verdictTier: 'unlikely' | 'slight-watch' | 'marginal-mix' | 'likely-snow';
  summary: string;
  highTempF: number | null;
  lowTempF: number | null;
  minWetBulbF: number | null;
  minFreezingLevelFt: number | null;
  totalPrecipMeanIn: number;
  snowRangeIn: {
    p10: number;
    median: number;
    p90: number;
    maxOutlier: number;
  };
  modelsShowingFlakes: string[];
  modelsTotalActive: number;
  ensembleMembersWithFlakes: number;
  ensembleMembersTotal: number;
  gorgeGradientMb: number | null; // KTTD - KDLS (negative means east wind outflow from KDLS -> KTTD!)
  ingredients: {
    moisture: { status: 'good' | 'marginal' | 'lacking'; detail: string };
    coldAir: { status: 'good' | 'marginal' | 'lacking'; detail: string };
    gorgeOutflow: { status: 'good' | 'marginal' | 'lacking'; detail: string };
  };
}

export interface LocationForecastBundle {
  locationId: string;
  models: Record<string, ModelForecastSeries>;
  ensembleHourly: EnsembleHourlyBand[];
  ensembleTotalMembers: number;
  ensembleFamilyCounts: {
    ecmwf: number;
    gfs: number;
    icon: number;
  };
  christmasEve: HolidayDayVerdict;
  christmasDay: HolidayDayVerdict;
  combinedHolidayFlakeProbPct: number;
  confidenceScore: number; // 0-100
  confidenceLabel: 'Low' | 'Moderate' | 'High';
  confidenceReasoning: string;
}

export interface GorgePressurePoint {
  timeIso: string;
  troutdaleMb: number | null;
  theDallesMb: number | null;
  // Positive eastOutflowDeltaMb = The Dalles pressure minus Troutdale pressure (KDLS - KTTD).
  // In PDX meteorology, KDLS > KTTD by +3 to +8 mb drives strong cold east Gorge winds!
  eastOutflowDeltaMb: number | null;
}

export interface NwsDiscussionInfo {
  issuedAtIso: string | null;
  office: string;
  synopsisExcerpt: string;
  holidayMentionExcerpt: string | null;
  sourceUrl: string;
}

export interface SnapshotEntry {
  capturedAtIso: string;
  dateLabel: string;
  locations: Record<
    string,
    {
      eveFlakeProbPct: number;
      dayFlakeProbPct: number;
      combinedFlakeProbPct: number;
      eveDustingProbPct: number;
      dayDustingProbPct: number;
    }
  >;
}

export interface HostNote {
  updatedAt: string;
  title: string;
  message: string;
}

export interface MetroWeatherDataset {
  fetchedAtIso: string;
  fromCache: boolean;
  targetYear: number;
  christmasEveDate: string;
  christmasDayDate: string;
  locations: Record<string, LocationForecastBundle>;
  gorgeGradientSeries: GorgePressurePoint[];
  peakChristmasGorgeDeltaMb: number | null;
  nwsDiscussion: NwsDiscussionInfo | null;
  snapshots: SnapshotEntry[];
  hostNote: HostNote | null;
}
