import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { CloudRain, Pause, Play, Snowflake, Thermometer, Wind } from 'lucide-react';
import { MICRO_LOCATIONS } from '../config/locations';
import { WEATHER_MODELS } from '../config/models';
import { MetroWeatherDataset } from '../types/weather';

interface MetroMapProps {
  theme: 'dark' | 'light';
  dataset: MetroWeatherDataset;
  selectedLocationId: string;
  onSelectLocation: (id: string) => void;
  useWetBulb: boolean;
}

const MAP_MODELS = WEATHER_MODELS.filter((m) =>
  ['nbm', 'ecmwf', 'gfs', 'icon', 'gem', 'ukmo'].includes(m.id)
);

type WindyOverlayType = 'wind' | 'snowAccu' | 'temp' | 'rain';
type WindyProductType = 'ecmwf' | 'gfs' | 'icon' | 'namConus';

export const MetroMap: React.FC<MetroMapProps> = ({
  theme,
  dataset,
  selectedLocationId,
  onSelectLocation,
  useWetBulb,
}) => {
  const isLight = theme === 'light';
  // Default to Windy Live ('windy') with 'wind' layer over Metro Stations per user preference
  const [mapMode, setMapMode] = useState<'windy' | 'microclimate'>('windy');
  const [windyOverlay, setWindyOverlay] = useState<WindyOverlayType>('wind');
  const [windyProduct, setWindyProduct] = useState<WindyProductType>('ecmwf');
  const [activeModelId, setActiveModelId] = useState<string>('nbm');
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
  const tileLayersRef = useRef<L.LayerGroup | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const gorgeLayerRef = useRef<L.LayerGroup | null>(null);

  // Initialize Leaflet Map when switched to Metro Stations mode
  useEffect(() => {
    if (mapMode !== 'microclimate') return;
    if (!mapContainerRef.current) return;
    if (leafletMapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [45.585, -122.74],
      zoom: 9,
      zoomControl: true,
      scrollWheelZoom: false,
    });
    map.fitBounds(
      [
        [45.39, -123.15],
        [45.73, -122.35],
      ],
      { padding: [32, 32] }
    );

    tileLayersRef.current = L.layerGroup().addTo(map);
    gorgeLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);
    leafletMapRef.current = map;

    return () => {
      map.remove();
      leafletMapRef.current = null;
      tileLayersRef.current = null;
      markersLayerRef.current = null;
      gorgeLayerRef.current = null;
    };
  }, [mapMode]);

  // Swap Esri Light Gray vs Dark Gray shaded-relief tiles when theme changes
  useEffect(() => {
    if (mapMode !== 'microclimate' || !tileLayersRef.current) return;
    const tileGroup = tileLayersRef.current;
    tileGroup.clearLayers();

    if (isLight) {
      L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
        { attribution: 'Tiles &copy; Esri', maxZoom: 16 }
      ).addTo(tileGroup);

      L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}',
        { opacity: 0.22, maxZoom: 16 }
      ).addTo(tileGroup);

      L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
        { opacity: 0.85, maxZoom: 16 }
      ).addTo(tileGroup);
    } else {
      L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
        { attribution: 'Tiles &copy; Esri', maxZoom: 16 }
      ).addTo(tileGroup);

      L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Elevation/World_Hillshade_Dark/MapServer/tile/{z}/{y}/{x}',
        { opacity: 0.28, maxZoom: 16 }
      ).addTo(tileGroup);

      L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
        { opacity: 0.72, maxZoom: 16 }
      ).addTo(tileGroup);
    }
  }, [mapMode, isLight]);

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
      color:
        eastDelta >= 3.5
          ? isLight
            ? '#0284c7'
            : '#38bdf8'
          : isEastOutflow
            ? isLight
              ? '#0ea5e9'
              : '#7dd3fc'
            : isLight
              ? 'rgba(15,23,42,0.18)'
              : 'rgba(255,255,255,0.16)',
      weight: isEastOutflow ? 3 : 1.5,
      opacity: isEastOutflow ? 0.85 : 0.35,
      className: isEastOutflow ? 'gorge-flow-line' : '',
    }).addTo(gorgeGroup);

    const pinOffsets: Record<string, string> = {
      'downtown-pdx': 'translate(-8%, -105%)',
      'council-crest': 'translate(-95%, 10px)',
      'st-johns': 'translate(-88%, -102%)',
      'downtown-vancouver': 'translate(-45%, -108%)',
      felida: 'translate(-50%, -108%)',
      'forest-grove': 'translate(-50%, -108%)',
      damascus: 'translate(-50%, 10px)',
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

      const pillBg = isSelected
        ? isLight
          ? '#0f172a'
          : '#ffffff'
        : isLight
          ? 'rgba(255, 255, 255, 0.95)'
          : 'rgba(23, 25, 30, 0.94)';

      const pillText = isSelected
        ? isLight
          ? '#ffffff'
          : '#09090b'
        : isLight
          ? '#0f172a'
          : '#f4f4f5';

      const subText = isSelected
        ? isLight
          ? '#38bdf8'
          : '#0284c7'
        : hrSnow >= 0.02
          ? isLight
            ? '#0284c7'
            : '#38bdf8'
          : isLight
            ? '#64748b'
            : '#a1a1aa';

      const pillBorder = isSelected
        ? 'none'
        : isBench
          ? '1px dashed rgba(217,119,6,0.5)'
          : isLight
            ? '1px solid rgba(15,23,42,0.12)'
            : '1px solid rgba(255,255,255,0.1)';

      const cleanName = loc.shortName
        .replace(' (1,073 ft)', '')
        .replace(' (Gorge)', '')
        .replace(', WA', '');

      const rightStat =
        hrSnow >= 0.02 ? `${hrSnow.toFixed(1)}" snow` : `${bundle.combinedHolidayFlakeProbPct}% snow`;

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
          box-shadow: 0 4px 16px rgba(0, 0, 0, ${isLight ? '0.16' : '0.48'});
          border: ${pillBorder};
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
    isLight,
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
      `&lat=45.585&lon=-122.72&detailLat=${selectedLoc.lat}&detailLon=${selectedLoc.lon}&marker=true&pressure=true`
    );
  }, [selectedLocationId, windyOverlay, windyProduct]);

  return (
    <section className="wx-card overflow-hidden rounded-[26px]">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Regional Weather Map
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            {mapMode === 'windy'
              ? 'Live Windy.com regional wind streams, snow accumulation, temperature & radar'
              : 'Shaded terrain relief, metro station temperatures, Christmas snow odds & Gorge outflow'}
          </p>
        </div>

        {/* Segmented Switcher: Windy Live Default First, Metro Stations Second */}
        <div
          className="flex items-center rounded-full p-1"
          style={{ backgroundColor: 'var(--bg-seg-track)' }}
        >
          <button
            onClick={() => setMapMode('windy')}
            className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
              mapMode === 'windy'
                ? 'bg-[var(--bg-seg-thumb)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Windy Live
          </button>
          <button
            onClick={() => setMapMode('microclimate')}
            className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
              mapMode === 'microclimate'
                ? 'bg-[var(--bg-seg-thumb)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Metro Stations
          </button>
        </div>
      </div>

      {mapMode === 'windy' ? (
        <div>
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-y border-[var(--border-subtle)] px-5 py-2.5"
            style={{ backgroundColor: 'var(--bg-inset)' }}
          >
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'wind', label: 'Wind', icon: Wind },
                { id: 'snowAccu', label: 'New Snow', icon: Snowflake },
                { id: 'temp', label: 'Temperature', icon: Thermometer },
                { id: 'rain', label: 'Rain & Snow', icon: CloudRain },
              ].map((item) => {
                const Icon = item.icon;
                const active = windyOverlay === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setWindyOverlay(item.id as WindyOverlayType)}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                      active
                        ? isLight
                          ? 'bg-slate-900 text-white'
                          : 'bg-white text-zinc-950'
                        : 'bg-[var(--bg-pill)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div
              className="flex items-center gap-1 rounded-full p-0.5"
              style={{ backgroundColor: 'var(--bg-seg-track)' }}
            >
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
                      ? 'bg-[var(--bg-seg-thumb)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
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
      ) : (
        <div className="relative">
          <div className="pointer-events-none absolute top-3 right-3 z-[500]">
            <div className="wx-card tnum rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs text-[var(--text-secondary)] shadow-md backdrop-blur-md">
              <span className="text-[var(--text-muted)]">Gorge ΔP: </span>
              <span className="font-semibold text-[var(--text-primary)]">
                {currentGorgePoint?.eastOutflowDeltaMb !== null &&
                currentGorgePoint?.eastOutflowDeltaMb !== undefined
                  ? `${currentGorgePoint.eastOutflowDeltaMb >= 0 ? '+' : ''}${currentGorgePoint.eastOutflowDeltaMb.toFixed(1)} mb`
                  : '--'}
              </span>
            </div>
          </div>

          <div ref={mapContainerRef} className="h-[400px] w-full sm:h-[440px]" />

          <div
            className="flex flex-col gap-3 border-t border-[var(--border-subtle)] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
            style={{ backgroundColor: 'var(--bg-inset)' }}
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => setIsPlaying((p) => !p)}
                className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                  isLight
                    ? 'bg-slate-900 text-white hover:bg-slate-800'
                    : 'bg-white text-zinc-950 hover:bg-zinc-200'
                }`}
                title={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>

              <span className="tnum min-w-[140px] text-xs font-semibold text-[var(--text-primary)]">
                {formattedStep}
              </span>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setTimeIdx(0)}
                  className="rounded-full bg-[var(--bg-pill)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-pill-hover)]"
                >
                  Now
                </button>
                <button
                  onClick={() => snapToDate(dataset.christmasEveDate)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    currentIso.startsWith(dataset.christmasEveDate)
                      ? 'bg-sky-600 text-white dark:bg-sky-500'
                      : 'bg-[var(--bg-pill)] text-[var(--text-secondary)] hover:bg-[var(--bg-pill-hover)]'
                  }`}
                >
                  Dec 24
                </button>
                <button
                  onClick={() => snapToDate(dataset.christmasDayDate)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    currentIso.startsWith(dataset.christmasDayDate)
                      ? 'bg-amber-400 text-zinc-950'
                      : 'bg-[var(--bg-pill)] text-[var(--text-secondary)] hover:bg-[var(--bg-pill-hover)]'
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
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[var(--range-track)] accent-sky-600 dark:accent-white"
                />
              </div>
            )}

            <div
              className="flex flex-wrap items-center gap-1 rounded-full p-1"
              style={{ backgroundColor: 'var(--bg-seg-track)' }}
            >
              {MAP_MODELS.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setActiveModelId(m.id)}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                    activeModelId === m.id
                      ? 'bg-[var(--bg-seg-thumb)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {m.shortName.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
