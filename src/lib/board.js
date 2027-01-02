// Shared by the build (Results.astro) and the browser (scripts/results.js).
export const POLLUTANTS = ['no2', 'o3', 'pm10', 'pm25'];
export const POLLUTANT = { no2: 'NO₂', o3: 'O₃', pm10: 'PM10', pm25: 'PM2.5' };
export const SLOTS = ['A', 'B', 'C', 'D'];
// time: target hour (UTC); lead: 1 = first day, 2 = second day; hours ahead.
export const SLOT = {
  A: { time: '16', lead: '1', hours: 16 },
  B: { time: '16', lead: '2', hours: 40 },
  C: { time: '00', lead: '1', hours: 24 },
  D: { time: '00', lead: '2', hours: 48 },
};
export const COUNTRY = {
  AD: 'Andorra', AL: 'Albania', AT: 'Austria', BA: 'Bosnia and H.', BE: 'Belgium', BG: 'Bulgaria',
  CH: 'Switzerland', CY: 'Cyprus', CZ: 'Czechia', DE: 'Germany', DK: 'Denmark', EE: 'Estonia',
  ES: 'Spain', FI: 'Finland', FR: 'France', GB: 'United Kingdom', GE: 'Georgia', GI: 'Gibraltar',
  GR: 'Greece', HR: 'Croatia', HU: 'Hungary', IE: 'Ireland', IS: 'Iceland', IT: 'Italy',
  LT: 'Lithuania', LU: 'Luxembourg', LV: 'Latvia', ME: 'Montenegro', MK: 'N. Macedonia',
  MT: 'Malta', NL: 'Netherlands', NO: 'Norway', PL: 'Poland', PT: 'Portugal', RO: 'Romania',
  RS: 'Serbia', SE: 'Sweden', SI: 'Slovenia', SK: 'Slovakia', TR: 'Türkiye', UA: 'Ukraine', XK: 'Kosovo',
};

/** Number with a true minus sign; never "−0.0". @param {number} x */
export function num(x, digits = 1) {
  if (x === null || x === undefined || !Number.isFinite(x)) return '–';
  const s = Math.abs(x).toFixed(digits);
  return (x < 0 && Number(s) !== 0 ? '−' : '') + s;
}

/** Number that always carries its sign, except zero. @param {number} x */
export function signed(x, digits = 1) {
  const s = num(x, digits);
  return x > 0 && Number(s) !== 0 ? `+${s}` : s;
}

/** Gain in %, from the mean RMSEs of the record. @param {any} c */
export const gain = (c) => 100 * (1 - c.rmse_contender / c.rmse_benchmark);

/**
 * The headline is written by rule from the whole record, so it can't be chosen.
 * @param {any} board @param {string} contender
 */
export function headline(board, contender) {
  const entries = Object.entries(board.cells).filter(([, c]) => c.days_scored > 0);
  const n = entries.length;
  const byRmse = entries.filter(([, c]) => c.rmse_contender < c.rmse_benchmark).length;
  const byMae = entries.filter(([, c]) => c.mae_contender < c.mae_benchmark).length;
  const lead = 2 * byRmse >= n
    ? `${contender}'s error (RMSE) is lower than CAMS-MOS's in ${byRmse} of ${n} comparisons`
    : `CAMS-MOS's error (RMSE) is lower than ${contender}'s in ${n - byRmse} of ${n} comparisons`;
  const verdict = board.label_verified_improvement
    ? '. The registered test verifies an improvement.'
    : ', but no improvement is verified yet.';
  const range = (time) => {
    const v = entries.filter(([k]) => SLOT[k.split('_')[1]].time === time).map(([, c]) => gain(c));
    return v.length ? `${num(Math.min(...v))} to ${num(Math.max(...v))} % at ${time}:00 UTC` : null;
  };
  const days = new Set(board.daily.date).size;
  return {
    title: lead + verdict,
    ranges: `RMSE reduction across pollutants and lead times: ${[range('16'), range('00')].filter(Boolean).join(', ')}.`,
    mae: `By mean absolute error, ${contender} is lower in ${byMae} of ${n}.`,
    basis: `${days} scored ${days === 1 ? 'day' : 'days'}, every scored forecast locked before the outcome was known.`,
  };
}
