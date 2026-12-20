// Guard for the E2E fixtures: the illuminance calibration fixture must
// calibrate, or the daily sunshine columns silently fall back to the
// Open-Meteo overlay in the visual baselines (ADR-0036, step 5).
import { describe, it, expect } from 'vitest';
import { buildFullFixture, SENSORS } from '../tests-e2e/fixtures/generate.ts';
import { calibrateIlluminance } from '../src/sunshine-beam.ts';

describe('E2E lux calibration fixture', () => {
  it('calibrates with a plausible gain', () => {
    const fixture = buildFullFixture();
    const rows = fixture.luxCalibration[SENSORS.illuminance];
    const hourly = rows.map((r) => ({ start: r.start, mean: r.mean }));
    // The harness pins mock-now at 13:30 on 2026-05-06; the card calibrates up to 13:00.
    const now = new Date('2026-05-06T13:00:00.000').getTime();
    const cal = calibrateIlluminance(hourly, 46.91, 7.42, now);
    expect(cal.ok).toBe(true);
    const gains = cal.points.map((p) => p.luxPerWm2);
    for (const g of gains) expect(g).toBeGreaterThan(90);
    for (const g of gains) expect(g).toBeLessThan(110);
  });

  it('does not touch the hourly chart fixture', () => {
    const fixture = buildFullFixture();
    expect(fixture.recorderHourly[SENSORS.illuminance].every((b) => b.mean === undefined)).toBe(true);
  });
});
