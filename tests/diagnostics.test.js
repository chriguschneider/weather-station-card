// Support export of the info popup (#586): pure builder and formatter.

import { describe, it, expect } from 'vitest';
import { buildDiagnostics, diagnosticsFilename, formatDiagnostics } from '../src/diagnostics.js';
import { Calendar } from '../src/utils/time-zone.js';

function sources(over = {}) {
  return {
    openMeteo: null,
    measured: {},
    forecastSource: {},
    stationError: null,
    forecastError: null,
    stationReady: true,
    forecastReady: true,
    stationData: [{}, {}],
    forecastData: [{}],
    missingSensors: ['sensor.gone'],
    allExpectedDataReady: () => true,
    ...over,
  };
}

function hass() {
  return {
    language: 'de',
    config: {
      version: '2026.12.1',
      latitude: 46.9234,
      longitude: 7.4189,
      time_zone: 'Europe/Zurich',
      unit_system: { temperature: '°C', length: 'km' },
    },
    // HA's session objects: never part of the export.
    auth: { data: { access_token: 'secret' } },
    user: { name: 'Owner', is_admin: true },
    connection: { options: { auth: { accessToken: 'secret' } } },
    states: {
      'sensor.temp': {
        state: '3.4',
        attributes: { device_class: 'temperature', unit_of_measurement: '°C', friendly_name: 'Garden' },
        last_changed: '2026-12-31T09:00:00+00:00',
      },
      'weather.home': {
        state: 'cloudy',
        attributes: { supported_features: 3, temperature: 4 },
      },
    },
    entities: {
      'sensor.temp': { platform: 'mqtt' },
      'weather.home': { platform: 'meteoswiss' },
    },
  };
}

const CONFIG = {
  type: 'custom:weather-station-card',
  weather_entity: 'weather.home',
  show_forecast: true,
  location: { latitude: 46.9234, longitude: 7.4189, time_zone: 'Europe/Zurich' },
  sensors: { temperature: 'sensor.temp', humidity: 'sensor.gone' },
  forecast: { type: 'daily', show_sunshine: true },
};

const PLAN = {
  type: 'daily',
  granularity: 'daily',
  past: 'recorder',
  forecastSlice: [{ datetime: '2027-01-01', temperature: 5 }],
  sunshine: { station: 'sensor', forecast: 'entity' },
  cloudExponent: 1.7,
  precipProbability: false,
  openMeteo: { past: false, sunshine: false, precipProbability: false },
};

function build(over = {}) {
  return buildDiagnostics({
    cardVersion: '3.2.0',
    hass: hass(),
    config: CONFIG,
    userAgent: 'Mozilla/5.0 test',
    now: Date.UTC(2026, 11, 31, 9, 5),
    sources: sources(),
    plan: PLAN,
    chartBuilt: true,
    firstDaily: { datetime: '2027-01-01', temperature: 5.5, templow: -2.25, condition: 'sunny' },
    firstHourly: { datetime: '2027-01-01T10:00', temperature: 1.75, precipitation: 0.35 },
    sunshine: {
      state: { method: 'beam', usable: true, points: [{ elevation: 10, luxPerWm2: 110 }] },
      days: { '2026-12-30': 3.5, '2026-12-29': 1.25 },
      openMeteo: { '2026-12-30': 4 },
      check: { verdict: 'not-enough-data', ratio: null, days: 2, estimateHours: 4.75, openMeteoHours: 4 },
    },
    ...over,
  });
}

function allKeys(v, out = []) {
  if (Array.isArray(v)) v.forEach((c) => allKeys(c, out));
  else if (v && typeof v === 'object') {
    for (const [k, c] of Object.entries(v)) {
      out.push(k);
      allKeys(c, out);
    }
  }
  return out;
}

function allValues(v, out = []) {
  if (Array.isArray(v)) v.forEach((c) => allValues(c, out));
  else if (v && typeof v === 'object') Object.values(v).forEach((c) => allValues(c, out));
  else out.push(v);
  return out;
}

describe('buildDiagnostics', () => {
  it('rounds the card and the HA location to one decimal', () => {
    const d = build();
    expect(d.config.location).toEqual({ latitude: 46.9, longitude: 7.4, time_zone: 'Europe/Zurich' });
    expect(d.ha.location).toEqual({ latitude: 46.9, longitude: 7.4 });
    expect(d.location_used).toEqual({ latitude: 46.9, longitude: 7.4 });
    expect(JSON.stringify(d)).not.toMatch(/46\.92|7\.41/);
  });

  it('rounds the HA location when the card has none', () => {
    const { location, ...rest } = CONFIG;
    void location;
    const d = build({ config: rest });
    expect(d.config.location).toBeUndefined();
    expect(d.location_used).toEqual({ latitude: 46.9, longitude: 7.4 });
  });

  it('keeps the rest of the config as set', () => {
    const d = build();
    expect(d.config.sensors).toEqual(CONFIG.sensors);
    expect(d.config.forecast).toEqual(CONFIG.forecast);
    expect(d.config.weather_entity).toBe('weather.home');
  });

  it('reports versions, language, unit system, time zone and browser', () => {
    const d = build();
    expect(d.card).toEqual({ version: '3.2.0' });
    expect(d.ha.version).toBe('2026.12.1');
    expect(d.ha.language).toBe('de');
    expect(d.ha.time_zone).toBe('Europe/Zurich');
    expect(d.ha.unit_system).toEqual({ temperature: '°C', length: 'km' });
    expect(d.browser.user_agent).toBe('Mozilla/5.0 test');
    expect(d.generated).toBe('2026-12-31T09:05:00.000Z');
  });

  it('describes every configured sensor and marks a missing one', () => {
    const d = build();
    expect(d.sensors.temperature).toEqual({
      entity_id: 'sensor.temp',
      integration: 'mqtt',
      device_class: 'temperature',
      unit: '°C',
      state: '3.4',
      last_changed: '2026-12-31T09:00:00+00:00',
    });
    expect(d.sensors.humidity).toEqual({ entity_id: 'sensor.gone', integration: null, missing: true });
  });

  it('contains no auth, user, connection or access_token key at any depth', () => {
    const keys = allKeys(build());
    for (const k of ['access_token', 'auth', 'user', 'connection']) expect(keys).not.toContain(k);
    expect(JSON.stringify(build())).not.toContain('secret');
  });

  it('drops a blocked key even when the config carries one', () => {
    const d = build({ config: { ...CONFIG, auth: { access_token: 'x' }, extra: { user: 'me' } } });
    const keys = allKeys(d);
    expect(keys).not.toContain('auth');
    expect(keys).not.toContain('user');
    expect(d.config.extra).toEqual({});
  });

  it('lists the forecast field names, never their values', () => {
    const { weather } = build();
    expect(weather).toEqual({
      entity_id: 'weather.home',
      integration: 'meteoswiss',
      state: 'cloudy',
      forecast_types: ['daily', 'hourly'],
      daily_fields: ['condition', 'datetime', 'temperature', 'templow'],
      hourly_fields: ['datetime', 'precipitation', 'temperature'],
    });
    const values = allValues(weather);
    for (const v of [5.5, -2.25, 'sunny', 1.75, 0.35, '2027-01-01', '2027-01-01T10:00']) {
      expect(values).not.toContain(v);
    }
  });

  it('marks a missing weather entity and has no section without one', () => {
    const h = hass();
    delete h.states['weather.home'];
    const d = build({ hass: h, firstDaily: null, firstHourly: undefined });
    expect(d.weather).toMatchObject({ entity_id: 'weather.home', missing: true, forecast_types: [], daily_fields: null, hourly_fields: null });
    const { weather_entity, ...noWeather } = CONFIG;
    void weather_entity;
    expect(build({ config: noWeather }).weather).toBeNull();
  });

  it('reports the source plan without forecast values, plus the debug-panel state', () => {
    const { sources: s } = build();
    expect(s.plan).toEqual({
      type: 'daily',
      granularity: 'daily',
      past: 'recorder',
      forecast_slice_length: 1,
      sunshine: { station: 'sensor', forecast: 'entity' },
      cloudExponent: 1.7,
      precipProbability: false,
      openMeteo: { past: false, sunshine: false, precipProbability: false },
    });
    expect(s.render_mode).toBe('combination (station + forecast)');
    expect(s.station).toBe('subscribed, 2 point(s)');
    expect(s.forecast).toBe('subscribed, 1 point(s)');
    expect(s.missing_sensors).toEqual(['sensor.gone']);
    expect(s.empty_column_reasons).toEqual(['Sensors unavailable in HA: sensor.gone.']);
    expect(s.all_expected_data_ready).toBe(true);
    expect(s.chart_built).toBe(true);
  });

  it('reports source errors and a missing plan', () => {
    const d = build({ plan: null, sources: sources({ stationError: 'boom', missingSensors: null }) });
    expect(d.sources.plan).toBeNull();
    expect(d.sources.station).toBe('error — boom');
    expect(d.sources.station_error).toBe('boom');
    expect(d.sources.missing_sensors).toEqual([]);
  });

  it('reports the sunshine estimate per day next to Open-Meteo', () => {
    const { sunshine } = build();
    expect(sunshine).toEqual({
      method: 'beam',
      usable: true,
      reason: null,
      calibration_points: [{ elevation: 10, luxPerWm2: 110 }],
      days: [
        { date: '2026-12-29', estimate_hours: 1.25, open_meteo_hours: null },
        { date: '2026-12-30', estimate_hours: 3.5, open_meteo_hours: 4 },
      ],
      cross_check: { verdict: 'not-enough-data', ratio: null, days: 2, estimateHours: 4.75, openMeteoHours: 4 },
    });
  });

  it('reports an unusable estimate and no section without one', () => {
    const unusable = build({ sunshine: { state: { method: 'beam', usable: false, reason: 'implausible' }, days: null, openMeteo: null, check: null } });
    expect(unusable.sunshine).toEqual({ method: 'beam', usable: false, reason: 'implausible', calibration_points: [], days: [], cross_check: null });
    expect(build({ sunshine: { state: null, days: null, openMeteo: null, check: null } }).sunshine).toBeNull();
  });

  it('copes with no hass and no config', () => {
    const d = build({ hass: null, config: null, plan: null });
    expect(d.config).toBeNull();
    expect(d.ha).toEqual({ version: null, language: null, unit_system: null, time_zone: null, location: { latitude: null, longitude: null } });
    expect(d.location_used).toBeNull();
    expect(d.sensors).toEqual({});
    expect(d.weather).toBeNull();
  });
});

describe('formatDiagnostics', () => {
  it('wraps one json block in a collapsed details element', () => {
    const text = formatDiagnostics(build());
    expect(text.startsWith('<details><summary>Weather Station Card diagnostics</summary>\n')).toBe(true);
    expect(text.trimEnd().endsWith('</details>')).toBe(true);
    expect(text.match(/```json/g)).toHaveLength(1);
  });

  it('parses back to the same object', () => {
    const d = build();
    const m = /```json\n([\s\S]*?)\n```/.exec(formatDiagnostics(d));
    expect(JSON.parse(m[1])).toEqual(d);
  });
});

describe('diagnosticsFilename', () => {
  it('stamps the card zone time as YYYYMMDD-HHmm', () => {
    const now = Date.UTC(2026, 11, 31, 23, 7);
    expect(diagnosticsFilename(now, new Calendar('Europe/Zurich'))).toBe('weather-station-card-diagnostics-20270101-0007.json');
    expect(diagnosticsFilename(now, new Calendar('UTC'))).toBe('weather-station-card-diagnostics-20261231-2307.json');
  });
});
