import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, BookOpen, RefreshCw, Snowflake } from 'lucide-react';
import { MICRO_LOCATIONS, getLocationById } from './config/locations';
import { loadMetroWeatherDataset } from './services/openMeteo';
import { MetroWeatherDataset } from './types/weather';
import { CompareForecastsSuite } from './components/CompareForecastsSuite';
import { HeroVerdict } from './components/HeroVerdict';
import { MetroMap } from './components/MetroMap';
import { ModelsEducationPage } from './components/ModelsEducationPage';
import { SnowfallCanvas } from './components/SnowfallCanvas';
import { TopNavHud } from './components/TopNavHud';

function getInitialLocationFromUrl(): string {
  if (typeof window === 'undefined') return 'camas';
  const params = new URLSearchParams(window.location.search);
  const loc = params.get('loc');
  if (loc && MICRO_LOCATIONS.some((l) => l.id === loc)) {
    return loc;
  }
  return 'downtown-pdx';
}

function getInitialPageFromUrl(): 'forecast' | 'models' {
  if (typeof window === 'undefined') return 'forecast';
  const params = new URLSearchParams(window.location.search);
  if (params.get('page') === 'models' || window.location.pathname === '/models') {
    return 'models';
  }
  return 'forecast';
}

export const App: React.FC = () => {
  const [selectedLocationId, setSelectedLocationId] = useState<string>(getInitialLocationFromUrl);
  const [activePage, setActivePage] = useState<'forecast' | 'models'>(getInitialPageFromUrl);
  const [useWetBulb, setUseWetBulb] = useState<boolean>(false);
  const [snowFxEnabled, setSnowFxEnabled] = useState<boolean>(true);

  const [dataset, setDataset] = useState<MetroWeatherDataset | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchWeather = useCallback(async (force = false) => {
    if (force) setIsRefreshing(true);
    else setIsLoading(true);
    setErrorMsg(null);

    try {
      const data = await loadMetroWeatherDataset(force);
      setDataset(data);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to reach weather model telemetry servers. Please try refreshing.'
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchWeather(false);
  }, [fetchWeather]);

  // Sync URL query params for effortless deep-link sharing (?loc=camas)
  const handleSelectLocation = useCallback((id: string) => {
    setSelectedLocationId(id);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('loc', id);
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  const handleChangePage = useCallback((page: 'forecast' | 'models') => {
    setActivePage(page);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (page === 'models') {
        url.searchParams.set('page', 'models');
      } else {
        url.searchParams.delete('page');
      }
      window.history.replaceState({}, '', url.toString());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const locationProbs = useMemo(() => {
    if (!dataset) return undefined;
    const out: Record<string, number> = {};
    for (const [id, b] of Object.entries(dataset.locations)) {
      out[id] = b.combinedHolidayFlakeProbPct;
    }
    return out;
  }, [dataset]);

  const activeSnowProb =
    dataset?.locations[selectedLocationId]?.combinedHolidayFlakeProbPct ?? 18;

  const selectedLocMeta = getLocationById(selectedLocationId);

  return (
    <div className="min-h-screen text-slate-100">
      <SnowfallCanvas snowProbabilityPct={activeSnowProb} enabled={snowFxEnabled} />

      <TopNavHud
        activePage={activePage}
        onChangePage={handleChangePage}
        selectedLocationId={selectedLocationId}
        onSelectLocation={handleSelectLocation}
        useWetBulb={useWetBulb}
        onToggleWetBulb={() => setUseWetBulb((v) => !v)}
        snowFxEnabled={snowFxEnabled}
        onToggleSnowFx={() => setSnowFxEnabled((v) => !v)}
        fetchedAtIso={dataset?.fetchedAtIso ?? null}
        isRefreshing={isRefreshing}
        onRefresh={() => fetchWeather(true)}
        locationProbs={locationProbs}
      />

      <main className="mx-auto max-w-7xl px-3 pt-5 pb-14 sm:px-6">
        {isLoading && !dataset ? (
          <div className="flex min-h-[62vh] flex-col items-center justify-center rounded-2xl border border-slate-800/80 bg-[#0b1220]/80 p-8 text-center">
            <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-400/40 bg-cyan-500/15">
              <Snowflake className="h-8 w-8 animate-spin text-cyan-300" style={{ animationDuration: '4s' }} />
            </div>
            <h2 className="font-display mt-4 text-xl font-bold text-white">
              Assimilating Multi-Model &amp; 122-Member Ensemble Runs...
            </h2>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-400 sm:text-sm">
              Querying ECMWF IFS 9km, AIFS, NOAA GFS, UKMO 10km, NBM 2.5km, DWD ICON, CMC GEM,
              JMA, HRRR 3km, and Columbia River Gorge pressure telemetry for {selectedLocMeta.name}.
            </p>
          </div>
        ) : errorMsg && !dataset ? (
          <div className="mx-auto my-12 max-w-lg rounded-2xl border border-rose-500/40 bg-rose-950/25 p-6 text-center">
            <AlertTriangle className="mx-auto h-8 w-8 text-rose-400" />
            <h2 className="font-display mt-3 text-lg font-bold text-white">
              Weather Model Feed Temporarily Unavailable
            </h2>
            <p className="mt-1 text-xs text-slate-300">{errorMsg}</p>
            <button
              onClick={() => fetchWeather(true)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-500/20 px-4 py-2 text-xs font-semibold text-cyan-100 hover:bg-cyan-500/30"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry Model Fetch
            </button>
          </div>
        ) : dataset ? (
          activePage === 'models' ? (
            <ModelsEducationPage
              christmasEveDate={dataset.christmasEveDate}
              onBackToForecast={() => handleChangePage('forecast')}
            />
          ) : (
            <div className="space-y-6">
              <HeroVerdict
                dataset={dataset}
                selectedLocationId={selectedLocationId}
                onSelectLocation={handleSelectLocation}
              />

              <MetroMap
                dataset={dataset}
                selectedLocationId={selectedLocationId}
                onSelectLocation={handleSelectLocation}
                useWetBulb={useWetBulb}
              />

              <CompareForecastsSuite
                dataset={dataset}
                selectedLocationId={selectedLocationId}
                useWetBulb={useWetBulb}
              />

              {/* Educational Callout Banner Linking to Bonus Page */}
              <div className="relative z-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-amber-400/30 bg-gradient-to-r from-[#0e1729] via-[#121e33] to-amber-950/30 p-5 sm:flex-row sm:items-center">
                <div>
                  <span className="text-[11px] font-bold tracking-wider text-amber-300 uppercase">
                    Bonus Deep-Dive Guide
                  </span>
                  <h3 className="font-display mt-0.5 text-lg font-bold text-white">
                    Why do the European, American, AI, and Gorge models disagree?
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-300 sm:text-sm">
                    Explore who builds each weather model, when high-res 3km models unlock for
                    Christmas, and why the Columbia River Gorge breaks 25km global grids.
                  </p>
                </div>
                <button
                  onClick={() => handleChangePage('models')}
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/20 px-4 py-2.5 text-xs font-bold text-amber-100 transition hover:bg-amber-500/30 sm:text-sm"
                >
                  <BookOpen className="h-4 w-4 text-amber-300" />
                  <span>Understanding Weather Models</span>
                </button>
              </div>
            </div>
          )
        ) : null}
      </main>

      {/* Telemetry Footer */}
      <footer className="relative z-10 border-t border-slate-800/80 bg-[#060a12]/90 py-6 text-xs text-slate-500">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <span className="font-semibold text-slate-300">
              PDX &amp; SW WA Holiday Snow Watch
            </span>{' '}
            • Built for Downtown Portland, St. Johns, Camas, Downtown Vancouver &amp; Felida.
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono-num text-[11px]">
            <span>Data: Open-Meteo Multi-Model &amp; Ensemble APIs + NOAA/NWS Portland (KPQR)</span>
            <span>•</span>
            <span>Auto-refreshes with 00Z/06Z/12Z/18Z cycles</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
