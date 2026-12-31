// @vitest-environment jsdom
// The next-rain row tells rain, sleet and snow apart (#603): one test per
// line of the issue's table, on the Europe/Zurich calendar, from the view
// through the rendered row; then the card end to end in the daily view.
import { describe, it, expect, vi, afterEach } from 'vitest';
import fs from 'node:fs';
import { render } from 'lit';
import en from '../src/locales/en.js';
import { Calendar } from '../src/utils/time-zone.js';
import { conditionThresholds } from '../src/condition-classifier.js';
import { classifyNextRain, nextRainKind, nextRainRow } from '../src/next-rain.js';
import { climateRowNextRain } from '../src/live-panel/climate-rows.js';
import '../src/main.js';

// Cut from a real MeteoSwiss Weather `get_forecasts` response (#603).
const HOURS = JSON.parse(fs.readFileSync('tests/fixtures/meteoswiss-hourly-2026-12-31.json', 'utf8'));
const cal = new Calendar('Europe/Zurich');
const T = conditionThresholds();
const at = (hhmm) => Date.parse(`2026-12-31T${hhmm}:00Z`);
const hour = (hhmm, condition, precipitation = 1, precipitation_probability = 100) =>
  ({ datetime: `2026-12-31T${hhmm}:00+00:00`, condition, precipitation, precipitation_probability });

const str = (k) => (typeof en[k] === 'string' ? en[k] : '');
const STRINGS = {
  now: str('next_rain_now'),
  none: str('next_rain_none'),
  checked_until: str('next_rain_checked_until'),
  source: (s) => str(`next_rain_source_${s}`),
};
const KIND_STRINGS = {
  kind: { rain: 'Rain', sleet: 'Sleet', snow: 'Snow' },
  turns_to: str('next_rain_turns_to'),
};
const sensor = (attrs, state = 'x') => ({ state, attributes: { source: null, at: null, checked_until: null, ...attrs } });

// The whole pipeline the card runs, rendered as the row.
function row(stateObj, { now, raining = false, tempC = null, hours = [], weatherState } = {}) {
  const view = classifyNextRain(stateObj, now, raining);
  const info = nextRainKind(view, now, { tempC, hours, weatherState, thresholds: T });
  const r = nextRainRow(view, info, now, 'en', false, STRINGS, KIND_STRINGS, cal);
  const ctx = { config: {}, entityLink: (_eid, content) => content };
  const el = document.createElement('div');
  render(climateRowNextRain(ctx, r.text, r.icon, r.title, r.changeIcon, r.changeText), el);
  const icons = [...el.querySelectorAll('ha-icon')].map((i) => i.getAttribute('icon'));
  const span = el.querySelector('span');
  return {
    ...r,
    icons,
    rendered: el.textContent.replace(/\s+/g, ' ').trim(),
    aria: span.getAttribute('aria-label'),
    tooltip: span.getAttribute('title'),
  };
}

describe('next-rain row: rain, sleet or snow', () => {
  it('raining, no snow ahead: rain icon, "Now" as today', () => {
    const r = row(undefined, { now: at('08:15'), raining: true, tempC: 8, hours: [hour('08:00', 'rainy'), hour('09:00', 'rainy')] });
    expect(r.icons).toEqual(['mdi:weather-pouring']);
    expect(r.rendered).toBe('Now');
    expect(r.tooltip).toBe(en.next_rain_source_station);
  });

  it('raining, sleet later: rain icon, "Now · <sleet> ~19:00"', () => {
    const r = row(undefined, { now: at('08:15'), raining: true, tempC: 5.0, hours: HOURS });
    expect(r.icons).toEqual(['mdi:weather-pouring', 'mdi:weather-snowy-rainy']);
    expect(r.rendered).toBe('Now · ~19:00');
    expect(r.tooltip).toBe(`${en.next_rain_source_station} · Rain · Sleet from ~19:00`);
    expect(r.aria).toBe(r.tooltip);
  });

  it('sleet falling, snow later: sleet icon, "Now · <snow> ~23:00"', () => {
    const hours = [hour('10:00', 'snowy-rainy'), hour('22:00', 'snowy')];
    const r = row(sensor({ at: new Date(at('10:00')).toISOString(), source: 'radar' }),
      { now: at('10:30'), tempC: 1.5, hours });
    expect(r.icons).toEqual(['mdi:weather-snowy-rainy', 'mdi:weather-snowy']);
    expect(r.rendered).toBe('Now · ~23:00');
    expect(r.tooltip).toBe(`${en.next_rain_source_radar} · Sleet · Snow from ~23:00`);
  });

  it('snowing: snow icon, "Now"', () => {
    const r = row(undefined, { now: at('10:30'), raining: true, tempC: -2, hours: [hour('10:00', 'snowy')] });
    expect(r.icons).toEqual(['mdi:weather-snowy']);
    expect(r.rendered).toBe('Now');
    expect(r.tooltip).toBe(`${en.next_rain_source_station} · Snow`);
  });

  it('dry, snow comes next from the forecast: snow icon, "~23:00"', () => {
    const r = row(sensor({ at: new Date(at('22:00')).toISOString(), source: 'forecast' }),
      { now: at('10:30'), tempC: 4, hours: [hour('22:00', 'snowy')] });
    expect(r.icons).toEqual(['mdi:weather-snowy']);
    expect(r.rendered).toBe('~23:00');
    expect(r.tooltip).toBe(`${en.next_rain_source_forecast} · Snow`);
  });

  it('dry, sleet comes next on the radar: sleet icon, the countdown', () => {
    const r = row(sensor({ at: new Date(at('10:42')).toISOString(), source: 'radar' }),
      { now: at('10:30'), tempC: 4, hours: [hour('10:00', 'snowy-rainy')] });
    expect(r.icons).toEqual(['mdi:weather-snowy-rainy']);
    expect(r.rendered).toBe('in 12 min.');
  });

  it('dry, rain comes next: as today', () => {
    const forecast = row(sensor({ at: new Date(at('22:00')).toISOString(), source: 'forecast' }),
      { now: at('10:30'), tempC: 4, hours: [hour('22:00', 'rainy')] });
    expect(forecast.icons).toEqual(['mdi:weather-cloudy-clock']);
    expect(forecast.rendered).toBe('~23:00');
    expect(forecast.tooltip).toBe(en.next_rain_source_forecast);
    const radar = row(sensor({ at: new Date(at('10:42')).toISOString(), source: 'radar' }), { now: at('10:30') });
    expect(radar.icons).toEqual(['mdi:radar']);
  });

  it('nothing in sight: as today', () => {
    const r = row(sensor({ checked_until: new Date(at('22:00')).toISOString() }, 'No rain'),
      { now: at('10:30'), tempC: -3, hours: HOURS });
    expect(r.icons).toEqual(['mdi:umbrella-closed-outline']);
    expect(r.rendered).toBe('No rain');
  });
});

// The card's own wiring of the row's inputs (#612): the measured
// temperature (also while stale), the weather entity's state, and the
// refresh when the chart's own hourly forecast lands.
describe('card: inputs of the next-rain kind', () => {
  afterEach(() => vi.useRealTimers());

  const RAINING = { state: '1.2', attributes: { unit_of_measurement: 'mm/h' } };
  const NO_RAIN = sensor({ checked_until: '2027-01-01T12:00:00Z' }, 'No rain');
  const mount = (config, states) => {
    vi.useFakeTimers();
    vi.setSystemTime(at('08:15'));
    const subs = [];
    const card = document.createElement('weather-station-card');
    card.setConfig({ show_attributes: true, show_next_rain: true, ...config });
    const hassWith = (s) => ({
      states: s,
      config: { time_zone: 'Europe/Zurich' },
      language: 'en',
      connection: {
        subscribeMessage: (cb, msg) => { subs.push({ cb, msg }); return Promise.resolve(() => {}); },
      },
      callWS: () => Promise.resolve({}),
    });
    card.hass = hassWith(states);
    return { card, subs, update: (s) => { card.hass = hassWith(s); } };
  };

  it('keeps the measured temperature while its sensor is stale', () => {
    const sensors = { temperature: 'sensor.t', precipitation_rate: 'sensor.rate', next_rain: 'sensor.next_rain' };
    const states = {
      'sensor.t': { state: '-3', attributes: { unit_of_measurement: '°C' } },
      'sensor.rate': RAINING,
      'sensor.next_rain': NO_RAIN,
    };
    const { card, update } = mount({ show_forecast: false, sensors }, states);
    expect(card.next_rain_icon).toBe('mdi:weather-snowy');
    update({ ...states, 'sensor.t': { state: 'unavailable', attributes: { unit_of_measurement: '°C' } } });
    expect(card._readings.temperature.source.kind).toBe('stale');
    expect(card.next_rain_icon).toBe('mdi:weather-snowy');
    card.disconnectedCallback();
  });

  it("reads the weather entity's state when no forecast hour holds now", () => {
    const { card } = mount({
      weather_entity: 'weather.home',
      show_forecast: true,
      forecast: { type: 'daily' },
      sensors: { precipitation_rate: 'sensor.rate', next_rain: 'sensor.next_rain' },
    }, {
      'sensor.rate': RAINING,
      'sensor.next_rain': NO_RAIN,
      'weather.home': { state: 'snowy', attributes: { supported_features: 3 } },
    });
    expect(card.next_rain_icon).toBe('mdi:weather-snowy');
    card.disconnectedCallback();
  });

  it("refreshes the row when the hourly view's own forecast lands", () => {
    const { card, subs } = mount({
      weather_entity: 'weather.home',
      show_forecast: true,
      forecast: { type: 'hourly' },
      sensors: { precipitation_rate: 'sensor.rate', next_rain: 'sensor.next_rain' },
    }, {
      'sensor.rate': RAINING,
      'sensor.next_rain': NO_RAIN,
      'weather.home': { state: 'rainy', attributes: { supported_features: 3 } },
    });
    expect(card.next_rain_icon).toBe('mdi:weather-pouring');
    const hourly = subs.filter((s) => s.msg.forecast_type === 'hourly');
    // The chart's subscription is the only one in the hourly view.
    expect(hourly).toHaveLength(1);
    hourly[0].cb({ forecast: [hour('07:00', 'snowy'), hour('08:00', 'snowy'), hour('09:00', 'snowy')] });
    expect(card.next_rain_icon).toBe('mdi:weather-snowy');
    card.disconnectedCallback();
  });
});

describe('card: hourly forecast in the daily view', () => {
  afterEach(() => vi.useRealTimers());

  it('reads the second subscription and shows the turn to sleet', () => {
    vi.useFakeTimers();
    vi.setSystemTime(at('08:15'));
    const subs = [];
    const card = document.createElement('weather-station-card');
    card.setConfig({
      weather_entity: 'weather.home',
      show_forecast: true,
      forecast: { type: 'daily' },
      sensors: { temperature: 'sensor.t', precipitation_rate: 'sensor.rate', next_rain: 'sensor.next_rain' },
      show_attributes: true,
      show_next_rain: true,
    });
    card.hass = {
      states: {
        'sensor.t': { state: '5.0', attributes: { unit_of_measurement: '°C' } },
        'sensor.rate': { state: '1.2', attributes: { unit_of_measurement: 'mm/h' } },
        'sensor.next_rain': sensor({ checked_until: '2027-01-01T12:00:00Z' }, 'No rain'),
        'weather.home': { state: 'rainy', attributes: { supported_features: 3 } },
      },
      config: { time_zone: 'Europe/Zurich' },
      language: 'en',
      connection: {
        subscribeMessage: (cb, msg) => { subs.push({ cb, msg }); return Promise.resolve(() => {}); },
      },
      callWS: () => Promise.resolve({}),
    };
    const hourly = subs.filter((s) => s.msg.forecast_type === 'hourly');
    expect(hourly).toHaveLength(1);
    expect(subs.filter((s) => s.msg.forecast_type === 'daily')).toHaveLength(1);
    expect(card.next_rain_text).toBe('Now');
    expect(card.next_rain_change_text).toBe('');

    hourly[0].cb({ forecast: HOURS });
    expect(card.next_rain_icon).toBe('mdi:weather-pouring');
    expect(card.next_rain_change_icon).toBe('mdi:weather-snowy-rainy');
    expect(card.next_rain_change_text).toBe('~19:00');
    // The chart's daily data is untouched.
    expect(card._sources.forecastData).toEqual([]);
    card.disconnectedCallback();
  });
});
