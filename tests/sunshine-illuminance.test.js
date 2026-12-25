// Station sunshine from an illuminance sensor through MeasuredDataSource
// and the forecast pipeline (ADR-0036, slice 2/3), on the real fixtures
// of tests/fixtures/illuminance/ (see its README for location and zone).
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { MeasuredDataSource } from '../src/data-source.js';
import { normalizeConfig } from '../src/card-config.js';
import { buildForecastEntries, planSources } from '../src/forecast-pipeline.js';
import { clearDedupeCaches } from '../src/utils/shared-requests.js';
import { Calendar } from '../src/utils/time-zone.js';

const ENTITY = 'sensor.weather_station_illuminance';
const LAT = 46.9;
const LON = 7.4;
const NOW = new Date('2026-12-13T00:00:00+01:00');
const DAY_MS = 24 * 3600 * 1000;
const cal = new Calendar('Europe/Zurich');
const sensors = { illuminance: ENTITY };

const load = (name) =>
  JSON.parse(readFileSync(new URL(`./fixtures/illuminance/${name}`, import.meta.url), 'utf8'))[ENTITY];
const hourly = load('illuminance-statistics-hourly-60d.json');
const history = load('illuminance-history-2026-12-10-and-12.json');

const isCalibration = (m) => m.type === 'recorder/statistics_during_period' && m.types.length === 1 && m.types[0] === 'mean';
const isHistory = (m) => m.type === 'history/history_during_period';

let storage;
let statistics;
let historyRows;

function makeHass(states = {}) {
  return {
    config: { latitude: LAT, longitude: LON, time_zone: 'Europe/Zurich' },
    states,
    callWS: vi.fn(async (m) => {
      if (isCalibration(m)) return { [ENTITY]: statistics };
      if (isHistory(m)) return { [ENTITY]: historyRows };
      return {};
    }),
  };
}

async function fetchDaily(hass, extra = {}) {
  clearDedupeCaches();
  const ds = new MeasuredDataSource(hass, { sensors, days: 7, ...extra }, cal);
  const entries = await ds._fetchAggregates();
  const byDay = Object.fromEntries(entries.map((e) => [cal.dayKey(new Date(e.datetime)), e]));
  return { ds, entries, byDay };
}

beforeEach(() => {
  storage = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (k) => storage.get(k) ?? null,
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
    },
  };
  vi.useFakeTimers({ now: NOW });
  vi.spyOn(console, 'debug').mockImplementation(() => {});
  statistics = hourly;
  historyRows = history;
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  delete globalThis.window;
});

describe('daily station sunshine from illuminance (ADR-0036)', () => {
  it('estimates the sunny and the overcast fixture day', async () => {
    const hass = makeHass();
    const { ds, byDay } = await fetchDaily(hass);
    // Issue #584: 6.47 ± 0.25; the recomputed reference (fixture README,
    // apparent elevation) is 6.31, inside that band.
    expect(Math.abs(byDay['2026-12-12'].sunshine - 6.47)).toBeLessThanOrEqual(0.25);
    expect(byDay['2026-12-10'].sunshine).toBeLessThanOrEqual(0.2);
    // A usable estimate stays authoritative: days without sun are 0 h.
    expect(byDay['2026-12-08'].sunshine).toBe(0);
    expect(ds.illuminanceSunshine).toMatchObject({ method: 'beam', usable: true });
    expect(ds.illuminanceSunshine.points).toHaveLength(6);
    // The cross-check reads the completed days (ADR-0036, step 6).
    expect(Math.abs(ds.illuminanceDays['2026-12-12'] - 6.47)).toBeLessThanOrEqual(0.25);
    expect(ds.illuminanceDays['2026-12-08']).toBe(0);

    const calls = hass.callWS.mock.calls.map(([m]) => m).filter(isCalibration);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ statistic_ids: [ENTITY], period: 'hour', types: ['mean'] });
    expect(new Date(calls[0].end_time) - new Date(calls[0].start_time)).toBe(60 * DAY_MS);
  });

  it('keeps the legacy fixed-ratio method with sunshine_lux_ratio set', async () => {
    const hass = makeHass();
    const { ds, byDay } = await fetchDaily(hass, { condition_mapping: { sunshine_lux_ratio: 0.6 } });
    // Issue #584 says below 0.5 h; the fixture README measures 0.53 h for
    // this rule since the apparent-elevation recomputation, so the bound
    // is the one of tests/sunshine-beam.test.js.
    expect(byDay['2026-12-12'].sunshine).toBeLessThan(1);
    expect(ds.illuminanceSunshine).toEqual({ method: 'ratio', usable: true });
    expect(hass.callWS.mock.calls.map(([m]) => m).filter(isCalibration)).toHaveLength(0);
  });

  it('leaves the station columns to Open-Meteo when the sensor cannot be calibrated', async () => {
    statistics = hourly.slice(0, 40);
    const hass = makeHass();
    const { ds, entries, byDay } = await fetchDaily(hass);
    expect(byDay['2026-12-12'].sunshine).toBeNull();
    expect(entries.every((e) => e.sunshine === null)).toBe(true);
    expect(ds.illuminanceSunshine).toEqual({ method: 'beam', usable: false, reason: 'not-enough-data' });
    expect(ds.illuminanceDays).toBeNull();
    expect(hass.callWS.mock.calls.map(([m]) => m).filter(isHistory)).toHaveLength(0);

    const config = normalizeConfig({ sensors, forecast: { show_sunshine: true } });
    const plan = planSources(config, null, cal);
    expect(plan.openMeteo.sunshine).toBe(true);
    const openMeteo = {
      getDailyValues: () => entries.map((e) => ({ date: cal.dayKey(new Date(e.datetime)), value: 18000 })),
      getHourlyValues: () => null,
    };
    const out = buildForecastEntries(entries, { plan, calendar: cal, hass, openMeteo, location: null });
    const station = out.entries.slice(0, out.stationCount);
    expect(station).toHaveLength(entries.length);
    for (const e of station) expect(e.sunshine).toBe(5);
  });

  it('reports an implausible gain', async () => {
    statistics = hourly.map((h) => ({ ...h, mean: h.mean / 20 }));
    const { ds, byDay } = await fetchDaily(makeHass());
    expect(byDay['2026-12-12'].sunshine).toBeNull();
    expect(ds.illuminanceSunshine).toEqual({ method: 'beam', usable: false, reason: 'implausible' });
  });

  it('reports an unknown unit without any request for it', async () => {
    const hass = makeHass({ [ENTITY]: { state: '5', attributes: { unit_of_measurement: 'klx' } } });
    const { ds, byDay } = await fetchDaily(hass);
    expect(byDay['2026-12-12'].sunshine).toBeNull();
    expect(ds.illuminanceSunshine).toEqual({ method: 'beam', usable: false, reason: 'unknown-unit' });
    const calls = hass.callWS.mock.calls.map(([m]) => m);
    expect(calls.filter(isCalibration)).toHaveLength(0);
    expect(calls.filter(isHistory)).toHaveLength(0);
  });

  it('reports no history when the history is empty and nothing is cached', async () => {
    historyRows = [];
    const { ds, byDay } = await fetchDaily(makeHass());
    expect(byDay['2026-12-12'].sunshine).toBeNull();
    expect(ds.illuminanceSunshine).toEqual({ method: 'beam', usable: false, reason: 'no-history' });
  });

  it('reports no history when the statistics call fails, and does not cache that', async () => {
    const hass = makeHass();
    hass.callWS.mockImplementation(async (m) => {
      if (isCalibration(m)) throw new Error('recorder offline');
      return {};
    });
    const { ds } = await fetchDaily(hass);
    expect(ds.illuminanceSunshine).toEqual({ method: 'beam', usable: false, reason: 'no-history' });
    expect([...storage.keys()].some((k) => k.startsWith('wsc_lux_cal_'))).toBe(false);
  });

  it('calibrates W/m² sensors on their means converted to lux', async () => {
    statistics = hourly.map((h) => ({ ...h, mean: h.mean / 120 }));
    historyRows = history.map((r) => ({ ...r, s: String(Number(r.s) / 120) }));
    const hass = makeHass({ [ENTITY]: { state: '0', attributes: { unit_of_measurement: 'W/m²' } } });
    const { ds, byDay } = await fetchDaily(hass);
    expect(ds.illuminanceSunshine.usable).toBe(true);
    expect(Math.abs(byDay['2026-12-12'].sunshine - 6.47)).toBeLessThanOrEqual(0.25);
  });

  it('switched off: no history and no statistics call, Open-Meteo plans the columns', async () => {
    const hass = makeHass();
    const { ds, entries } = await fetchDaily(hass, { forecast: { sunshine_from_illuminance: false } });
    const calls = hass.callWS.mock.calls.map(([m]) => m);
    expect(calls.filter(isCalibration)).toHaveLength(0);
    expect(calls.filter(isHistory)).toHaveLength(0);
    expect(entries.every((e) => e.sunshine === null)).toBe(true);
    expect(ds.illuminanceSunshine).toEqual({ method: 'off', usable: false });

    const config = normalizeConfig({ sensors, forecast: { show_sunshine: true, sunshine_from_illuminance: false } });
    const plan = planSources(config, null, cal);
    expect(plan.sunshine.station).toBe('openmeteo');
    expect(plan.openMeteo.sunshine).toBe(true);
  });

  it('a sunshine_duration sensor leaves the illuminance state empty', async () => {
    const hass = makeHass();
    clearDedupeCaches();
    const both = { ...sensors, sunshine_duration: 'sensor.sun' };
    const ds = new MeasuredDataSource(hass, { sensors: both, days: 7 }, cal);
    await ds._fetchAggregates();
    expect(ds.illuminanceSunshine).toBeNull();
    expect(hass.callWS.mock.calls.map(([m]) => m).filter(isCalibration)).toHaveLength(0);
  });
});

describe('illuminance caches (ADR-0036)', () => {
  const dayKey = `wsc_lux_days_Europe/Zurich_${ENTITY}`;
  const calKey = `wsc_lux_cal_Europe/Zurich_${ENTITY}`;

  it('does not serve days written by the old cache version', async () => {
    const days = {};
    for (let i = 1; i <= 7; i++) days[cal.dayKey(cal.addDays(cal.startOfDay(NOW), -i))] = 0.3;
    storage.set(dayKey, JSON.stringify({ v: 2, threshold: 0.6, lat: LAT, lon: LON, scale: 1, days }));
    const hass = makeHass();
    const { byDay } = await fetchDaily(hass);
    expect(byDay['2026-12-12'].sunshine).toBeGreaterThan(6);
    const historyCall = hass.callWS.mock.calls.map(([m]) => m).find(isHistory);
    // The full window is fetched again, not only today.
    expect(new Date(historyCall.start_time).getTime()).toBeLessThan(cal.startOfDay(NOW).getTime());
    expect(JSON.parse(storage.get(dayKey))).toMatchObject({ v: 3, method: 'beam' });
  });

  it('does not serve ratio days to the beam method', async () => {
    const days = {};
    for (let i = 1; i <= 7; i++) days[cal.dayKey(cal.addDays(cal.startOfDay(NOW), -i))] = 0.3;
    storage.set(dayKey, JSON.stringify({ v: 3, method: 'ratio', threshold: 0.6, lat: LAT, lon: LON, scale: 1, days }));
    const { byDay } = await fetchDaily(makeHass());
    expect(byDay['2026-12-12'].sunshine).toBeGreaterThan(6);
  });

  it('caches the calibration for 24 h', async () => {
    const hass = makeHass();
    await fetchDaily(hass);
    const stored = JSON.parse(storage.get(calKey));
    expect(stored).toMatchObject({ v: 1, lat: LAT, lon: LON, scale: 1, cal: { ok: true } });

    vi.setSystemTime(NOW.getTime() + 23 * 3600 * 1000);
    const { ds } = await fetchDaily(hass);
    expect(ds.illuminanceSunshine.usable).toBe(true);
    expect(hass.callWS.mock.calls.map(([m]) => m).filter(isCalibration)).toHaveLength(1);

    vi.setSystemTime(NOW.getTime() + 25 * 3600 * 1000);
    await fetchDaily(hass);
    expect(hass.callWS.mock.calls.map(([m]) => m).filter(isCalibration)).toHaveLength(2);
  });

  it('caches an unusable calibration too, and serves its reason', async () => {
    statistics = hourly.slice(0, 40);
    const hass = makeHass();
    await fetchDaily(hass);
    const { ds } = await fetchDaily(hass);
    expect(ds.illuminanceSunshine.reason).toBe('not-enough-data');
    expect(hass.callWS.mock.calls.map(([m]) => m).filter(isCalibration)).toHaveLength(1);
  });

  it('ignores a calibration cached for another location, unit scale or in a bad shape', async () => {
    const hass = makeHass();
    await fetchDaily(hass);
    const good = JSON.parse(storage.get(calKey));
    const variants = [
      { ...good, lat: LAT + 1 },
      { ...good, scale: 120 },
      { ...good, v: 0 },
      { ...good, at: NOW.getTime() + DAY_MS },
      { ...good, cal: { ok: true, points: [] } },
      { ...good, cal: { ok: true, points: [{ elevation: 5, luxPerWm2: -1 }] } },
      { ...good, cal: { ok: false, reason: 'other' } },
      { ...good, cal: null },
    ];
    let expected = 1;
    for (const v of variants) {
      storage.set(calKey, JSON.stringify(v));
      await fetchDaily(hass);
      expected += 1;
      expect(hass.callWS.mock.calls.map(([m]) => m).filter(isCalibration)).toHaveLength(expected);
    }
    storage.set(calKey, '{not json');
    await fetchDaily(hass);
    expect(hass.callWS.mock.calls.map(([m]) => m).filter(isCalibration)).toHaveLength(expected + 1);
  });

  it('reads statistics with ISO start strings', async () => {
    statistics = hourly.map((h) => ({ ...h, start: new Date(h.start).toISOString() }));
    const { ds } = await fetchDaily(makeHass());
    expect(ds.illuminanceSunshine.usable).toBe(true);
  });
});
