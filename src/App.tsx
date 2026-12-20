import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { MICRO_LOCATIONS } from './config/locations';
import { loadMetroWeatherDataset } from './services/openMeteo';
import { MetroWeatherDataset } from './types/weather';
import { CompareForecastsSuite } from './components/CompareForecastsSuite';
import { HeroVerdict } from './components/HeroVerdict';
import { HolidayHourlyCurve } from './components/HolidayHourlyCurve';
import { MetroMap } from './components/MetroMap';
import { ModelsEducationPage } from './components/ModelsEducationPage';
import { TopNavHud } from './components/TopNavHud';

function getInitialLocationFromUrl(): string {
  if (typeof window === 'undefined') return 'downtown-pdx';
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
        err instanceof Error ? err.message : 'Unable to load latest weather model data.'
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchWeather(false);
  }, [fetchWeather]);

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

  return (
    <div className="min-h-screen bg-[#0e0f12] text-[#f3f4f6]">
      <TopNavHud
        activePage={activePage}
        onChangePage={handleChangePage}
        selectedLocationId={selectedLocationId}
        onSelectLocation={handleSelectLocation}
        useWetBulb={useWetBulb}
        onToggleWetBulb={() => setUseWetBulb((v) => !v)}
        fetchedAtIso={dataset?.fetchedAtIso ?? null}
        isRefreshing={isRefreshing}
        onRefresh={() => fetchWeather(true)}
        locationProbs={locationProbs}
      />

      <main className="mx-auto max-w-6xl px-4 pt-3 pb-16 sm:px-6">
        {isLoading && !dataset ? (
          /* Clean Product Skeleton State (no sci-fi loading spinners) */
          <div className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-12">
              <div className="h-[310px] animate-pulse rounded-[26px] bg-[#17191e] lg:col-span-7" />
              <div className="h-[310px] animate-pulse rounded-[26px] bg-[#17191e] lg:col-span-5" />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="h-24 animate-pulse rounded-[20px] bg-[#17191e]" />
              ))}
            </div>
            <div className="h-56 animate-pulse rounded-[24px] bg-[#17191e]" />
          </div>
        ) : errorMsg && !dataset ? (
          <div className="mx-auto my-12 max-w-md rounded-[24px] bg-[#17191e] p-6 text-center">
            <h2 className="text-base font-semibold text-white">Forecast Unavailable</h2>
            <p className="mt-1 text-xs text-zinc-400">{errorMsg}</p>
            <button
              onClick={() => fetchWeather(true)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-medium text-zinc-950 hover:bg-zinc-200"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Try Again
            </button>
          </div>
        ) : dataset ? (
          activePage === 'models' ? (
            <ModelsEducationPage
              christmasEveDate={dataset.christmasEveDate}
              onBackToForecast={() => handleChangePage('forecast')}
            />
          ) : (
            <div className="space-y-4">
              <HeroVerdict
                dataset={dataset}
                selectedLocationId={selectedLocationId}
                onSelectLocation={handleSelectLocation}
              />

              <HolidayHourlyCurve
                dataset={dataset}
                selectedLocationId={selectedLocationId}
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

              {/* Understated Editorial Link to Models Guide */}
              <div className="flex flex-col items-start justify-between gap-3 rounded-[24px] bg-[#17191e] px-6 py-5 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Curious why ECMWF, GFS, NBM, and HRRR disagree on Portland snow?
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Read how global, AI, and 3 km Gorge models work across time and elevation.
                  </p>
                </div>
                <button
                  onClick={() => handleChangePage('models')}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#242730] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#2e323d]"
                >
                  <span>How Weather Models Work</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )
        ) : null}
      </main>

      <footer className="border-t border-white/[0.05] py-6 text-xs text-zinc-500">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-2 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            Portland &amp; SW Washington Christmas Weather · Downtown PDX, St. Johns, Camas,
            Vancouver &amp; Felida
          </div>
          <div>
            Sources: Open-Meteo (9 Models + 122 Ensemble Runs) &amp; NWS Portland (KPQR)
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
