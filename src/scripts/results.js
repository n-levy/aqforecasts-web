// Draws the results page from the JSON that Results.astro embeds.
// Every chart and table follows one selection, except the registered test and
// the locking record, which always cover the whole record.
import { COUNTRY, POLLUTANT, POLLUTANTS, SLOT, SLOTS, num, signed } from '../lib/board.js';

const source = document.getElementById('r-data');
if (source) start(JSON.parse(source.textContent));

function start(data) {
  document.documentElement.classList.add('js');
  const $ = (id) => document.getElementById(id);
  const mean = (v) => v.reduce((s, x) => s + x, 0) / v.length;
  const dayNo = (iso) => Date.parse(`${iso}T00:00Z`) / 864e5;
  const isoDay = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
  const monday = (n) => n - ((n + 3) % 7);
  const pretty = (iso, year = false) => new Date(`${iso}T00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', timeZone: 'UTC', ...(year ? { year: 'numeric' } : {}),
  });
  const K = data.contender;
  const d = data.daily;
  const records = d.date.map((date, i) => ({ date, cell: d.cell[i], n: d.n[i], b: d.rmse_b[i], k: d.rmse_k[i] }));
  const dates = [...new Set(d.date)].sort();
  const first = dates[0];
  const last = dates[dates.length - 1];
  const allCells = [...new Set(d.cell)];
  const everything = { pollutant: 'all', time: 'all', lead: 'all', view: 'gain', from: first, to: last };
  const state = { ...everything, table: 'scores' };

  const chosen = (cell) => {
    const [p, s] = cell.split('_');
    return (state.pollutant === 'all' || state.pollutant === p)
      && (state.time === 'all' || state.time === SLOT[s].time)
      && (state.lead === 'all' || state.lead === SLOT[s].lead);
  };
  const inPeriod = (r) => r.date >= state.from && r.date <= state.to;

  // Means of daily values and the gain from them, per cell.
  function byCell(rows) {
    const groups = {};
    for (const r of rows) (groups[r.cell] ??= []).push(r);
    return Object.fromEntries(Object.entries(groups).map(([cell, g]) => {
      const b = mean(g.map((r) => r.b));
      const k = mean(g.map((r) => r.k));
      return [cell, { days: g.length, n: mean(g.map((r) => r.n)), b, k, gain: 100 * (1 - k / b) }];
    }));
  }

  // One point per day: the mean over the chosen cells of the daily gain.
  function byDay() {
    const wanted = allCells.filter(chosen).length;
    const groups = {};
    for (const r of records) if (inPeriod(r) && chosen(r.cell)) (groups[r.date] ??= []).push(r);
    return Object.keys(groups).sort().map((date) => {
      const g = groups[date];
      return {
        date, x: dayNo(date), cells: g.length, partial: g.length < wanted,
        gain: mean(g.map((r) => 100 * (1 - r.k / r.b))), b: mean(g.map((r) => r.b)), k: mean(g.map((r) => r.k)),
      };
    });
  }

  // Fixed seed, so the same period always gives the same interval.
  function rng(seed) {
    return () => {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Circular moving-block bootstrap of the mean; [lower, upper] or null under 14 days.
  function interval(x, resamples = 2000) {
    const n = x.length;
    if (n < 14) return null;
    const block = n >= 28 ? 14 : 7;
    const rand = rng(20261207);
    const means = [];
    for (let b = 0; b < resamples; b++) {
      let sum = 0;
      let k = 0;
      while (k < n) {
        const at = Math.floor(rand() * n);
        for (let j = 0; j < block && k < n; j++, k++) sum += x[(at + j) % n];
      }
      means.push(sum / n);
    }
    means.sort((a, b) => a - b);
    return [means[Math.floor(0.025 * resamples)], means[Math.ceil(0.975 * resamples) - 1]];
  }

  let points = [];
  let countries = [];
  let plot = null; // geometry of the main chart, for the pointer

  function update() {
    if (state.pollutant === 'all') state.view = 'gain';
    points = byDay();
    controls();
    summary();
    heat();
    test();
    coverage();
    table();
  }

  function controls() {
    for (const group of document.querySelectorAll('.results [data-group]')) {
      const name = group.dataset.group;
      for (const b of group.children) {
        const on = name === 'quick' ? isQuick(Number(b.dataset.v)) : state[name] === b.dataset.v;
        b.setAttribute('aria-pressed', String(on));
        if (b.dataset.v === 'rmse') {
          b.disabled = state.pollutant === 'all';
          b.title = b.disabled ? 'Choose one pollutant first: errors of different pollutants cannot be averaged' : '';
        }
      }
    }
    $('r-from').value = state.from;
    $('r-to').value = state.to;
  }
  const quickStart = (days) => (days ? isoDay(Math.max(dayNo(first), dayNo(last) - days + 1)) : first);
  const isQuick = (days) => state.to === last && state.from === quickStart(days)
    && (!days || dayNo(last) - dayNo(first) + 1 > days);

  function summary() {
    const what = state.pollutant === 'all' ? 'All pollutants' : POLLUTANT[state.pollutant];
    const when = state.time === 'all' ? 'both times' : `${state.time}:00 UTC`;
    const lead = { all: 'all lead times', 1: '16–24 h ahead', 2: '40–48 h ahead' }[state.lead];
    $('r-selection').textContent = `${what}, ${when}, ${lead}. ${pretty(state.from, state.from.slice(0, 4) !== state.to.slice(0, 4))} to ${pretty(state.to, true)}, ${points.length} scored ${points.length === 1 ? 'day' : 'days'}.`;
    const gainView = state.view === 'gain';
    $('r-title').textContent = gainView ? `${K}'s error compared with CAMS-MOS's, day by day` : 'Forecast error (RMSE, µg/m³)';
    $('r-key-contender').textContent = gainView ? `${K} has the lower error` : K;
    $('r-key-benchmark').textContent = gainView ? 'CAMS-MOS has the lower error' : 'CAMS-MOS';

    const complete = points.filter((p) => !p.partial);
    const used = (complete.length ? complete : points).map((p) => p.gain);
    const average = used.length ? mean(used) : NaN;
    const ci = interval(used);
    if (!used.length) {
      $('r-number').textContent = '–';
      $('r-number-text').textContent = 'No scored day in this selection.';
    } else {
      $('r-number').textContent = `${num(Math.abs(average))} %`;
      const over = complete.length && complete.length < points.length ? ` over the ${complete.length} complete days` : '';
      $('r-number-text').textContent = `${average >= 0 ? 'lower' : 'higher'} RMSE for ${K} on average${over}. `
        + (ci ? `95 % interval ${num(ci[0])} to ${num(ci[1])} %.` : 'No interval yet: it needs 14 such days.');
    }
    $('r-note').textContent = (complete.length && complete.length < points.length
      ? 'Paler columns: days on which not all chosen comparisons could be scored. They are left out of the average. ' : '')
      + 'Drag across the chart to zoom into a period. This view is descriptive, and an interval is valid only for a period chosen before looking at the results.';
    chart(average, ci);
  }

  function ticks(lo, hi) {
    const step = [0.5, 1, 2, 5, 10, 20, 50].find((s) => (hi - lo) / s <= 6) ?? 100;
    const out = [];
    for (let t = Math.ceil(lo / step) * step; t <= hi + 1e-9; t += step) out.push(Number(t.toFixed(2)));
    return out;
  }

  // Weekly means once a day would be narrower than 4 px.
  function weekly(rows) {
    const groups = {};
    for (const p of rows) (groups[monday(p.x)] ??= []).push(p);
    return Object.values(groups).map((g) => {
      const full = g.filter((p) => !p.partial);
      const use = full.length ? full : g;
      const avg = (key) => mean(use.map((p) => p[key]));
      return { date: g[0].date, end: g[g.length - 1].date, x: avg('x'), gain: avg('gain'), b: avg('b'), k: avg('k'), cells: Math.max(...g.map((p) => p.cells)), partial: !full.length };
    });
  }

  function chart(average, ci) {
    const svg = $('r-chart');
    const width = svg.clientWidth;
    const height = width < 600 ? 300 : 380;
    svg.setAttribute('height', height);
    if (!points.length || !width) { svg.innerHTML = ''; plot = null; return; }
    const gainView = state.view === 'gain';
    const left = 46, right = gainView ? 12 : 78, top = 14, bottom = 30;
    const from = dayNo(state.from);
    const days = dayNo(state.to) - from + 1;
    const inner = width - left - right;
    const byWeek = inner / days < 4;
    const shown = byWeek ? weekly(points) : points;
    const sx = (x) => left + ((x - from + 0.5) / days) * inner;
    const values = gainView ? shown.map((p) => p.gain) : shown.flatMap((p) => [p.b, p.k]);
    let lo = Math.min(0, ...values);
    let hi = Math.max(0, ...values);
    if (gainView) { lo = Math.min(lo * 1.15, -1); hi = Math.max(hi * 1.12, 4); } else hi *= 1.12;
    const sy = (y) => top + ((hi - y) / (hi - lo)) * (height - top - bottom);

    let s = '';
    for (const t of ticks(lo, hi)) {
      s += `<line x1="${left}" x2="${width - right}" y1="${sy(t)}" y2="${sy(t)}" stroke="${t === 0 ? '#506070' : '#e3e9ee'}"/>`
        + `<text x="${left - 8}" y="${sy(t) + 4}" text-anchor="end">${num(t, t % 1 ? 1 : 0)}${gainView ? ' %' : ''}</text>`;
    }
    const step = Math.max(1, Math.ceil(days / (inner / 72)));
    for (let i = 0; i < days; i += step) s += `<text x="${sx(from + i)}" y="${height - 8}" text-anchor="middle">${pretty(isoDay(from + i))}</text>`;

    if (gainView) {
      if (ci) s += `<rect x="${left}" width="${inner}" y="${sy(ci[1])}" height="${sy(ci[0]) - sy(ci[1])}" fill="#10202f" opacity="0.09"/>`;
      const w = Math.min(72, Math.max(1.5, (inner / days) * (byWeek ? 5.6 : 0.78)));
      for (const p of shown) s += column(sx(p.x) - w / 2, sy(0), sy(p.gain), w, p);
      s += `<line x1="${left}" x2="${width - right}" y1="${sy(average)}" y2="${sy(average)}" stroke="#10202f" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round"/>`;
      if (shown.length < 40) s += `<text class="strong" x="${width - right}" y="${sy(average) - 8}" text-anchor="end" style="paint-order:stroke;stroke:#fff;stroke-width:5px">Average ${num(average)} %</text>`;
    } else {
      for (const [key, color] of [['b', 'cm'], ['k', 'pr']]) {
        s += `<path d="${shown.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x)} ${sy(p[key])}`).join('')}" fill="none" stroke="var(--${color})" stroke-width="2.5" stroke-linejoin="round"/>`;
        if (shown.length < 40) for (const p of shown) s += `<circle cx="${sx(p.x)}" cy="${sy(p[key])}" r="4.5" fill="var(--${color})" stroke="#fff" stroke-width="2"/>`;
      }
      const end = shown[shown.length - 1];
      let yb = sy(end.b);
      let yk = sy(end.k);
      if (Math.abs(yb - yk) < 16) { const mid = (yb + yk) / 2; const up = yb <= yk ? -8 : 8; yb = mid + up; yk = mid - up; }
      s += `<text class="strong" x="${sx(end.x) + 10}" y="${yb + 4}">CAMS-MOS</text><text class="strong" x="${sx(end.x) + 10}" y="${yk + 4}">${K}</text>`;
    }
    svg.innerHTML = `${s}<rect id="r-brush" y="${top}" height="${height - top - bottom}" width="0" fill="var(--pr)" opacity="0.15"/>`;
    plot = {
      shown, sx, width,
      dayAt: (px) => Math.max(from, Math.min(from + days - 1, Math.floor(from + ((px - left) / inner) * days))),
    };
  }

  // A column with a rounded end, anchored at zero.
  function column(x, zero, y, w, p) {
    const up = p.gain >= 0;
    const h = Math.max(1, Math.abs(zero - y));
    const r = Math.min(4, w / 2, h);
    const path = up
      ? `M${x} ${zero}v${r - h}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`
      : `M${x} ${zero}v${h - r}q0 ${r} ${r} ${r}h${w - 2 * r}q${r} 0 ${r} ${-r}v${r - h}z`;
    return `<path d="${path}" fill="var(--${up ? 'pr' : 'cm'})" opacity="${p.partial ? 0.5 : 1}"/>`;
  }

  function heat() {
    const g = byCell(records.filter(inPeriod));
    let s = '<span></span><span class="pair">For 16:00 UTC</span><span class="pair">For 00:00 UTC</span><span></span>'
      + SLOTS.map((k) => `<span>${SLOT[k].hours} h</span>`).join('');
    for (const p of POLLUTANTS) {
      s += `<span class="name">${POLLUTANT[p]}</span>`;
      for (const k of SLOTS) {
        const c = g[`${p}_${k}`];
        const tint = c ? 6 + 62 * Math.min(1, Math.abs(c.gain) / 15) : 0;
        const bg = c ? `color-mix(in srgb, var(--${c.gain >= 0 ? 'pr' : 'cm'}) ${tint}%, #fff)` : '#e6ecf1';
        s += `<button type="button" data-cell="${p}_${k}" class="${chosen(`${p}_${k}`) ? '' : 'off'}" style="background:${bg}"`
          + ` aria-label="${POLLUTANT[p]}, ${SLOT[k].hours} hours ahead: ${c ? `${signed(c.gain)} percent` : 'no data'}">${c ? signed(c.gain) + (innerWidth > 480 ? ' %' : '') : '–'}</button>`;
      }
    }
    $('r-heat').innerHTML = s;
  }

  // The registered test, as the pipeline computed it. Log scale.
  function test() {
    const svg = $('r-test');
    const weeks = data.weeks;
    if (!svg || !weeks.length || !svg.clientWidth) return;
    const width = svg.clientWidth, height = 210, left = 34, right = 14;
    const e = weeks.map((w) => Math.max(w.e_value, 0.05));
    const span = Math.max(26, weeks.length);
    const top = Math.log(Math.max(2 * data.threshold, 1.4 * Math.max(...e)));
    const low = Math.log(Math.min(0.4, 0.8 * Math.min(...e)));
    const sx = (i) => left + ((i + 0.5) / span) * (width - left - right);
    const sy = (v) => 10 + ((top - Math.log(v)) / (top - low)) * (height - 40);
    let s = '';
    for (const t of [0.1, 1, 5, data.threshold, 100, 1000, 10000]) {
      if (Math.log(t) >= top || Math.log(t) <= low) continue;
      const goal = t === data.threshold;
      s += `<line x1="${left}" x2="${width - right}" y1="${sy(t)}" y2="${sy(t)}" stroke="${goal ? 'var(--color-verified)' : '#d3dce4'}" stroke-width="${goal ? 2 : 1}"/><text x="${left - 8}" y="${sy(t) + 4}" text-anchor="end">${t}</text>`;
    }
    const n = weeks.length - 1;
    const late = weeks.length > span * 0.7;
    s += `<text class="strong" x="${left + 4}" y="${sy(data.threshold) - 7}">Verified from here</text>`
      + `<text x="${left}" y="${height - 6}">Week 1</text><text x="${width - right}" y="${height - 6}" text-anchor="end">Week ${span}</text>`
      + `<path d="${e.map((v, i) => `${i ? 'L' : 'M'}${sx(i)} ${sy(v)}`).join('')}" fill="none" stroke="var(--color-text)" stroke-width="2.5"/>`
      + `<circle cx="${sx(n)}" cy="${sy(e[n])}" r="6" fill="var(--color-text)" stroke="#f3f6f9" stroke-width="2"/>`
      + `<text class="strong" x="${sx(n) + (late ? -12 : 12)}" y="${sy(e[n]) - 10}" text-anchor="${late ? 'end' : 'start'}">${weeks[n].e_value.toFixed(weeks[n].e_value < 10 ? 2 : 0)} now</text>`;
    svg.innerHTML = s;
  }

  function coverage() {
    const day = Object.keys(data.countries).filter((t) => t >= state.from && t <= state.to).sort().pop();
    const at = day && data.countries[day].time;
    countries = Object.entries(day ? data.countries[day].n : {}).map(([country, n]) => ({ country, sampling_points: n }))
      .filter((r) => r.sampling_points > 0).sort((a, b) => b.sampling_points - a.sampling_points);
    const box = $('r-coverage');
    box.textContent = '';
    if (!countries.length) {
      $('r-coverage-title').textContent = 'Measurement points compared';
      $('r-coverage-text').textContent = 'No country counts in this period.';
      return;
    }
    const total = countries.reduce((s, r) => s + r.sampling_points, 0);
    $('r-coverage-title').textContent = `${total.toLocaleString('en-GB')} measurement points in ${countries.length} countries`;
    $('r-coverage-text').textContent = `Sampling point and pollutant pairs compared on ${pretty(at.slice(0, 10), true)}, ${at.slice(11, 16)} UTC, the latest time in the chosen period. CAMS-MOS sometimes publishes no values for whole countries on a day.`;
    const max = countries[0].sampling_points;
    const rest = countries.slice(8);
    const others = rest.reduce((s, r) => s + r.sampling_points, 0);
    const bar = (label, n, cls) => {
      const a = document.createElement('span'), b = document.createElement('i'), c = document.createElement('b');
      a.textContent = label; b.style.width = `${Math.min(100, (100 * n) / max)}%`; b.className = cls; c.textContent = n.toLocaleString('en-GB');
      box.append(a, b, c);
    };
    for (const r of countries.slice(0, 8)) bar(COUNTRY[r.country] ?? r.country, r.sampling_points, '');
    if (rest.length) bar(`${rest.length} others`, others, 'rest');
  }

  let current = { head: [], rows: [] };
  function table() {
    let head, rows, note = '';
    if (state.table === 'daily') {
      const one = state.pollutant !== 'all';
      head = ['Date', 'Comparisons', ...(one ? ['RMSE CAMS-MOS', `RMSE ${K}`] : []), 'Gain %'];
      rows = points.map((p) => [p.date, p.cells, ...(one ? [num(p.b, 2), num(p.k, 2)] : []), num(p.gain)]);
      note = 'Gain: mean over the chosen comparisons of the daily reduction in RMSE.';
    } else if (state.table === 'weekly') {
      head = ['Week starting', 'Comparisons', 'Weekly value', 'Running mean', '95 % interval', 'E-value'];
      rows = data.weeks.map((w) => [w.week_start, w.cells, num(w.x, 3), num(w.mean, 3), `${num(w.lower, 3)} to ${num(w.upper, 3)}`, num(w.e_value, 2)]);
      note = `Weekly value: relative difference in squared error, (MSE CAMS-MOS − MSE ${K}) / (MSE CAMS-MOS + MSE ${K}), averaged over the week's days for each comparison, limited to ±0.15, then averaged over comparisons. The interval holds for the running mean at every week simultaneously and is wide in the first months by construction.`;
    } else if (state.table === 'countries') {
      head = ['Country', 'Measurement points'];
      rows = countries.map((r) => [COUNTRY[r.country] ?? r.country, r.sampling_points]);
    } else {
      // MAE and the raw ensemble are published for the whole record only.
      const whole = state.from === first && state.to === last;
      head = ['Pollutant', 'For (UTC)', 'Hours ahead', 'Days', 'Stations (mean)', 'RMSE CAMS-MOS', `RMSE ${K}`, 'Gain %', ...(whole ? ['RMSE raw ensemble', 'MAE CAMS-MOS', `MAE ${K}`] : [])];
      const g = byCell(records.filter((r) => inPeriod(r) && chosen(r.cell)));
      rows = POLLUTANTS.flatMap((p) => SLOTS.map((s) => [p, s, g[`${p}_${s}`], data.cells[`${p}_${s}`]])).filter((r) => r[2]).map(([p, s, c, w]) => [
        POLLUTANT[p], `${SLOT[s].time}:00`, SLOT[s].hours, c.days, num(c.n, 0), num(c.b, 2), num(c.k, 2), num(c.gain), ...(whole ? [num(w.raw, 2), num(w.maeB, 2), num(w.maeK, 2)] : []),
      ]);
      note = whole ? '' : 'MAE and the raw ensemble are available only when the whole record is selected.';
    }
    current = { head, rows };
    $('r-table-note').textContent = note;
    const row = (values, tag) => {
      const tr = document.createElement('tr');
      values.forEach((v, i) => {
        const cell = document.createElement(tag);
        if (tag === 'th') cell.scope = 'col';
        if (i) cell.className = 'num';
        cell.textContent = v;
        tr.append(cell);
      });
      return tr;
    };
    const thead = document.createElement('thead');
    const tbody = document.createElement('tbody');
    thead.append(row(head, 'th'));
    tbody.append(...rows.map((r) => row(r, 'td')));
    $('r-table').replaceChildren(thead, tbody);
  }

  // Controls
  for (const group of document.querySelectorAll('.results [data-group]')) {
    group.addEventListener('click', (e) => {
      const v = e.target.closest('button')?.dataset.v;
      if (v === undefined) return;
      if (group.dataset.group === 'quick') { state.to = last; state.from = quickStart(Number(v)); } else state[group.dataset.group] = v;
      update();
    });
  }
  for (const key of ['from', 'to']) {
    const input = $(`r-${key}`);
    input.min = first;
    input.max = last;
    input.addEventListener('change', () => {
      if (input.value) {
        state[key] = input.value < first ? first : input.value > last ? last : input.value;
        if (state.from > state.to) state[key === 'from' ? 'to' : 'from'] = state[key];
      }
      update();
    });
  }
  $('r-heat').addEventListener('click', (e) => {
    const cell = e.target.closest('button')?.dataset.cell;
    if (!cell) return;
    const [p, s] = cell.split('_');
    const { time, lead } = SLOT[s];
    const same = state.pollutant === p && state.time === time && state.lead === lead;
    Object.assign(state, same ? { pollutant: 'all', time: 'all', lead: 'all' } : { pollutant: p, time, lead });
    update();
    document.querySelector(`#r-heat [data-cell="${cell}"]`)?.focus({ preventScroll: true });
  });
  $('r-reset').addEventListener('click', () => { Object.assign(state, everything); update(); });
  $('r-more').addEventListener('click', () => {
    const open = $('r-controls').classList.toggle('open');
    $('r-more').setAttribute('aria-expanded', String(open));
    $('r-more').textContent = open ? 'Fewer choices' : 'Time, lead and period';
  });
  $('r-csv').addEventListener('click', () => {
    const quote = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v).replace(/^−/, '-'));
    const text = [current.head, ...current.rows].map((r) => r.map(quote).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([`\ufeff${text}\n`], { type: 'text/csv' }));
    a.download = `aqforecasts_${state.table}_${state.from}_${state.to}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  // Pointer: tooltip, and drag to choose a period
  const area = $('r-plot');
  const tip = $('r-tip');
  const at = (e) => e.clientX - area.getBoundingClientRect().left;
  let drag = null;
  function showTip(x) {
    const p = plot.shown.reduce((a, b) => (Math.abs(plot.sx(b.x) - x) < Math.abs(plot.sx(a.x) - x) ? b : a));
    const lines = [pretty(p.date) + (p.end && p.end !== p.date ? ` to ${pretty(p.end)}` : ''), `${K}'s RMSE ${num(Math.abs(p.gain))} % ${p.gain >= 0 ? 'lower' : 'higher'}`];
    if (state.pollutant !== 'all') lines.push(`${K} ${num(p.k, 2)}, CAMS-MOS ${num(p.b, 2)} µg/m³`);
    lines.push(`${p.cells} ${p.cells === 1 ? 'comparison' : 'comparisons'}`);
    tip.textContent = lines.join('\n');
    tip.hidden = false;
    const c = plot.sx(p.x);
    tip.style.left = `${c > plot.width / 2 ? Math.max(0, c - tip.offsetWidth - 14) : c + 14}px`;
  }
  area.addEventListener('pointerdown', (e) => {
    if (!plot || e.button !== 0) return;
    drag = at(e);
    if (e.pointerType === 'mouse') area.setPointerCapture(e.pointerId);
  });
  area.addEventListener('pointermove', (e) => {
    if (!plot) return;
    const x = at(e);
    if (drag !== null && Math.abs(x - drag) > 8) {
      $('r-brush').setAttribute('x', Math.min(x, drag));
      $('r-brush').setAttribute('width', Math.abs(x - drag));
    }
    showTip(x);
  });
  function endDrag(e) {
    if (drag === null || !plot) return;
    const x = at(e);
    const began = drag;
    drag = null;
    if (e.type === 'pointerup' && Math.abs(x - began) > 8) {
      state.from = isoDay(plot.dayAt(Math.min(x, began)));
      state.to = isoDay(plot.dayAt(Math.max(x, began)));
      tip.hidden = true;
      update();
    } else {
      $('r-brush').setAttribute('width', 0);
      if (e.type === 'pointerup') showTip(x);
    }
  }
  area.addEventListener('pointerup', endDrag);
  area.addEventListener('pointercancel', endDrag);
  area.addEventListener('pointerleave', () => { if (drag === null) tip.hidden = true; });

  let width = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; update(); } });
  update();
}
