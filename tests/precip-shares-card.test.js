// @vitest-environment jsdom
// The card hands the rain / sleet / snow shares to the chart (#604) and
// repaints when the daily view's hourly forecast moves them.
import { describe, it, expect, vi, afterEach } from 'vitest';
import fs from 'node:fs';
import { Calendar } from '../src/utils/time-zone.js';
import '../src/main.js';

// Cut from a real MeteoSwiss Weather `get_forecasts` (hourly) response (#604).
const HOURS = JSON.parse(fs.readFileSync('tests/fixtures/meteoswiss-hourly-full-2026-12-31.json', 'utf8'));
const cal = new Calendar('Europe/Zurich');
const midnight = (date) => cal.startOfDay(Date.parse(`${date}T12:00:00Z`)).toISOString();

function mountDaily() {
  const subs = [];
  const card = document.createElement('weather-station-card');
  card.setConfig({
    weather_entity: 'weather.home',
    show_forecast: true,
    show_station: false,
    forecast: { type: 'daily' },
    sensors: {},
  });
  card.hass = {
    states: { 'weather.home': { state: 'rainy', attributes: { supported_features: 3 } } },
    config: { time_zone: 'Europe/Zurich' },
    language: 'en',
    connection: {
      subscribeMessage: (cb, msg) => { subs.push({ cb, msg }); return Promise.resolve(() => {}); },
    },
    callWS: () => Promise.resolve({}),
  };
  // A built chart, as far as updateChart reads it.
  card.forecasts = [
    { datetime: midnight('2027-01-02'), precipitation: 14.7, condition: 'snowy-rainy', temperature: 4, templow: 0 },
    { datetime: midnight('2027-01-03'), precipitation: 1.1, condition: 'rainy', temperature: 1, templow: -1 },
  ];
  card._stationCount = 0;
  card.forecastItems = 2;
  const data = card.computeForecastData();
  card.forecastChart = {
    renderData: { ...data },
    data: { labels: [], datasets: [{}, {}, {}] },
    update: vi.fn(),
  };
  return { card, subs };
}

describe('card: precipitation shares', () => {
  afterEach(() => vi.useRealTimers());

  it('computes shares per column, and repaints only when the hourly forecast moves them', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-31T09:15:00Z'));
    const { card, subs } = mountDaily();
    // Without hours: each day by its own condition.
    expect(card.forecastChart.renderData.precipShares).toEqual([
      { rain: 0, sleet: 1, snow: 0 },
      { rain: 1, sleet: 0, snow: 0 },
    ]);

    const hourly = subs.filter((s) => s.msg.forecast_type === 'hourly');
    expect(hourly).toHaveLength(1);
    hourly[0].cb({ forecast: HOURS });
    expect(card.forecastChart.update).toHaveBeenCalledTimes(1);
    const shares = card.forecastChart.renderData.precipShares;
    expect(shares[0].rain).toBeCloseTo(0.0625, 6);
    expect(shares[0].sleet).toBeCloseTo(0.9375, 6);
    expect(shares[1]).toEqual({ rain: 0, sleet: 0, snow: 1 });

    // New hours, same shares: no repaint.
    hourly[0].cb({ forecast: HOURS.map((h) => ({ ...h, precipitation_probability: 1 })) });
    expect(card.forecastChart.update).toHaveBeenCalledTimes(1);
    card.disconnectedCallback();
  });
});
