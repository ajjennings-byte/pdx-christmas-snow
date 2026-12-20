import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { CloudRain, Pause, Play, Snowflake, Thermometer, Wind } from 'lucide-react';
import { MICRO_LOCATIONS } from '../config/locations';
import { WEATHER_MODELS } from '../config/models';
import { MetroWeatherDataset } from '../types/weather';

interface MetroMapProps {
  dataset: MetroWeatherDataset;
  selectedLocationId: string;
  onSelectLocation: (id: string) => void;
  useWetBulb: boolean;
}

const MAP_MODELS = WEATHER_MODELS.filter((m) =>
  ['nbm', 'ecmwf', 'gfs', 'icon', 'gem', 'ukmo'].includes(m.id)
);

type WindyOverlayType = 'snowAccu' | 'temp' | 'wind' | 'rain';
type WindyProductType = 'ecmwf' | 'gfs' | 'icon' | 'namConus';

export const MetroMap: React.FC<MetroMapProps> = ({
  dataset,
  selectedLocationId,
  onSelectLocation,
  useWetBulb,
}) => {
  const [mapMode, setMapMode] = useState<'microclimate' | 'windy'>('microclimate');
  const [activeModelId, setActiveModelId] = useState<string>('nbm');
  const [windyOverlay, setWindyOverlay] = useState<WindyOverlayType>('snowAccu');
  const [windyProduct, setWindyProduct] = useState<WindyProductType>('ecmwf');
  const [isPlaying, setIsPlaying] = useState(false);

  const timelineIsos = useMemo(() => {
    const sampleLoc = dataset.locations[selectedLocationId] ?? Object.values(dataset.locations)[0];
    const series =
      sampleLoc?.models[activeModelId] ??
      sampleLoc?.models['nbm'] ??
      sampleLoc?.models['ecmwf'];
    if (!series) return [];
    return series.hourly
      .filter((_, idx) => idx % 3 === 0 && series.hourly[idx].tempF !== null)
      .map((h) => h.timeIso);
  }, [dataset, selectedLocationId, activeModelId]);

  const defaultEveIdx = useMemo(() => {
    const idx = timelineIsos.findIndex((t) => t.startsWith(`${dataset.christmasEveDate}T09`));
    if (idx >= 0) return idx;
    const anyEve = timelineIsos.findIndex((t) => t.startsWith(dataset.christmasEveDate));
    return anyEve >= 0 ? anyEve : 0;
  }, [timelineIsos, dataset.christmasEveDate]);

  const [timeIdx, setTimeIdx] = useState<number>(0);

  useEffect(() => {
    setTimeIdx(defaultEveIdx);
  }, [defaultEveIdx]);

  useEffect(() => {
    if (!isPlaying || timelineIsos.length === 0) return;
    const timer = window.setInterval(() => {
      setTimeIdx((prev) => (prev + 1) % timelineIsos.length);
    }, 850);
    return () => window.clearInterval(timer);
  }, [isPlaying, timelineIsos.length]);

  const currentIso = timelineIsos[timeIdx] ?? timelineIsos[0] ?? '';

  const currentGorgePoint = useMemo(() => {
    if (!currentIso) return null;
    return (
      dataset.gorgeGradientSeries.find((g) => g.timeIso === currentIso) ??
      dataset.gorgeGradientSeries.find((g) => g.timeIso.slice(0, 13) === currentIso.slice(0, 13)) ??
      null
    );
  }, [dataset.gorgeGradientSeries, currentIso]);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const gorgeLayerRef = useRef<L.LayerGroup | null>(null);

  // Initialize Esri Dark Gray + Shaded Topographic Relief Map (Apple Maps / Mercury Weather feel)
  useEffect(() => {
    if (mapMode !== 'microclimate') return;
    if (!mapContainerRef.current) return;
    if (leafletMapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [45.595, -122.58],
      zoom: 10,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    // Base dark canvas
    L.tileLayer(
      'https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Tiles &copy; Esri',
        maxZoom: 16,
      }
    ).addTo(map);

    // Subtle topographic mountain & Gorge canyon shaded relief
    L.tileLayer(
      'https://services.arcgisonline.com/ArcGIS/rest/services/Elevation/World_Hillshade_Dark/MapServer/tile/{z}/{y}/{x}',
      {
        opacity: 0.28,
        maxZoom: 16,
      }
    ).addTo(map);

    // Clean place names & highway reference
    L.tileLayer(
      'https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
      {
        opacity: 0.72,
        maxZoom: 16,
      }
    ).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    gorgeLayerRef.current = L.layerGroup().addTo(map);
    leafletMapRef.current = map;

    return () => {
      map.remove();
      leafletMapRef.current = null;
      markersLayerRef.current = null;
      gorgeLayerRef.current = null;
    };
  }, [mapMode]);

  useEffect(() => {
    if (mapMode !== 'microclimate') return;
    const map = leafletMapRef.current;
    const markersGroup = markersLayerRef.current;
    const gorgeGroup = gorgeLayerRef.current;
    if (!map || !markersGroup || !gorgeGroup) return;

    markersGroup.clearLayers();
    gorgeGroup.clearLayers();

    const eastDelta = currentGorgePoint?.eastOutflowDeltaMb ?? 0;
    const isEastOutflow = eastDelta >= 1.2;

    const gorgeCorridor: L.LatLngExpression[] = [
      [45.565, -122.18],
      [45.5494, -122.3895],
      [45.5875, -122.4005],
      [45.618, -122.56],
      [45.628, -122.6739],
      [45.5902, -122.7534],
    ];

    L.polyline(gorgeCorridor, {
      color: eastDelta >= 3.5 ? '#38bdf8' : isEastOutflow ? '#7dd3fc' : 'rgba(255,255,255,0.16)',
      weight: isEastOutflow ? 3 : 1.5,
      opacity: isEastOutflow ? 0.8 : 0.3,
      className: isEastOutflow ? 'gorge-flow-line' : '',
    }).addTo(gorgeGroup);

    const pinOffsets: Record<string, string> = {
      'downtown-pdx': 'translate(-8%, -105%)',
      'council-crest': 'translate(-95%, 10px)',
      'st-johns': 'translate(-88%, -102%)',
      'downtown-vancouver': 'translate(-45%, -108%)',
      felida: 'translate(-50%, -108%)',
      camas: 'translate(-42%, -110%)',
      troutdale: 'translate(-20%, 10px)',
    };

    for (const loc of MICRO_LOCATIONS) {
      const bundle = dataset.locations[loc.id];
      if (!bundle) continue;
      const modelSeries =
        bundle.models[activeModelId] ?? bundle.models['nbm'] ?? bundle.models['ecmwf'];
      const hrPt =
        modelSeries?.hourly.find((h) => h.timeIso === currentIso) ?? modelSeries?.hourly[0];

      const displayTemp = useWetBulb
        ? (hrPt?.wetBulbF ?? hrPt?.tempF ?? null)
        : (hrPt?.tempF ?? null);
      const hrSnow = hrPt?.snowIn ?? 0;

      const isSelected = loc.id === selectedLocationId;
      const isBench = loc.role === 'benchmark';
      const pinTransform = pinOffsets[loc.id] ?? 'translate(-50%, -105%)';

      const pillBg = isSelected ? '#ffffff' : 'rgba(23, 25, 30, 0.94)';
      const pillText = isSelected ? '#09090b' : '#f4f4f5';
      const subText = isSelected ? '#0284c7' : hrSnow >= 0.02 ? '#38bdf8' : '#a1a1aa';

      const cleanName = loc.shortName
        .replace(' (1,073 ft)', '')
        .replace(' (Gorge)', '')
        .replace(', WA', '');

      const rightStat =
        hrSnow >= 0.02
          ? `${hrSnow.toFixed(1)}"`
          : `${bundle.combinedHolidayFlakeProbPct}%`;

      // Clean native capsule marker (Apple Maps / Foreca / Windy style)
      const html = `
        <div style="
          transform: ${pinTransform};
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: ${pillBg};
          color: ${pillText};
          padding: 5px 10px;
          border-radius: 9999px;
          box-shadow: 0 6px 20px rgba(0, 0, 0, 0.48);
          border: ${isSelected ? 'none' : isBench ? '1px dashed rgba(251,191,36,0.4)' : '1px solid rgba(255,255,255,0.1)'};
          cursor: pointer;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        ">
          <span style="font-size: 13px; font-weight: 700;">
            ${displayTemp !== null ? `${Math.round(displayTemp)}°` : '--'}
          </span>
          <span style="font-size: 12px; font-weight: 500;">
            ${cleanName}
          </span>
          <span style="font-size: 11px; font-weight: 600; color: ${subText};">
            ${rightStat}
          </span>
        </div>
      `;

      const icon = L.divIcon({
        html,
        className: 'clean-map-capsule',
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([loc.lat, loc.lon], {
        icon,
        zIndexOffset: isSelected ? 1000 : isBench ? 200 : 500,
      });

      marker.on('click', () => onSelectLocation(loc.id));
      marker.addTo(markersGroup);
    }
  }, [
    mapMode,
    dataset,
    activeModelId,
    currentIso,
    selectedLocationId,
    useWetBulb,
    currentGorgePoint,
    onSelectLocation,
  ]);

  const formattedStep = useMemo(() => {
    if (!currentIso) return '';
    const d = new Date(`${currentIso}:00-08:00`);
    return d.toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }, [currentIso]);

  const snapToDate = (prefix: string) => {
    setIsPlaying(false);
    const idx =
      timelineIsos.findIndex((t) => t.startsWith(`${prefix}T09`)) >= 0
        ? timelineIsos.findIndex((t) => t.startsWith(`${prefix}T09`))
        : timelineIsos.findIndex((t) => t.startsWith(prefix));
    if (idx >= 0) setTimeIdx(idx);
  };

  const windyIframeUrl = useMemo(() => {
    const selectedLoc =
      MICRO_LOCATIONS.find((l) => l.id === selectedLocationId) ?? MICRO_LOCATIONS[2];
    return (
      `https://embed.windy.com/embed.html?type=map&location=coordinates&metricRain=in&metricTemp=%C2%B0F&metricWind=mph` +
      `&zoom=9&overlay=${windyOverlay}&product=${windyProduct}&level=surface` +
      `&lat=45.585&lon=-122.565&detailLat=${selectedLoc.lat}&detailLon=${selectedLoc.lon}&marker=true&pressure=true`
    );
  }, [selectedLocationId, windyOverlay, windyProduct]);

  return (
    <section className="overflow-hidden rounded-[26px] bg-[#17191e]">
      {/* Clean Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-white">Regional Weather Map</h2>
          <p className="text-xs text-zinc-400">
            {mapMode === 'microclimate'
              ? 'Shaded terrain relief, station temperatures, Christmas snow odds & Gorge outflow'
              : 'Live Windy.com regional snow accumulation, wind particles & radar'}
          </p>
        </div>

        {/* Clean Segmented Map Switcher */}
        <div className="flex items-center rounded-full bg-[#101115] p-1">
          <button
            onClick={() => setMapMode('microclimate')}
            className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
              mapMode === 'microclimate'
                ? 'bg-[#2a2d36] text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Metro Stations
          </button>
          <button
            onClick={() => setMapMode('windy')}
            className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
              mapMode === 'windy'
                ? 'bg-[#2a2d36] text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Windy Live Radar
          </button>
        </div>
      </div>

      {mapMode === 'microclimate' ? (
        <div className="relative">
          {/* Subtle Floating Gorge Gradient Pill */}
          <div className="pointer-events-none absolute top-3 right-3 z-[500]">
            <div className="tnum rounded-full bg-[#14161b]/90 px-3.5 py-1.5 text-xs text-zinc-200 shadow-md backdrop-blur-md">
              <span className="text-zinc-400">Gorge ΔP: </span>
              <span className="font-semibold text-white">
                {currentGorgePoint?.eastOutflowDeltaMb !== null &&
                currentGorgePoint?.eastOutflowDeltaMb !== undefined
                  ? `${currentGorgePoint.eastOutflowDeltaMb >= 0 ? '+' : ''}${currentGorgePoint.eastOutflowDeltaMb.toFixed(1)} mb`
                  : '--'}
              </span>
            </div>
          </div>

          <div ref={mapContainerRef} className="h-[400px] w-full sm:h-[440px]" />

          {/* Mercury / Apple Maps Style Clean Bottom Playback Bar */}
          <div className="flex flex-col gap-3 bg-[#14161a] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => setIsPlaying((p) => !p)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-zinc-950 transition hover:bg-zinc-200"
                title={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>

              <span className="tnum min-w-[140px] text-xs font-semibold text-white">
                {formattedStep}
              </span>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setTimeIdx(0)}
                  className="rounded-full bg-[#22252d] px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:bg-[#2c303a]"
                >
                  Now
                </button>
                <button
                  onClick={() => snapToDate(dataset.christmasEveDate)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    currentIso.startsWith(dataset.christmasEveDate)
                      ? 'bg-sky-500 text-white'
                      : 'bg-[#22252d] text-zinc-300 hover:bg-[#2c303a]'
                  }`}
                >
                  Dec 24
                </button>
                <button
                  onClick={() => snapToDate(dataset.christmasDayDate)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    currentIso.startsWith(dataset.christmasDayDate)
                      ? 'bg-amber-400 text-zinc-950'
                      : 'bg-[#22252d] text-zinc-300 hover:bg-[#2c303a]'
                  }`}
                >
                  Dec 25
                </button>
              </div>
            </div>

            {timelineIsos.length > 1 && (
              <div className="flex-1 sm:mx-3">
                <input
                  type="range"
                  min={0}
                  max={timelineIsos.length - 1}
                  value={timeIdx}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setTimeIdx(Number(e.target.value));
                  }}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-zinc-800 accent-white"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1 rounded-full bg-[#1d2027] p-1">
              {MAP_MODELS.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setActiveModelId(m.id)}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                    activeModelId === m.id
                      ? 'bg-white text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {m.shortName.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#131519] px-5 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'snowAccu', label: 'New Snow', icon: Snowflake },
                { id: 'temp', label: 'Temperature', icon: Thermometer },
                { id: 'wind', label: 'Wind', icon: Wind },
                { id: 'rain', label: 'Rain & Snow', icon: CloudRain },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => setWindyOverlay(item.id as WindyOverlayType)}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                      windyOverlay === item.id
                        ? 'bg-white text-zinc-950'
                        : 'bg-[#20232b] text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 rounded-full bg-[#20232b] p-0.5">
              {(
                [
                  { id: 'ecmwf', label: 'ECMWF' },
                  { id: 'gfs', label: 'GFS' },
                  { id: 'icon', label: 'ICON' },
                  { id: 'namConus', label: 'NAM' },
                ] as const
              ).map((prod) => (
                <button
                  key={prod.id}
                  onClick={() => setWindyProduct(prod.id)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    windyProduct === prod.id
                      ? 'bg-[#323642] text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {prod.label}
                </button>
              ))}
            </div>
          </div>

          <iframe
            title="Windy Regional Map"
            src={windyIframeUrl}
            className="h-[440px] w-full border-0 sm:h-[490px]"
            loading="lazy"
          />
        </div>
      )}
    </section>
  );
};
