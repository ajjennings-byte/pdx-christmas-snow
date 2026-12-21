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

function getInitialTheme(): 'dark' | 'light' {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = window.localStorage.getItem('pdx_snow_theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  return 'dark';
}

export const App: React.FC = () => {
  const [theme, setTheme] = useState<'dark' | 'light'>(getInitialTheme);
  const [selectedLocationId, setSelectedLocationId] = useState<string>(getInitialLocationFromUrl);
  const [activePage, setActivePage] = useState<'forecast' | 'models'>(getInitialPageFromUrl);
  const [useWetBulb, setUseWetBulb] = useState<boolean>(false);

  const [dataset, setDataset] = useState<MetroWeatherDataset | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Sync theme attribute on <html> & browser meta theme-color
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'light' ? '#f2f4f8' : '#0e0f12');
    }

    try {
      window.localStorage.setItem('pdx_snow_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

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
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)]">
      <TopNavHud
        theme={theme}
        onToggleTheme={toggleTheme}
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

      <main className="mx-auto max-w-6xl px-4 pt-4 pb-16 sm:px-6">
        {isLoading && !dataset ? (
          <div className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-12">
              <div className="wx-card h-[310px] animate-pulse rounded-[26px] lg:col-span-7" />
              <div className="wx-card h-[310px] animate-pulse rounded-[26px] lg:col-span-5" />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="wx-card h-24 animate-pulse rounded-[20px]" />
              ))}
            </div>
            <div className="wx-card h-56 animate-pulse rounded-[24px]" />
          </div>
        ) : errorMsg && !dataset ? (
          <div className="wx-card mx-auto my-12 max-w-md rounded-[24px] p-6 text-center">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Forecast Unavailable
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">{errorMsg}</p>
            <button
              onClick={() => fetchWeather(true)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-sky-600 px-4 py-2 text-xs font-medium text-white hover:bg-sky-500"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Try Again
            </button>
          </div>
        ) : dataset ? (
          activePage === 'models' ? (
            <ModelsEducationPage
              theme={theme}
              christmasEveDate={dataset.christmasEveDate}
              onBackToForecast={() => handleChangePage('forecast')}
            />
          ) : (
            <div className="space-y-4">
              <HeroVerdict
                theme={theme}
                dataset={dataset}
                selectedLocationId={selectedLocationId}
                onSelectLocation={handleSelectLocation}
              />

              <HolidayHourlyCurve
                theme={theme}
                dataset={dataset}
                selectedLocationId={selectedLocationId}
              />

              {/* Model Comparison placed directly below 48-Hour Holiday Hourly Forecast */}
              <CompareForecastsSuite
                theme={theme}
                dataset={dataset}
                selectedLocationId={selectedLocationId}
                useWetBulb={useWetBulb}
              />

              {/* Regional Weather Map placed below Model Comparison (defaults to Windy Live Wind) */}
              <MetroMap
                theme={theme}
                dataset={dataset}
                selectedLocationId={selectedLocationId}
                onSelectLocation={handleSelectLocation}
                useWetBulb={useWetBulb}
              />

              <div className="wx-card flex flex-col items-start justify-between gap-3 rounded-[24px] px-6 py-5 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    Curious why ECMWF, GFS, NBM, and HRRR disagree on Portland snow?
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    Read how global, AI, and 3 km Gorge models work across time and elevation.
                  </p>
                </div>
                <button
                  onClick={() => handleChangePage('models')}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--bg-pill)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-pill-hover)]"
                >
                  <span>How Weather Models Work</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )
        ) : null}
      </main>

      <footer className="border-t border-[var(--border-subtle)] py-6 text-xs text-[var(--text-muted)]">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-2 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            Portland &amp; SW Washington Christmas Weather · Downtown PDX, St. Johns, Forest Grove,
            Damascus, Camas, Vancouver &amp; Felida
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
