# European Air Quality Forecasts

Website for the *European Air Quality Forecasts* — an independent,
prospective evaluation service for operational air-quality forecasts in Europe.

Benchmark: the Copernicus Atmosphere Monitoring Service station-level
forecast (CAMS-MOS). Observations: EEA station network.

## Local development

```
npm install
npm run dev
```

Development server: http://localhost:4321

## Build

```
npm run build
```

Static output goes to `dist/`.

## Project layout

- `src/pages/` — one file per URL: home (the results), leaderboard (the same results at their earlier address), protocol, evidence, data, participate, about.
- `src/layouts/BaseLayout.astro` — shared HTML shell (head, header, footer).
- `src/components/` — results, header, footer, status band, the contender's paper card and the correction note.
- `src/scripts/results.js`, `src/lib/board.js` — charts, tables and the headline rule of the results.
- `src/data/site.ts` — site-wide facts and switches (contender, record start, preprint and deposit status).
- `src/styles/global.css` — design tokens and typography.
- `public/` — static assets served as-is (favicon, robots.txt).

The site address is `https://aqforecasts.com` (`astro.config.mjs`). The plan and status of the
rebuild are in `../planning/WEBSITE_PLAN_2026-11-14.md`.

## Related documents

The concept paper lives in `../concept/`. The contender's paper (PR30) is posted as
version 2 of the SSRN preprint https://ssrn.com/abstract=7701024 (version 1, which used a
mislabelled benchmark, is superseded); its data and code are on Zenodo
(doi:10.5281/zenodo.23914004, version 2.0). This repository contains only the website
source.
