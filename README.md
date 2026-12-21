# Will It Snow on Christmas? — Greater Portland & SW WA Snow Tracker

**Live App:** [https://pdx-christmas-snow.vercel.app](https://pdx-christmas-snow.vercel.app)

## Project Intent

Standard consumer weather apps compress complex, marginal Pacific Northwest winter setups into a single rain or snowflake icon—often misleading people across Greater Portland and Southwest Washington when temperatures hover between 33°F and 38°F.

This application provides a **transparent, data-backed answer** to one focused holiday question: **"What is the actual probability of seeing snow on Christmas Eve (Dec 24) or Christmas Day (Dec 25)?"**

It combines **9 operational deterministic & AI weather models**, **122 individual perturbed ensemble simulations**, **Columbia River Gorge pressure-gradient diagnostics (`KDLS − KTTD`)**, and **live NWS Portland (`KPQR`) forecaster discussions** into a clean, mobile-friendly interface with Light & Dark modes—plus an educational **[Models Guide](https://pdx-christmas-snow.vercel.app/?page=models)** explaining how weather models work across lead time and Pacific Northwest terrain.

---

## Micro-Locations & Regional Benchmarks

Every location is deep-linkable via `?loc=<id>`:

### Core Neighborhoods (7)
| Location | Elevation | Microclimate Profile | Direct Link |
| :--- | :--- | :--- | :--- |
| **Downtown Portland, OR** | `50 ft` | Low Willamette Valley floor & urban heat island baseline | [`?loc=downtown-pdx`](https://pdx-christmas-snow.vercel.app/?loc=downtown-pdx) |
| **St. Johns (North Portland)** | `110 ft` | Willamette–Columbia confluence; catches Columbia outflow early | [`?loc=st-johns`](https://pdx-christmas-snow.vercel.app/?loc=st-johns) |
| **Forest Grove, OR** | `175 ft` | Western Tualatin Valley & Coast Range base; traps cold-air inversions | [`?loc=forest-grove`](https://pdx-christmas-snow.vercel.app/?loc=forest-grove) |
| **Damascus, OR** | `710 ft` | Boring Lava Domes uplands; ~2.2°F cooler + east-wind spillover | [`?loc=damascus`](https://pdx-christmas-snow.vercel.app/?loc=damascus) |
| **Camas, WA (Oak Park)** | `85 ft` | Western Columbia Gorge gateway *(Prune Hill rises to 550–650 ft)* | [`?loc=camas`](https://pdx-christmas-snow.vercel.app/?loc=camas) |
| **Downtown Vancouver, WA** | `85 ft` | North bank Columbia River east-wind corridor | [`?loc=downtown-vancouver`](https://pdx-christmas-snow.vercel.app/?loc=downtown-vancouver) |
| **Felida, WA** | `235 ft` | NW Clark County terrace above Vancouver Lake | [`?loc=felida`](https://pdx-christmas-snow.vercel.app/?loc=felida) |

### Diagnostic Snow-Maker Benchmarks (2)
- **Troutdale / Gorge Mouth (`KTTD`, `39 ft`)** ([`?loc=troutdale`](https://pdx-christmas-snow.vercel.app/?loc=troutdale)) — Tracks the pressure differential between The Dalles (`KDLS`) and Troutdale (`KTTD`) that drives cold continental east winds into the metro.
- **Council Crest (`1,073 ft`)** ([`?loc=council-crest`](https://pdx-christmas-snow.vercel.app/?loc=council-crest)) — West Hills elevation canary (~3.3°F colder than Downtown Portland).

---

## Weather Models & Ensemble Engine

All data is fetched live client-side (CORS-enabled, zero API keys required) with a 20-minute local cache and manual refresh control:

- **9 Operational Models (`api.open-meteo.com/v1/forecast`):**
  1. `NOAA NBM 2.5km` — National Blend of Models (terrain-corrected NWS baseline)
  2. `ECMWF IFS 9km` — European Centre high-resolution global physics model
  3. `ECMWF AIFS 25km` — European Centre neural AI weather model
  4. `NOAA GFS 13–22km` — US global physics flagship
  5. `UK Met Office (UKMO 10km)` — Maritime North Pacific cyclone specialist
  6. `DWD ICON 13km` — German non-hydrostatic terrain & cold-pool physics
  7. `CMC GEM 15km` — Canadian global model tracking interior BC Arctic air
  8. `JMA GSM 20km` — Upstream North Pacific jet-stream model
  9. `NOAA HRRR 3km` — Hourly convection-allowing mesoscale Gorge sniper (48h horizon)
- **122-Member Super-Ensemble (`ensemble-api.open-meteo.com/v1/ensemble`):**
  - **ECMWF IFS Ensemble** (51 members) + **NOAA GEFS** (31 members) + **DWD ICON-EPS** (40 members).
- **Human Forecaster Context (`api.weather.gov`):**
  - Live **NWS Portland (`KPQR`)** Area Forecast Discussion synopsis and winter-weather excerpts.
- **Daily Trend Snapshots (`.github/workflows/daily-snapshot.yml`):**
  - Automated GitHub Action runs `npm run snapshot` daily at 14:30 UTC (6:30 AM PST) to append day-over-day probability history to `public/data/snapshots.json`.

---

## Development & Adding Locations

```bash
npm install
npm run dev       # Start local dev server
npm run snapshot  # Refresh baseline snapshot in public/data/snapshots.json
npm run build     # Type-check and build production bundle to dist/
```

To add a new micro-location:
1. Append an entry to `MICRO_LOCATIONS` in `src/config/locations.ts` (and `LOCATIONS` in `scripts/capture-snapshot.mjs`).
2. Run `npm run snapshot && npm run build`.
3. Push to GitHub and deploy with `npx vercel --prod`.
