// Cross-check of the illuminance sunshine estimate against Open-Meteo
// (ADR-0036, step 6). Pure: day maps in, verdict out.

import { findInDateArray, type DailySunshineInput } from './sunshine-source.js';

/** Open-Meteo's daily sunshine (hours) for the given date keys; days it
 *  has no value for are left out. */
export function openMeteoSunshineByDay(
  daily: DailySunshineInput | null | undefined,
  keys: Iterable<string>,
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const k of keys) {
    const h = findInDateArray(daily, k);
    if (h != null) out[k] = h;
  }
  return out;
}

export type SunshineCheckVerdict = 'ok' | 'low' | 'high' | 'not-enough-data';

export interface SunshineCheck {
  verdict: SunshineCheckVerdict;
  /** Σ estimate / Σ Open-Meteo; null for `not-enough-data`. */
  ratio: number | null;
  /** Completed days both sources have a value for. */
  days: number;
  estimateHours: number;
  openMeteoHours: number;
}

// Window and limits, ADR-0036 step 6.
const WINDOW_DAYS = 14;
const MIN_DAYS = 7;
const MIN_OPEN_METEO_HOURS = 10;
const LOW_BELOW = 0.4;
const HIGH_ABOVE = 2.0;

/** First date key of the window. Date keys `YYYY-MM-DD` sort
 *  chronologically, so everything else compares them as strings. */
function windowStart(today: string): string {
  const [y, m, d] = today.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d - WINDOW_DAYS)).toISOString().slice(0, 10);
}

/** Compare the estimate with Open-Meteo over the completed days of the
 *  last 14 that both have. `today` (a date key) is excluded: it is
 *  still running. Needs 7 such days and 10 h of Open-Meteo sunshine. */
export function crossCheckSunshine(
  estimateByDay: Readonly<Record<string, number>> | null | undefined,
  openMeteoByDay: Readonly<Record<string, number>> | null | undefined,
  today: string,
): SunshineCheck {
  let days = 0;
  let estimateHours = 0;
  let openMeteoHours = 0;
  if (estimateByDay && openMeteoByDay && /^\d{4}-\d{2}-\d{2}$/.test(today)) {
    const from = windowStart(today);
    for (const [key, est] of Object.entries(estimateByDay)) {
      if (key < from || key >= today) continue;
      const om = openMeteoByDay[key];
      if (!Number.isFinite(est) || typeof om !== 'number' || !Number.isFinite(om)) continue;
      days += 1;
      estimateHours += est;
      openMeteoHours += om;
    }
  }
  if (days < MIN_DAYS || openMeteoHours < MIN_OPEN_METEO_HOURS) {
    return { verdict: 'not-enough-data', ratio: null, days, estimateHours, openMeteoHours };
  }
  const ratio = estimateHours / openMeteoHours;
  let verdict: SunshineCheckVerdict = 'ok';
  if (ratio < LOW_BELOW) verdict = 'low';
  else if (ratio > HIGH_ABOVE) verdict = 'high';
  return { verdict, ratio, days, estimateHours, openMeteoHours };
}
