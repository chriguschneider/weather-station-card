// Rain, sleet or snow for the next-rain row (#603).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import {
  kindFromCondition,
  kindNow,
  kindFromTemperature,
  nextEventKind,
  turnsSnowierAt,
  precipKindIcon,
  hourContaining,
  expectsPrecip,
} from '../src/precip-kind.js';
import { conditionThresholds } from '../src/condition-classifier.js';

// Cut from a real MeteoSwiss Weather `get_forecasts` response of
// 2026-12-31 (issue #603); unused fields removed.
const HOURS = JSON.parse(fs.readFileSync('tests/fixtures/meteoswiss-hourly-2026-12-31.json', 'utf8'));
const T = conditionThresholds();
const at = (hhmm) => Date.parse(`2026-12-31T${hhmm}:00Z`);
const hour = (hhmm, condition, precipitation = 1, precipitation_probability = 100) =>
  ({ datetime: `2026-12-31T${hhmm}:00+00:00`, condition, precipitation, precipitation_probability });

describe('kindFromCondition', () => {
  it('maps the precipitating conditions and nothing else', () => {
    expect(kindFromCondition('snowy')).toBe('snow');
    expect(kindFromCondition('snowy-rainy')).toBe('sleet');
    expect(kindFromCondition('rainy')).toBe('rain');
    expect(kindFromCondition('pouring')).toBe('rain');
    expect(kindFromCondition('lightning-rainy')).toBe('rain');
    expect(kindFromCondition('lightning')).toBeNull();
    expect(kindFromCondition('cloudy')).toBeNull();
    expect(kindFromCondition(undefined)).toBeNull();
  });
});

describe('the real MeteoSwiss forecast', () => {
  it('08:15Z at 5.0 °C: rain, turning to sleet at 18:00Z (the dry 17:00Z hour does not count)', () => {
    const now = at('08:15');
    const kind = kindNow({ tempC: 5.0, hours: HOURS, now, thresholds: T });
    expect(kind).toBe('rain');
    expect(turnsSnowierAt(HOURS, now, kind)).toEqual({ kind: 'sleet', at: new Date('2026-12-31T18:00:00Z') });
  });

  it('19:30Z at 2.8 °C: sleet from the hour that holds now, no later change', () => {
    const now = at('19:30');
    const kind = kindNow({ tempC: 2.8, hours: HOURS, now, thresholds: T });
    expect(kind).toBe('sleet');
    expect(turnsSnowierAt(HOURS, now, kind)).toBeNull();
  });
});

describe('kindFromTemperature', () => {
  it('rain above snow_rain_max_c, snow at or below snow_max_c, sleet between', () => {
    expect(kindFromTemperature(3.1, T)).toBe('rain');
    expect(kindFromTemperature(3, T)).toBe('sleet');
    expect(kindFromTemperature(0.1, T)).toBe('sleet');
    expect(kindFromTemperature(0, T)).toBe('snow');
  });
});

describe('kindNow', () => {
  const now = at('10:30');

  it('the forecast symbol beats the temperature', () => {
    expect(kindNow({ tempC: 4, hours: [hour('10:00', 'snowy')], now, thresholds: T })).toBe('snow');
    expect(kindNow({ tempC: -1, hours: [hour('10:00', 'rainy')], now, thresholds: T })).toBe('rain');
  });

  it('18:15Z at 3.3 °C with a snowy-rainy hour is sleet (real fixture)', () => {
    expect(kindNow({ tempC: 3.3, hours: HOURS, now: at('18:15'), thresholds: T })).toBe('sleet');
  });

  it('dry hour and dry state: the temperature decides', () => {
    expect(kindNow({ tempC: -1, hours: [hour('10:00', 'cloudy')], weatherState: 'cloudy', now, thresholds: T })).toBe('snow');
  });

  it('dry hour, precipitating state: the state beats the temperature', () => {
    expect(kindNow({ tempC: 2, hours: [hour('10:00', 'cloudy')], weatherState: 'rainy', now, thresholds: T })).toBe('rain');
  });

  it('nothing known is rain', () => {
    expect(kindNow({ tempC: null, hours: [], now, thresholds: T })).toBe('rain');
  });

  it('follows condition_mapping overrides of the thresholds', () => {
    const t = conditionThresholds({ snow_rain_max_c: 5, snow_max_c: 1 });
    expect(kindNow({ tempC: 4, hours: [], now, thresholds: t })).toBe('sleet');
    expect(kindNow({ tempC: 1, hours: [], now, thresholds: t })).toBe('snow');
  });

  it('a dry hour falls through to the entity state, then to sleet by temperature', () => {
    expect(kindNow({ tempC: 1.5, hours: [hour('10:00', 'cloudy')], weatherState: 'snowy', now, thresholds: T })).toBe('snow');
    expect(kindNow({ tempC: 1.5, hours: [], weatherState: 'cloudy', now, thresholds: T })).toBe('sleet');
  });

  it('without a station temperature: forecast hour, entity state, else rain', () => {
    expect(kindNow({ tempC: null, hours: [hour('10:00', 'snowy')], now, thresholds: T })).toBe('snow');
    expect(kindNow({ tempC: null, hours: [], weatherState: 'snowy-rainy', now, thresholds: T })).toBe('sleet');
    expect(kindNow({ tempC: null, hours: [], weatherState: 'cloudy', now, thresholds: T })).toBe('rain');
  });

  it('without an hourly forecast falls back to the entity state', () => {
    expect(kindNow({ tempC: 2, hours: [], weatherState: 'snowy', now, thresholds: T })).toBe('snow');
  });
});

describe('turnsSnowierAt', () => {
  const now = at('10:30');

  it('ignores hours that are not snowier, dry, or below 50 %', () => {
    const hours = [
      hour('11:00', 'rainy'),
      hour('12:00', 'snowy-rainy', 0.05),
      hour('13:00', 'snowy-rainy', 1, 40),
      hour('14:00', 'snowy', 0.4, 60),
    ];
    expect(turnsSnowierAt(hours, now, 'rain')).toEqual({ kind: 'snow', at: new Date(at('14:00')) });
  });

  it('only a snowier kind counts: sleet now, snow later', () => {
    const hours = [hour('11:00', 'snowy-rainy'), hour('12:00', 'snowy')];
    expect(turnsSnowierAt(hours, now, 'sleet')).toEqual({ kind: 'snow', at: new Date(at('12:00')) });
    expect(turnsSnowierAt(hours, now, 'snow')).toBeNull();
  });

  it('skips the hour that contains now', () => {
    expect(turnsSnowierAt([hour('10:00', 'snowy')], now, 'rain')).toBeNull();
  });

  it('judges an entity without a probability on the amount alone', () => {
    const noProb = [
      { datetime: '2026-12-31T11:00:00+00:00', condition: 'snowy', precipitation: 0 },
      { datetime: '2026-12-31T12:00:00+00:00', condition: 'snowy', precipitation: 0.2 },
    ];
    expect(turnsSnowierAt(noProb, now, 'rain')).toEqual({ kind: 'snow', at: new Date(at('12:00')) });
  });

  it('does not show a change more than 24 h ahead', () => {
    const late = [{ datetime: '2027-01-01T11:00:00+00:00', condition: 'snowy', precipitation: 2, precipitation_probability: 90 }];
    expect(turnsSnowierAt(late, now, 'rain')).toBeNull();
    const edge = [{ datetime: '2027-01-01T10:00:00+00:00', condition: 'snowy', precipitation: 2, precipitation_probability: 90 }];
    expect(turnsSnowierAt(edge, at('10:00'), 'rain')).not.toBeNull();
  });

  it('sorts the hours before picking the first', () => {
    const hours = [hour('15:00', 'snowy'), hour('12:00', 'snowy-rainy')];
    expect(turnsSnowierAt(hours, now, 'rain').at).toEqual(new Date(at('12:00')));
  });
});

describe('nextEventKind / hourContaining / icons', () => {
  it('reads the kind of the hour holding the event', () => {
    expect(nextEventKind(HOURS, at('18:40'))).toBe('sleet');
    expect(nextEventKind(HOURS, at('09:10'))).toBe('rain');
    expect(nextEventKind(HOURS, at('15:00'))).toBeNull();
    expect(nextEventKind([], at('15:00'))).toBeNull();
  });

  it('skips entries without a usable datetime', () => {
    expect(hourContaining([{ condition: 'snowy' }, { datetime: 'x' }], at('10:00'))).toBeUndefined();
  });

  it('has icons for sleet and snow only', () => {
    expect(precipKindIcon('snow')).toBe('mdi:weather-snowy');
    expect(precipKindIcon('sleet')).toBe('mdi:weather-snowy-rainy');
    expect(precipKindIcon('rain')).toBeNull();
    expect(precipKindIcon(null)).toBeNull();
  });
});

describe('expectsPrecip (#605)', () => {
  it('needs 0.1 mm and 50 %; without a probability the amount alone decides', () => {
    expect(expectsPrecip({ precipitation: 0.1, precipitation_probability: 50 })).toBe(true);
    expect(expectsPrecip({ precipitation: 0.09, precipitation_probability: 100 })).toBe(false);
    expect(expectsPrecip({ precipitation: 2, precipitation_probability: 49 })).toBe(false);
    expect(expectsPrecip({ precipitation: 0.1 })).toBe(true);
    expect(expectsPrecip({ precipitation_probability: 100 })).toBe(false);
  });
});
