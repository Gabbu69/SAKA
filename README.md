# SAKA · Smart Agricultural Knowledge & Analytics

Explore Philippine rice and corn production, harvested area, yield, farmgate prices and rainfall. Compare regions, inspect the underlying tables and test how accurately a model would have predicted past harvests and prices.

[Open the live dashboard](https://gabrielpaclibar.vercel.app/saka) · [Read the case study](CASE_STUDY.md) · [Review the SQL](pipeline/prepare.sql) · [Inspect the forecasting code](pipeline/forecast.py)

![SAKA national overview](docs/overview.png)

## Try it

On the configured Windows computer, double-click **Open SAKA.cmd**. The launcher starts a local server if necessary and opens [the dashboard](http://127.0.0.1:3163). The server listens only on this computer. To check the sources immediately, double-click **Refresh SAKA.cmd** and reload the dashboard when the command completes.

1. Choose 2025, Rice & corn and All regions. Compare the quarterly peaks and the area and yield effects in the harvest breakdown.
2. Click Central Luzon in the rankings, then open Crop production. Switch between the quarterly chart and the underlying table.
3. Open Forecasts and compare the model’s mean absolute error with the previous year. Try dry palay and yellow corn prices. Each series advances from its last reported period.
4. In Data explorer choose All years to inspect historical records, including partial years. Search filters the displayed table. The explorer export includes all five tables for the chosen year, region and crop.

## Start a fresh checkout

The application uses Next.js, TypeScript, Tailwind CSS, ECharts, ExcelJS and jsPDF. The supplied snapshot supports the app without Python or network access after installation. Tested with Node 24, npm 11 and Python 3.14.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd start -- -H 127.0.0.1 -p 3163
```

Use `npm.cmd run dev` for development. Stop the production process before rebuilding. The Windows launcher stores its process ID in `.work/server.id`.

## Refresh and validate

The Vercel demo uses a checked snapshot. Local refreshes do not change the public data. To prepare a new public version, run `npm.cmd run build:portfolio` and use the output path printed at the end. Copy `index.html`, `_next`, `map-license.txt`, `icon.svg` and `saka-preview.png` from that folder into the portfolio's `public/saka` folder and publish the reviewed changes. The static build uses the same React components and report code as the local server.

```powershell
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt
.\refresh.ps1
```

On other platforms, run `python pipeline/refresh.py` inside the environment. No API keys are required. For a new Windows installation, run `.\schedule.ps1` once to register **SAKA Data Refresh**. The task checks at 08:00 local time with catch-up enabled. It runs with the signed-in user's permissions. On this laptop the time zone is UTC+8. The dashboard server does not need to be open.

Scheduled and manual runs share the same lock and pipeline. See `data/refresh.log` and `Get-ScheduledTaskInfo -TaskName "SAKA Data Refresh"` for results. The app reads the verified snapshot on page load. A failed refresh preserves the previous version. A source revision that removes previously available values requires investigation before publication.

## Data and assumptions

| Source | Coverage and use |
|---|---|
| [PSA crop statistics](https://openstat.psa.gov.ph/PXWeb/api/v1/en/DB/2E/CS) | Production and harvested hectares from 1987. Published annual totals and quarterly observations are stored separately. The common dashboard window begins in 2010. |
| [PSA farmgate statistics](https://openstat.psa.gov.ph/PXWeb/api/v1/en/DB/2M/NFG) | Monthly and annual pesos per kilogram since 2010. Other-variety dry palay at 14% moisture and mature white and yellow corn are separate series. Interpret corn comparisons across the 2024 survey change with care. |
| [WFP rainfall estimates via HDX](https://data.humdata.org/dataset/phl-rainfall-subnational) | Adapted CHIRPS estimates, [CC BY](https://creativecommons.org/licenses/by/4.0/). Monthly totals require three final intervals. Annual totals require twelve months. National figures are pixel-weighted estimates over all 17 source regions, including NCR. |
| [Philippines JSON Maps](https://github.com/faeldon/philippines-json-maps) | PSGC 2026 Q3 regional outlines by James Faeldon. [MIT notice](public/map-license.txt). The conversion script preserves the selected source revision. |

PSA is the Philippine Statistics Authority. SAKA is an independent portfolio project. National rows and regional rows must be analyzed separately. Blank values indicate unavailable data. Actual zeroes remain zero. The app uses reported annual prices, which can differ from an arithmetic average of the months.

The map uses current outlines as a reference for historical totals. NCR has no matching crop series. Negros Island Region changed the Visayas boundaries in 2025. Sulu changed regional assignment in 2026. The pipeline drops rainfall comparisons where the polygons no longer match and withholds forecasts for affected regions. Climate correlations require five paired annual observations and do not identify causes.

## Reproducibility

- [Source extraction](pipeline/sources.py) selects PSA dimensions by their published labels. [Preparation](pipeline/transform.py) checks the geographic crosswalk and creates a SQLite table with unique keys. [SQL](pipeline/prepare.sql) calculates yield in metric tonnes per harvested hectare.
- [Validation](pipeline/refresh.py) checks regions, duplicates, dates, coverage and annual national totals against quarterly sums. A replacement JSON file is published atomically after the models pass availability checks.
- [Forecasting](pipeline/forecast.py) fits a standardized ridge regression to a continuous series with two recent lags, two seasonal lags and a trailing annual mean. Each historical test fits only on earlier observations. The test window includes up to 20 quarters or 24 months, with at least five years before the first test.
- The seasonal baseline repeats the same period last year. Prices also use the last month as a second benchmark. MAE is mean absolute error. RMSE is root mean squared error. The displayed range uses the 90th percentile of historical absolute model errors. It is descriptive, with no guaranteed coverage.
- [Case study script](pipeline/case_study.py) reproduces the national output changes. Revisions to source data may change the results. The app uses the next unreported period, which may already have ended.

![Historical evaluation of a yellow corn forecast](docs/forecast.png)

## Tests

Start the production server on port 3163 and use a second terminal. Browser tests use installed Chrome through Playwright. The report check requires the files generated by the browser tests.

```powershell
npm.cmd run typecheck
.venv/Scripts/python tests/pipeline_test.py -v
npm.cmd test
.venv/Scripts/python -m pip install openpyxl pypdf
.venv/Scripts/python tests/check_report.py
.venv/Scripts/python pipeline/case_study.py
```

The offline pipeline tests use temporary data for failure and update scenarios. Browser tests cover the eight views, region and time filters, mobile navigation, chart modes, map selection, forecast benchmarks, search and Excel/PDF downloads.
