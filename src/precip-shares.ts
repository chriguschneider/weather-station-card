// What falls in each precipitation column: shares of rain, sleet and
// snow (#604). Pure: no Lit, no HA access. The chart draws them as
// patterns over the bar (chart/plugins/precip-pattern.ts).

import {
  kindFromCondition,
  kindFromTemperature,
  type HourlyEntryLike,
  type PrecipKind,
  type SnowThresholds,
} from './precip-kind.js';
import type { Calendar } from './utils/time-zone.js';

/** Shares of one column, summing to 1. */
export interface PrecipShares {
  rain: number;
  sleet: number;
  snow: number;
}

type Amounts = Record<PrecipKind, number>;

const KINDS: ReadonlyArray<PrecipKind> = ['rain', 'sleet', 'snow'];

// A share this small would be a sliver too thin to read; the issue
// (#604) drops it and scales the rest back to 1.
const MIN_SHARE = 0.05;

// A later forecast day with fewer hours than this is only partly
// covered by the hourly forecast (its tail end); its own condition is
// the better answer then (#604).
const MIN_DAY_HOURS = 18;

const zero = (): Amounts => ({ rain: 0, sleet: 0, snow: 0 });

function finite(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** All of one kind. */
export function singleKind(kind: PrecipKind): PrecipShares {
  return { rain: kind === 'rain' ? 1 : 0, sleet: kind === 'sleet' ? 1 : 0, snow: kind === 'snow' ? 1 : 0 };
}

/** Amounts per kind → shares; shares under 5 % dropped and the rest
 *  scaled back to 1. Null when nothing is left. */
export function sharesFromAmounts(amounts: Amounts): PrecipShares | null {
  const total = KINDS.reduce((s, k) => s + Math.max(0, amounts[k]), 0);
  if (total <= 0) return null;
  const kept = zero();
  for (const k of KINDS) {
    const share = Math.max(0, amounts[k]) / total;
    if (share >= MIN_SHARE) kept[k] = share;
  }
  const keptTotal = KINDS.reduce((s, k) => s + kept[k], 0);
  if (keptTotal <= 0) return null;
  return { rain: kept.rain / keptTotal, sleet: kept.sleet / keptTotal, snow: kept.snow / keptTotal };
}

/** True when the column carries any sleet or snow. */
export function hasFrozenShare(shares: PrecipShares | null | undefined): boolean {
  return !!shares && (shares.sleet > 0 || shares.snow > 0);
}

/** Two share lists describe the same columns. */
export function sharesListEqual(
  a: ReadonlyArray<PrecipShares | null> | null | undefined,
  b: ReadonlyArray<PrecipShares | null> | null | undefined,
): boolean {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

/** One daily forecast entry as the chart holds it (canonical units). */
export interface DayEntryLike {
  datetime?: unknown;
  precipitation?: unknown;
  condition?: unknown;
  temperature?: unknown;
  templow?: unknown;
}

/** One kind for a day from its own condition: the symbol, else the
 *  mean of high and low, else rain. */
function dayConditionKind(day: DayEntryLike, thresholds: SnowThresholds): PrecipKind {
  const fromCondition = kindFromCondition(day.condition);
  if (fromCondition) return fromCondition;
  const high = finite(day.temperature);
  const low = finite(day.templow);
  if (high !== null && low !== null) return kindFromTemperature((high + low) / 2, thresholds);
  return 'rain';
}

function hourMs(h: HourlyEntryLike): number | null {
  if (typeof h?.datetime !== 'string') return null;
  const ms = Date.parse(h.datetime);
  return Number.isFinite(ms) ? ms : null;
}

/** Hours of the forecast grouped by the card's calendar day. */
export function hoursByDay(
  hours: ReadonlyArray<HourlyEntryLike & { temperature?: unknown }>,
  calendar: Calendar,
): Map<string, Array<HourlyEntryLike & { temperature?: unknown }>> {
  const out = new Map<string, Array<HourlyEntryLike & { temperature?: unknown }>>();
  for (const h of hours) {
    const t = hourMs(h);
    if (t === null) continue;
    const key = calendar.dayKey(t);
    const list = out.get(key);
    if (list) list.push(h);
    else out.set(key, [h]);
  }
  return out;
}

/** Sum the hours' mm per kind by their symbol; an hour with mm but a
 *  dry symbol counts by its own temperature, without one not at all.
 *  When every hour is dry by amount, count the hours with a
 *  precipitation symbol instead. */
function amountsFromHours(
  hours: ReadonlyArray<HourlyEntryLike & { temperature?: unknown }>,
  thresholds: SnowThresholds,
): Amounts {
  const mm = zero();
  const symbols = zero();
  for (const h of hours) {
    const kind = kindFromCondition(h.condition);
    if (kind) symbols[kind] += 1;
    const amount = finite(h.precipitation);
    if (amount === null || amount <= 0) continue;
    const temp = finite(h.temperature);
    const k = kind ?? (temp !== null ? kindFromTemperature(temp, thresholds) : null);
    if (k) mm[k] += amount;
  }
  return KINDS.some((k) => mm[k] > 0) ? mm : symbols;
}

export interface ForecastDayInputs {
  /** Hourly forecast of the same entity, grouped by `hoursByDay`. */
  hoursOfDay: ReadonlyMap<string, ReadonlyArray<HourlyEntryLike & { temperature?: unknown }>>;
  calendar: Calendar;
  now: number;
  thresholds: SnowThresholds;
}

/** Shares of one daily forecast column; null without precipitation. */
export function forecastDayShares(day: DayEntryLike, inputs: ForecastDayInputs): PrecipShares | null {
  const total = finite(day.precipitation);
  if (total === null || total <= 0) return null;
  const { hoursOfDay, calendar, now, thresholds } = inputs;
  const t = typeof day.datetime === 'string' ? Date.parse(day.datetime) : Number.NaN;
  if (Number.isFinite(t)) {
    const key = calendar.dayKey(t);
    const hours = hoursOfDay.get(key) ?? [];
    // Today keeps whatever hours are still in the forecast.
    const enough = key === calendar.dayKey(now) ? hours.length > 0 : hours.length >= MIN_DAY_HOURS;
    if (enough) {
      const shares = sharesFromAmounts(amountsFromHours(hours, thresholds));
      if (shares) return shares;
    }
  }
  return singleKind(dayConditionKind(day, thresholds));
}

/** One recorded hour of the station: precipitation in mm, mean
 *  temperature in °C (ADR-0035). */
export interface StationHour {
  mm: number | null;
  tempC: number | null;
}

/** Shares of one past station day from its recorded hours; an hour
 *  without a temperature counts as rain, a day without hourly amounts is
 *  rain. */
export function stationDayShares(hours: ReadonlyArray<StationHour>, thresholds: SnowThresholds): PrecipShares {
  const mm = zero();
  for (const h of hours) {
    if (h.mm === null || h.mm <= 0) continue;
    const kind = h.tempC !== null ? kindFromTemperature(h.tempC, thresholds) : 'rain';
    mm[kind] += h.mm;
  }
  return sharesFromAmounts(mm) ?? singleKind('rain');
}

/** One chart column (canonical units). `precip_shares` is set on daily
 *  station entries by the recorder source. */
export interface ColumnEntryLike extends DayEntryLike {
  precip_shares?: PrecipShares | null;
}

export interface ColumnSharesInputs {
  entries: ReadonlyArray<ColumnEntryLike>;
  /** Leading station columns; the rest are forecast columns. */
  stationCount: number;
  type: string | undefined;
  /** Hourly forecast for the daily view's forecast columns. */
  hours: ReadonlyArray<HourlyEntryLike & { temperature?: unknown }>;
  calendar: Calendar;
  now: number;
  thresholds: SnowThresholds;
}

/** Shares per chart column, positional; null for a dry column. Daily view:
 *  past days from the recorded hours, else from their condition; forecast
 *  days from the hourly forecast. Hourly and today views: one kind per column, from the
 *  condition the column's icon shows; a dry condition on a station column
 *  falls back to its temperature. */
export function columnPrecipShares(inputs: ColumnSharesInputs): Array<PrecipShares | null> {
  const { entries, stationCount, type, thresholds } = inputs;
  const daily = type !== 'hourly' && type !== 'today';
  const hoursOfDay = daily ? hoursByDay(inputs.hours, inputs.calendar) : new Map();
  return entries.map((e, i) => {
    const total = finite(e?.precipitation);
    if (total === null || total <= 0) return null;
    const station = i < stationCount;
    if (daily) {
      // A past day without recorded hours (Open-Meteo history) has only
      // its symbol to go by; a dry or unknown one stays rain.
      if (station) return e.precip_shares ?? singleKind(kindFromCondition(e.condition) ?? 'rain');
      return forecastDayShares(e, { hoursOfDay, calendar: inputs.calendar, now: inputs.now, thresholds });
    }
    // The bar matches the icon: the condition decides, and the station's
    // mean temperature only when the condition is dry.
    const fromCondition = kindFromCondition(e.condition);
    if (fromCondition) return singleKind(fromCondition);
    const temp = finite(e.temperature);
    if (station && temp !== null) return singleKind(kindFromTemperature(temp, thresholds));
    return singleKind('rain');
  });
}
