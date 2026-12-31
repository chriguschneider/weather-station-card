// Past station days: rain / sleet / snow shares from the recorder's hourly
// statistics (#604), through MeasuredDataSource._fetchAggregates.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MeasuredDataSource } from '../src/data-source.js';
import { clearDedupeCaches } from '../src/utils/shared-requests.js';
import { Calendar } from '../src/utils/time-zone.js';

const HOUR_MS = 3600_000;

// The recorder mock answers with the rows `rowsFor(eid, t)` gives for each
// hour of the requested window, as HA does for `period: 'hour'`; an hour
// returning null is left out.
async function dailyEntries({ zone = 'Europe/Zurich', now, days, rowsFor, units = { 'sensor.t': '°C', 'sensor.rain': 'mm' }, live = {} }) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(now));
  const states = {};
  for (const [eid, unit] of Object.entries(units)) {
    states[eid] = { state: live[eid] ?? 'unknown', attributes: { unit_of_measurement: unit } };
  }
  const hass = {
    config: { time_zone: zone, latitude: 47.4, longitude: 8.5 },
    states,
    callWS: vi.fn(async (msg) => {
      const from = Date.parse(msg.start_time);
      const to = Date.parse(msg.end_time);
      const out = {};
      for (const eid of msg.statistic_ids) {
        const rows = [];
        for (let t = from; t < to; t += HOUR_MS) {
          const row = rowsFor(eid, t);
          if (row) rows.push({ start: new Date(t).toISOString(), ...row });
        }
        out[eid] = rows;
      }
      return out;
    }),
  };
  const ds = new MeasuredDataSource(
    hass,
    { sensors: { temperature: 'sensor.t', precipitation: 'sensor.rain' }, days },
    new Calendar(zone),
  );
  const entries = await ds._fetchAggregates();
  return Object.fromEntries(entries.map((e) => [new Calendar(zone).dayKey(new Date(e.datetime)), e]));
}

const close = (shares, expected) => {
  for (const k of ['rain', 'sleet', 'snow']) expect(shares[k]).toBeCloseTo(expected[k] ?? 0, 6);
};

describe('station day shares from hourly statistics', () => {
  beforeEach(() => clearDedupeCaches());
  afterEach(() => vi.useRealTimers());

  // 2026-12-30 in Zurich (CET) starts at 2026-12-29T23:00Z.
  const H = (iso) => Date.parse(iso);
  const wet = new Map([
    [H('2026-12-30T05:00:00Z'), { mm: 2, c: 5 }],
    [H('2026-12-30T10:00:00Z'), { mm: 1, c: 2 }],
    [H('2026-12-30T20:00:00Z'), { mm: 1, c: -1 }],
  ]);

  it('2 mm at 5 °C, 1 mm at 2 °C, 1 mm at -1 °C give rain 0.5, sleet 0.25, snow 0.25', async () => {
    const out = await dailyEntries({
      now: '2026-12-31T09:30:00Z',
      days: 2,
      rowsFor: (eid, t) => {
        const w = wet.get(t);
        if (eid === 'sensor.t') return { mean: w ? w.c : 8, min: 0, max: 10 };
        return { change: w ? w.mm : 0 };
      },
    });
    expect(out['2026-12-30'].precipitation).toBe(4);
    expect(out['2026-12-30'].precip_shares).toEqual({ rain: 0.5, sleet: 0.25, snow: 0.25 });
  });

  it('the same with a sensor in inches and °F, counted as a measurement (max)', async () => {
    let total = 0;
    const out = await dailyEntries({
      now: '2026-12-31T09:30:00Z',
      days: 2,
      units: { 'sensor.t': '°F', 'sensor.rain': 'in' },
      rowsFor: (eid, t) => {
        const w = wet.get(t);
        if (eid === 'sensor.t') {
          const c = w ? w.c : 8;
          return { mean: c * 9 / 5 + 32, min: 32, max: 50 };
        }
        // A rising counter in inches: the hourly amount is max − previous max.
        if (w) total += w.mm / 25.4;
        return { max: total };
      },
    });
    close(out['2026-12-30'].precip_shares, { rain: 0.5, sleet: 0.25, snow: 0.25 });
  });

  it('a day without hourly rows is rain', async () => {
    const out = await dailyEntries({
      now: '2026-12-31T09:30:00Z',
      days: 2,
      rowsFor: (eid) => (eid === 'sensor.t' ? { mean: -5, min: -6, max: -4 } : null),
    });
    expect(out['2026-12-30'].precip_shares).toEqual({ rain: 1, sleet: 0, snow: 0 });
  });

  it('an hour without a temperature counts as rain', async () => {
    const out = await dailyEntries({
      now: '2026-12-31T09:30:00Z',
      days: 2,
      rowsFor: (eid, t) => {
        if (eid === 'sensor.t') return null;
        return { change: wet.has(t) ? 1 : 0 };
      },
    });
    expect(out['2026-12-30'].precip_shares).toEqual({ rain: 1, sleet: 0, snow: 0 });
  });

  it('groups the 25-hour Zurich day of 2026-10-25 by its own midnights', async () => {
    // 2026-10-25 runs from 22:00Z on the 24th (CEST) to 23:00Z on the 25th (CET).
    const wetDst = new Map([
      [H('2026-10-24T21:00:00Z'), { mm: 1, c: 10 }], // 23:00 CEST on the 24th
      [H('2026-10-24T22:00:00Z'), { mm: 1, c: -3 }], // first hour of the 25th
      [H('2026-10-25T22:00:00Z'), { mm: 1, c: 10 }], // last hour of the 25th (23:00 CET)
      [H('2026-10-25T23:00:00Z'), { mm: 1, c: -3 }], // first hour of the 26th
    ]);
    const out = await dailyEntries({
      now: '2026-10-26T12:30:00Z',
      days: 3,
      rowsFor: (eid, t) => {
        const w = wetDst.get(t);
        if (eid === 'sensor.t') return { mean: w ? w.c : 8, min: 0, max: 10 };
        return { change: w ? w.mm : 0 };
      },
    });
    expect(out['2026-10-24'].precip_shares).toEqual({ rain: 1, sleet: 0, snow: 0 });
    expect(out['2026-10-25'].precip_shares).toEqual({ rain: 0.5, sleet: 0, snow: 0.5 });
    expect(out['2026-10-26'].precip_shares).toEqual({ rain: 0, sleet: 0, snow: 1 });
  });

  it("counts the live state in today's open hour like the hourly view", async () => {
    // The 09:00Z bucket is still open; the counter stood at 10 after 08:00Z
    // and reads 12 live: 2 mm at -2 °C so far.
    const out = await dailyEntries({
      now: '2026-12-31T09:30:00Z',
      days: 1,
      live: { 'sensor.rain': '12', 'sensor.t': '-2' },
      rowsFor: (eid, t) => {
        if (t >= H('2026-12-31T09:00:00Z')) return null;
        if (eid === 'sensor.t') return { mean: -2, min: -3, max: -1 };
        return { max: 10 };
      },
    });
    expect(out['2026-12-31'].precip_shares).toEqual({ rain: 0, sleet: 0, snow: 1 });
  });

  it('no precipitation sensor: no shares', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-31T09:30:00Z'));
    const hass = {
      config: { time_zone: 'Europe/Zurich' },
      states: {},
      callWS: vi.fn(async () => ({ 'sensor.t': [{ start: '2026-12-30T10:00:00Z', mean: 1, min: 1, max: 1 }] })),
    };
    const ds = new MeasuredDataSource(hass, { sensors: { temperature: 'sensor.t' }, days: 2 }, new Calendar('Europe/Zurich'));
    const entries = await ds._fetchAggregates();
    expect(entries.every((e) => !('precip_shares' in e))).toBe(true);
  });
});
