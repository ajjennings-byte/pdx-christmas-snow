import { MicroLocation } from '../types/weather';

export const MICRO_LOCATIONS: MicroLocation[] = [
  {
    id: 'downtown-pdx',
    name: 'Downtown Portland',
    shortName: 'Downtown PDX',
    state: 'OR',
    role: 'core',
    lat: 45.5152,
    lon: -122.6784,
    elevationFt: 50,
    tagline: 'Willamette Valley Floor & Urban Core',
    microclimateNotes:
      'At 50 ft elevation with urban heat-island warming and milder south-valley air, Downtown PDX usually needs strong Gorge outflow or sub-800 ft freezing levels for snow to stick.',
    snowAdvantageScore: 4,
  },
  {
    id: 'st-johns',
    name: 'St. Johns (North Portland)',
    shortName: 'St. Johns',
    state: 'OR',
    role: 'core',
    lat: 45.5902,
    lon: -122.7534,
    elevationFt: 110,
    tagline: 'Willamette–Columbia Confluence Peninsula',
    microclimateNotes:
      'Sitting further north near the Columbia River corridor at ~110 ft, St. Johns taps shallow sub-freezing Columbia Gorge outflow earlier than southern and central Portland.',
    snowAdvantageScore: 6,
  },
  {
    id: 'camas',
    name: 'Camas, WA (Oak Park)',
    shortName: 'Camas, WA',
    state: 'WA',
    role: 'core',
    lat: 45.5875,
    lon: -122.4005,
    elevationFt: 85,
    hillCallout: 'Prune Hill & West Camas rise to 550–650 ft (+1.5°F colder in marginal events)',
    tagline: 'Western Columbia River Gorge Gateway',
    microclimateNotes:
      'Positioned directly at the mouth of the Gorge, Camas gets blasted by dry continental east winds that evaporatively cool the air (lowering wet-bulb temps) hours before the rest of the metro.',
    snowAdvantageScore: 8,
  },
  {
    id: 'downtown-vancouver',
    name: 'Downtown Vancouver, WA',
    shortName: 'Vancouver, WA',
    state: 'WA',
    role: 'core',
    lat: 45.628,
    lon: -122.6739,
    elevationFt: 85,
    tagline: 'North Bank Columbia River Corridor',
    microclimateNotes:
      'Right across the I-5 bridge on the north bank of the Columbia, Downtown Vancouver stays locked directly inside the cold Gorge east-wind plume longer than neighborhoods south of Downtown PDX.',
    snowAdvantageScore: 6,
  },
  {
    id: 'felida',
    name: 'Felida, WA',
    shortName: 'Felida, WA',
    state: 'WA',
    role: 'core',
    lat: 45.7093,
    lon: -122.7059,
    elevationFt: 235,
    tagline: 'NW Clark County Terrace above Vancouver Lake',
    microclimateNotes:
      'Felida combines northern Clark County latitude with a ~235 ft terrace elevation—often the 1°F margin that flips 34°F cold rain downtown into wet sticking snow on lawns and rooftops.',
    snowAdvantageScore: 7,
  },
  {
    id: 'forest-grove',
    name: 'Forest Grove, OR',
    shortName: 'Forest Grove',
    state: 'OR',
    role: 'core',
    lat: 45.5198,
    lon: -123.1107,
    elevationFt: 175,
    tagline: 'Western Tualatin Valley & Coast Range Foothills',
    microclimateNotes:
      'Tucked against the eastern base of the Coast Range at ~175 ft, Forest Grove misses direct Gorge east winds behind the West Hills, but traps stubborn valley-floor cold pools and gets heavier upslope Coast Range moisture.',
    snowAdvantageScore: 6,
  },
  {
    id: 'damascus',
    name: 'Damascus, OR',
    shortName: 'Damascus',
    state: 'OR',
    role: 'core',
    lat: 45.4148,
    lon: -122.459,
    elevationFt: 710,
    hillCallout: 'Boring Lava Domes & Damascus ridges climb from 600 to 1,050+ ft',
    tagline: 'SE Metro Uplands & Boring Lava Domes',
    microclimateNotes:
      'Perched ~710 ft up on the volcanic uplands between Happy Valley and Boring, Damascus runs ~2.2°F colder than Downtown Portland and catches cold Gorge east-wind spillover—often sticking snow hours before the valley floor.',
    snowAdvantageScore: 9,
  },
  {
    id: 'troutdale',
    name: 'Troutdale / Gorge Mouth',
    shortName: 'Troutdale (Gorge)',
    state: 'OR',
    role: 'benchmark',
    benchmarkTag: 'East-Wind Benchmark',
    lat: 45.5494,
    lon: -122.3895,
    elevationFt: 39,
    tagline: 'KTTD Gorge Outflow & Pressure Gauge',
    microclimateNotes:
      'Diagnostic benchmark at KTTD airport. Forecasters compare Troutdale pressure against The Dalles (KDLS): when KDLS exceeds KTTD by +4 mb or more, cold air funnels straight into Camas, Vancouver, and PDX.',
    snowAdvantageScore: 8,
  },
  {
    id: 'council-crest',
    name: 'Council Crest (West Hills)',
    shortName: 'Council Crest (1,073 ft)',
    state: 'OR',
    role: 'benchmark',
    benchmarkTag: 'Snow-Level Benchmark',
    lat: 45.4989,
    lon: -122.7088,
    elevationFt: 1073,
    tagline: '1,073 ft Tualatin Mountains Canary',
    microclimateNotes:
      'Diagnostic elevation benchmark ~1,000 ft above Downtown Portland (~3.3°F colder). When snow levels drop to 900–1,200 ft, Council Crest turns white even while Downtown stays 35°F rain.',
    snowAdvantageScore: 10,
  },
];

// Reference coordinate for The Dalles Municipal Airport (KDLS) used to compute the Gorge pressure gradient (KDLS - KTTD)
export const THE_DALLES_REFERENCE = {
  id: 'the-dalles-kdls',
  name: 'The Dalles (KDLS)',
  lat: 45.6189,
  lon: -121.1663,
};

export const CORE_LOCATIONS = MICRO_LOCATIONS.filter((loc) => loc.role === 'core');
export const BENCHMARK_LOCATIONS = MICRO_LOCATIONS.filter((loc) => loc.role === 'benchmark');

export function getLocationById(id: string): MicroLocation {
  return MICRO_LOCATIONS.find((l) => l.id === id) ?? MICRO_LOCATIONS[2]; // Default to Camas or PDX if invalid
}
