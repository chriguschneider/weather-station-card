import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  bucketPrecipitation,
  MeasuredDataSource,
  ForecastDataSource,
  sunshineDailyTotals,
  reduceHourlyToDays,
} from '../src/data-source.js';
import { WeatherEntityFeature } from '../src/const.js';
import { clearDedupeCaches } from '../src/utils/shared-requests.js';
import { Calendar } from '../src/utils/time-zone.js';

const cal = new Calendar();

// Recorder WS calls are deduplicated module-wide (cross-card sharing in
// production) — reset between tests so identical request signatures in
// different cases don't leak each other's mocked responses.
beforeEach(() => clearDedupeCaches());

describe('bucketPrecipitation', () => {
  const day = (props) => ({ start: '2026-05-01T00:00:00', ...props });
  const series = (entries) => {
    const m = new Map();
    for (const [key, props] of Object.entries(entries)) {
      m.set(Number(key), day(props));
    }
    return m;
  };

  it('returns null when sensor has no map', () => {
    expect(bucketPrecipitation(undefined, 100, 99)).toBe(null);
    expect(bucketPrecipitation(null, 100, 99)).toBe(null);
  });

  it('returns null when today bucket missing', () => {
    expect(bucketPrecipitation(series({ 99: { max: 5 } }), 100, 99)).toBe(null);
  });

  it('uses `change` for total_increasing sensors', () => {
    expect(bucketPrecipitation(series({ 100: { change: 2.4, max: 30 } }), 100, 99)).toBe(2.4);
  });

  it('uses `sum` for total sensors when change absent', () => {
    expect(bucketPrecipitation(series({ 100: { sum: 1.7, max: 5 } }), 100, 99)).toBe(1.7);
  });

  it('falls back to today.max−prev.max for measurement sensors', () => {
    const s = series({ 100: { max: 30 }, 99: { max: 25 } });
    expect(bucketPrecipitation(s, 100, 99)).toBe(5);
  });

  it('returns today.max when previous bucket is missing (no baseline)', () => {
    expect(bucketPrecipitation(series({ 100: { max: 30 } }), 100, 99)).toBe(30);
  });

  it('returns today.max when delta is negative (counter reset)', () => {
    const s = series({ 100: { max: 5 }, 99: { max: 30 } });
    expect(bucketPrecipitation(s, 100, 99)).toBe(5);
  });

  it('returns null when today has no usable field', () => {
    expect(bucketPrecipitation(series({ 100: {} }), 100, 99)).toBe(null);
  });

  it('works for hourly buckets — change path', () => {
    // Hour keys: e.g. ms-since-epoch at the hour. Function is key-agnostic.
    const hourMs = 1716393600000;
    const prevHourMs = hourMs - 3600_000;
    const m = new Map();
    m.set(hourMs, { change: 0.3, max: 10 });
    expect(bucketPrecipitation(m, hourMs, prevHourMs)).toBe(0.3);
  });

  it('works for hourly buckets — measurement diff with reset', () => {
    const hourMs = 1716393600000;
    const prevHourMs = hourMs - 3600_000;
    const m = new Map();
    m.set(hourMs, { max: 2 });
    m.set(prevHourMs, { max: 25 }); // counter reset between hours
    expect(bucketPrecipitation(m, hourMs, prevHourMs)).toBe(2);
  });
});

describe('MeasuredDataSource._buildForecast', () => {
  // Build a stable wall-clock so dayKey alignment between fixture and code
  // is deterministic across timezones (we only care about local midnight).
  const startDay = new Date(2026, 4, 1, 0, 0, 0, 0); // May 1, local midnight
  const dayMs = (offsetDays) => {
    const d = new Date(startDay);
    d.setDate(startDay.getDate() + offsetDays);
    return { date: d, key: d.getTime() };
  };

  const fakeHass = {
    config: { latitude: 47.4 },
    callWS: vi.fn(),
  };

  const sensors = {
    temperature: 'sensor.temp',
    humidity: 'sensor.hum',
    illuminance: 'sensor.lux',
    precipitation: 'sensor.rain',
    pressure: 'sensor.pres',
    wind_speed: 'sensor.wind',
    gust_speed: 'sensor.gust',
    wind_direction: 'sensor.dir',
    uv_index: 'sensor.uv',
    dew_point: 'sensor.dew',
  };

  it('produces one entry per requested day, in chronological order', () => {
    const ds = new MeasuredDataSource(fakeHass, { sensors, days: 3 }, cal);
    // Fixture: stats start at startDay (offset 0). Loop in _buildForecast
    // iterates i=1..days, so day starts come from offsets 1..3.
    const stats = {
      'sensor.temp': [
        { start: dayMs(1).date.toISOString(), max: 20, min: 10, mean: 15 },
        { start: dayMs(2).date.toISOString(), max: 22, min: 12, mean: 17 },
        { start: dayMs(3).date.toISOString(), max: 18, min: 8, mean: 13 },
      ],
    };
    const out = ds._buildForecast(stats, sensors, startDay, 3);
    expect(out).toHaveLength(3);
    expect(out[0].temperature).toBe(20);
    expect(out[1].temperature).toBe(22);
    expect(out[2].temperature).toBe(18);
    expect(out[0].templow).toBe(10);
  });

  it('returns null fields for days without data, never throws', () => {
    const ds = new MeasuredDataSource(fakeHass, { sensors, days: 3 }, cal);
    const stats = {
      'sensor.temp': [
        { start: dayMs(1).date.toISOString(), max: 20, min: 10, mean: 15 },
        // no entry for offset 2 → sensor offline that day
        { start: dayMs(3).date.toISOString(), max: 18, min: 8, mean: 13 },
      ],
    };
    const out = ds._buildForecast(stats, sensors, startDay, 3);
    expect(out).toHaveLength(3);
    expect(out[1].temperature).toBe(null);
    expect(out[1].templow).toBe(null);
    // Condition still gets classified — should fall through to 'cloudy'
    // (no precip / wind / fog / lux) without throwing.
    expect(typeof out[1].condition).toBe('string');
  });

  it('emits the canonical forecast shape', () => {
    const ds = new MeasuredDataSource(fakeHass, { sensors, days: 1 }, cal);
    const stats = {
      'sensor.temp': [{ start: dayMs(1).date.toISOString(), max: 20, min: 10, mean: 15 }],
    };
    const [entry] = ds._buildForecast(stats, sensors, startDay, 1);
    expect(entry).toEqual(expect.objectContaining({
      datetime: expect.any(String),
      temperature: expect.any(Number),
      templow: expect.any(Number),
      precipitation: null,
      condition: expect.any(String),
    }));
    expect('wind_speed' in entry).toBe(true);
    expect('humidity' in entry).toBe(true);
  });

  // ── #197: wind-unit normalisation before classification ───────────
  // classifyDay's thresholds are m/s; the recorder stat is in the
  // sensor's native unit. For km/h users (most of Europe) a moderate
  // breeze sailed past the 24.5 m/s exceptional-gust threshold and the
  // day misclassified as `exceptional` — whose icon is a circle with an
  // exclamation mark, which a user reported as a "broken" icon.
  const kmhHass = {
    config: { latitude: 47.4 },
    callWS: vi.fn(),
    states: {
      'sensor.wind': { attributes: { unit_of_measurement: 'km/h' } },
      'sensor.gust': { attributes: { unit_of_measurement: 'km/h' } },
    },
  };

  it('normalises a km/h breeze to m/s so it is not flagged exceptional (#197)', () => {
    const ds = new MeasuredDataSource(kmhHass, { sensors, days: 1 }, cal);
    const stats = {
      'sensor.temp': [{ start: dayMs(1).date.toISOString(), max: 20, min: 10, mean: 15 }],
      'sensor.wind': [{ start: dayMs(1).date.toISOString(), mean: 15 }], // ≈ 4.2 m/s
      'sensor.gust': [{ start: dayMs(1).date.toISOString(), max: 31 }], // ≈ 8.6 m/s
    };
    const [entry] = ds._buildForecast(stats, sensors, startDay, 1);
    expect(entry.wind_speed).toBeCloseTo(4.1667, 4);
    expect(entry.wind_gust_speed).toBeCloseTo(8.6111, 4);
    expect(entry.condition).not.toBe('exceptional');
  });

  it('reads a gust sensor in its own unit, not the wind sensor unit (#478)', () => {
    const ds = new MeasuredDataSource({
      ...kmhHass,
      states: { ...kmhHass.states, 'sensor.gust': { attributes: { unit_of_measurement: 'mph' } } },
    }, { sensors, days: 1 }, cal);
    const stats = {
      'sensor.temp': [{ start: dayMs(1).date.toISOString(), max: 20, min: 10, mean: 15 }],
      'sensor.gust': [{ start: dayMs(1).date.toISOString(), max: 60 }],
    };
    const [entry] = ds._buildForecast(stats, sensors, startDay, 1);
    expect(entry.wind_gust_speed).toBeCloseTo(26.8224, 9);
    expect(entry.condition).toBe('exceptional');
  });

  // The illuminance max enters the classifier as lux: 700 W/m² is 84000 lx
  // against a clear-sky noon of about 93000 lx, 700 lx is overcast, and a
  // unit the table does not know is no lux input at all (ADR-0035).
  it.each([
    ['W/m²', 'sunny'],
    ['lx', 'cloudy'],
    ['klx', 'cloudy'],
  ])('reads the illuminance max in %s as lux for the condition', (unit, condition) => {
    const ds = new MeasuredDataSource({
      config: { latitude: 47.4, longitude: 8.5 },
      callWS: vi.fn(),
      states: { 'sensor.lux': { attributes: { unit_of_measurement: unit } } },
    }, { sensors, days: 1 }, cal);
    const stats = {
      'sensor.temp': [{ start: dayMs(1).date.toISOString(), max: 20, min: 10, mean: 15 }],
      'sensor.lux': [{ start: dayMs(1).date.toISOString(), max: 700 }],
    };
    const [entry] = ds._buildForecast(stats, sensors, startDay, 1);
    expect(entry.condition).toBe(condition);
  });

  it('reads a gust sensor without a unit in the wind sensor unit', () => {
    const ds = new MeasuredDataSource({
      ...kmhHass,
      states: { ...kmhHass.states, 'sensor.gust': { attributes: {} } },
    }, { sensors, days: 1 }, cal);
    const stats = {
      'sensor.temp': [{ start: dayMs(1).date.toISOString(), max: 20, min: 10, mean: 15 }],
      'sensor.gust': [{ start: dayMs(1).date.toISOString(), max: 95 }],
    };
    const [entry] = ds._buildForecast(stats, sensors, startDay, 1);
    expect(entry.wind_gust_speed).toBeCloseTo(26.389, 3);
    expect(entry.condition).toBe('exceptional');
  });

  it('gives a wind sensor with an unknown unit no wind', () => {
    const ds = new MeasuredDataSource({
      ...kmhHass,
      states: { 'sensor.wind': { attributes: { unit_of_measurement: 'foo' } } },
    }, { sensors, days: 1 }, cal);
    const stats = {
      'sensor.wind': [{ start: dayMs(1).date.toISOString(), mean: 15 }],
    };
    const [entry] = ds._buildForecast(stats, sensors, startDay, 1);
    expect(entry.wind_speed).toBeNull();
  });

  it('still flags a genuine storm-force km/h gust as exceptional (#197)', () => {
    const ds = new MeasuredDataSource(kmhHass, { sensors, days: 1 }, cal);
    const stats = {
      'sensor.temp': [{ start: dayMs(1).date.toISOString(), max: 20, min: 10, mean: 15 }],
      'sensor.gust': [{ start: dayMs(1).date.toISOString(), max: 95 }], // ≈ 26.4 m/s
    };
    const [entry] = ds._buildForecast(stats, sensors, startDay, 1);
    expect(entry.condition).toBe('exceptional');
  });

  it('treats a raw gust as m/s when the sensor reports no unit (back-compat)', () => {
    // No states → unit undefined → identity. 31 (m/s) is a real storm.
    const ds = new MeasuredDataSource(fakeHass, { sensors, days: 1 }, cal);
    const stats = {
      'sensor.temp': [{ start: dayMs(1).date.toISOString(), max: 20, min: 10, mean: 15 }],
      'sensor.gust': [{ start: dayMs(1).date.toISOString(), max: 31 }],
    };
    const [entry] = ds._buildForecast(stats, sensors, startDay, 1);
    expect(entry.wind_gust_speed).toBe(31);
    expect(entry.condition).toBe('exceptional');
  });

  it('normalises a freezing °F day to °C so precip classifies as snow (#197)', () => {
    // 30 °F = −1.1 °C with 5 mm precip → snowy. Left raw, 30 reads as
    // "warm" (> 3 °C ceiling) and the day misclassifies as rainy.
    const fHass = {
      config: { latitude: 47.4 },
      callWS: vi.fn(),
      states: {
        'sensor.temp': { attributes: { unit_of_measurement: '°F' } },
        'sensor.rain': { attributes: { unit_of_measurement: 'mm' } },
      },
    };
    const ds = new MeasuredDataSource(fHass, { sensors, days: 1 }, cal);
    const stats = {
      'sensor.temp': [{ start: dayMs(1).date.toISOString(), max: 30, min: 25, mean: 27 }],
      'sensor.rain': [{ start: dayMs(1).date.toISOString(), change: 5, max: 30 }],
    };
    const [entry] = ds._buildForecast(stats, sensors, startDay, 1);
    expect(entry.temperature).toBeCloseTo(-1.1111, 4);
    expect(entry.templow).toBeCloseTo(-3.8889, 4);
    expect(entry.precipitation).toBe(5);
    expect(entry.condition).toBe('snowy');
  });

  it('the same fixture without a °F unit misclassifies as rainy (guards the conversion)', () => {
    // No temp unit → treated as °C. 30 °C + 5 mm → rainy, not snowy.
    const ds = new MeasuredDataSource(fakeHass, { sensors, days: 1 }, cal);
    const stats = {
      'sensor.temp': [{ start: dayMs(1).date.toISOString(), max: 30, min: 25, mean: 27 }],
      'sensor.rain': [{ start: dayMs(1).date.toISOString(), change: 5, max: 30 }],
    };
    const [entry] = ds._buildForecast(stats, sensors, startDay, 1);
    expect(entry.condition).toBe('rainy');
  });

  it('normalises an inch precip total to mm so heavy rain is pouring (#197)', () => {
    // 0.5 in = 12.7 mm → pouring (≥ 10 mm). Left raw, 0.5 reads as a
    // trace and the day misclassifies as light rainy.
    const inHass = {
      config: { latitude: 47.4 },
      callWS: vi.fn(),
      states: {
        'sensor.temp': { attributes: { unit_of_measurement: '°C' } },
        'sensor.rain': { attributes: { unit_of_measurement: 'in' } },
      },
    };
    const ds = new MeasuredDataSource(inHass, { sensors, days: 1 }, cal);
    const stats = {
      'sensor.temp': [{ start: dayMs(1).date.toISOString(), max: 15, min: 10, mean: 12 }],
      'sensor.rain': [{ start: dayMs(1).date.toISOString(), change: 0.5, max: 5 }],
    };
    const [entry] = ds._buildForecast(stats, sensors, startDay, 1);
    expect(entry.precipitation).toBeCloseTo(12.7, 9);
    expect(entry.condition).toBe('pouring');
  });

  // ── ADR-0035: every entry value is canonical ─────────────────────
  const day1 = () => dayMs(1).date.toISOString();
  const withUnits = (units, extra = {}) => ({
    config: { latitude: 47.4, ...(extra.config ?? {}) },
    callWS: vi.fn(),
    states: Object.fromEntries(Object.entries(units).map(([eid, u]) => [
      eid,
      { ...(u.state !== undefined ? { state: u.state } : {}), attributes: u.unit ? { unit_of_measurement: u.unit } : {} },
    ])),
  });
  const buildOne = (hass, stats, config = {}) =>
    new MeasuredDataSource(hass, { sensors, days: 1, ...config }, cal)._buildForecast(stats, sensors, startDay, 1)[0];

  it.each([
    ['in/h', 0.5, 12.7],
    ['cm', 1.2, 12],
  ])('reads a rain sensor in %s as its depth unit', (unit, change, mm) => {
    const entry = buildOne(withUnits({ 'sensor.rain': { unit } }), {
      'sensor.rain': [{ start: day1(), change }],
    });
    expect(entry.precipitation).toBeCloseTo(mm, 9);
  });

  it('converts Kelvin temperatures and inHg / kPa pressure', () => {
    const k = buildOne(withUnits({ 'sensor.temp': { unit: 'K' }, 'sensor.pres': { unit: 'inHg' } }), {
      'sensor.temp': [{ start: day1(), max: 293.15, min: 283.15 }],
      'sensor.pres': [{ start: day1(), mean: 29.92 }],
    });
    expect(k.temperature).toBeCloseTo(20, 9);
    expect(k.pressure).toBeCloseTo(1013.207, 3);
    const kpa = buildOne(withUnits({ 'sensor.pres': { unit: 'kPa' } }), {
      'sensor.pres': [{ start: day1(), mean: 101.3 }],
    });
    expect(kpa.pressure).toBeCloseTo(1013, 9);
  });

  it('reads a temperature sensor without a unit in the unit system, else the weather entity unit', () => {
    const stats = { 'sensor.temp': [{ start: day1(), max: 68, min: 50 }] };
    const fSystem = { config: { unit_system: { temperature: '°F' } } };
    expect(buildOne(withUnits({ 'sensor.temp': {} }, fSystem), stats).temperature).toBeCloseTo(20, 9);
    const hass = withUnits({ 'sensor.temp': {} }, fSystem);
    hass.states['weather.home'] = { state: 'sunny', attributes: { temperature_unit: '°C' } };
    expect(buildOne(hass, stats, { weather_entity: 'weather.home' }).temperature).toBe(68);
  });

  it('reads a dew sensor without a unit in the temperature sensor unit', () => {
    const stats = {
      'sensor.temp': [{ start: day1(), max: 59, min: 50 }],
      'sensor.dew': [{ start: day1(), mean: 32 }],
      'sensor.hum': [{ start: day1(), mean: 99 }],
    };
    const noDewUnit = buildOne(withUnits({ 'sensor.temp': { unit: '°F' }, 'sensor.dew': {} }), stats);
    expect(noDewUnit.condition).toBe('cloudy');
    // Guards the assumed unit: the same numbers read as °C are fog.
    const dewC = buildOne(withUnits({ 'sensor.temp': { unit: '°F' }, 'sensor.dew': { unit: '°C' } }), stats);
    expect(dewC.condition).toBe('fog');
  });

  it('gives a sensor in an unknown unit no value', () => {
    const entry = buildOne(withUnits({ 'sensor.temp': { unit: 'foo' }, 'sensor.rain': { unit: '%' } }), {
      'sensor.temp': [{ start: day1(), max: 30, min: 20 }],
      'sensor.rain': [{ start: day1(), change: 3 }],
    });
    expect(entry.temperature).toBeNull();
    expect(entry.templow).toBeNull();
    expect(entry.precipitation).toBeNull();
    expect(typeof entry.condition).toBe('string');
  });

  it("folds today's live reading in the sensor unit before converting", () => {
    const entry = buildOne(withUnits({ 'sensor.temp': { unit: '°F', state: '72' } }), {
      'sensor.temp': [{ start: day1(), max: 68, min: 50 }],
    });
    expect(entry.temperature).toBeCloseTo(22.2222, 4);
    expect(entry.templow).toBeCloseTo(10, 9);
  });

  it("emits the recorder daily-max for today's sunshine bucket (#37 reverts the #16 substitution)", () => {
    const sensorsWithSunshine = { ...sensors, sunshine_duration: 'sensor.sun' };
    const ds = new MeasuredDataSource(fakeHass, { sensors: sensorsWithSunshine, days: 3 }, cal);
    // 3-day window starting at today's midnight: index 0 is "tomorrow" (skipped
    // by the loop's i=1 start), so out[0]..out[2] cover days+1..days+3.
    // We're verifying the today-bucket via the per-day loop reaching the
    // "today" key — which is the entry whose dayKey equals startDay's local
    // midnight + 1 day == dayMs(1).date in this fixture's timeline.
    const todayStart = dayMs(1).date;
    const stats = {
      'sensor.sun': [
        // Pretend "today" is the value at offset 1 with a partial value
        // (e.g. 0.4 h at 10 am — sunshine-so-far).
        { start: todayStart.toISOString(), max: 1440 }, // 1440 s = 0.4 h
      ],
    };
    const out = ds._buildForecast(stats, sensorsWithSunshine, startDay, 3);
    // The first emitted day uses the recorder running daily-max for sunshine,
    // not null (the previous behaviour from #16). #37 reverts that — empirical
    // truth even when small early in the day. Without a unit, 1440 is
    // read as seconds (the magnitude rule).
    expect(out[0].sunshine).toBeCloseTo(0.4, 9);
  });

  it("uses today's live state, not the daily max carrying yesterday's total", () => {
    // A sunshine-duration counter resets at local midnight, but the reset
    // lands a beat AFTER the hour rolls over, so HA records the 00:00
    // hourly bucket as `min 0, max <yesterday's final>` — and today's
    // DAILY max is therefore yesterday's total. Observed on a live
    // instance 2026-08-28: Aug 27 ended at 10.9375 h, Aug 28's daily
    // bucket reported max 10.9375 (mean 0.0035) while the sensor itself
    // read 0.50 h. The card drew "11h" over today.
    const sensorsWithSunshine = { ...sensors, sunshine_duration: 'sensor.sun' };
    const hass = {
      ...fakeHass,
      states: { 'sensor.sun': { state: '0.501444', attributes: { unit_of_measurement: 'h' } } },
    };
    const ds = new MeasuredDataSource(hass, { sensors: sensorsWithSunshine, days: 3 }, cal);
    const stats = {
      'sensor.sun': [
        // Yesterday: its own genuine end-of-day total.
        { start: dayMs(2).date.toISOString(), max: 10.9375 },
        // Today: the same number, but it is the pre-reset carry-over.
        { start: dayMs(3).date.toISOString(), max: 10.9375 },
      ],
    };
    const out = ds._buildForecast(stats, sensorsWithSunshine, startDay, 3);
    // Today (the last emitted day) reads the sensor, not the bucket.
    expect(out[2].sunshine).toBeCloseTo(0.501444, 6);
    // Completed days keep the recorder value — the fold is today-only.
    expect(out[1].sunshine).toBe(10.9375);
  });

  it("sunshineDailyTotals reads the 00:00 bucket's min, not its max", () => {
    // The midnight bucket straddles the reset, so its max belongs to
    // YESTERDAY and its min is the post-reset floor. Taking min there
    // and max everywhere else recovers the day's own total. Bucket
    // shapes copied from a live recorder (2026-08-27).
    const day = dayMs(2).date;
    const hour = (h) => {
      const d = new Date(day);
      d.setHours(h, 0, 0, 0);
      return d.toISOString();
    };
    const map = sunshineDailyTotals([
      { start: hour(0), min: 0, max: 10.3992 }, // carry-over in max
      { start: hour(10), min: 2, max: 3 },
      { start: hour(20), min: 3.25, max: 3.25 }, // the day's real end
    ], cal, cal);
    expect(map.get(cal.dayKey(day))).toBe(3.25);
  });

  it('sunshineDailyTotals is null without data', () => {
    expect(sunshineDailyTotals(undefined, cal, cal)).toBe(null);
    expect(sunshineDailyTotals([{ start: dayMs(1).date.toISOString(), max: null }], cal, cal)).toBe(null);
  });

  it('_fetchAggregates feeds the sunshine column from the shared hourly request', async () => {
    const sensorsWithSunshine = { temperature: 'sensor.temp', sunshine_duration: 'sensor.sun' };
    const today = cal.startOfDay(Date.now());
    const yesterday = cal.addDays(today, -1);
    const at = (d, h) => new Date(d.getTime() + h * 3600_000).toISOString();
    const hass = {
      config: { latitude: 47.4, longitude: 8.5 },
      states: {},
      callWS: vi.fn().mockResolvedValue({
        'sensor.sun': [
          { start: at(yesterday, 0), min: 0, max: 9 }, // day-before carry-over
          { start: at(yesterday, 12), min: 1, max: 2.5 },
        ],
      }),
    };
    const ds = new MeasuredDataSource(hass, { sensors: sensorsWithSunshine, days: 2 }, cal);
    const out = await ds._fetchAggregates();
    expect(hass.callWS).toHaveBeenCalledTimes(1);
    expect(out[0].sunshine).toBe(2.5);
  });

  it("recovers a completed day's own total when the daily max is the previous day's", () => {
    // The reported bug's other half: a day DIMMER than the one before
    // it inherits its neighbour's total, because the midnight reset
    // leaves yesterday's final value in this day's 00:00 bucket. Here
    // the day itself only reached 3 h but its daily max reads 10.94.
    const sensorsWithSunshine = { ...sensors, sunshine_duration: 'sensor.sun' };
    const ds = new MeasuredDataSource(fakeHass, { sensors: sensorsWithSunshine, days: 3 }, cal);
    const day = dayMs(2).date;
    const stats = {
      'sensor.sun': [{ start: day.toISOString(), max: 10.9375 }],
    };
    const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
    const sunshineByDate = new Map([[key, 3]]);
    const out = ds._buildForecast(stats, sensorsWithSunshine, startDay, 3, null, sunshineByDate);
    expect(out[1].sunshine).toBe(3);
  });

  it('keeps the daily max when the hourly recovery has no entry for a day', () => {
    const sensorsWithSunshine = { ...sensors, sunshine_duration: 'sensor.sun' };
    const ds = new MeasuredDataSource(fakeHass, { sensors: sensorsWithSunshine, days: 3 }, cal);
    const stats = {
      'sensor.sun': [{ start: dayMs(2).date.toISOString(), max: 7.5 }],
    };
    const out = ds._buildForecast(stats, sensorsWithSunshine, startDay, 3, null, new Map());
    expect(out[1].sunshine).toBe(7.5);
  });

  it('falls back to the daily max on today when the sensor has no live state', () => {
    // No `states` entry (entity unavailable / not yet loaded): the fold
    // is skipped rather than blanking the column.
    const sensorsWithSunshine = { ...sensors, sunshine_duration: 'sensor.sun' };
    const ds = new MeasuredDataSource(fakeHass, { sensors: sensorsWithSunshine, days: 3 }, cal);
    const stats = {
      'sensor.sun': [{ start: dayMs(3).date.toISOString(), max: 8.25 }],
    };
    const out = ds._buildForecast(stats, sensorsWithSunshine, startDay, 3);
    expect(out[2].sunshine).toBe(8.25);
  });

  it('falls back to the lux-derivation map when no sunshine_duration sensor is set (#66 B2)', () => {
    const ds = new MeasuredDataSource(fakeHass, { sensors, days: 3 }, cal);
    const stats = {};
    // Pre-computed lux-derivation result (as if `_fetchLuxSunshine`
    // returned this map). Keys are local-date YYYY-MM-DD.
    const dayStart = dayMs(1).date;
    const dayKey = `${dayStart.getFullYear()}-${String(dayStart.getMonth() + 1).padStart(2, '0')}-${String(dayStart.getDate()).padStart(2, '0')}`;
    const luxByDate = new Map([[dayKey, 7.5]]); // 7.5 h of sunshine
    const out = ds._buildForecast(stats, sensors, startDay, 3, luxByDate);
    expect(out[0].sunshine).toBe(7.5);
  });

  it('recorder sunshine_duration sensor still wins over the lux-derivation map (#66 precedence)', () => {
    const sensorsWithSunshine = { ...sensors, sunshine_duration: 'sensor.sun' };
    const ds = new MeasuredDataSource(fakeHass, { sensors: sensorsWithSunshine, days: 3 }, cal);
    const todayStart = dayMs(1).date;
    const stats = {
      'sensor.sun': [{ start: todayStart.toISOString(), max: 999 }],
    };
    const dayKey = `${todayStart.getFullYear()}-${String(todayStart.getMonth() + 1).padStart(2, '0')}-${String(todayStart.getDate()).padStart(2, '0')}`;
    const luxByDate = new Map([[dayKey, 7.5]]);
    const out = ds._buildForecast(stats, sensorsWithSunshine, startDay, 3, luxByDate);
    // Method C (recorder sensor) wins — 999 s without a unit, not 7.5.
    expect(out[0].sunshine).toBeCloseTo(0.2775, 9);
  });

  describe("sunshine sensor in its own unit (#521)", () => {
    const sunSensors = { ...sensors, sunshine_duration: 'sensor.sun' };
    const sunHass = (unit, state) => ({
      ...fakeHass,
      states: {
        'sensor.sun': {
          ...(state !== undefined ? { state } : {}),
          attributes: { unit_of_measurement: unit },
        },
      },
    });

    it('reads a sensor in minutes: a completed day and today', () => {
      const ds = new MeasuredDataSource(sunHass('min', '45'), { sensors: sunSensors, days: 3 }, cal);
      const stats = { 'sensor.sun': [{ start: dayMs(2).date.toISOString(), max: 330 }] };
      const out = ds._buildForecast(stats, sunSensors, startDay, 3);
      expect(out[1].sunshine).toBe(5.5);
      expect(out[2].sunshine).toBe(0.75);
    });

    it('reads a sensor in seconds', () => {
      const ds = new MeasuredDataSource(sunHass('s'), { sensors: sunSensors, days: 3 }, cal);
      const stats = { 'sensor.sun': [{ start: dayMs(2).date.toISOString(), max: 28800 }] };
      const out = ds._buildForecast(stats, sunSensors, startDay, 3);
      expect(out[1].sunshine).toBe(8);
    });

    it('gives 0 h, never the raw number, for a unit the card does not know', () => {
      const ds = new MeasuredDataSource(sunHass('foo'), { sensors: sunSensors, days: 3 }, cal);
      const stats = { 'sensor.sun': [{ start: dayMs(2).date.toISOString(), max: 5 }] };
      const out = ds._buildForecast(stats, sunSensors, startDay, 3);
      expect(out[1].sunshine).toBe(0);
    });
  });

  it('emits 0 (not null) when an illuminance source is configured but resolves no value — the source is authoritative', () => {
    // A configured station sunshine source (here: illuminance, driving
    // the lux derivation) owns the station columns. A day it finds no
    // sunshine for is 0 h measured, NOT "no data" — otherwise the
    // Open-Meteo overlay (attachSunshine) overwrites the station column
    // with a forecast value. That is the overcast-morning bug: the lux
    // derivation finds no above-threshold interval, emits no entry, and
    // the station-today column borrows the full-day forecast.
    const ds = new MeasuredDataSource(fakeHass, { sensors, days: 3 }, cal);
    const out = ds._buildForecast({}, sensors, startDay, 3, new Map());
    expect(out[0].sunshine).toBe(0);
  });

  it('emits 0 when a sunshine_duration sensor is configured but the recorder has no bucket for the day', () => {
    const sensorsWithSunshine = { ...sensors, sunshine_duration: 'sensor.sun' };
    const ds = new MeasuredDataSource(fakeHass, { sensors: sensorsWithSunshine, days: 3 }, cal);
    // Empty stats → at(sensors.sunshine_duration, 'max') resolves null.
    // The sensor is configured, so the column is still 0 h, not forecast.
    const out = ds._buildForecast({}, sensorsWithSunshine, startDay, 3);
    expect(out[0].sunshine).toBe(0);
  });

  it('emits null sunshine only when NO station sunshine source is configured (overlay then fills it)', () => {
    // No illuminance, no sunshine_duration → the card has no measured
    // source for these columns, so null is correct: the Open-Meteo
    // overlay is the only data available and SHOULD fill them.
    const sensorsNoSun = { temperature: 'sensor.temp', precipitation: 'sensor.rain' };
    const ds = new MeasuredDataSource(fakeHass, { sensors: sensorsNoSun, days: 3 }, cal);
    const out = ds._buildForecast({}, sensorsNoSun, startDay, 3, null);
    expect(out[0].sunshine).toBeNull();
  });

  // ── today's measured temperature anchor ───────────────────────────
  // Today's daily-statistics bucket is rolled up from COMPLETED hourly
  // statistics, so in the first hour after local midnight it is empty —
  // and today is always the LAST bucket in the daily window. Without a
  // fallback the today column goes null, the solid line stops at
  // yesterday, and the de-overlap in main.ts strands today on the
  // forecast side (the visible gap). The live sensor state is folded
  // into today's high/low so the current day always carries a measured
  // temperature point. Mirrors the hourly last-hour live-fill.
  const liveHass = {
    config: { latitude: 47.4 },
    callWS: vi.fn(),
    states: { 'sensor.temp': { state: '16.4' } },
  };

  it("anchors today's empty bucket to the live temperature state", () => {
    const ds = new MeasuredDataSource(liveHass, { sensors, days: 3 }, cal);
    // Recorder has the two prior days but today's bucket (offset 3, the
    // last) is missing — the just-started, in-progress day.
    const stats = {
      'sensor.temp': [
        { start: dayMs(1).date.toISOString(), max: 20, min: 10, mean: 15 },
        { start: dayMs(2).date.toISOString(), max: 22, min: 12, mean: 17 },
        // no offset-3 bucket
      ],
    };
    const out = ds._buildForecast(stats, sensors, startDay, 3);
    expect(out[2].temperature).toBe(16.4);
    expect(out[2].templow).toBe(16.4);
  });

  it("folds a warmer live reading into today's running high, keeps the recorded low", () => {
    const ds = new MeasuredDataSource(liveHass, { sensors, days: 3 }, cal);
    // Today's bucket exists from completed hours (max 14, min 9) but the
    // live reading (16.4) is warmer than any completed hour → the high
    // rises to the live value; the low stays the recorded 9.
    const stats = {
      'sensor.temp': [
        { start: dayMs(3).date.toISOString(), max: 14, min: 9, mean: 11 },
      ],
    };
    const out = ds._buildForecast(stats, sensors, startDay, 3);
    expect(out[2].temperature).toBe(16.4); // max(14, 16.4)
    expect(out[2].templow).toBe(9);        // min(9, 16.4)
  });

  it("a colder live reading lowers today's running low, not the high", () => {
    const coldHass = {
      config: { latitude: 47.4 },
      callWS: vi.fn(),
      states: { 'sensor.temp': { state: '7.5' } },
    };
    const ds = new MeasuredDataSource(coldHass, { sensors, days: 3 }, cal);
    const stats = {
      'sensor.temp': [
        { start: dayMs(3).date.toISOString(), max: 14, min: 9, mean: 11 },
      ],
    };
    const out = ds._buildForecast(stats, sensors, startDay, 3);
    expect(out[2].temperature).toBe(14);  // max(14, 7.5)
    expect(out[2].templow).toBe(7.5);     // min(9, 7.5)
  });

  it('does not live-fill a historic day’s missing bucket (today only)', () => {
    const ds = new MeasuredDataSource(liveHass, { sensors, days: 3 }, cal);
    // Offset 1 (a past day) is missing; today (offset 3) is present.
    // The past gap must stay null — live-fill is for today only.
    const stats = {
      'sensor.temp': [
        { start: dayMs(2).date.toISOString(), max: 22, min: 12, mean: 17 },
        { start: dayMs(3).date.toISOString(), max: 18, min: 8, mean: 13 },
      ],
    };
    const out = ds._buildForecast(stats, sensors, startDay, 3);
    expect(out[0].temperature).toBe(null); // historic gap stays null
    expect(out[0].templow).toBe(null);
    expect(out[2].temperature).toBe(18);   // today's recorded high wins over live
  });
});

// The legacy fixed-ratio method (ADR-0002 B2), kept by sunshine_lux_ratio.
const RATIO = { condition_mapping: { sunshine_lux_ratio: 0.6 } };

describe('MeasuredDataSource._fetchLuxSunshine (#56 + #66)', () => {
  // Köniz / Bern (lat 46.91°N, lon 7.42°E) — well above the equator,
  // so clearsky_lux at noon in summer is ≈ 100 000 lx.
  const LAT = 46.91;
  const LON = 7.42;
  const HOUR_MS = 3600 * 1000;
  function summerNoonUTC() {
    return new Date('2026-06-21T10:00:00Z').getTime(); // ≈ 12:00 local in CH
  }

  function makeHass(callWSImpl) {
    return {
      config: { latitude: LAT, longitude: LON },
      callWS: vi.fn(callWSImpl),
    };
  }

  it('returns null when no illuminance sensor is configured', async () => {
    const ds = new MeasuredDataSource(makeHass(async () => ({})), { sensors: {} }, cal);
    const result = await ds._fetchLuxSunshine({}, new Date(0), new Date(1));
    expect(result).toBeNull();
  });

  it('returns null when sunshine_duration sensor is configured (Method C wins)', async () => {
    const sensors = { illuminance: 'sensor.lux', sunshine_duration: 'sensor.sun' };
    const ds = new MeasuredDataSource(makeHass(async () => ({})), { sensors, ...RATIO }, cal);
    const result = await ds._fetchLuxSunshine(sensors, new Date(0), new Date(1));
    expect(result).toBeNull();
  });

  it('returns null when latitude / longitude are missing', async () => {
    const sensors = { illuminance: 'sensor.lux' };
    const hass = { config: {}, callWS: vi.fn() };
    const ds = new MeasuredDataSource(hass, { sensors, ...RATIO }, cal);
    const result = await ds._fetchLuxSunshine(sensors, new Date(0), new Date(1));
    expect(result).toBeNull();
    expect(hass.callWS).not.toHaveBeenCalled();
  });

  it('returns null when the WS call rejects (recorder unavailable)', async () => {
    const sensors = { illuminance: 'sensor.lux' };
    const hass = makeHass(async () => { throw new Error('recorder offline'); });
    const ds = new MeasuredDataSource(hass, { sensors, ...RATIO }, cal);
    const result = await ds._fetchLuxSunshine(sensors, new Date(0), new Date(1));
    expect(result).toBeNull();
  });

  it('returns null when fewer than 2 valid samples come back', async () => {
    const sensors = { illuminance: 'sensor.lux' };
    const hass = makeHass(async () => ({ 'sensor.lux': [{ s: '50000', lu: summerNoonUTC() / 1000 }] }));
    const ds = new MeasuredDataSource(hass, { sensors, ...RATIO }, cal);
    const result = await ds._fetchLuxSunshine(sensors, new Date(0), new Date(1));
    expect(result).toBeNull();
  });

  it('converts W/m² irradiance samples to lux before the derivation (post 15 point 5)', async () => {
    const sensors = { illuminance: 'sensor.solar' };
    const t0 = summerNoonUTC();
    const samples = [];
    // 650 W/m² at solar noon. Raw, 650 "lux" is hopeless against a
    // ~100 k-lx clear sky; ×120 lm/W it becomes 78 k lx — well above
    // the 0.6 ratio, so the interval counts as sunshine.
    for (let i = 0; i <= 30; i++) {
      samples.push({ s: '650', lu: (t0 + i * 60 * 1000) / 1000 });
    }
    const hass = makeHass(async () => ({ 'sensor.solar': samples }));
    hass.states = {
      'sensor.solar': { state: '650', attributes: { unit_of_measurement: 'W/m²' } },
    };
    const ds = new MeasuredDataSource(hass, { sensors, ...RATIO }, cal);
    const result = await ds._fetchLuxSunshine(sensors, new Date(t0 - HOUR_MS), new Date(t0 + HOUR_MS));
    expect(result).not.toBeNull();
    const totalHours = Array.from(result.values()).reduce((s, h) => s + h, 0);
    expect(totalHours).toBeGreaterThan(0.4);
  });

  it('device_class irradiance triggers the same conversion without the unit string', async () => {
    const sensors = { illuminance: 'sensor.solar' };
    const t0 = summerNoonUTC();
    const samples = [];
    for (let i = 0; i <= 30; i++) {
      samples.push({ s: '650', lu: (t0 + i * 60 * 1000) / 1000 });
    }
    const hass = makeHass(async () => ({ 'sensor.solar': samples }));
    hass.states = {
      'sensor.solar': { state: '650', attributes: { device_class: 'irradiance' } },
    };
    const ds = new MeasuredDataSource(hass, { sensors, ...RATIO }, cal);
    const result = await ds._fetchLuxSunshine(sensors, new Date(t0 - HOUR_MS), new Date(t0 + HOUR_MS));
    const totalHours = Array.from(result.values()).reduce((s, h) => s + h, 0);
    expect(totalHours).toBeGreaterThan(0.4);
  });

  it('derives nothing from a sensor in a unit the table does not know', async () => {
    const sensors = { illuminance: 'sensor.lux' };
    const hass = makeHass(async () => ({}));
    hass.states = { 'sensor.lux': { state: '5', attributes: { unit_of_measurement: 'klx' } } };
    const ds = new MeasuredDataSource(hass, { sensors, ...RATIO }, cal);
    const result = await ds._fetchLuxSunshine(sensors, new Date(0), new Date(1));
    expect(result).toBeNull();
    expect(hass.callWS).not.toHaveBeenCalled();
  });

  it('unconverted 650-"lux" samples would NOT count (guards the conversion)', async () => {
    const sensors = { illuminance: 'sensor.lux' };
    const t0 = summerNoonUTC();
    const samples = [];
    for (let i = 0; i <= 30; i++) {
      samples.push({ s: '650', lu: (t0 + i * 60 * 1000) / 1000 });
    }
    // Plain lux sensor (no irradiance unit) — 650 lx stays 650 lx.
    const hass = makeHass(async () => ({ 'sensor.lux': samples }));
    hass.states = { 'sensor.lux': { state: '650', attributes: { unit_of_measurement: 'lx' } } };
    const ds = new MeasuredDataSource(hass, { sensors, ...RATIO }, cal);
    const result = await ds._fetchLuxSunshine(sensors, new Date(t0 - HOUR_MS), new Date(t0 + HOUR_MS));
    const totalHours = result ? Array.from(result.values()).reduce((s, h) => s + h, 0) : 0;
    expect(totalHours).toBe(0);
  });

  it('aggregates above-threshold samples into a per-day map', async () => {
    const sensors = { illuminance: 'sensor.lux' };
    const t0 = summerNoonUTC();
    const samples = [];
    // 30-minute window of 80 000 lx at solar noon — well above the 0.6 ratio.
    for (let i = 0; i <= 30; i++) {
      samples.push({ s: '80000', lu: (t0 + i * 60 * 1000) / 1000 });
    }
    const hass = makeHass(async () => ({ 'sensor.lux': samples }));
    const ds = new MeasuredDataSource(hass, { sensors, ...RATIO }, cal);
    const result = await ds._fetchLuxSunshine(sensors, new Date(t0 - HOUR_MS), new Date(t0 + HOUR_MS));
    expect(result).not.toBeNull();
    expect(result.size).toBeGreaterThanOrEqual(1);
    const totalHours = Array.from(result.values()).reduce((s, h) => s + h, 0);
    expect(totalHours).toBeGreaterThan(0);
  });

  it('honours the configured sunshine_lux_ratio threshold', async () => {
    const sensors = { illuminance: 'sensor.lux' };
    const t0 = summerNoonUTC();
    const samples = [];
    // 50 000 lx at noon — ratio ~0.5. Below default 0.6, above 0.4.
    for (let i = 0; i <= 30; i++) {
      samples.push({ s: '50000', lu: (t0 + i * 60 * 1000) / 1000 });
    }
    const hass = makeHass(async () => ({ 'sensor.lux': samples }));

    const dsRatio = new MeasuredDataSource(hass, { sensors, ...RATIO }, cal);
    const r1 = await dsRatio._fetchLuxSunshine(sensors, new Date(t0 - HOUR_MS), new Date(t0 + HOUR_MS));
    // Threshold 0.6 — 0.5 ratio doesn't qualify; empty per-day map.
    expect(r1?.size ?? 0).toBe(0);

    const dsLower = new MeasuredDataSource(hass, {
      sensors,
      condition_mapping: { sunshine_lux_ratio: 0.4 },
    }, cal);
    const r2 = await dsLower._fetchLuxSunshine(sensors, new Date(t0 - HOUR_MS), new Date(t0 + HOUR_MS));
    // Lower threshold 0.4 — qualifies.
    expect(r2).not.toBeNull();
    expect(r2.size).toBeGreaterThanOrEqual(1);
  });

  it('filters out malformed sample rows (non-string state, non-number lu)', async () => {
    const sensors = { illuminance: 'sensor.lux' };
    const t0 = summerNoonUTC();
    const samples = [
      { s: 'unavailable', lu: t0 / 1000 }, // parseFloat('unavailable') = NaN — filtered
      { s: '80000', lu: 'not-a-number' }, // typeof !== 'number' — filtered
      { s: '80000', lu: t0 / 1000 },       // valid
      { s: '80000', lu: (t0 + 60 * 1000) / 1000 }, // valid
    ];
    const hass = makeHass(async () => ({ 'sensor.lux': samples }));
    const ds = new MeasuredDataSource(hass, { sensors, ...RATIO }, cal);
    // Only 2 valid samples — gives one interval, may or may not bucket
    // a non-zero day depending on timing — but no throw.
    await expect(ds._fetchLuxSunshine(sensors, new Date(t0 - HOUR_MS), new Date(t0 + HOUR_MS))).resolves.not.toThrow();
  });
});

describe('lux day cache with the browser east of the server zone (#352)', () => {
  // Server in New York, browser east of it: the day key of the oldest
  // window day used to be parsed in the browser's zone, which lands before
  // the server-midnight fetch start and was never written to the cache.
  // The source now takes every day boundary from its Calendar, so the
  // process zone no longer matters here; npm run test:tz runs this file
  // in three process zones to prove it.
  const sensors = { illuminance: 'sensor.lux' };
  let storage;
  let hass;
  let ny;

  beforeEach(() => {
    storage = new Map();
    globalThis.window = {
      localStorage: {
        getItem: (k) => storage.get(k) ?? null,
        setItem: (k, v) => storage.set(k, String(v)),
      },
    };
    ny = new Calendar('America/New_York');
    vi.useFakeTimers({ now: new Date('2026-10-26T15:00:00Z') });
    hass = {
      config: { latitude: 40.71, longitude: -74.0 },
      callWS: vi.fn(async () => ({
        'sensor.lux': [
          { s: '1000', lu: (Date.now() - 2 * 3600_000) / 1000 },
          { s: '1000', lu: (Date.now() - 3600_000) / 1000 },
        ],
      })),
    };
  });

  afterEach(() => {
    vi.useRealTimers();
    delete globalThis.window;
  });

  // Same window the daily path builds: today's midnight + 1 day, back
  // `days + 1` days.
  const dailyWindow = (days) => {
    const end = ny.addDays(ny.startOfDay(Date.now()), 1);
    return { start: ny.addDays(end, -(days + 1)), end };
  };

  it('caches the oldest completed day and stops refetching the window on the next poll', async () => {
    const { start, end } = dailyWindow(2);
    const oldestKey = ny.dayKey(start);
    const ds = new MeasuredDataSource(hass, { sensors, ...RATIO }, ny);

    clearDedupeCaches();
    await ds._fetchLuxSunshine(sensors, start, end);
    const cache = JSON.parse([...storage.values()][0]);
    expect(Object.keys(cache.days)).toContain(oldestKey);
    expect(hass.callWS.mock.calls[0][0].start_time).toBe(start.toISOString());

    clearDedupeCaches();
    await ds._fetchLuxSunshine(sensors, start, end);
    // No completed day is missing, so only today's samples are fetched.
    expect(hass.callWS.mock.calls[1][0].start_time).toBe(ny.startOfDay(Date.now()).toISOString());
  });
});

describe('MeasuredDataSource hourly mode', () => {
  // Round to the next full hour, matching what _fetchAggregates does.
  const HOUR_MS = 3600_000;
  const startHour = (() => {
    const d = new Date(2026, 4, 1, 12, 0, 0, 0); // May 1, noon local
    return d;
  })();
  const hourMs = (offsetHours) => {
    const d = new Date(startHour.getTime() + offsetHours * HOUR_MS);
    return { date: d, key: d.getTime() };
  };

  const fakeHass = {
    config: { latitude: 47.4, longitude: 8.5 },
    callWS: vi.fn(),
  };

  const sensors = {
    temperature: 'sensor.temp',
    humidity: 'sensor.hum',
    illuminance: 'sensor.lux',
    precipitation: 'sensor.rain',
    pressure: 'sensor.pres',
    wind_speed: 'sensor.wind',
    gust_speed: 'sensor.gust',
    wind_direction: 'sensor.dir',
    uv_index: 'sensor.uv',
    dew_point: 'sensor.dew',
  };

  it('produces one entry per hour, in chronological order', () => {
    const ds = new MeasuredDataSource(fakeHass, {
      sensors, days: 1, forecast: { type: 'hourly' },
    }, cal);
    // _buildHourlyForecast iterates i=1..hours from `start`.
    const stats = {
      'sensor.temp': [
        { start: hourMs(1).date.toISOString(), max: 21, min: 19, mean: 20 },
        { start: hourMs(2).date.toISOString(), max: 22, min: 20, mean: 21 },
        { start: hourMs(3).date.toISOString(), max: 23, min: 21, mean: 22 },
      ],
    };
    const out = ds._buildHourlyForecast(stats, sensors, startHour, 3);
    expect(out).toHaveLength(3);
    // mean — single line at hourly
    expect(out[0].temperature).toBe(20);
    expect(out[1].temperature).toBe(21);
    expect(out[2].temperature).toBe(22);
  });

  it('omits templow on hourly entries (chart layer derives via 3h block aggregation)', () => {
    // Hourly station data-source emits only `temperature`. The
    // dual-line look for 'today' mode comes from aggregateThreeHourCalendar(...)
    // pooling 3 consecutive hours' temperature values into a real
    // max/min pair per block — keeps the data-source layer focused on
    // per-bucket extraction and lets the chart layer handle the visual
    // presentation.
    const ds = new MeasuredDataSource(fakeHass, {
      sensors, days: 1, forecast: { type: 'hourly' },
    }, cal);
    const stats = {
      'sensor.temp': [{ start: hourMs(1).date.toISOString(), max: 21, min: 19, mean: 20 }],
    };
    const [entry] = ds._buildHourlyForecast(stats, sensors, startHour, 1);
    expect(entry.temperature).toBe(20);
    expect('templow' in entry).toBe(false);
  });

  it('uses bucketPrecipitation for hourly precipitation', () => {
    const ds = new MeasuredDataSource(fakeHass, {
      sensors, days: 1, forecast: { type: 'hourly' },
    }, cal);
    const stats = {
      'sensor.rain': [
        { start: hourMs(1).date.toISOString(), change: 0.4 },
      ],
    };
    const [entry] = ds._buildHourlyForecast(stats, sensors, startHour, 1);
    expect(entry.precipitation).toBe(0.4);
  });

  it('returns null fields for hours without data, never throws', () => {
    const ds = new MeasuredDataSource(fakeHass, {
      sensors, days: 1, forecast: { type: 'hourly' },
    }, cal);
    // Stats only carries hour 1; hour 2 is missing entirely.
    const stats = {
      'sensor.temp': [{ start: hourMs(1).date.toISOString(), max: 21, min: 19, mean: 20 }],
    };
    const out = ds._buildHourlyForecast(stats, sensors, startHour, 2);
    expect(out).toHaveLength(2);
    expect(out[1].temperature).toBe(null);
    expect(typeof out[1].condition).toBe('string');
  });

  it('falls back to live state for the last hour when recorder bucket is missing', () => {
    // Recorder hourly stats lag — the still-in-progress current hour
    // typically has no entry. For the last hour we read the entity's
    // current state instead of leaving fields null.
    const hass = {
      config: { latitude: 47.4, longitude: 8.5 },
      states: {
        'sensor.temp': { state: '13.4' },
        'sensor.hum': { state: '78' },
        'sensor.wind': { state: '5.5' },
      },
      callWS: vi.fn(),
    };
    const ds = new MeasuredDataSource(hass, {
      sensors, days: 1, forecast: { type: 'hourly' },
    }, cal);
    // 3 hours requested. Recorder only has data for the first two
    // hours. The third (last) entry must be live-filled.
    const stats = {
      'sensor.temp': [
        { start: hourMs(1).date.toISOString(), max: 12, min: 11, mean: 11.5 },
        { start: hourMs(2).date.toISOString(), max: 13, min: 12, mean: 12.5 },
        // hour 3 missing — current partial hour
      ],
    };
    const out = ds._buildHourlyForecast(stats, sensors, startHour, 3);
    expect(out[0].temperature).toBe(11.5);
    expect(out[1].temperature).toBe(12.5);
    expect(out[2].temperature).toBe(13.4); // live state
    expect(out[2].humidity).toBe(78);
    expect(out[2].wind_speed).toBe(5.5);
  });

  it('converts a live km/h wind state in the last hour to m/s', () => {
    const hass = {
      config: { latitude: 47.4, longitude: 8.5 },
      states: { 'sensor.wind': { state: '18', attributes: { unit_of_measurement: 'km/h' } } },
      callWS: vi.fn(),
    };
    const ds = new MeasuredDataSource(hass, {
      sensors, days: 1, forecast: { type: 'hourly' },
    }, cal);
    const [entry] = ds._buildHourlyForecast({}, sensors, startHour, 1);
    expect(entry.wind_speed).toBe(5);
  });

  it('emits hourly temperature in °C and precipitation in mm (ADR-0035)', () => {
    const hass = {
      config: { latitude: 47.4, longitude: 8.5 },
      states: {
        'sensor.temp': { state: '50', attributes: { unit_of_measurement: '°F' } },
        'sensor.rain': { attributes: { unit_of_measurement: 'in' } },
      },
      callWS: vi.fn(),
    };
    const ds = new MeasuredDataSource(hass, {
      sensors, days: 1, forecast: { type: 'hourly' },
    }, cal);
    const stats = {
      'sensor.temp': [{ start: hourMs(1).date.toISOString(), max: 60, min: 58, mean: 59 }],
      'sensor.rain': [{ start: hourMs(1).date.toISOString(), change: 0.2 }],
    };
    const out = ds._buildHourlyForecast(stats, sensors, startHour, 2);
    expect(out[0].temperature).toBeCloseTo(15, 9);
    expect(out[0].precipitation).toBeCloseTo(5.08, 9);
    // The last hour without a bucket reads the live state in its unit.
    expect(out[1].temperature).toBeCloseTo(10, 9);
  });

  it('falls back to live state for precipitation in the last hour', () => {
    const hass = {
      config: { latitude: 47.4, longitude: 8.5 },
      states: {
        'sensor.rain': { state: '721.3' }, // lifetime cumulative reading
      },
      callWS: vi.fn(),
    };
    const ds = new MeasuredDataSource(hass, {
      sensors, days: 1, forecast: { type: 'hourly' },
    }, cal);
    // Two hours requested. Hour 1 has a complete bucket; hour 2 (last,
    // current) has no bucket yet. The live state stands in for the
    // synthetic "current.max" so we can still compute the diff.
    const stats = {
      'sensor.rain': [
        { start: hourMs(1).date.toISOString(), max: 720.8 },
        // hour 2 missing — current partial hour
      ],
    };
    const out = ds._buildHourlyForecast(stats, sensors, startHour, 2);
    // 721.3 − 720.8 = 0.5 mm rain so far in the in-progress hour
    expect(out[1].precipitation).toBeCloseTo(0.5, 5);
  });

  it('historic missing hours stay null (no live-fill leak)', () => {
    const hass = {
      config: { latitude: 47.4, longitude: 8.5 },
      states: { 'sensor.temp': { state: '13.4' } },
      callWS: vi.fn(),
    };
    const ds = new MeasuredDataSource(hass, {
      sensors, days: 1, forecast: { type: 'hourly' },
    }, cal);
    // Historic hour 1 is missing; the LAST hour (2) is the only one
    // that should benefit from the live-fill.
    const stats = {
      'sensor.temp': [
        { start: hourMs(2).date.toISOString(), max: 13, min: 12, mean: 12.5 },
      ],
    };
    const out = ds._buildHourlyForecast(stats, sensors, startHour, 2);
    expect(out[0].temperature).toBe(null); // historic gap stays null
    expect(out[1].temperature).toBe(12.5); // recorder data wins over live state
  });

  it('emits the canonical forecast shape (no templow, has condition)', () => {
    const ds = new MeasuredDataSource(fakeHass, {
      sensors, days: 1, forecast: { type: 'hourly' },
    }, cal);
    const stats = {
      'sensor.temp': [{ start: hourMs(1).date.toISOString(), max: 21, min: 19, mean: 20 }],
    };
    const [entry] = ds._buildHourlyForecast(stats, sensors, startHour, 1);
    expect(entry).toEqual(expect.objectContaining({
      datetime: expect.any(String),
      temperature: expect.any(Number),
      precipitation: null,
      condition: expect.any(String),
    }));
    expect('wind_speed' in entry).toBe(true);
    expect('humidity' in entry).toBe(true);
  });

  it('_fetchAggregates requests period:hour anchored at local midnight when hourly', async () => {
    const hass = {
      config: { latitude: 47.4, longitude: 8.5 },
      callWS: vi.fn().mockResolvedValue({}), // empty stats — we only check the request
    };
    const ds = new MeasuredDataSource(hass, {
      sensors, days: 2, forecast: { type: 'hourly' },
    }, cal);
    await ds._fetchAggregates();
    expect(hass.callWS).toHaveBeenCalledTimes(1);
    const [msg] = hass.callWS.mock.calls[0];
    expect(msg.type).toBe('recorder/statistics_during_period');
    expect(msg.period).toBe('hour');
    // Window starts at local midnight `days` days back, minus the
    // 1-hour cumulative-precipitation baseline (2026-08 whole-day
    // anchoring — keeps timeline segments and day pages complete).
    const expectedStart = new Date();
    expectedStart.setHours(0, 0, 0, 0);
    expectedStart.setDate(expectedStart.getDate() - 2);
    expect(new Date(msg.start_time).getTime()).toBe(expectedStart.getTime() - HOUR_MS);
  });

  // #355: HA cuts period:'day' at the server's midnight, so daily mode
  // reduces hour buckets itself — with the very request hourly mode
  // sends, so one deduplicated roundtrip serves both (ADR-0020).
  it('_fetchAggregates in daily mode sends the hourly-mode request', async () => {
    const mkHass = () => ({
      config: { latitude: 47.4, longitude: 8.5 },
      callWS: vi.fn().mockResolvedValue({}),
    });
    const hassDaily = mkHass();
    const hassHourly = mkHass();
    await new MeasuredDataSource(hassDaily, { sensors, days: 3 }, cal)._fetchAggregates();
    clearDedupeCaches();
    await new MeasuredDataSource(hassHourly, { sensors, days: 3, forecast: { type: 'hourly' } }, cal)._fetchAggregates();
    // The chart request; the illuminance calibration asks for 'mean' only.
    const stats = (h) => h.callWS.mock.calls.map(([m]) => m)
      .filter((m) => m.type === 'recorder/statistics_during_period' && m.types.includes('min'));
    expect(stats(hassDaily)).toHaveLength(1);
    expect(stats(hassDaily)[0].period).toBe('hour');
    expect(stats(hassDaily)[0]).toEqual(stats(hassHourly)[0]);
  });

  it('_fetchAggregates shares one recorder roundtrip between daily and hourly cards', async () => {
    const hass = { config: { latitude: 47.4, longitude: 8.5 }, callWS: vi.fn().mockResolvedValue({}) };
    await Promise.all([
      new MeasuredDataSource(hass, { sensors, days: 3 }, cal)._fetchAggregates(),
      new MeasuredDataSource(hass, { sensors, days: 3, forecast: { type: 'hourly' } }, cal)._fetchAggregates(),
    ]);
    const statsCalls = hass.callWS.mock.calls
      .filter(([m]) => m.type === 'recorder/statistics_during_period' && m.types.includes('min'));
    expect(statsCalls).toHaveLength(1);
  });

  it('_fetchAggregates in daily mode reduces hour buckets to card days', async () => {
    const today = cal.startOfDay(Date.now());
    const day0 = cal.addDays(today, -1); // yesterday
    const hours = [];
    for (let h = 0; day0.getTime() + h * HOUR_MS < today.getTime(); h++) {
      hours.push({ start: new Date(day0.getTime() + h * HOUR_MS).toISOString(), min: h, max: h + 1, mean: h + 0.5 });
    }
    const hass = {
      config: { latitude: 47.4, longitude: 8.5 },
      callWS: vi.fn().mockResolvedValue({ 'sensor.temp': hours }),
    };
    const out = await new MeasuredDataSource(hass, { sensors: { temperature: 'sensor.temp' }, days: 2 }, cal)._fetchAggregates();
    expect(out).toHaveLength(2);
    expect(out[0].datetime).toBe(day0.toISOString());
    expect(out[0].temperature).toBe(hours.length);
    expect(out[0].templow).toBe(0);
  });

  // 'today' became the DAY PAGER in the 2026-08 rework: it shares the
  // full hourly window — which is anchored to LOCAL MIDNIGHT `days`
  // days back (plus 1 baseline hour before it), so the first day is
  // always complete: whole timeline segments, whole day pages.
  // Identical fetch parameters are load-bearing: they let 'today' and
  // 'hourly' share the recorder response via the request dedup and
  // the mode-toggle lazy-cache.
  it("_fetchAggregates 'today' window starts at local midnight − 1 h, `days` days back", async () => {
    const hass = {
      config: { latitude: 47.4, longitude: 8.5 },
      callWS: vi.fn().mockResolvedValue({}),
    };
    const ds = new MeasuredDataSource(hass, {
      sensors,
      days: 3,
      forecast: { type: 'today' },
      show_forecast: true,
      show_station: true,
    }, cal);
    await ds._fetchAggregates();
    const [msg] = hass.callWS.mock.calls[0];
    expect(msg.period).toBe('hour');
    const expectedStart = new Date();
    expectedStart.setHours(0, 0, 0, 0);
    expectedStart.setDate(expectedStart.getDate() - 3);
    expect(new Date(msg.start_time).getTime()).toBe(expectedStart.getTime() - HOUR_MS);
    // End = next full hour (exclusive), same as before.
    const end = new Date(msg.end_time);
    expect(end.getMinutes()).toBe(0);
    expect(end.getTime()).toBeGreaterThan(Date.now());
    expect(end.getTime() - Date.now()).toBeLessThanOrEqual(HOUR_MS);
  });

  it("_fetchAggregates 'today' and 'hourly' issue identical recorder requests", async () => {
    const mkHass = () => ({
      config: { latitude: 47.4, longitude: 8.5 },
      callWS: vi.fn().mockResolvedValue({}),
    });
    const hassToday = mkHass();
    const hassHourly = mkHass();
    await new MeasuredDataSource(hassToday, {
      sensors, days: 5, forecast: { type: 'today' }, show_forecast: true,
    }, cal)._fetchAggregates();
    // Identical requests dedupe module-wide — clear so the hourly
    // source actually issues its own callWS for the comparison.
    clearDedupeCaches();
    await new MeasuredDataSource(hassHourly, {
      sensors, days: 5, forecast: { type: 'hourly' }, show_forecast: true,
    }, cal)._fetchAggregates();
    const [msgToday] = hassToday.callWS.mock.calls[0];
    const [msgHourly] = hassHourly.callWS.mock.calls[0];
    expect(msgToday).toEqual(msgHourly);
  });
});

describe('ForecastDataSource', () => {
  let unsub;
  let conn;
  let hass;

  beforeEach(() => {
    unsub = vi.fn();
    conn = {
      subscribeMessage: vi.fn().mockResolvedValue(unsub),
    };
    hass = {
      connection: conn,
      states: {
        'weather.home': { attributes: { supported_features: WeatherEntityFeature.FORECAST_DAILY } },
        'weather.no_daily': { attributes: { supported_features: WeatherEntityFeature.FORECAST_HOURLY } },
        'weather.broken': { attributes: {} },
      },
    };
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('emits an error event when weather_entity is not configured', async () => {
    const ds = new ForecastDataSource(hass, {}, cal);
    const events = [];
    ds.subscribe((e) => events.push(e));
    await Promise.resolve();
    expect(events).toEqual([{ forecast: [], error: 'weather_entity not configured' }]);
    expect(conn.subscribeMessage).not.toHaveBeenCalled();
  });

  it('emits an error event when entity is missing from hass.states', async () => {
    const ds = new ForecastDataSource(hass, { weather_entity: 'weather.ghost' }, cal);
    const events = [];
    ds.subscribe((e) => events.push(e));
    await Promise.resolve();
    expect(events[0].error).toMatch(/not found/);
    expect(conn.subscribeMessage).not.toHaveBeenCalled();
  });

  it('emits an error event when entity does not support daily forecast', async () => {
    const ds = new ForecastDataSource(hass, { weather_entity: 'weather.no_daily' }, cal);
    const events = [];
    ds.subscribe((e) => events.push(e));
    await Promise.resolve();
    expect(events[0].error).toMatch(/does not support daily forecasts/);
  });

  it('subscribes to weather/subscribe_forecast for a supported entity', async () => {
    const ds = new ForecastDataSource(hass, { weather_entity: 'weather.home', forecast: { type: 'daily' } }, cal);
    const events = [];
    ds.subscribe((e) => events.push(e));
    await Promise.resolve();
    expect(conn.subscribeMessage).toHaveBeenCalledTimes(1);
    const [, msg] = conn.subscribeMessage.mock.calls[0];
    expect(msg).toEqual({
      type: 'weather/subscribe_forecast',
      forecast_type: 'daily',
      entity_id: 'weather.home',
    });
  });

  // v0.8 reactivation of forecast.type=hourly: pin that the config flag flows
  // through to the WebSocket subscription. The render-side support for the
  // hourly data shape is added separately (forecast-utils + tick plugin); this
  // test guards the data layer entry point.
  it('subscribes with forecast_type "hourly" when configured for an hourly-capable entity', async () => {
    const ds = new ForecastDataSource(hass, { weather_entity: 'weather.no_daily', forecast: { type: 'hourly' } }, cal);
    ds.subscribe(() => {});
    await Promise.resolve();
    expect(conn.subscribeMessage).toHaveBeenCalledTimes(1);
    const [, msg] = conn.subscribeMessage.mock.calls[0];
    expect(msg).toEqual({
      type: 'weather/subscribe_forecast',
      forecast_type: 'hourly',
      entity_id: 'weather.no_daily',
    });
  });

  it('emits an error when hourly is requested but entity only supports daily', async () => {
    const ds = new ForecastDataSource(hass, { weather_entity: 'weather.home', forecast: { type: 'hourly' } }, cal);
    const events = [];
    ds.subscribe((e) => events.push(e));
    await Promise.resolve();
    expect(events[0].error).toMatch(/does not support hourly forecasts/);
    expect(conn.subscribeMessage).not.toHaveBeenCalled();
  });

  it('forwards forecast events to the listener', async () => {
    const ds = new ForecastDataSource(hass, { weather_entity: 'weather.home' }, cal);
    const events = [];
    ds.subscribe((e) => events.push(e));
    await Promise.resolve();
    const [callback] = conn.subscribeMessage.mock.calls[0];
    callback({ forecast: [{ datetime: '2026-05-01T00:00:00Z', temperature: 20 }] });
    // A daily entry is a calendar day, re-anchored at the card's midnight.
    expect(events.at(-1)).toEqual({
      forecast: [{ datetime: cal.zonedDate(2026, 5, 1).toISOString(), temperature: 20 }],
    });
  });

  it('anchors daily entries at the card calendar midnight of the provider date', async () => {
    hass.config = { time_zone: 'America/Denver' };
    const denver = new Calendar('America/Denver');
    const ds = new ForecastDataSource(hass, { weather_entity: 'weather.home' }, denver);
    const events = [];
    ds.subscribe((e) => events.push(e));
    await Promise.resolve();
    const [callback] = conn.subscribeMessage.mock.calls[0];
    callback({
      forecast: [
        { datetime: '2026-10-22T00:00:00+00:00' }, // core Open-Meteo
        { datetime: '2026-10-23' }, // MeteoSwiss
        { datetime: '2026-10-24T06:00:00+00:00' }, // AccuWeather, Denver midnight in UTC
        { datetime: '2026-10-25T07:00:00-06:00' }, // NWS
      ],
    });
    const keys = events.at(-1).forecast.map((e) => denver.dayKey(new Date(e.datetime)));
    expect(keys).toEqual(['2026-10-22', '2026-10-23', '2026-10-24', '2026-10-25']);
    expect(events.at(-1).forecast[0].datetime).toBe('2026-10-22T06:00:00.000Z');
  });

  it('keeps hourly entries as instants', async () => {
    hass.states['weather.hourly'] = { attributes: { supported_features: WeatherEntityFeature.FORECAST_HOURLY } };
    const ds = new ForecastDataSource(hass, { weather_entity: 'weather.hourly', forecast: { type: 'hourly' } }, cal);
    const events = [];
    ds.subscribe((e) => events.push(e));
    await Promise.resolve();
    const [callback] = conn.subscribeMessage.mock.calls[0];
    const entry = { datetime: '2026-05-01T13:00:00+00:00', temperature: 20 };
    callback({ forecast: [entry] });
    expect(events.at(-1).forecast[0]).toEqual(entry);
  });

  // Forecast wind enters as m/s (ADR-0035), read in the entity's unit.
  const windOf = async (forecastEntry) => {
    const ds = new ForecastDataSource(hass, { weather_entity: 'weather.home' }, cal);
    const events = [];
    ds.subscribe((e) => events.push(e));
    await Promise.resolve();
    const [callback] = conn.subscribeMessage.mock.calls[0];
    callback({ forecast: [{ datetime: '2026-05-01T00:00:00Z', ...forecastEntry }] });
    return events.at(-1).forecast[0];
  };

  it('converts forecast wind from the entity wind_speed_unit to m/s', async () => {
    hass.states['weather.home'].attributes.wind_speed_unit = 'km/h';
    const entry = await windOf({ wind_speed: 20, wind_gust_speed: 36 });
    expect(entry.wind_speed).toBeCloseTo(5.5556, 4);
    expect(entry.wind_gust_speed).toBeCloseTo(10, 9);
    expect('wind_speed_unit' in entry).toBe(false);
  });

  it('reads forecast wind in the unit system without an entity unit', async () => {
    hass.config = { ...hass.config, unit_system: { wind_speed: 'mph' } };
    const entry = await windOf({ wind_speed: 20 });
    expect(entry.wind_speed).toBeCloseTo(8.9408, 9);
  });

  it('keeps forecast wind as m/s without an entity unit or unit system', async () => {
    const entry = await windOf({ wind_speed: 20 });
    expect(entry.wind_speed).toBe(20);
  });

  it('gives forecast wind in an unknown unit no value', async () => {
    hass.states['weather.home'].attributes.wind_speed_unit = 'foo';
    const entry = await windOf({ wind_speed: 20 });
    expect(entry.wind_speed).toBeNull();
  });

  it('keeps a null wind null and adds no absent wind key', async () => {
    hass.states['weather.home'].attributes.wind_speed_unit = 'km/h';
    const entry = await windOf({ wind_speed: null });
    expect(entry.wind_speed).toBeNull();
    expect('wind_gust_speed' in entry).toBe(false);
  });

  // Temperature, precipitation and pressure follow the wind rule (ADR-0035).
  const fieldsEntry = { temperature: 68, templow: 50, precipitation: 0.5, pressure: 29.92, humidity: 60 };

  it('converts temperature, precipitation and pressure from the entity units', async () => {
    Object.assign(hass.states['weather.home'].attributes, {
      temperature_unit: '°F', precipitation_unit: 'in', pressure_unit: 'inHg',
    });
    const entry = await windOf(fieldsEntry);
    expect(entry.temperature).toBeCloseTo(20, 9);
    expect(entry.templow).toBeCloseTo(10, 9);
    expect(entry.precipitation).toBeCloseTo(12.7, 9);
    expect(entry.pressure).toBeCloseTo(1013.207, 3);
    expect(entry.humidity).toBe(60);
  });

  it('reads temperature, precipitation and pressure in the unit system without entity units', async () => {
    hass.config = { unit_system: { temperature: '°F', accumulated_precipitation: 'in', pressure: 'psi' } };
    const entry = await windOf({ temperature: 68, precipitation: 0.5, pressure: 14.7 });
    expect(entry.temperature).toBeCloseTo(20, 9);
    expect(entry.precipitation).toBeCloseTo(12.7, 9);
    expect(entry.pressure).toBeCloseTo(1013.529, 3);
  });

  it('keeps temperature, precipitation and pressure as delivered without any unit', async () => {
    const entry = await windOf(fieldsEntry);
    expect(entry).toEqual(expect.objectContaining(fieldsEntry));
  });

  it('gives a forecast temperature in an unknown unit no value', async () => {
    hass.states['weather.home'].attributes.temperature_unit = 'foo';
    const entry = await windOf({ temperature: 20 });
    expect(entry.temperature).toBeNull();
  });

  it('keeps a null temperature null and parses a numeric string', async () => {
    expect((await windOf({ temperature: null })).temperature).toBeNull();
    conn.subscribeMessage.mockClear();
    expect((await windOf({ temperature: '21.4' })).temperature).toBe(21.4);
  });

  it('unsubscribe disposes the underlying subscription', async () => {
    const ds = new ForecastDataSource(hass, { weather_entity: 'weather.home' }, cal);
    const cleanup = ds.subscribe(() => {});
    await Promise.resolve();
    await cleanup();
    expect(unsub).toHaveBeenCalled();
  });

  describe('resubscribe on config change', () => {
    const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

    beforeEach(() => {
      hass.states['weather.both'] = {
        attributes: { supported_features: WeatherEntityFeature.FORECAST_DAILY | WeatherEntityFeature.FORECAST_HOURLY },
      };
      hass.states['weather.other'] = { attributes: { supported_features: WeatherEntityFeature.FORECAST_DAILY } };
    });

    it('resubscribes when the weather entity changes, disposing the old subscription', async () => {
      const config = { weather_entity: 'weather.home' };
      const ds = new ForecastDataSource(hass, config, cal);
      ds.subscribe(() => {});
      await settle();
      config.weather_entity = 'weather.other';
      ds.setHass(hass);
      await settle();
      expect(conn.subscribeMessage).toHaveBeenCalledTimes(2);
      expect(conn.subscribeMessage.mock.calls[1][1].entity_id).toBe('weather.other');
      expect(unsub).toHaveBeenCalledTimes(1);
    });

    it('resubscribes when the forecast type changes', async () => {
      const config = { weather_entity: 'weather.both', forecast: { type: 'daily' } };
      const ds = new ForecastDataSource(hass, config, cal);
      ds.subscribe(() => {});
      await settle();
      config.forecast = { type: 'hourly' };
      ds.setHass(hass);
      await settle();
      expect(conn.subscribeMessage).toHaveBeenCalledTimes(2);
      expect(conn.subscribeMessage.mock.calls[1][1].forecast_type).toBe('hourly');
      expect(unsub).toHaveBeenCalledTimes(1);
    });

    it('keeps the subscription across a hass update that changes nothing', async () => {
      const ds = new ForecastDataSource(hass, { weather_entity: 'weather.home' }, cal);
      ds.subscribe(() => {});
      await settle();
      ds.setHass({ ...hass });
      await settle();
      expect(conn.subscribeMessage).toHaveBeenCalledTimes(1);
      expect(unsub).not.toHaveBeenCalled();
    });

    it('does not resubscribe after dispose', async () => {
      const config = { weather_entity: 'weather.home' };
      const ds = new ForecastDataSource(hass, config, cal);
      const cleanup = ds.subscribe(() => {});
      await settle();
      cleanup();
      await settle();
      expect(unsub).toHaveBeenCalledTimes(1);
      config.weather_entity = 'weather.other';
      ds.setHass(hass);
      await settle();
      expect(conn.subscribeMessage).toHaveBeenCalledTimes(1);
    });
  });
});

// ── MeasuredDataSource lifecycle / failure handling (v1.10.1 coverage uplift) ──

describe('MeasuredDataSource lifecycle', () => {
  const sensors = { temperature: 'sensor.temp' };

  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  function makeHass(callWS) {
    return { config: { latitude: 47.4 }, callWS };
  }

  it('subscribe → unsubscribe clears the polling timer', () => {
    const callWS = vi.fn().mockResolvedValue({});
    const ds = new MeasuredDataSource(makeHass(callWS), { sensors, days: 3 }, cal);
    const unsub = ds.subscribe(() => {});
    expect(callWS).toHaveBeenCalledTimes(1); // initial poll
    unsub();
    // Advance past one poll interval — no further calls because timer was cleared.
    vi.advanceTimersByTime(60 * 1000);
    expect(callWS).toHaveBeenCalledTimes(1);
  });

  it('unsubscribe is idempotent (second call is a no-op)', () => {
    const ds = new MeasuredDataSource(makeHass(vi.fn().mockResolvedValue({})), { sensors, days: 3 }, cal);
    const unsub = ds.subscribe(() => {});
    unsub();
    expect(() => unsub()).not.toThrow();
  });

  it('surfaces an error event after 3 consecutive fetch failures', async () => {
    const callWS = vi.fn().mockRejectedValue(new Error('recorder down'));
    const ds = new MeasuredDataSource(makeHass(callWS), { sensors, days: 3 }, cal);
    const events = [];
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const unsub = ds.subscribe((e) => events.push(e));
    // Wait for the initial fire-and-forget poll's promise to settle.
    await vi.advanceTimersByTimeAsync(0);
    // Two more polls via the interval (POLL_INTERVAL_MS = 1 hour).
    await vi.advanceTimersByTimeAsync(60 * 60 * 1000);
    await vi.advanceTimersByTimeAsync(60 * 60 * 1000);
    unsub(); // stop the interval before assertions
    errSpy.mockRestore();
    const errorEvents = events.filter((e) => e.error);
    expect(errorEvents.length).toBeGreaterThanOrEqual(1);
    expect(errorEvents[0].error).toMatch(/recorder down/);
    expect(callWS).toHaveBeenCalledTimes(3);
  });

  it('resets the failure counter after a successful poll', async () => {
    let calls = 0;
    const callWS = vi.fn().mockImplementation(() => {
      calls += 1;
      // Fail on the first 2 calls, succeed thereafter.
      if (calls <= 2) return Promise.reject(new Error('hiccup'));
      return Promise.resolve({});
    });
    const ds = new MeasuredDataSource(makeHass(callWS), { sensors, days: 3 }, cal);
    const events = [];
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const unsub = ds.subscribe((e) => events.push(e));
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(60 * 60 * 1000);
    await vi.advanceTimersByTimeAsync(60 * 60 * 1000);
    unsub();
    errSpy.mockRestore();
    // Failure threshold is 3 consecutive — third call succeeded so the
    // counter reset and no error event was emitted.
    const errorEvents = events.filter((e) => e.error);
    expect(errorEvents.length).toBe(0);
  });
});

// Sensor slots that must never reach the recorder. Both would produce
// statistics the chart layer cannot interpret: moon_phase is an enum,
// and precipitation_rate is an instantaneous mm/h reading that
// bucketPrecipitation would diff into a bogus "rainfall per day" (#253).
describe('MeasuredDataSource._fetchAggregates statistic_ids', () => {
  it('omits precipitation_rate and moon_phase from the stats request', async () => {
    const callWS = vi.fn().mockResolvedValue({});
    const ds = new MeasuredDataSource({ config: {}, callWS }, {
      days: 3,
      sensors: {
        temperature: 'sensor.excl_temp',
        precipitation: 'sensor.excl_rain_total',
        precipitation_rate: 'sensor.excl_rain_rate',
        moon_phase: 'sensor.excl_moon',
      },
    }, cal);
    await ds._fetchAggregates();
    const ids = callWS.mock.calls[0][0].statistic_ids;
    expect(ids).toContain('sensor.excl_temp');
    expect(ids).toContain('sensor.excl_rain_total');
    expect(ids).not.toContain('sensor.excl_rain_rate');
    expect(ids).not.toContain('sensor.excl_moon');
  });
});

describe('reduceHourlyToDays wind direction (#617)', () => {
  const utc = new Calendar('UTC');

  // Two hours of one UTC day. 350 and 10 wrap around north: the
  // arithmetic mean is 180, the circular mean is 0.
  function hours(means) {
    return means.map((mean, i) => ({
      start: `2026-05-01T0${i}:00:00.000Z`,
      mean,
    }));
  }

  it('still averages other sensors arithmetically (temperature)', () => {
    const [day] = reduceHourlyToDays(hours([350, 10]), utc);
    expect(day.mean).toBe(180);
  });

  it('averages a past day of wind directions to about 0°', () => {
    const [day] = reduceHourlyToDays(hours([350, 10]), utc, 'circular');
    expect(day.mean).toBeCloseTo(0, 5);
  });

  it('gives no value when 0° and 180° cancel', () => {
    const [day] = reduceHourlyToDays(hours([0, 180]), utc, 'circular');
    expect(day.mean ?? null).toBeNull();
    expect(day.hours).toBe(2);
  });

  it('uses the circular mean only for the wind-direction sensor in the daily view', async () => {
    const today = utc.startOfDay(Date.now());
    const yesterday = utc.addDays(today, -1);
    const at = (h) => new Date(yesterday.getTime() + h * 3600_000).toISOString();
    const series = (a, b) => [{ start: at(0), mean: a }, { start: at(1), mean: b }];
    const hass = {
      config: { latitude: 47.4, longitude: 8.5, time_zone: 'UTC' },
      callWS: vi.fn().mockResolvedValue({
        'sensor.wind_dir': series(350, 10),
        'sensor.humidity': series(350, 10),
        'sensor.temp': [
          { start: at(0), mean: 10, min: 10, max: 12 },
          { start: at(1), mean: 20, min: 18, max: 22 },
        ],
      }),
    };
    const out = await new MeasuredDataSource(hass, {
      days: 2,
      sensors: {
        temperature: 'sensor.temp',
        humidity: 'sensor.humidity',
        wind_direction: 'sensor.wind_dir',
      },
    }, utc)._fetchAggregates();
    const day = out.find((e) => e.datetime === yesterday.toISOString());
    expect(day.wind_bearing).toBeCloseTo(0, 5);
    expect(day.humidity).toBe(180);
  });
});
