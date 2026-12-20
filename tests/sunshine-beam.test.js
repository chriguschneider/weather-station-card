import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  solarElevationDeg,
  refractionDeg,
  haurwitzGhi,
  extraterrestrialHorizontal,
  erbsDni,
  calibrateIlluminance,
  gainAt,
  sunshineFromIlluminance,
} from '../src/sunshine-beam.js';
import { sunshineFromLuxHistory } from '../src/sunshine-source.js';
import { Calendar } from '../src/utils/time-zone.js';

const LAT = 46.9;
const LON = 7.4;
const NOW = new Date('2026-12-13T00:00:00+01:00');
const ENTITY = 'sensor.weather_station_illuminance';

const load = (name) =>
  JSON.parse(readFileSync(new URL(`./fixtures/illuminance/${name}`, import.meta.url), 'utf8'))[ENTITY];
const hourly = load('illuminance-statistics-hourly-60d.json');
const history = load('illuminance-history-2026-12-10-and-12.json');
const samples = history.map((r) => ({ ts: r.lu * 1000, lux: Number(r.s) }));

describe('irradiance formulas', () => {
  it('haurwitzGhi', () => {
    expect(haurwitzGhi(30)).toBeCloseTo(487.9, 0);
    expect(haurwitzGhi(0)).toBe(0);
    expect(haurwitzGhi(-5)).toBe(0);
  });

  it('refractionDeg follows the NOAA branches', () => {
    expect(refractionDeg(90)).toBe(0);
    expect(refractionDeg(86)).toBe(0);
    // 58.1/tan(30°) - 0.07/tan³ + 0.000086/tan⁵ = 100.27 arcsec
    expect(refractionDeg(30)).toBeCloseTo(0.02785, 4);
    // polynomial branch: 1735 arcsec at 0°
    expect(refractionDeg(0)).toBeCloseTo(1735 / 3600, 6);
    // lowest calibration bin: 535.4 arcsec at 5.5°
    expect(refractionDeg(5.5)).toBeCloseTo(0.14871, 4);
    expect(refractionDeg(-5)).toBeGreaterThan(0);
    expect(refractionDeg(NaN)).toBe(0);
  });

  it('solarElevationDeg at Bern solar noon on the winter solstice', () => {
    const e = solarElevationDeg(new Date('2026-12-21T11:30:00Z'), LAT, LON);
    expect(e).toBeGreaterThan(19);
    expect(e).toBeLessThan(21);
  });

  describe('erbsDni', () => {
    const el = 30;
    const doy = 100;
    const h0 = extraterrestrialHorizontal(el, doy);
    const dni = (kt, kd) => (kt * h0 * (1 - kd)) / Math.sin((el * Math.PI) / 180);

    it('is 0 for no light and below 3 degrees', () => {
      expect(erbsDni(0, el, doy)).toBe(0);
      expect(erbsDni(-1, el, doy)).toBe(0);
      expect(erbsDni(300, 2.9, doy)).toBe(0);
    });

    it('region kt <= 0.22 (kt 0.2, kd = 1 - 0.09 * 0.2 = 0.982)', () => {
      expect(erbsDni(0.2 * h0, el, doy)).toBeCloseTo(dni(0.2, 0.982), 6);
    });

    it('middle region (kt 0.5, kd = 0.65915)', () => {
      expect(erbsDni(0.5 * h0, el, doy)).toBeCloseTo(dni(0.5, 0.65915), 4);
    });

    it('region kt > 0.8 (kt 0.85, kd = 0.165)', () => {
      expect(erbsDni(0.85 * h0, el, doy)).toBeCloseTo(dni(0.85, 0.165), 6);
    });
  });
});

describe('calibrateIlluminance', () => {
  it('reproduces the reference curve on the fixture', () => {
    const r = calibrateIlluminance(hourly, LAT, LON, NOW);
    expect(r.ok).toBe(true);
    const expected = [
      [5.5, 70.1], [10.5, 56.6], [15.5, 58.7], [21, 64.5], [27, 72.0], [34, 78.1],
    ];
    expect(r.points).toHaveLength(expected.length);
    expected.forEach(([el, gain], i) => {
      expect(r.points[i].elevation).toBe(el);
      expect(Math.abs(r.points[i].luxPerWm2 / gain - 1)).toBeLessThan(0.03);
    });
  });

  it('needs 14 distinct days', () => {
    const cut = hourly[0].start + 10 * 24 * 3600 * 1000;
    const few = hourly.filter((h) => h.start < cut);
    expect(calibrateIlluminance(few, LAT, LON, NOW)).toEqual({ ok: false, reason: 'not-enough-data' });
  });

  it('needs a bin with 12 hours', () => {
    expect(calibrateIlluminance(hourly.slice(0, 40), LAT, LON, NOW))
      .toEqual({ ok: false, reason: 'not-enough-data' });
    expect(calibrateIlluminance([], LAT, LON, NOW)).toEqual({ ok: false, reason: 'not-enough-data' });
  });

  it('rejects an implausible gain', () => {
    const dark = hourly.map((h) => ({ ...h, mean: h.mean / 20 }));
    expect(calibrateIlluminance(dark, LAT, LON, NOW)).toEqual({ ok: false, reason: 'implausible' });
  });
});

describe('gainAt', () => {
  const pts = [{ elevation: 10, luxPerWm2: 50 }, { elevation: 20, luxPerWm2: 70 }];
  it('interpolates linearly and is flat outside', () => {
    expect(gainAt(pts, 15)).toBeCloseTo(60, 9);
    expect(gainAt(pts, 2)).toBe(50);
    expect(gainAt(pts, 60)).toBe(70);
  });
});

describe('sunshineFromIlluminance', () => {
  const cal = new Calendar('Europe/Zurich');
  const curve = calibrateIlluminance(hourly, LAT, LON, NOW).points;

  it('estimates the sunny and the overcast fixture day', () => {
    const days = Object.fromEntries(
      sunshineFromIlluminance(samples, curve, LAT, LON, cal).map((d) => [d.date, d.hours]),
    );
    expect(Math.abs(days['2026-12-12'] - 6.31)).toBeLessThanOrEqual(0.25);
    expect(days['2026-12-10'] ?? 0).toBeLessThanOrEqual(0.2);
  });

  // The card's clearSkyLuxFactory omits the equation of time (0.53 h here);
  // the reference sunny day is 6.73 h.
  it('the fixed 0.6 ratio misses the sunny day (documents the bug)', () => {
    const days = Object.fromEntries(
      sunshineFromLuxHistory(samples, LAT, LON, cal, 0.6).map((d) => [d.date, d.hours]),
    );
    expect(days['2026-12-12']).toBeLessThan(1);
  });

  it('skips gaps over the maximum interval and samples below 3 degrees', () => {
    const noon = Date.UTC(2026, 11, 12, 11, 30);
    const bright = [{ ts: noon, lux: 20000 }, { ts: noon + 11 * 60000, lux: 20000 }];
    expect(sunshineFromIlluminance(bright, curve, LAT, LON, cal)).toEqual([]);
    const night = [{ ts: Date.UTC(2026, 11, 12, 0), lux: 20000 }, { ts: Date.UTC(2026, 11, 12, 0, 1), lux: 20000 }];
    expect(sunshineFromIlluminance(night, curve, LAT, LON, cal)).toEqual([]);
  });

  it('returns [] for too few samples or bad coordinates', () => {
    expect(sunshineFromIlluminance([], curve, LAT, LON, cal)).toEqual([]);
    expect(sunshineFromIlluminance(samples, curve, NaN, LON, cal)).toEqual([]);
  });
});
