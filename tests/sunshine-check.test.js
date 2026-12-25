// Cross-check of the illuminance estimate against Open-Meteo (ADR-0036,
// step 6). Open-Meteo values come from a real response; the estimates are
// the card's per-day results on the illuminance fixtures.

import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { crossCheckSunshine } from '../src/sunshine-check.js';

const fixture = JSON.parse(fs.readFileSync(
  new URL('./fixtures/openmeteo/openmeteo-bern-sunshine-2026-12-13.json', import.meta.url), 'utf8',
));
const dayKey = (t) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zurich' }).format(new Date(t * 1000));
const openMeteo = Object.fromEntries(
  fixture.daily.time.map((t, i) => [dayKey(t), fixture.daily.sunshine_duration[i] / 3600]),
);

const DAYS = ['03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map((d) => `2026-12-${d}`);
const byDay = (hours) => Object.fromEntries(DAYS.map((k, i) => [k, hours[i]]));
const TODAY = '2026-12-13';

const ESTIMATE = byDay([6.52, 0.07, 0, 0, 0, 0.99, 0.23, 0.05, 0.38, 6.45]);
const OLD_METHOD = byDay([0.12, 0.07, 0.05, 0, 0, 0.09, 0.05, 0, 0.05, 0.31]);

describe('crossCheckSunshine', () => {
  it('reads Open-Meteo for 2026-12-03..12 from the fixture', () => {
    expect(DAYS.map((k) => Number(openMeteo[k].toFixed(2)))).toEqual([5.83, 1.25, 0.08, 0, 0.11, 0, 0, 0, 0, 7.4]);
  });

  it('calls the calibrated estimate ok', () => {
    const r = crossCheckSunshine(ESTIMATE, openMeteo, TODAY);
    expect(r.verdict).toBe('ok');
    expect(r.ratio).toBeCloseTo(1.0, 1);
    expect(Math.abs(r.ratio - 1)).toBeLessThan(0.02);
    expect(r.days).toBe(10);
    expect(r.estimateHours).toBeCloseTo(14.69, 2);
    expect(r.openMeteoHours).toBeCloseTo(14.67, 1);
  });

  it('calls the old method low', () => {
    const r = crossCheckSunshine(OLD_METHOD, openMeteo, TODAY);
    expect(r.verdict).toBe('low');
    expect(Math.abs(r.ratio - 0.05)).toBeLessThan(0.01);
  });

  it('calls an estimate above twice Open-Meteo high', () => {
    const doubled = Object.fromEntries(Object.entries(ESTIMATE).map(([k, v]) => [k, v * 2.5]));
    expect(crossCheckSunshine(doubled, openMeteo, TODAY).verdict).toBe('high');
  });

  it('needs 7 days', () => {
    const six = Object.fromEntries(Object.entries(ESTIMATE).slice(4));
    const r = crossCheckSunshine(six, openMeteo, TODAY);
    expect(r.days).toBe(6);
    expect(r.verdict).toBe('not-enough-data');
    expect(r.ratio).toBeNull();
  });

  it('needs 10 h of Open-Meteo sunshine', () => {
    const total = Object.values(openMeteo).length;
    expect(total).toBeGreaterThan(0);
    const eight = { ...openMeteo };
    for (const k of DAYS) eight[k] = 0;
    eight['2026-12-03'] = 4;
    eight['2026-12-12'] = 4;
    const r = crossCheckSunshine(ESTIMATE, eight, TODAY);
    expect(r.openMeteoHours).toBeCloseTo(8, 5);
    expect(r.verdict).toBe('not-enough-data');
  });

  it('skips today and days older than 14', () => {
    const est = { ...ESTIMATE, '2026-12-13': 9, '2026-11-20': 9 };
    const om = { ...openMeteo, '2026-12-13': 0, '2026-11-20': 0 };
    const r = crossCheckSunshine(est, om, TODAY);
    expect(r.days).toBe(10);
    expect(r.verdict).toBe('ok');
  });

  it('skips days one source lacks', () => {
    const om = { ...openMeteo };
    delete om['2026-12-12'];
    expect(crossCheckSunshine(ESTIMATE, om, TODAY).days).toBe(9);
  });

  it('is not-enough-data without inputs', () => {
    expect(crossCheckSunshine(null, openMeteo, TODAY).verdict).toBe('not-enough-data');
    expect(crossCheckSunshine(ESTIMATE, null, TODAY).verdict).toBe('not-enough-data');
    expect(crossCheckSunshine(ESTIMATE, openMeteo, 'bad').verdict).toBe('not-enough-data');
  });
});
