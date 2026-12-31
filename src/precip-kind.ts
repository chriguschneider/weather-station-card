// Rain, sleet or snow for the next-rain row (#603). Pure: no Lit, no HA
// access. The caller hands in the station temperature, the hourly
// forecast and the weather entity's state.

import type { ConditionThresholds } from './condition-classifier.js';

export type PrecipKind = 'rain' | 'sleet' | 'snow';

/** One hourly forecast entry as the weather entity delivers it,
 *  precipitation in mm (ADR-0035). */
export interface HourlyEntryLike {
  datetime?: unknown;
  condition?: unknown;
  precipitation?: unknown;
  precipitation_probability?: unknown;
}

export type SnowThresholds = Pick<ConditionThresholds, 'snow_max_c' | 'snow_rain_max_c'>;

const HOUR_MS = 3_600_000;
const CHANGE_HORIZON_MS = 24 * HOUR_MS;

// The thresholds MeteoSwiss Radar applies to the hourly forecast for its
// own next-rain answer, so both agree on what counts as an event:
// https://github.com/chriguschneider/hass-meteoswiss-radar (see #603).
const MIN_PRECIP_MM = 0.1;
const MIN_PROBABILITY_PCT = 50;

const RANK: Readonly<Record<PrecipKind, number>> = { rain: 0, sleet: 1, snow: 2 };

/** HA weather condition → kind; null for every dry condition. */
export function kindFromCondition(condition: unknown): PrecipKind | null {
  switch (condition) {
    case 'snowy':
      return 'snow';
    case 'snowy-rainy':
      return 'sleet';
    case 'rainy':
    case 'pouring':
    case 'lightning-rainy':
      return 'rain';
    default:
      return null;
  }
}

function startMs(entry: HourlyEntryLike): number | null {
  if (typeof entry?.datetime !== 'string') return null;
  const ms = Date.parse(entry.datetime);
  return Number.isFinite(ms) ? ms : null;
}

function finite(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** The hourly entry whose hour contains `t`. */
export function hourContaining(
  hours: ReadonlyArray<HourlyEntryLike>,
  t: number,
): HourlyEntryLike | undefined {
  return hours.find((h) => {
    const s = startMs(h);
    return s !== null && s <= t && t < s + HOUR_MS;
  });
}

export interface KindNowInputs {
  /** Measured station temperature in °C; null without one. */
  tempC: number | null;
  hours: ReadonlyArray<HourlyEntryLike>;
  /** The weather entity's state (an HA condition). */
  weatherState?: unknown;
  now: number;
  thresholds: SnowThresholds;
}

/** Kind from the measured temperature alone: above `snow_rain_max_c`
 *  rain, at or below `snow_max_c` snow, in between sleet. */
export function kindFromTemperature(tempC: number, thresholds: SnowThresholds): PrecipKind {
  if (tempC > thresholds.snow_rain_max_c) return 'rain';
  if (tempC <= thresholds.snow_max_c) return 'snow';
  return 'sleet';
}

/** What is falling right now, given that something is. The forecast
 *  symbol decides first so the row agrees with the hour it announces;
 *  the temperature only decides when no symbol says anything. */
export function kindNow({ tempC, hours, weatherState, now, thresholds }: KindNowInputs): PrecipKind {
  const fromForecast = kindFromCondition(hourContaining(hours, now)?.condition)
    ?? kindFromCondition(weatherState);
  if (fromForecast) return fromForecast;
  return tempC !== null ? kindFromTemperature(tempC, thresholds) : 'rain';
}

/** Kind of the forecast hour holding the next event; null when unknown. */
export function nextEventKind(hours: ReadonlyArray<HourlyEntryLike>, at: number): PrecipKind | null {
  return kindFromCondition(hourContaining(hours, at)?.condition);
}

export interface KindChange {
  kind: PrecipKind;
  at: Date;
}

/** The first hour after `now` (within 24 h) that turns snowier than
 *  `current` and carries a real event. An entity without a probability
 *  is judged on the amount alone. */
export function turnsSnowierAt(
  hours: ReadonlyArray<HourlyEntryLike>,
  now: number,
  current: PrecipKind,
): KindChange | null {
  const candidates = hours
    .map((h) => ({ h, start: startMs(h) }))
    .filter((c): c is { h: HourlyEntryLike; start: number } =>
      c.start !== null && c.start > now && c.start - now <= CHANGE_HORIZON_MS)
    .sort((a, b) => a.start - b.start);
  for (const { h, start } of candidates) {
    const kind = kindFromCondition(h.condition);
    if (!kind || RANK[kind] <= RANK[current]) continue;
    if (!expectsPrecip(h)) continue;
    return { kind, at: new Date(start) };
  }
  return null;
}

/** True when the forecast hour carries a real event: at least 0.1 mm and
 *  at least 50 %. An entity without a probability is judged on the
 *  amount alone. */
export function expectsPrecip(h: HourlyEntryLike): boolean {
  const mm = finite(h.precipitation);
  if (mm === null || mm < MIN_PRECIP_MM) return false;
  const pct = finite(h.precipitation_probability);
  return pct === null || pct >= MIN_PROBABILITY_PCT;
}

/** Icon for sleet and snow; null keeps the row's own icon. */
export function precipKindIcon(kind: PrecipKind | null): string | null {
  if (kind === 'snow') return 'mdi:weather-snowy';
  if (kind === 'sleet') return 'mdi:weather-snowy-rainy';
  return null;
}
