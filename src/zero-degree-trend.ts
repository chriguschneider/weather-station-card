// Snow-line rows (#333, #605): the snow line estimated from the 0 °C
// isotherm, where it sits relative to the site (snow-line-now row), and
// for the next row when snow comes down to the site or the snow line
// rises above it over the whole curve, else the 48 h trend of the level.
// Also the site elevation. Pure functions, no DOM.
// Every level and elevation is in metres (ADR-0035); the caller converts
// the sensor's unit. The thresholds below are the card's own heuristics (#333).

import { parseLocation } from './location.js';
import { HOUR_MS } from './utils/time-zone.js';

export interface ZeroDegreePoint {
  /** Epoch ms. */
  t: number;
  level: number;
}

export type ZeroDegreeTrendClass =
  | 'rising_fast'
  | 'rising'
  | 'stable'
  | 'falling'
  | 'falling_fast';

export type SiteState = 'far' | 'near' | 'at' | 'unknown';

export interface ZeroDegreeTrend {
  trend: ZeroDegreeTrendClass;
  /** The extreme the level moves to first; for `stable` the lowest point. */
  target: ZeroDegreePoint;
  /** The opposite movement after the target, when it is significant. */
  next: ZeroDegreePoint | null;
  /** Lowest and highest point in the window (the "stays between" range). */
  min: ZeroDegreePoint;
  max: ZeroDegreePoint;
}

const WINDOW_HOURS = 48;
// A movement smaller than this is noise at the scale of the model's
// hourly isotherm — the row calls it stable (#333).
const SIGNIFICANT_CHANGE_M = 200;
// Average pace from now to the target that counts as "fast"; 40 m/h is
// roughly 1000 m in a day (#333).
const FAST_PACE_M_PER_H = 40;
// MeteoSwiss rule of thumb: during precipitation the snow line lies
// about 300 m below the zero-degree level (#333). An estimate only.
const SNOW_LINE_OFFSET_M = 300;
// Snow line up to this far above the site counts as "just above you"
// (#333).
const NEAR_BAND_M = 300;

/** Five-state tendency of the zero-degree level over the points within
 *  `nowTime … nowTime + 48 h`. Null when the window holds no point. */
export function classifyZeroDegreeTrend(
  curve: readonly ZeroDegreePoint[],
  nowLevel: number,
  nowTime: number,
): ZeroDegreeTrend | null {
  if (!Number.isFinite(nowLevel)) return null;
  const end = nowTime + WINDOW_HOURS * HOUR_MS;
  const window = curve.filter((p) => p.t >= nowTime && p.t <= end);
  if (!window.length) return null;

  const { min, max } = findExtremes(window);
  const pick = pickTarget(min, max, nowLevel);
  if (!pick) return { trend: 'stable', target: min, next: null, min, max };

  const trend = paceTrend(pick, nowTime);
  const next = findNext(window, pick.p, pick.falling);
  return { trend, target: pick.p, next, min, max };
}

interface Candidate {
  p: ZeroDegreePoint;
  /** Distance from the current level. */
  amount: number;
  falling: boolean;
}

function isSignificant(amountMetres: number): boolean {
  return amountMetres >= SIGNIFICANT_CHANGE_M;
}

/** True when `level` is at least the significance threshold away from
 *  `nowLevel`. */
export function isSignificantChange(level: number, nowLevel: number): boolean {
  return isSignificant(Math.abs(level - nowLevel));
}

/** Zero-degree level at which the estimated snow line reaches a site at
 *  `elevation`. */
export function siteLineLevel(elevation: number): number {
  return elevation + SNOW_LINE_OFFSET_M;
}

function findExtremes(window: readonly ZeroDegreePoint[]): { min: ZeroDegreePoint; max: ZeroDegreePoint } {
  let min = window[0];
  let max = window[0];
  for (const p of window) {
    if (p.level < min.level) min = p;
    if (p.level > max.level) max = p;
  }
  return { min, max };
}

// The extreme that comes first wins; the later one only when the
// earlier one is too small to matter.
function pickTarget(
  min: ZeroDegreePoint,
  max: ZeroDegreePoint,
  nowLevel: number,
): Candidate | undefined {
  const low: Candidate = { p: min, amount: nowLevel - min.level, falling: true };
  const high: Candidate = { p: max, amount: max.level - nowLevel, falling: false };
  const ordered = min.t <= max.t ? [low, high] : [high, low];
  return ordered.find((c) => isSignificant(c.amount));
}

const TREND_BY_DIRECTION_AND_PACE: Record<'falling' | 'rising', [slow: ZeroDegreeTrendClass, fast: ZeroDegreeTrendClass]> = {
  falling: ['falling', 'falling_fast'],
  rising: ['rising', 'rising_fast'],
};

function paceTrend(pick: Candidate, nowTime: number): ZeroDegreeTrendClass {
  const hours = (pick.p.t - nowTime) / HOUR_MS;
  const fast = hours > 0 && pick.amount / hours >= FAST_PACE_M_PER_H;
  return TREND_BY_DIRECTION_AND_PACE[pick.falling ? 'falling' : 'rising'][fast ? 1 : 0];
}

// The opposite extreme after the target, measured from the target:
// "falls to 1'586 m Thu, then up to 2'556 m Fri".
function findNext(
  window: readonly ZeroDegreePoint[],
  target: ZeroDegreePoint,
  falling: boolean,
): ZeroDegreePoint | null {
  let next: ZeroDegreePoint | null = null;
  for (const p of window) {
    if (p.t <= target.t) continue;
    const better = !next || (falling ? p.level > next.level : p.level < next.level);
    if (better) next = p;
  }
  if (!next || !isSignificant(Math.abs(next.level - target.level))) return null;
  return next;
}

const TREND_ICONS: Record<ZeroDegreeTrendClass, string> = {
  // Same arrow family as the pressure tendency (pressure-trend.ts).
  rising_fast: 'mdi:arrow-up',
  rising: 'mdi:arrow-top-right',
  stable: 'mdi:arrow-right',
  falling: 'mdi:arrow-bottom-right',
  falling_fast: 'mdi:arrow-down',
};

export function zeroDegreeTrendIcon(trend: ZeroDegreeTrendClass): string {
  return TREND_ICONS[trend];
}

/** Estimated snow line of a zero-degree level. */
export function snowLine(level: number): number {
  return level - SNOW_LINE_OFFSET_M;
}

/** Where the estimated snow line lies relative to the site. */
export function classifySiteState(level: number | undefined, elevation: number | undefined): SiteState {
  if (level === undefined || elevation === undefined
    || !Number.isFinite(level) || !Number.isFinite(elevation)) return 'unknown';
  const line = snowLine(level);
  if (line <= elevation) return 'at';
  if (line <= elevation + NEAR_BAND_M) return 'near';
  return 'far';
}

const SITE_ICONS: Record<SiteState, string> = {
  far: 'mdi:snowflake-thermometer',
  near: 'mdi:snowflake-alert',
  at: 'mdi:snowflake',
  unknown: 'mdi:snowflake-thermometer',
};

export function siteStateIcon(state: SiteState): string {
  return SITE_ICONS[state];
}

/** True when the estimated snow line at `targetLevel` reaches the site. */
export function reachesSite(targetLevel: number, elevation: number | undefined): boolean {
  if (elevation === undefined || !Number.isFinite(elevation) || !Number.isFinite(targetLevel)) return false;
  return snowLine(targetLevel) <= elevation;
}

// Hours in a row the snow line has to stay above the site before the
// row calls it a rise; a single warm hour is not one (#605).
const RISE_HOURS = 3;

/** First curve point from `nowTime` on whose snow line is at or below
 *  the site and at which `wet(t)` says precipitation is expected (#605).
 *  Scans the whole curve. */
export function snowReachesSiteAt(
  curve: readonly ZeroDegreePoint[],
  nowTime: number,
  elevation: number,
  wet: (t: number) => boolean,
): ZeroDegreePoint | null {
  return curve.find((p) => p.t >= nowTime && reachesSite(p.level, elevation) && wet(p.t)) ?? null;
}

/** First curve point after `nowTime` from which the snow line stays
 *  above the site for three points in a row, or to the end of the curve
 *  when fewer are left (#605). Scans the whole curve. */
export function snowLineRisesAboveSiteAt(
  curve: readonly ZeroDegreePoint[],
  nowTime: number,
  elevation: number,
): ZeroDegreePoint | null {
  for (let i = 0; i < curve.length; i++) {
    if (curve[i].t <= nowTime) continue;
    const run = curve.slice(i, i + RISE_HOURS);
    if (run.every((p) => !reachesSite(p.level, elevation))) return curve[i];
  }
  return null;
}

function toMetres(value: unknown): number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    return Number.isFinite(n) ? n : undefined;
  }
  return undefined;
}

/** Site elevation in metres: `location.elevation`, else the top-level
 *  `elevation:` option, else an `elevation` attribute on the sensors (48 h
 *  first, then current; hass-meteoswiss-weather#227), else HA's config.
 *  With `location` coordinates only `location.elevation` counts: the other
 *  sources describe home or the sensor's station. */
export function resolveElevation(
  config: { elevation?: unknown; location?: unknown } | null | undefined,
  sensorAttrs: ReadonlyArray<Record<string, unknown> | null | undefined>,
  hass: { config?: { elevation?: unknown } } | null | undefined,
): number | undefined {
  const loc = config?.location;
  const fromLocation = typeof loc === 'object' && loc !== null
    ? toMetres((loc as { elevation?: unknown }).elevation) : undefined;
  if (parseLocation(loc)) return fromLocation;
  const fromConfig = fromLocation ?? toMetres(config?.elevation);
  if (fromConfig !== undefined) return fromConfig;
  for (const attrs of sensorAttrs) {
    const v = toMetres(attrs?.elevation);
    if (v !== undefined) return v;
  }
  return toMetres(hass?.config?.elevation);
}
