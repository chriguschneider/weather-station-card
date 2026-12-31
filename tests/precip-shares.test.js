// Shares of rain, sleet and snow per precipitation column (#604).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { Calendar } from '../src/utils/time-zone.js';
import { conditionThresholds } from '../src/condition-classifier.js';
import {
  columnPrecipShares,
  forecastDayShares,
  hasFrozenShare,
  hoursByDay,
  sharesFromAmounts,
  sharesListEqual,
  singleKind,
  stationDayShares,
} from '../src/precip-shares.js';

// Cut from a real MeteoSwiss Weather `get_forecasts` (hourly) response (#604).
const HOURS = JSON.parse(fs.readFileSync('tests/fixtures/meteoswiss-hourly-full-2026-12-31.json', 'utf8'));
const cal = new Calendar('Europe/Zurich');
const T = conditionThresholds();
const NOW = Date.parse('2026-12-31T09:15:00Z');
// Daily entries sit at the card's midnight (#355).
const midnight = (date) => cal.startOfDay(Date.parse(`${date}T12:00:00Z`)).toISOString();
const day = (date, precipitation, condition, extra = {}) =>
  ({ datetime: midnight(date), precipitation, condition, ...extra });

const close = (shares, expected) => {
  expect(shares).not.toBeNull();
  for (const k of ['rain', 'sleet', 'snow']) {
    expect(shares[k]).toBeCloseTo(expected[k] ?? 0, 3);
  }
};

describe('forecast days from the hourly forecast (fixture)', () => {
  const inputs = { hoursOfDay: hoursByDay(HOURS, cal), calendar: cal, now: NOW, thresholds: T };
  const cases = [
    ['2026-12-31', 9.6, 'rainy', { rain: 0.923, sleet: 0.077 }],
    ['2027-01-01', 6.4, 'rainy', { rain: 1 }],
    ['2027-01-02', 14.7, 'snowy-rainy', { rain: 0.0625, sleet: 0.9375 }],
    // Every hour 0 mm: the hours with a precipitation symbol count.
    ['2027-01-03', 1.1, 'snowy', { snow: 1 }],
    // No hours: the day's own condition.
    ['2027-01-06', 2.5, 'snowy-rainy', { sleet: 1 }],
    ['2027-01-07', 6.5, 'rainy', { rain: 1 }],
  ];
  for (const [date, mm, condition, expected] of cases) {
    it(`${date} ${condition}`, () => {
      close(forecastDayShares(day(date, mm, condition), inputs), expected);
    });
  }

  it('the same through columnPrecipShares, with a station column in front', () => {
    const entries = [
      { datetime: midnight('2026-12-30'), precipitation: 3, precip_shares: { rain: 0.5, sleet: 0, snow: 0.5 } },
      ...cases.map(([date, mm, condition]) => day(date, mm, condition)),
      day('2027-01-08', 0, 'snowy'),
    ];
    const shares = columnPrecipShares({
      entries, stationCount: 1, type: 'daily', hours: HOURS, calendar: cal, now: NOW, thresholds: T,
    });
    expect(shares[0]).toEqual({ rain: 0.5, sleet: 0, snow: 0.5 });
    close(shares[3], { rain: 0.0625, sleet: 0.9375 });
    expect(shares[7]).toBeNull();
  });
});

describe('forecast day rules', () => {
  const base = { calendar: cal, now: NOW, thresholds: T };
  const hourAt = (iso, condition, precipitation, temperature) =>
    ({ datetime: iso, condition, precipitation, temperature });
  // 24 hours of 2027-01-01 in Zurich (23Z the day before to 22Z).
  const fullDay = (fn) => Array.from({ length: 24 }, (_, i) => {
    const t = new Date(Date.parse('2026-12-31T23:00:00Z') + i * 3_600_000).toISOString();
    return fn(t, i);
  });

  it('drops a share under 5 % and scales the rest back to 1', () => {
    const hours = fullDay((t, i) => hourAt(t, i === 0 ? 'snowy' : 'rainy', i === 0 ? 0.1 : 1, 5));
    const shares = forecastDayShares(day('2027-01-01', 23.1, 'rainy'), { ...base, hoursOfDay: hoursByDay(hours, cal) });
    expect(shares).toEqual({ rain: 1, sleet: 0, snow: 0 });
  });

  it('sharesFromAmounts keeps exactly 5 % and drops less', () => {
    close(sharesFromAmounts({ rain: 95, sleet: 5, snow: 0 }), { rain: 0.95, sleet: 0.05 });
    close(sharesFromAmounts({ rain: 96, sleet: 4, snow: 0 }), { rain: 1 });
    expect(sharesFromAmounts({ rain: 0, sleet: 0, snow: 0 })).toBeNull();
  });

  it('a later day with fewer than 18 hours goes by its own condition', () => {
    const hours = fullDay((t) => hourAt(t, 'snowy', 1, -3)).slice(0, 17);
    const shares = forecastDayShares(day('2027-01-01', 5, 'rainy'), { ...base, hoursOfDay: hoursByDay(hours, cal) });
    expect(shares).toEqual(singleKind('rain'));
  });

  it('18 hours are enough', () => {
    const hours = fullDay((t) => hourAt(t, 'snowy', 1, -3)).slice(0, 18);
    const shares = forecastDayShares(day('2027-01-01', 5, 'rainy'), { ...base, hoursOfDay: hoursByDay(hours, cal) });
    expect(shares).toEqual(singleKind('snow'));
  });

  it('no hourly support: every day by its own condition', () => {
    const shares = columnPrecipShares({
      entries: [day('2026-12-31', 3, 'snowy'), day('2027-01-01', 3, 'rainy')],
      stationCount: 0, type: 'daily', hours: [], calendar: cal, now: NOW, thresholds: T,
    });
    expect(shares).toEqual([singleKind('snow'), singleKind('rain')]);
  });

  it('a dry day condition goes by the mean of high and low (1.5 °C → sleet)', () => {
    const shares = forecastDayShares(
      day('2027-01-06', 2, 'cloudy', { temperature: 3, templow: 0 }),
      { ...base, hoursOfDay: new Map() },
    );
    expect(shares).toEqual(singleKind('sleet'));
  });

  it('a dry day condition without temperatures is rain', () => {
    expect(forecastDayShares(day('2027-01-06', 2, 'cloudy'), { ...base, hoursOfDay: new Map() }))
      .toEqual(singleKind('rain'));
  });

  it('an hour with mm but a dry symbol counts by its temperature, without one not at all', () => {
    const hours = fullDay((t, i) => {
      if (i === 0) return hourAt(t, 'cloudy', 1, -2);
      if (i === 1) return hourAt(t, 'cloudy', 5, undefined);
      return hourAt(t, 'rainy', i === 2 ? 1 : 0, 5);
    });
    const shares = forecastDayShares(day('2027-01-01', 7, 'rainy'), { ...base, hoursOfDay: hoursByDay(hours, cal) });
    close(shares, { rain: 0.5, snow: 0.5 });
  });

  it('a dry total is null', () => {
    expect(forecastDayShares(day('2027-01-01', 0, 'snowy'), { ...base, hoursOfDay: new Map() })).toBeNull();
    expect(forecastDayShares(day('2027-01-01', null, 'snowy'), { ...base, hoursOfDay: new Map() })).toBeNull();
  });
});

describe('station days from recorded hours', () => {
  it('2 mm at 5 °C, 1 mm at 2 °C, 1 mm at -1 °C', () => {
    const shares = stationDayShares([
      { mm: 2, tempC: 5 }, { mm: 1, tempC: 2 }, { mm: 1, tempC: -1 }, { mm: 0, tempC: -5 }, { mm: null, tempC: -5 },
    ], T);
    expect(shares).toEqual({ rain: 0.5, sleet: 0.25, snow: 0.25 });
  });

  it('an hour without a temperature is rain; no hours is rain', () => {
    expect(stationDayShares([{ mm: 1, tempC: null }], T)).toEqual(singleKind('rain'));
    expect(stationDayShares([], T)).toEqual(singleKind('rain'));
  });
});

describe('past daily columns without recorded hours (Open-Meteo history, #612)', () => {
  const run = (entry) => columnPrecipShares({
    entries: [entry], stationCount: 1, type: 'daily', hours: [], calendar: cal, now: NOW, thresholds: T,
  })[0];
  const past = (condition, extra = {}) => day('2026-12-29', 4, condition, extra);

  it('snowy is snow, snowy-rainy is sleet', () => {
    expect(run(past('snowy'))).toEqual({ rain: 0, sleet: 0, snow: 1 });
    expect(run(past('snowy-rainy'))).toEqual({ rain: 0, sleet: 1, snow: 0 });
  });

  it('rainy, a dry condition and a missing one stay rain, even on a frosty day', () => {
    const frost = { temperature: -2, templow: -8 };
    expect(run(past('rainy', frost))).toEqual(singleKind('rain'));
    expect(run(past('sunny', frost))).toEqual(singleKind('rain'));
    expect(run(past(undefined, frost))).toEqual(singleKind('rain'));
  });

  it('recorded precip_shares win over the condition', () => {
    const shares = { rain: 0.5, sleet: 0, snow: 0.5 };
    expect(run(past('snowy', { precip_shares: shares }))).toEqual(shares);
  });
});

describe('hourly and today columns', () => {
  const entries = [
    { datetime: '2026-12-31T07:00:00Z', precipitation: 1, temperature: -2, condition: 'rainy' },
    { datetime: '2026-12-31T08:00:00Z', precipitation: 1, temperature: null, condition: 'cloudy' },
    { datetime: '2026-12-31T09:00:00Z', precipitation: 1, temperature: -2, condition: 'snowy-rainy' },
    { datetime: '2026-12-31T10:00:00Z', precipitation: 1, temperature: -2, condition: 'cloudy' },
    { datetime: '2026-12-31T11:00:00Z', precipitation: 0, temperature: -2, condition: 'snowy' },
  ];
  const args = { entries, stationCount: 2, hours: [], calendar: cal, now: NOW, thresholds: T };

  it('hourly: every column by its condition, unknown is rain', () => {
    expect(columnPrecipShares({ ...args, type: 'hourly' })).toEqual([
      singleKind('rain'), singleKind('rain'), singleKind('sleet'), singleKind('rain'), null,
    ]);
  });

  it('today: every 3 h column keeps the condition it shows', () => {
    expect(columnPrecipShares({ ...args, type: 'today' })).toEqual([
      singleKind('rain'), singleKind('rain'), singleKind('sleet'), singleKind('rain'), null,
    ]);
  });
});

describe('hourly station columns follow their icon', () => {
  const run = (condition) => columnPrecipShares({
    entries: [{ datetime: '2026-12-31T10:00:00Z', precipitation: 1, condition, temperature: 0 }],
    stationCount: 1, type: 'hourly', hours: [], calendar: cal, now: NOW, thresholds: T,
  });
  it('0 °C with snowy-rainy gives sleet', () => {
    expect(run('snowy-rainy')).toEqual([singleKind('sleet')]);
  });
  it('0 °C with a dry condition goes by the temperature (snow)', () => {
    expect(run('cloudy')).toEqual([singleKind('snow')]);
  });
});

describe('helpers', () => {
  it('hasFrozenShare and sharesListEqual', () => {
    expect(hasFrozenShare(singleKind('rain'))).toBe(false);
    expect(hasFrozenShare(singleKind('snow'))).toBe(true);
    expect(hasFrozenShare(null)).toBe(false);
    expect(sharesListEqual([singleKind('rain'), null], [singleKind('rain'), null])).toBe(true);
    expect(sharesListEqual([singleKind('rain')], [singleKind('snow')])).toBe(false);
  });
});
