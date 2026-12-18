# European Air Quality Forecasts — evaluation protocol, version 1.0

*Version 1.0, frozen 18 December 2026; code tag `v1.0` of the pipeline (commit `973743f8`). Author and operator: Nir Levy.*

---

## 1. Scope

- **Targets.** Hourly surface concentrations of NO₂, O₃, PM10 and PM2.5 at EEA background monitoring stations, in µg/m³.
- **Benchmark.** The CAMS-MOS station-level forecast (Copernicus Atmosphere Monitoring Service, Atmosphere Data Store, doi:10.24381/2cce4067). CAMS-MOS is produced from 06:30 UTC; this is stated beside the nominal lead times.
- **Reference.** The raw CAMS regional ensemble at the station, as published by CAMS in the same dataset as CAMS-MOS (type "raw"; §7).
- **Contender: PR30** (pooled recalibration, 30-day window), run by the service and defined by code tag `v1.0` of the service's pipeline. For each pollutant and slot, and for each target time *t*, an ordinary least-squares regression of (observation − CAMS-MOS) on {1, RAW, CAMS-MOS} is fitted, pooled over all sampling points, on the matched records whose valid time lies in [*t* − 30 d − 48 h, *t* − 48 h), with a ridge term of 10⁻⁶; the forecast is CAMS-MOS plus the fitted value. If fewer than 200 records are available, one fit on all history records is used (fallback, reported daily). RAW is the CAMS regional ensemble's (gridded, 0.1°) 40-km neighbourhood mean around the station, with weights exp(−d / 20 km), from the 00 UTC run of the issue day, retrieved at lock time (§5). PR30 is the method of the operator's manuscript (Levy 2026), where it is evaluated retrospectively for 2025 and in a pre-registered 2026 holdout; it is called G in the registered protocols of that work (OSF 2ehj9, zce98).
- **Secondary series, not scored.** The service also computes and locks 30d-RBC, a 30-day per-station rolling bias correction, every day with the same lock: for each sampling point, pollutant and slot and each target time *t*, CAMS-MOS plus the unweighted mean of (observation − CAMS-MOS) over that sampling point's matched records of the same slot whose valid time lies in [*t* − 30 d − 48 h, *t* − 48 h), with no forecast where that window is empty. It is not scored, labelled or ranked under version 1; it is kept as a simple per-station baseline. Nothing run by the service is added or changed inside a reporting period.
- **Slots scored.** From the 00 UTC issue: A, 16 h ahead for 16 UTC; B, 40 h ahead for 16 UTC; C, 24 h ahead for 00 UTC; D, 48 h ahead for 00 UTC. A cell is a pollutant × slot pair; there are 16.
- **Captured and locked but not scored.** The full 0–96 h hourly range of the benchmark and the reference, the 30d-RBC series, and PR30's RAW input.

## 2. Inclusion criteria

A forecast or country enters only if (1) the forecast is free, public, retrievable by machine and locked at issue time; (2) it is a credible reference; (3) observations are free, public, retrievable by machine and are measurements; (4) forecast and observations exist for at least three stations in the country. Contenders must meet (1) and (4).

## 3. Panel

The panel is the frozen station table `pipeline/data/station_map.csv` (13,906 EEA sampling points linked to CAMS station codes, built from the operator's research copy of the EEA station metadata, December 2025; §7; SHA-256 `95c0deaa8630abd4bd438e9925003036737e29afae27cb2f7f1cf3819fbfcc2e`). PR30's RAW is computed for the CAMS stations of the frozen table `pipeline/data/archive_stations_v1.csv` (5,081 stations, SHA-256 `a30afbdefe0613551b5d6dcfe72ed2844806df4dda0115fb50aa39abb975d437`, identical to the station table of the CAMS ensemble archive used in the manuscript). Both are published with the protocol and change only with a new protocol version.

Each day, for each cell, the comparison set is the sampling points of the panel that have an observation, a CAMS-MOS value and a PR30 forecast. Because CAMS-MOS is produced almost only at background stations, the comparison set is in practice background stations (on 24 Nov 2026: 1,814 stations in 30 countries, 6 of about 4,500 sampling points of other types). No further filter by station type or by number of stations per country is applied; the 30-station floor per cell and day (§8) prevents a small set from standing in for Europe.

## 4. Pre-registration and versions

Before the first locked day the specification is frozen: this document, the panel tables, and the code tag `v1.0` (lock, contender and scoring code). It is registered at OSF before the first locked day, with version, date and SHA-256 hash; the OSF registration is the proof of pre-registration. It is published on the site, with the same hash, at launch. Changes only by a new version; earlier results stand. A changelog records versions and CAMS system upgrades.

**Scope of version 1.** Version 1 covers the service's own contender only. Outside entries are accepted from version 2, whose submission rules are published before the first outside entry is accepted. The intended rules are in Annex A; they are not part of version 1.

## 5. Locking and release

- **Manifest.** One manifest per issue date with the SHA-256 hash of every locked file, committed to a public repository by the hosted CI runner and stamped with an OpenTimestamps proof. The locked files are: the CAMS archive and table, the CAMS slot table, the PR30 forecast file (designated in the manifest as the contender), PR30's RAW for the issue day (`raw40_<D>.csv.gz`), the 30d-RBC file, and the lock-time observation tail. The manifest also records the SHA-256 and size of the gridded ensemble file from which RAW was computed (the grid file itself is not kept), the key and SHA-256 of every history RAW file used (§7), and the SHA-256 of every frozen observation file used.
- **RAW at lock time.** The lock requests the 00 UTC gridded CAMS regional ensemble of the issue day (NO₂, O₃, PM10, PM2.5; lead times 16, 24, 40 and 48 h) from the Atmosphere Data Store once CAMS-MOS is complete. No such request starts after 13:30 UTC.
- **Deadline:** the manifest timestamp must precede 14:00 UTC on the day of issue.
- **Release.** Forecast files (CAMS archive, table and slot table, the PR30 and 30d-RBC files, PR30's RAW file, the manifest and its proofs) are released once their last target time has passed. Observations are not released (§7).
- Submission mechanics for outside entrants: not part of version 1; see Annex A.

## 6. Roles and the switch rule

The service is referee and sole contender at launch. When the first external team submits, or the first sponsor or paying user appears, the service's model becomes a labelled reference baseline: shown, unranked, without labels. The service never sells a forecast in an evaluation it referees. Because outside entries start with version 2 (§4), the switch on a first submission takes effect under version 2. The contender is the method of the operator's manuscript (Levy 2026); this is disclosed on the site and in the registration.

## 7. Observations, locking rules and contender inputs

- **Observation snapshot.** The scoring truth is taken from one frozen file per calendar day (UTC). An hourly EEA value is labelled with the end of its averaging hour, so calendar day X holds the labels 00:00 to 23:00 of X. The file for day X is created once, at the first daily service run on day X+3 (the run starts at 07:07 UTC or later, so the last hour of X is at least 56 h old), from the EEA up-to-date (unverified) hourly values of the sampling points of the frozen station table, after the fixed quality rules below. It is stored write-once; its SHA-256 and the freezing time are recorded, and the file is never replaced. A target time (00 or 16 UTC) on day X is scored from this file once it exists; later revisions of EEA data do not enter any score. If a daily run fails, the missing day is frozen at the next successful run; such days (`catch_up`) are scored like any other day, and their age at freezing is published with the score.
- **Contender window.** PR30's and 30d-RBC's 30-day windows are built from the frozen days up to D−3, plus a lock-time tail: the three values labelled 00:00 and 16:00 on D−2 and 00:00 on D−1, as available when the forecast for issue day D is locked. These are exactly the contenders' observation inputs newer than D−3, because the window ends 48 h before each slot's valid time (for slot D, valid 00:00 on D+2, the newest value used is labelled 00:00 on D−1). The tail is stored with the lock and its SHA-256 is listed in the lock manifest, as is the SHA-256 of every frozen daily file used. The tail is used only for the contender window and never for scoring. CAMS-MOS values of the window come from the slot tables locked on issue days D−32 to D−1 (before the first locked day: from forecasts retrieved after the fact, which are never scored).
- **History RAW.** PR30's window needs RAW of issue days D−32 to D−2. It is taken from each history day's own locked RAW file; where none exists (days before the RAW step was introduced), from the service's RAW extract of the CAMS ensemble archive, made once per day after checking the archive file's SHA-256 against the archive manifest. History records without RAW are left out of the fit and the days are listed in the manifest; nothing is filled in.
- **Backfilled history.** Frozen observation files created by the one-off bootstrap (the 33 days before the first daily freeze) are marked `backfilled` with their retrieval time. They are history for the contender window only and are not scored.
- **Quality rules,** fixed in advance: validity flag positive; unit µg/m³; one-hour averaging period; not a missing-data sentinel (−9900, −999, −100, −99); value at least −2; value at most 1000 (NO₂, PM10) or 500 (O₃, PM2.5). Duplicate records for a sampling point and hour are averaged. The manuscript's registered quality control (Levy 2026, Sect. 2.2) also removed observations above a fixed top-1 % cut and runs of at least 12 identical hourly values; both are left out of live scoring. The cut is left out because a cut for live data would depend on data not yet seen, because it removes genuine high-concentration episodes, and because it changes the fitted correction as well as the scoring sample (Levy 2026, Sect. 3.3). Check on 15 Nov 2026 (`pipeline/analysis/validate_eea_rules.py`): for LU, DK, SE and SK, 99.6 to 100 % of the station-hours of the operator's 2024–2025 research files are reproduced with identical values. For EE the local raw file is a later verified delivery and the values differ from the research files' in almost every hour, which shows that up-to-date and verified data can differ materially; this is why both are reported (periodic reports, §10).
- **Station link.** Sampling point to CAMS station through the station EoI code, using the frozen table (§3). Sampling points not in the table are not scored. Every sampling point of the operator's 2024–2025 research panels is in it.
- **Unit of observation.** The EEA sampling point, with its country prefix removed. The hourly value is assigned to the end of its averaging hour, UTC. Where a station has more than one sampling point for a pollutant (776 of about 13,100 station-pollutant pairs in the frozen table) each is scored separately against the same forecast. In the 2024–2025 research panel two sampling points report for the same station and hour in about 0.1 % of station-hours (one station, NO₂ and O₃; none for particulates), so the choice has no practical effect on scores.
- **Raw reference.** The station value of type "raw" that CAMS publishes in the same dataset as CAMS-MOS, not a value computed by this service from the gridded ensemble. (PR30's RAW, the 40-km neighbourhood mean, is a contender input, not the reference.)
- Periodic reports re-score on verified data and give both. Observations are not republished until the EEA confirms terms; retrieval scripts are.
- **Lock deadline:** 14:00 UTC on the issue day. A day whose manifest reaches the store after the deadline counts as not locked and is not scored; the store's own write time decides.
- **Completeness of a lock.** CAMS publishes a day's forecast in stages. A day is complete when the benchmark archive covers lead times up to hour 95 **and** RAW of the issue day exists for all four pollutants at all four lead times. Before 13:07 UTC an incomplete day is not locked and the next scheduled run retries. From 13:07 UTC whatever exists is locked and marked partial: benchmark slots without any row are listed as missing slots and not scored; pollutant–slot cells without RAW are listed and have no PR30 forecast (§8). There is no manual override, and nothing is imputed: RAW is never replaced by the station raw value, by CAMS-MOS or by 30d-RBC.
- **Rows forecast.** PR30 forecasts every sampling point of the panel that has a CAMS-MOS value and RAW for the issue day; a sampling point without RAW gets no PR30 forecast for that slot and day and is not in that day's comparison set (as is a sampling point without a CAMS-MOS value). The rule depends only on information available at lock time, is fixed here and is not chosen day by day; the share of benchmark rows without a PR30 forecast is reported daily. 30d-RBC (secondary) gives no forecast where its window has no matched record.
- **Coverage of the comparison set.** On some issue days CAMS-MOS publishes no values for whole countries, while observations for those stations exist. ECMWF confirmed (Kevin Marsh, 24 Nov 2026) that such missing values cannot be provided afterwards. Those stations are not in that day's comparison set, nothing is filled in, and the daily count of scored sampling points per country is shown on the board.

## 8. Daily scores

For cell *c*, forecast *k*, day *t*: L(k,c,t) is the mean over reporting stations of the squared error (absolute error for MAE). All forecasts in a comparison are scored on the same stations.

- **Floor:** a day is scored for a cell only if at least 30 stations report; otherwise it is recorded and left out for every forecast.
- **Missed contender cell.** A cell of a locked day for which PR30 has no forecast at all (RAW of the issue day missing for that pollutant and slot, §7) is left out for every forecast and recorded on the board, like a missed benchmark slot. PR30 is never replaced by another forecast.
- **Missed benchmark day:** left out for every forecast and recorded.
- Daily relative difference: r(t) = (L_b − L_k) / (L_b + L_k), in [−1, 1], positive when the contender is better.
- The board shows descriptive RMSE and MAE (means of daily values) every day.

## 9. Live inference

### 9.1 Unit

The live sequence runs on **7-day block means**, not on days. Blocks run Monday to Sunday, UTC, by target date. A block counts if at least four of its days were scored. Reason: daily values are strongly persistent (lag-1 autocorrelation about 0.5 per cell, 0.75 for the aggregate), and on daily values a contender with no long-run advantage would earn a label in roughly 9 % of years and 23 % of three-year spans at a nominal 5 %. With 7-day blocks the simulated rate is 0.1 % over three years (`DESIGN_ANALYSIS_V2_2026-11-15.md`).

### 9.2 Quantity

- Per cell: x_c(b) = mean over the scored days of block *b* of r(t).
- Aggregate: x(b) = equal-weighted mean over the 16 cells of x_c(b), cells without a counted block omitted and the count recorded.
- **Clip:** block values are clipped at ±0.15 before use. The clip was fixed (15 Nov 2026) before PR30 was chosen as the contender; on the manuscript's 2025–2026 data it affects 6–12 % of PR30's cell-weeks, and it can only make a label harder to earn.

### 9.3 Estimand

The running average of the conditional means of the clipped block value, each conditioned on all blocks scored before it (Choe & Ramdas 2024). Stated on the site as: how far ahead the contender has been, on average, over the period monitored. No lag-aware construction is used.

### 9.4 Test and interval

- **Label test:** one-sided mixture e-process against "the running average has been at most zero at every time so far" (Choe & Ramdas 2024, Theorem 3): the average over a fixed grid of λ of exp(λ·Σx − ψ_E,c(λ)·V), with c = 0.30, V the running sum of squared deviations from the mean of earlier blocks, and λ at fractions 0.01, 0.02, 0.04, 0.08, 0.15, 0.25, 0.4, 0.6, 0.8 of 1/c. The grid is fixed here and not tuned. Improvement is declared when the e-process reaches 20 (level 5 %).
- **Interval shown:** two-sided 95 % empirical-Bernstein confidence sequence with the stitched boundary of Howard et al. (2021), Theorem 1, η = 2, s = 1.4, starting point m = 0.0015 for the aggregate and 0.0060 for a cell, which is 30/7 times the variance of the clipped weekly block values of PR30 against CAMS-MOS in the manuscript's 2025 evaluation (Levy 2026; aggregate 0.000351; median cell 0.00139). These values were set before the record, from 2025–2026 data, as a planning assumption; they affect only where the boundary is tightest, not its coverage. A block enters the sequence only when its week is complete, that is once the scoring run for Sunday 16 UTC has had its turn, so a block value never changes after first use.
- No asymptotic interval on the board.
- **Period explorer:** the leaderboard lets a visitor choose a period and shows descriptive scores and a block-bootstrap interval for it, labelled as reliable only for a period chosen in advance. It confers no label.

### 9.5 Labels and cells

- Labels rest on the aggregate only.
- Cells: the 16 cell e-processes, same unit and construction, with e-BH at a 5 % false discovery rate (Wang & Ramdas 2022). Informational.
- Cell discoveries are those of e-BH applied to the current cell e-values. The false-discovery guarantee holds for the set shown at any one time, not for every cell ever flagged; a cell may lose a discovery later. The board shows the current set.

### 9.6 Sequences and replication

- The cumulative sequence starts at the contender's first counted block and never restarts.
- **Verified Improvement:** the cumulative aggregate e-process has reached 20.
- **Competition Winner:** best descriptive RMSE in a completed reporting period among ranked forecasts; not shown with fewer than two.
- Reporting periods: April–September and October–March. Entry at the start of any period. The first period runs from the first locked day to the end of the reporting period in which it falls, and may therefore be short; no Competition Winner is named for it. The cumulative sequence (Verified Improvement) is not affected.

### 9.7 Stated power

Planning assumption only (these data were seen before this protocol and are not part of the record): replaying the test of §9.4 on PR30 against CAMS-MOS over the manuscript's all-observations evaluations (Levy 2026), the aggregate e-process reached 20 after 27 weeks in 2025 and after 39 weeks in 2026 (weekly mean clipped aggregate 0.066 and 0.052). With an effect like 2026's, a label would therefore take most of a year; smaller effects, such as those for PM2.5 at the longer leads, would not be established within a year. The site states that the absence of a label is not evidence of equal performance.

## 10. Periodic reports

At the end of each reporting period: paired daily differences; a Diebold–Mariano-type statistic with HAC variance as a cross-check; Benjamini–Hochberg and Benjamini–Yekutieli across a listed family.

Bootstrap, fixed in advance: circular moving-block bootstrap of days; block length 14 days, with 7 and 28 days as sensitivity analyses; whole days are resampled with all 16 cells together, so dependence between cells is kept for the aggregate and for BH and BY; 10,000 resamples; two-sided 95 % percentile intervals; the random seed is fixed in the report code and published with it. Reason for moving rather than stationary blocks: for the same expected block length the moving-block variance estimator has the smaller mean squared error (Lahiri 1999). A station-clustered bootstrap is shown for comparability with the manuscript (Levy 2026) and labelled as not accounting for same-day dependence between stations.

## 11. Scoring not yet specified

Exceedances of EU limit and alert values, daily means, daily maximum 8-hour ozone, probabilistic scores, longer horizons. Each needs its own specification before use.

## 12. Verification of the inference code

The code agrees with Howard et al. (2021) Theorem 1 (eq. 8, as proved in Appendix A.1), Choe & Ramdas (2024) Theorems 2 and 3, and Wang & Ramdas (2022) eq. (1), and with the first author's package `confseq` 0.0.11 to 10⁻¹⁴ (22 Nov 2026; `VERIFICATION_INFERENCE_FORMULAS_2026-11-22.md`). PR30's lock-time implementation equals the shadow implementation validated against the registered G of OSF 2ehj9 (Levy 2026) for October 2026 (439,711 station-hours, largest difference 6.1 × 10⁻¹⁰ µg/m³, `pipeline/analysis/validate_shadow_g.py`), and its RAW equals the CAMS ensemble archive's extraction (`pipeline/tests/test_capture_raw.py`).

## 13. References

- Benjamini Y, Hochberg Y (1995) Controlling the false discovery rate: a practical and powerful approach to multiple testing. *J R Stat Soc B* 57:289–300. doi:10.1111/j.2517-6161.1995.tb02031.x
- Benjamini Y, Yekutieli D (2001) The control of the false discovery rate in multiple testing under dependency. *Ann Stat* 29:1165–1188. doi:10.1214/aos/1013699998
- Choe YJ, Ramdas A (2024) Comparing sequential forecasters. *Oper Res* 72(4). doi:10.1287/opre.2021.0792 (checked against arXiv:2110.00115v6, Theorems 2 and 3, 22 Nov 2026)
- Howard SR, Ramdas A, McAuliffe J, Sekhon J (2021) Time-uniform, nonparametric, nonasymptotic confidence sequences. *Ann Stat* 49(2):1055–1080. doi:10.1214/20-AOS1991 (checked against arXiv:1810.08240v9, Theorem 1 and Theorem 4, 22 Nov 2026, and numerically against `confseq` 0.0.11)
- Lahiri SN (1999) Theoretical comparisons of block bootstrap methods. *Ann Stat* 27:386–404. doi:10.1214/aos/1018031117
- Levy N (2026) Recalibration improves CAMS-MOS air quality forecasts across Europe. Preprint, SSRN, https://ssrn.com/abstract=7701024 (version 2; not peer reviewed); supersedes version 1, which used a mislabelled benchmark. Data and code: Zenodo, version 2.0, doi:10.5281/zenodo.23914004. Registered protocols: OSF 2ehj9 (2026 holdout), OSF zce98 (prospective test, January–June 2027).
- Wang R, Ramdas A (2022) False discovery rate control with e-values. *J R Stat Soc B* 84:822–852. doi:10.1111/rssb.12489
- CAMS-MOS and CAMS regional ensemble: Copernicus Atmosphere Monitoring Service, Atmosphere Data Store, doi:10.24381/2cce4067 and the dataset `cams-europe-air-quality-forecasts`.

DOIs checked to resolve (Crossref, DataCite) on 7 Dec 2026.

## 14. Start of the record

- **Readiness:** seven consecutive issue days — one full Monday-to-Sunday cycle — locked completely and on time by the scheduled trigger (the service's Cloudflare Worker), without manual help, under the lock-path code to be frozen (capture, completeness check including RAW, observation freeze, contenders, manifest, timestamp), with no history day of PR30's window without RAW. A partial, late or manually started lock, or a missed day, restarts the count. A change to the lock path, or to the software versions it installs, restarts it too. Additions that run after the lock (publication of manifests and scores, the board, the site) do not restart it, provided they have run in dry-run mode on at least the last five days of the count.
- **Freeze:** after the seventh such day, this document, the panel tables and the code tag `v1.0` are frozen and hashed.
- **Registration:** at OSF, before the first locked day.
- **First locked day:** the first Monday after registration, so that the first 7-day block (§9.1) is complete. The record starts that day; there is no backfill. Dry-run locks made before it are never scored as part of the record.
- **Public commitments repository:** exists before the first locked day (§5).

## Annex A. Intended rules for outside entrants (version 2; not part of version 1)

- **Submission:** one file per issue date with columns `issue_date, station_id, pollutant, slot, valid_time_utc, value_ugm3`; its hash committed before the deadline in the public commitments repository; the file delivered within seven days of the last target time. Provisional until tested with a real entrant.
- **Missed contender day:** scored with the contender's most recent locked forecast for the same target time; if none within 96 h, the raw ensemble. Marked on the board. No label for a period with more than 10 % missed days.
- **Rows forecast:** a contender's rule for where it forecasts is fixed in its registration and may not be chosen day by day; comparisons use the rows where both forecasts exist.

## Changelog

- **v0** (14 Nov 2026): first draft (`PROTOCOL_DRAFT_v0.md`).
- **v1 drafts** (15–24 Nov 2026): 7-day blocks and clip (15 Nov); 30d-RBC reimplemented and checked (15 Nov); station table and quality rules (15 Nov); deadline mechanism (17 Nov); missing-countries coverage (18 Nov, wording 24 Nov); completeness of a lock (21 Nov); observation snapshot, contender window, bootstrap, scope of v1, start rules (22 Nov); formula verification (22 Nov); panel = frozen station table (24 Nov).
- **v1.0 candidate** (7 Dec 2026):
  - Contender changed from 30d-RBC to PR30 (the pooled recalibration, G of the registered protocols), locked with the issue day using RAW retrieved at lock time; 30d-RBC kept as a locked, unscored secondary series (decisions of 7 Dec 2026).
  - Completeness of a lock includes RAW of the issue day; missed contender cells defined (§7, §8); rows-forecast rule fixed for PR30.
  - CS starting points m recomputed for PR30 by the rule already stated (§9.4); stated power restated for PR30 (§9.7).
  - Readiness count set to 7 consecutive days (one full weekly cycle), 7 Dec 2026; software versions of the lock pinned and part of the lock path.
  - 7 Dec 2026: decisions on m, clip, rows-forecast rule, missed contender cells, software versions in the lock path.
  - Lock-path code changes after the v1 drafts, all before the readiness count of this version: pipeline commits `4b60111` (store kind "shadow"), `0ae3f58` (numpy/pandas/pyarrow pinned), `7846d19` and `5e56c53` (RAW step, PR30 as locked contender, all packages and Python 3.12.16 pinned, one datetime representation), `5ae12ec` (the lock started only by the Worker), `973743f8` (merge of PR #1: the OpenTimestamps client pinned in `requirements-ots.txt`, installed by the timestamp step of `lock-day.yml`; 10 Dec 2026; the readiness count restarted with it and was met on 11–17 Dec 2026). After-the-lock additions: `0bedeb9` (records branch, per-country counts), `591f2e3` (release of forecast files), `59f44bd` (board daily rows), `c3e5964` (shadow series fix).
  - 7 Dec 2026 (late evening): one reference for the operator's work, Levy 2026 (version 2 of SSRN 7701024, which supersedes version 1 and its mislabelled benchmark); the former Levy 2026a and 2026b and every "founding paper" mention removed. 30d-RBC defined in full (§1). §7: the omitted top-1 % cut and run check now refer to the manuscript's registered quality control, with the reasons. Provenance of the station table and the EEA-rules check worded without the earlier paper. No rule changed.
  - For the freeze: docstrings in eaqf/ refer to the earlier evaluation as provenance; its results are superseded (Levy 2026 Sect. 2.6).
