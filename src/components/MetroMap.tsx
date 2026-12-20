import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  CalendarClock,
  Layers,
  Map as MapIcon,
  Play,
  Pause,
  Wind,
  Snowflake,
  Thermometer,
  CloudRain,
} from 'lucide-react';
import { MICRO_LOCATIONS } from '../config/locations';
import { WEATHER_MODELS } from '../config/models';
import { MetroWeatherDataset } from '../types/weather';
import { getWindyTempBg } from '../utils/snowConfidence';

interface MetroMapProps {
  dataset: MetroWeatherDataset;
  selectedLocationId: string;
  onSelectLocation: (id: string) => void;
  useWetBulb: boolean;
}

const MAP_MODELS = WEATHER_MODELS.filter((m) =>
  ['nbm', 'ecmwf', 'gfs', 'icon', 'gem', 'ecmwf-aifs'].includes(m.id)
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
  const [activeModelId, setActiveModelId] = useState<string>('ecmwf');
  const [windyOverlay, setWindyOverlay] = useState<WindyOverlayType>('snowAccu');
  const [windyProduct, setWindyProduct] = useState<WindyProductType>('ecmwf');
  const [isPlaying, setIsPlaying] = useState(false);

  // Extract 3-hour timeline steps from ECMWF or NBM for the selected location
  const timelineIsos = useMemo(() => {
    const sampleLoc = dataset.locations[selectedLocationId] ?? Object.values(dataset.locations)[0];
    const series =
      sampleLoc?.models[activeModelId] ??
      sampleLoc?.models['ecmwf'] ??
      sampleLoc?.models['nbm'];
    if (!series) return [];
    return series.hourly.filter((_, idx) => idx % 3 === 0 && series.hourly[idx].tempF !== null).map((h) => h.timeIso);
  }, [dataset, selectedLocationId, activeModelId]);

  // Default scrubber index to Christmas Eve morning (Dec 24 09:00) if available!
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
    }, 900);
    return () => window.clearInterval(timer);
  }, [isPlaying, timelineIsos.length]);

  const currentIso = timelineIsos[timeIdx] ?? timelineIsos[0] ?? '';

  // Gorge pressure gradient at current scrubbed timestamp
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

  // Initialize Leaflet Map once when in 'microclimate' mode
  useEffect(() => {
    if (mapMode !== 'microclimate') return;
    if (!mapContainerRef.current) return;
    if (leafletMapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [45.595, -122.585],
      zoom: 10,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      className: 'dark-osm-tiles',
      maxZoom: 18,
    }).addTo(map);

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

  // Update Gorge Outflow Vector & Custom HUD Pins whenever timestamp, model, or selection changes
  useEffect(() => {
    if (mapMode !== 'microclimate') return;
    const map = leafletMapRef.current;
    const markersGroup = markersLayerRef.current;
    const gorgeGroup = gorgeLayerRef.current;
    if (!map || !markersGroup || !gorgeGroup) return;

    markersGroup.clearLayers();
    gorgeGroup.clearLayers();

    // Draw Columbia River Gorge East-Wind Outflow Vector if KDLS - KTTD >= +1.2 mb (or draw subtle baseline corridor)
    const eastDelta = currentGorgePoint?.eastOutflowDeltaMb ?? 0;
    const isEastOutflow = eastDelta >= 1.2;
    const outflowColor =
      eastDelta >= 4.0 ? '#22d3ee' : eastDelta >= 1.5 ? '#38bdf8' : 'rgba(148, 163, 184, 0.25)';

    const gorgeCorridor: L.LatLngExpression[] = [
      [45.565, -122.18], // Western Gorge / Crown Point
      [45.5494, -122.3895], // Troutdale
      [45.5875, -122.4005], // Camas
      [45.618, -122.56], // East Vancouver / Columbia Corridor
      [45.628, -122.6739], // Downtown Vancouver
      [45.5902, -122.7534], // St. Johns
    ];

    L.polyline(gorgeCorridor, {
      color: outflowColor,
      weight: isEastOutflow ? 3.5 : 2,
      opacity: isEastOutflow ? 0.85 : 0.35,
      className: isEastOutflow ? 'gorge-flow-line' : '',
    }).addTo(gorgeGroup);

    // Render interactive microclimate HUD markers for all 7 points
    for (const loc of MICRO_LOCATIONS) {
      const bundle = dataset.locations[loc.id];
      if (!bundle) continue;
      const modelSeries =
        bundle.models[activeModelId] ?? bundle.models['ecmwf'] ?? bundle.models['nbm'];
      const hrPt =
        modelSeries?.hourly.find((h) => h.timeIso === currentIso) ??
        modelSeries?.hourly[0];

      const displayTemp = useWetBulb
        ? (hrPt?.wetBulbF ?? hrPt?.tempF ?? null)
        : (hrPt?.tempF ?? null);
      const hrSnow = hrPt?.snowIn ?? 0;
      const hrPrecip = hrPt?.precipIn ?? 0;

      const isSelected = loc.id === selectedLocationId;
      const isBench = loc.role === 'benchmark';
      const tempBg = getWindyTempBg(displayTemp, 0.88);
      const ringBorder = isSelected
        ? isBench
          ? '2px solid #fbbf24'
          : '2px solid #38bdf8'
        : isBench
          ? '1px dashed rgba(251, 191, 36, 0.55)'
          : '1px solid rgba(148, 163, 184, 0.38)';

      const precipTag =
        hrSnow >= 0.02
          ? `<span style="color:#67e8f9;font-weight:700;">❄️ ${hrSnow.toFixed(2)}"</span>`
          : hrPrecip >= 0.01
            ? `<span style="color:#93c5fd;">💧 ${hrPrecip.toFixed(2)}"</span>`
            : `<span style="color:#cbd5e1;">${bundle.combinedHolidayFlakeProbPct}% Xmas</span>`;

      const pinOffsets: Record<string, string> = {
        'downtown-pdx': 'translate(-8%, -100%)',
        'council-crest': 'translate(-95%, 8px)',
        'st-johns': 'translate(-88%, -100%)',
        'downtown-vancouver': 'translate(-45%, -105%)',
        felida: 'translate(-50%, -105%)',
        camas: 'translate(-42%, -108%)',
        troutdale: 'translate(-22%, 8px)',
      };
      const pinTransform = pinOffsets[loc.id] ?? 'translate(-50%, -100%)';
      const isBottomAnchored = loc.id === 'council-crest' || loc.id === 'troutdale';

      const html = `
        <div style="
          transform: ${pinTransform};
          display: inline-flex;
          flex-direction: ${isBottomAnchored ? 'column-reverse' : 'column'};
          align-items: center;
          cursor: pointer;
          filter: drop-shadow(0 8px 16px rgba(0,0,0,0.65));
        ">
          <div style="
            background: rgba(10, 17, 30, 0.93);
            border: ${ringBorder};
            border-radius: 10px;
            padding: 4px 8px;
            min-width: 108px;
            backdrop-filter: blur(8px);
            box-shadow: ${isSelected ? '0 0 0 3px rgba(56,189,248,0.25)' : 'none'};
          ">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <span style="font-size:11px;font-weight:700;color:${isBench ? '#fde68a' : '#f8fafc'};white-space:nowrap;">
                ${loc.shortName.replace(' (1,073 ft)', '')}
              </span>
              <span style="
                font-family:'JetBrains Mono',monospace;
                font-size:11px;
                font-weight:700;
                padding:1px 5px;
                border-radius:5px;
                background:${tempBg};
                color:#06101e;
              ">
                ${displayTemp !== null ? `${Math.round(displayTemp)}°` : '--'}
              </span>
            </div>
            <div style="
              margin-top:2px;
              display:flex;
              align-items:center;
              justify-content:space-between;
              gap:6px;
              font-family:'JetBrains Mono',monospace;
              font-size:10px;
            ">
              <span style="color:#94a3b8;">${loc.elevationFt}ft</span>
              ${precipTag}
            </div>
          </div>
          <div style="
            width: 8px;
            height: 8px;
            ${isBottomAnchored ? 'margin-bottom: -3px;' : 'margin-top: -3px;'}
            transform: rotate(45deg);
            background: ${isSelected ? (isBench ? '#fbbf24' : '#38bdf8') : '#1e293b'};
          "></div>
        </div>
      `;

      const icon = L.divIcon({
        html,
        className: 'custom-hud-pin',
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

  const formattedCurrentStep = useMemo(() => {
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

  const snapToDatePrefix = (prefix: string) => {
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
    <section className="relative z-10 overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0b1220]/95 shadow-2xl">
      {/* Map Top HUD Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
            <MapIcon className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-white sm:text-lg">
              Greater Portland &amp; Gorge Microclimate Map
            </h2>
            <p className="text-[11px] text-slate-400">
              {mapMode === 'microclimate'
                ? 'Interactive neighborhood pins, elevation benchmarks & animated Columbia Gorge outflow vector'
                : 'Live Windy.com regional atmospheric grid (New Snow, Wind Particles, Temp & Radar)'}
            </p>
          </div>
        </div>

        {/* Mode Toggle: Custom Microclimate HUD vs Live Windy Layer */}
        <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/90 p-1">
          <button
            onClick={() => setMapMode('microclimate')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              mapMode === 'microclimate'
                ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Metro Microclimate HUD</span>
          </button>
          <button
            onClick={() => setMapMode('windy')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              mapMode === 'windy'
                ? 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Wind className="h-3.5 w-3.5" />
            <span>Windy.com Live Grid</span>
          </button>
        </div>
      </div>

      {mapMode === 'microclimate' ? (
        <div className="relative">
          {/* Floating Top-Right Gorge Pressure Gradient Badge */}
          <div className="pointer-events-none absolute top-3 right-3 z-[500] flex flex-col items-end gap-2">
            <div className="pointer-events-auto rounded-xl border border-slate-700/80 bg-[#080e1a]/90 px-3 py-2 backdrop-blur-md">
              <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                <Wind className="h-3 w-3 text-cyan-400" />
                <span>Gorge Gradient (KDLS − KTTD)</span>
              </div>
              <div className="mt-0.5 flex items-baseline justify-between gap-3">
                <span
                  className={`font-mono-num text-sm font-extrabold ${
                    (currentGorgePoint?.eastOutflowDeltaMb ?? 0) >= 3.5
                      ? 'text-cyan-300'
                      : (currentGorgePoint?.eastOutflowDeltaMb ?? 0) >= 1.2
                        ? 'text-sky-300'
                        : 'text-slate-300'
                  }`}
                >
                  {currentGorgePoint?.eastOutflowDeltaMb !== null &&
                  currentGorgePoint?.eastOutflowDeltaMb !== undefined
                    ? `${currentGorgePoint.eastOutflowDeltaMb >= 0 ? '+' : ''}${currentGorgePoint.eastOutflowDeltaMb.toFixed(1)} mb`
                    : '-- mb'}
                </span>
                <span className="text-[11px] text-slate-400">
                  {(currentGorgePoint?.eastOutflowDeltaMb ?? 0) >= 3.5
                    ? 'Cold East Outflow Active'
                    : (currentGorgePoint?.eastOutflowDeltaMb ?? 0) >= 1.2
                      ? 'Light East Flow'
                      : 'West / Valley Flow'}
                </span>
              </div>
            </div>
          </div>

          {/* Map Canvas */}
          <div ref={mapContainerRef} className="h-[400px] w-full sm:h-[460px]" />

          {/* Windy-Inspired Bottom Timeline Scrubber & Model Pills */}
          <div className="border-t border-slate-800/90 bg-[#080d17]/95 px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Play + Quick Snap Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setIsPlaying((p) => !p)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-cyan-400/50 bg-cyan-500/20 text-cyan-200 transition hover:bg-cyan-500/30"
                  title={isPlaying ? 'Pause timeline' : 'Animate 3-hour steps'}
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>

                <div className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 font-mono-num text-xs font-bold text-amber-200">
                  {formattedCurrentStep}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setTimeIdx(0)}
                    className="rounded-md border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-300 hover:border-slate-700"
                  >
                    Now
                  </button>
                  <button
                    onClick={() => snapToDatePrefix(dataset.christmasEveDate)}
                    className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition ${
                      currentIso.startsWith(dataset.christmasEveDate)
                        ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                        : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-cyan-500/40'
                    }`}
                  >
                    <CalendarClock className="h-3 w-3" />
                    Dec 24 Eve
                  </button>
                  <button
                    onClick={() => snapToDatePrefix(dataset.christmasDayDate)}
                    className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition ${
                      currentIso.startsWith(dataset.christmasDayDate)
                        ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                        : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-amber-500/40'
                    }`}
                  >
                    <CalendarClock className="h-3 w-3" />
                    Dec 25 Xmas
                  </button>
                </div>
              </div>

              {/* Windy-style Bottom-Right Model Switcher Pills */}
              <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-slate-950 p-1">
                {MAP_MODELS.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setActiveModelId(m.id)}
                    className={`rounded-md px-2.5 py-1 font-mono-num text-[11px] font-semibold transition ${
                      activeModelId === m.id
                        ? 'bg-amber-500 text-slate-950 shadow'
                        : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {m.shortName}
                  </button>
                ))}
              </div>
            </div>

            {/* Range Slider */}
            {timelineIsos.length > 1 && (
              <div className="mt-2.5">
                <input
                  type="range"
                  min={0}
                  max={timelineIsos.length - 1}
                  value={timeIdx}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setTimeIdx(Number(e.target.value));
                  }}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-amber-400"
                />
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Mode 2: Live Windy.com Interactive Regional Layer */
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-950/70 px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Layer:
              </span>
              {[
                { id: 'snowAccu', label: 'New Snow Accumulation', icon: Snowflake },
                { id: 'temp', label: 'Temperature', icon: Thermometer },
                { id: 'wind', label: 'Wind Particles', icon: Wind },
                { id: 'rain', label: 'Rain & Snow', icon: CloudRain },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => setWindyOverlay(item.id as WindyOverlayType)}
                    className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                      windyOverlay === item.id
                        ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                        : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 p-0.5">
              {(
                [
                  { id: 'ecmwf', label: 'ECMWF 9km' },
                  { id: 'gfs', label: 'GFS 22km' },
                  { id: 'icon', label: 'ICON 13km' },
                  { id: 'namConus', label: 'NAM 5km' },
                ] as const
              ).map((prod) => (
                <button
                  key={prod.id}
                  onClick={() => setWindyProduct(prod.id)}
                  className={`rounded-md px-2 py-1 font-mono-num text-[11px] font-semibold transition ${
                    windyProduct === prod.id
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {prod.label}
                </button>
              ))}
            </div>
          </div>

          <iframe
            title="Live Windy.com Regional Snow and Wind Map"
            src={windyIframeUrl}
            className="h-[450px] w-full border-0 sm:h-[510px]"
            loading="lazy"
          />
        </div>
      )}
    </section>
  );
};
