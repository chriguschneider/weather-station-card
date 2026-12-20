// Sunshine from an illuminance sensor: sensor calibration on its own clear
// hours, Erbs beam estimate. Pure math, no HA or network access.
// Formulas, constants and sources: ADR-0036.

import { sunNoaa } from './moon.js';
import type { Calendar } from './utils/time-zone.js';
import type { LuxSample } from './sunshine-source.js';

const RAD = Math.PI / 180;
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const J1970 = 2440588;

const MIN_ELEVATION = 3;
const BEAM_THRESHOLD = 120;
const CALIBRATION_DAYS = 60;
const MIN_DISTINCT_DAYS = 14;
const MIN_BIN_HOURS = 12;
const PERCENTILE = 0.9;
const PLAUSIBLE_MIN = 25;
const PLAUSIBLE_MAX = 250;
const BINS: ReadonlyArray<readonly [number, number]> = [
  [3, 8], [8, 13], [13, 18], [18, 24], [24, 30],
  [30, 38], [38, 46], [46, 55], [55, 70], [70, 90],
];

export interface CalibrationPoint {
  elevation: number;
  luxPerWm2: number;
}

export type Calibration =
  | { ok: true; points: CalibrationPoint[] }
  | { ok: false; reason: 'not-enough-data' | 'implausible' };

export interface HourlyMean {
  start: number;
  mean: number;
}

/** Atmospheric refraction in degrees for a geometric elevation (NOAA Solar Calculator). */
export function refractionDeg(h: number): number {
  if (Number.isNaN(h) || h > 85) return 0;
  let arcsec: number;
  if (h > 5) {
    const t = Math.tan(h * RAD);
    arcsec = 58.1 / t - 0.07 / t ** 3 + 0.000086 / t ** 5;
  } else if (h > -0.575) {
    arcsec = 1735 - 518.2 * h + 103.4 * h ** 2 - 12.79 * h ** 3 + 0.711 * h ** 4;
  } else {
    arcsec = -20.774 / Math.tan(h * RAD);
  }
  return arcsec / 3600;
}

/** Apparent sun elevation in degrees: geometric plus refraction (ADR-0036). */
export function solarElevationDeg(date: Date, lat: number, lon: number): number {
  const jd = date.valueOf() / DAY_MS + J1970 - 0.5;
  const { dec, eot } = sunNoaa(jd);
  const solarDay = (((jd + 0.5 + lon / 360 + eot) % 1) + 1) % 1;
  const hourAngle = 2 * Math.PI * (solarDay - 0.5);
  const phi = lat * RAD;
  const sinAlt =
    Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(hourAngle);
  const geometric = Math.asin(Math.max(-1, Math.min(1, sinAlt))) / RAD;
  return geometric + refractionDeg(geometric);
}

/** Clear-sky global horizontal irradiance, W/m². */
export function haurwitzGhi(elevationDeg: number): number {
  const cosZ = Math.sin(elevationDeg * RAD);
  if (Number.isNaN(cosZ) || cosZ <= 0) return 0;
  return 1098 * cosZ * Math.exp(-0.059 / cosZ);
}

/** Extraterrestrial irradiance on a horizontal plane, W/m². */
export function extraterrestrialHorizontal(elevationDeg: number, dayOfYear: number): number {
  const sinH = Math.sin(elevationDeg * RAD);
  if (Number.isNaN(sinH) || sinH <= 0) return 0;
  return 1361 * (1 + 0.033 * Math.cos((2 * Math.PI * dayOfYear) / 365)) * sinH;
}

/** Direct normal irradiance from GHI by the Erbs decomposition, W/m². */
export function erbsDni(ghi: number, elevationDeg: number, dayOfYear: number): number {
  if (Number.isNaN(ghi) || ghi <= 0 || elevationDeg < MIN_ELEVATION) return 0;
  const kt = ghi / extraterrestrialHorizontal(elevationDeg, dayOfYear);
  let kd: number;
  if (kt <= 0.22) kd = 1 - 0.09 * kt;
  else if (kt <= 0.8) {
    kd = 0.9511 - 0.1604 * kt + 4.388 * kt ** 2 - 16.638 * kt ** 3 + 12.336 * kt ** 4;
  } else kd = 0.165;
  return (ghi * (1 - kd)) / Math.sin(elevationDeg * RAD);
}

function dayOfYearUtc(date: Date): number {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  return Math.floor((date.valueOf() - start) / DAY_MS);
}

export function calibrateIlluminance(
  hourlyMeans: ReadonlyArray<HourlyMean>,
  lat: number,
  lon: number,
  now: Date | number,
): Calibration {
  const nowMs = now instanceof Date ? now.valueOf() : now;
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !Number.isFinite(nowMs)) {
    return { ok: false, reason: 'not-enough-data' };
  }
  const from = nowMs - CALIBRATION_DAYS * DAY_MS;
  const ratios: number[][] = BINS.map(() => []);
  const days = new Set<number>();

  for (const h of hourlyMeans) {
    if (!h || !Number.isFinite(h.start) || !Number.isFinite(h.mean) || h.mean < 0) continue;
    if (h.start < from || h.start >= nowMs) continue;
    const mid = h.start + HOUR_MS / 2;
    const elevation = solarElevationDeg(new Date(mid), lat, lon);
    if (elevation < MIN_ELEVATION) continue;
    const bin = BINS.findIndex(([lo, hi], i) =>
      elevation >= lo && (elevation < hi || (i === BINS.length - 1 && elevation <= hi)));
    if (bin < 0) continue;
    ratios[bin].push(h.mean / haurwitzGhi(elevation));
    days.add(Math.floor(mid / DAY_MS));
  }

  const points: CalibrationPoint[] = [];
  ratios.forEach((list, i) => {
    if (list.length < MIN_BIN_HOURS) return;
    list.sort((a, b) => a - b);
    const [lo, hi] = BINS[i];
    points.push({
      elevation: (lo + hi) / 2,
      luxPerWm2: list[Math.floor(PERCENTILE * list.length)],
    });
  });

  if (points.length < 1 || days.size < MIN_DISTINCT_DAYS) {
    return { ok: false, reason: 'not-enough-data' };
  }
  const sorted = points.map((p) => p.luxPerWm2).sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  if (median < PLAUSIBLE_MIN || median > PLAUSIBLE_MAX) {
    return { ok: false, reason: 'implausible' };
  }
  return { ok: true, points };
}

/** lux per W/m² at `elevationDeg`: linear between bin centres, flat outside. */
export function gainAt(points: ReadonlyArray<CalibrationPoint>, elevationDeg: number): number {
  const first = points[0];
  const last = points[points.length - 1];
  if (elevationDeg <= first.elevation) return first.luxPerWm2;
  if (elevationDeg >= last.elevation) return last.luxPerWm2;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (elevationDeg <= b.elevation) {
      const f = (elevationDeg - a.elevation) / (b.elevation - a.elevation);
      return a.luxPerWm2 + f * (b.luxPerWm2 - a.luxPerWm2);
    }
  }
  return last.luxPerWm2;
}

export interface DailyBeamSunshine {
  date: string;
  hours: number;
}

export function sunshineFromIlluminance(
  samples: ReadonlyArray<LuxSample>,
  points: ReadonlyArray<CalibrationPoint>,
  lat: number,
  lon: number,
  calendar: Calendar,
  maxIntervalMs = 10 * 60 * 1000,
): DailyBeamSunshine[] {
  if (samples.length < 2 || points.length < 1) return [];
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return [];

  const valid = samples
    .filter((s) => s != null && Number.isFinite(s.ts) && Number.isFinite(s.lux) && s.lux >= 0)
    .slice()
    .sort((a, b) => a.ts - b.ts);
  if (valid.length < 2) return [];

  const totals = new Map<string, number>();
  for (let i = 0; i < valid.length - 1; i++) {
    const s = valid[i];
    const gap = valid[i + 1].ts - s.ts;
    if (gap <= 0 || gap > maxIntervalMs) continue;

    const date = new Date(s.ts);
    const elevation = solarElevationDeg(date, lat, lon);
    if (elevation < MIN_ELEVATION) continue;
    const ghi = s.lux / gainAt(points, elevation);
    if (erbsDni(ghi, elevation, dayOfYearUtc(date)) <= BEAM_THRESHOLD) continue;

    const key = calendar.dayKey(s.ts);
    totals.set(key, (totals.get(key) ?? 0) + gap);
  }

  return Array.from(totals.entries())
    .map(([date, ms]) => ({ date, hours: ms / HOUR_MS }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
