// The sunshine line of the info popup (ADR-0036, step 7): which sensor the
// measured part comes from, why Open-Meteo stepped in, the cross-check
// notice and the info button's warning state.

import { describe, it, expect } from 'vitest';
import en from '../src/locales/en.js';
import { buildChartLegend } from '../src/chart-legend.js';
import { sourceLegend, sourcesAlert, sunshineSourceInfo } from '../src/render/source-lines.js';
import { openMeteoFetchWindow } from '../src/forecast-pipeline.js';
import { openMeteoSunshineByDay } from '../src/sunshine-check.js';

const str = (k) => en[k] ?? k;
const NAMES = { 'sensor.lux': 'Garden light', 'sensor.sun': 'Sun hours' };

const config = (over = {}) => ({
  show_station: true,
  sensors: { illuminance: 'sensor.lux' },
  forecast: { type: 'daily', show_sunshine: true },
  ...over,
});
const info = (over = {}) => sunshineSourceInfo({
  config: config(),
  state: { method: 'beam', usable: true },
  check: null,
  str,
  entityName: (id) => NAMES[id] ?? id,
  language: 'en',
  stationLabel: 'Station',
  ...over,
});

const LOW = { verdict: 'low', ratio: 0.05, days: 10, estimateHours: 0.74, openMeteoHours: 14.67 };

describe('sunshineSourceInfo', () => {
  it('names the illuminance estimate and the sensor', () => {
    expect(info()).toEqual({
      text: 'Station · estimated from illuminance · Garden light',
      entityId: 'sensor.lux',
      problem: false,
    });
  });

  it('names the sunshine sensor', () => {
    const r = info({ config: config({ sensors: { illuminance: 'sensor.lux', sunshine_duration: 'sensor.sun' } }), state: null });
    expect(r).toEqual({ text: 'Station · Sun hours', entityId: 'sensor.sun', problem: false });
  });

  it.each([
    ['not-enough-data', 'not enough statistics yet'],
    ['implausible', 'its readings do not look like outdoor light'],
    ['unknown-unit', 'unknown unit'],
    ['no-history', 'no history available'],
  ])('falls back to Open-Meteo with a reason: %s', (reason, why) => {
    const r = info({ state: { method: 'beam', usable: false, reason } });
    expect(r).toEqual({
      text: `Open-Meteo · Garden light cannot be used: ${why}`,
      entityId: 'sensor.lux',
      fallback: true,
      problem: true,
    });
  });

  it('does not name Open-Meteo when `forecast.openmeteo: false` switched it off', () => {
    const base = config();
    const r = info({
      config: { ...base, forecast: { ...base.forecast, openmeteo: false } },
      state: { method: 'beam', usable: false, reason: 'implausible' },
    });
    expect(r).toEqual({
      text: 'Garden light cannot be used: its readings do not look like outdoor light',
      entityId: 'sensor.lux',
      fallback: false,
      problem: true,
    });
  });

  it('adds the totals and the problem look on low and high', () => {
    const r = info({ check: LOW });
    expect(r.text).toBe('Station · estimated from illuminance · Garden light');
    expect(r.note).toBe('last 10 days: 0.7 h estimated, 14.7 h Open-Meteo');
    expect(r.problem).toBe(true);
    expect(info({ check: { ...LOW, verdict: 'high', estimateHours: 40 } }).problem).toBe(true);
  });

  it('stays quiet on ok and not-enough-data', () => {
    expect(info({ check: { ...LOW, verdict: 'ok' } }).problem).toBe(false);
    expect(info({ check: { ...LOW, verdict: 'not-enough-data' } }).note).toBeUndefined();
  });

  it('says nothing when the estimate is switched off, outside the daily view or without the bar', () => {
    expect(info({ state: { method: 'off', usable: false } })).toBeNull();
    expect(info({ state: null })).toBeNull();
    expect(info({ config: config({ forecast: { type: 'hourly', show_sunshine: true } }) })).toBeNull();
    expect(info({ config: config({ forecast: { type: 'daily', show_sunshine: false } }) })).toBeNull();
    expect(info({ config: config({ show_station: false }) })).toBeNull();
  });

  it('uses the configured station label and the number format of the language', () => {
    const r = info({ check: { ...LOW, openMeteoHours: 14.7 }, stationLabel: 'My station', language: 'de' });
    expect(r.text.startsWith('My station · ')).toBe(true);
    expect(r.note).toContain('0,7');
  });
});

describe('legend sunshine line', () => {
  const base = {
    showStation: true,
    showForecast: false,
    pastFromOpenMeteo: false,
    showSunshine: true,
    sunshineParts: { station: 'sensor', forecast: 'openmeteo' },
    showTempLow: true,
    colors: { high: 'o', low: 'b', precip: 's', sunshine: 'gold' },
    text: {
      high: 'High', low: 'Low', precip: 'P', sunshine: 'Sunshine', measured: 'Measured', forecast: 'Forecast',
      measuredNote: 'measured', forecastNote: 'forecast', stationSource: 'Station', forecastSource: 'met.no',
      openMeteo: 'Open-Meteo', sunshineTitleOpenMeteo: 'OM fills in',
    },
  };
  const sun = (sunshineSource) => buildChartLegend({ ...base, sunshineSource }).find((i) => i.text.startsWith('Sunshine'));

  it('puts the estimate before the forecast part, with the entity id in the tooltip', () => {
    expect(sun(info())).toEqual({
      swatch: 'bar',
      colors: ['gold'],
      text: 'Sunshine: Station · estimated from illuminance · Garden light (measured) · Open-Meteo (forecast)',
      title: 'sensor.lux\nOM fills in',
    });
  });

  it('colours a failed cross-check like a problem line and appends the totals', () => {
    const item = sun(info({ check: LOW }));
    expect(item.problem).toBe(true);
    expect(item.text.endsWith('· last 10 days: 0.7 h estimated, 14.7 h Open-Meteo')).toBe(true);
  });

  it('shows the fallback as a problem and credits Open-Meteo', () => {
    const item = sun(info({ state: { method: 'beam', usable: false, reason: 'not-enough-data' } }));
    expect(item.problem).toBe(true);
    expect(item.text).toContain('Open-Meteo · Garden light cannot be used: not enough statistics yet (measured)');
    expect(item.title).toBe('sensor.lux\nOM fills in');
  });

  it('leaves out the tooltip and note when the info has neither', () => {
    const item = buildChartLegend({
      ...base,
      sunshineParts: { station: 'sensor', forecast: null },
      sunshineSource: { text: 'Station · sensor.sun', problem: false },
    }).find((i) => i.text.startsWith('Sunshine'));
    expect(item).toEqual({ swatch: 'bar', colors: ['gold'], text: 'Sunshine: Station · sensor.sun (measured)' });
  });

  it('credits Open-Meteo for a fallback without a forecast part', () => {
    const item = buildChartLegend({
      ...base,
      sunshineParts: { station: 'openmeteo', forecast: null },
      sunshineSource: { text: 'Open-Meteo · lux unusable', fallback: true, problem: true },
    }).find((i) => i.text.startsWith('Sunshine'));
    expect(item.title).toBe('OM fills in');
    expect(item.problem).toBe(true);
  });

  it('shows only the forecast part when no station part exists', () => {
    const item = buildChartLegend({
      ...base,
      sunshineParts: { station: null, forecast: 'entity' },
      sunshineSource: { text: 'ignored', fallback: true, problem: false },
    }).find((i) => i.text.startsWith('Sunshine'));
    expect(item.text).toBe('Sunshine: met.no (forecast)');
    expect(item.title).toBeUndefined();
  });

  it('keeps the plain line without source info', () => {
    expect(sun(null).text).toBe('Sunshine: Station (measured) · Open-Meteo (forecast)');
    expect(sun(null).problem).toBeUndefined();
  });

  it('sourceLegend hands the info through', () => {
    const items = sourceLegend({
      config: { forecast: { type: 'daily', show_sunshine: true } },
      resolve: () => ({
        pastFromOpenMeteo: false,
        sunshineParts: base.sunshineParts,
        sunshineSource: info(),
        colors: base.colors,
      }),
      str,
    });
    expect(items.find((i) => i.text.startsWith(en.sunshine)).text).toContain('estimated from illuminance');
  });
});

describe('info button warning state', () => {
  const live = { temperature: { kind: 'station', entityId: 'sensor.t' } };
  const cfg = { show_attributes: false };

  it('is raised for a low cross-check and for the fallback', () => {
    expect(sourcesAlert(cfg, live, new Set(), info({ check: LOW }))).toBe(true);
    expect(sourcesAlert(cfg, live, new Set(), info({ state: { method: 'beam', usable: false, reason: 'no-history' } }))).toBe(true);
  });

  it('stays muted for a usable estimate, a sunshine sensor and no info', () => {
    expect(sourcesAlert(cfg, live, new Set(), info())).toBe(false);
    expect(sourcesAlert(cfg, live, new Set(), null)).toBe(false);
    expect(sourcesAlert(cfg, live, new Set())).toBe(false);
  });
});

describe('Open-Meteo window for the cross-check', () => {
  const cfg = (over = {}) => ({
    days: 7,
    forecast_days: 5,
    sensors: { illuminance: 'sensor.lux' },
    forecast: { type: 'daily' },
    ...over,
  });

  it('covers 14 completed days when the estimate is active', () => {
    expect(openMeteoFetchWindow(cfg()).pastDays).toBe(14);
    expect(openMeteoFetchWindow(cfg({ days: 30 })).pastDays).toBe(31);
  });

  it('keeps the plain window otherwise', () => {
    expect(openMeteoFetchWindow(cfg({ sensors: {} })).pastDays).toBe(8);
    expect(openMeteoFetchWindow(cfg({ sensors: { illuminance: 'sensor.lux', sunshine_duration: 'sensor.sun' } })).pastDays).toBe(8);
    expect(openMeteoFetchWindow(cfg({ forecast: { type: 'daily', sunshine_from_illuminance: false } })).pastDays).toBe(8);
    expect(openMeteoFetchWindow(cfg({ condition_mapping: { sunshine_lux_ratio: 0.5 } })).pastDays).toBe(8);
    expect(openMeteoFetchWindow(cfg({ forecast: { type: 'hourly' } })).pastDays).toBe(8);
  });
});

describe('openMeteoSunshineByDay', () => {
  it('reads hours for the requested days and skips the ones without a value', () => {
    const daily = [{ date: '2026-12-03', value: 3600 }, { date: '2026-12-04', value: 7200 }];
    expect(openMeteoSunshineByDay(daily, ['2026-12-03', '2026-12-05'])).toEqual({ '2026-12-03': 1 });
  });
});
