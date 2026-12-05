// @vitest-environment jsdom
//
// Schema-driven editor smoketests for the redesigned (v2.4, ADR-0023)
// basics / sensors / chart / live-panel sections.
//
// Pattern: render the section into a jsdom <div>, then read each
// <ha-form>'s `.schema` property (lit's property binding) to assert
// that the schema-driven field set matches what the section should
// expose for the given config / sensor presence. Custom elements
// render as unknown HTMLElements; we only read their properties.
// Grid containers ({type: 'grid', schema: [...]}) are flattened.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, html } from 'lit';
import { renderBasicsSection } from '../src/editor/render-basics.js';
import { renderSensorsSection } from '../src/editor/render-sensors.js';
import { autoPickSensor } from '../src/sensor-match.js';
import { renderChartSection } from '../src/editor/render-chart.js';
import { renderLivePanelSection } from '../src/editor/render-live-panel.js';
import { DEFAULTS, DEFAULTS_FORECAST } from '../src/defaults.js';

function makeEditor(overrides = {}) {
  return {
    hass: null,
    _config: null,
    _mode: 'combination',
    _pastSource: 'station',
    _clockMode: 'off',
    _timeFormat: '24h',
    _setMode: vi.fn(),
    _setPastSource: vi.fn(),
    _setClockMode: vi.fn(),
    _applyTogglePaths: vi.fn(),
    _isPanelExpanded: vi.fn(() => true),
    _setPanelExpanded: vi.fn(),
    _valueChanged: vi.fn(),
    _sensorsChanged: vi.fn(),
    _unitsChanged: vi.fn(),
    _chartTopChanged: vi.fn(),
    _chartForecastChanged: vi.fn(),
    _livePanelChanged: vi.fn(),
    _actionChanged: vi.fn(),
    _resetSection: vi.fn(),
    _renderSunshineAvailabilityHint: vi.fn(
      () => html`<span class="sunshine-availability-mock">availability info</span>`,
    ),
    configChanged: vi.fn(),
    requestUpdate: vi.fn(),
    ...overrides,
  };
}

function makeCtx({ cfg = {}, fcfg = {}, ...overrides } = {}) {
  const mergedFcfg = { ...DEFAULTS_FORECAST, ...fcfg };
  const mergedCfg = { ...DEFAULTS, ...cfg, forecast: mergedFcfg };
  return {
    t: (k) => k,
    cfg: mergedCfg,
    fcfg: mergedFcfg,
    sensorsConfig: {},
    unitsConfig: {},
    mode: 'combination',
    showsStation: true,
    showsForecast: true,
    hasSensor: () => false,
    hasLiveValue: () => false,
    pastDataAvailable: true,
    ...overrides,
  };
}

function renderInto(renderFn, editor, ctx) {
  const container = document.createElement('div');
  render(renderFn(editor, ctx), container);
  return container;
}

// Flatten one form's schema, recursing into grid containers.
function flattenSchema(fields, out = []) {
  for (const field of fields || []) {
    if (field.type === 'grid' && Array.isArray(field.schema)) {
      flattenSchema(field.schema, out);
    } else {
      out.push(field);
    }
  }
  return out;
}

function collectFormSchemas(container) {
  return Array.from(container.querySelectorAll('ha-form'))
    .map((form) => flattenSchema(form.schema || []));
}

function allFieldNames(container) {
  return collectFormSchemas(container).flatMap((schema) => schema.map((f) => f.name));
}

// Find the (form, field) pair for a given flattened field name.
function findField(container, name) {
  for (const form of container.querySelectorAll('ha-form')) {
    for (const field of flattenSchema(form.schema || [])) {
      if (field.name === name) return { form, field };
    }
  }
  return null;
}

function selectOptionValues(field) {
  return (field.selector?.select?.options || []).map((o) => (typeof o === 'string' ? o : o.value));
}

// Toggle-pill rows are hand-built DOM, not ha-form schema — query them
// by the data-group handle renderTogglePills stamps on the row.
function pillRow(container, group) {
  return container.querySelector(`.pills[data-group="${group}"]`);
}

// Every option the row offers, in render order. null when absent.
function pillValues(container, group) {
  const row = pillRow(container, group);
  return row ? Array.from(row.querySelectorAll('.pill')).map((b) => b.dataset.value) : null;
}

// Only the options currently switched on.
function pillsOn(container, group) {
  const row = pillRow(container, group);
  return row ? Array.from(row.querySelectorAll('.pill.on')).map((b) => b.dataset.value) : null;
}

// ── renderBasicsSection ───────────────────────────────────────────────

describe('renderBasicsSection (schema-driven)', () => {
  let editor;
  beforeEach(() => {
    editor = makeEditor();
  });

  it('exposes mode, chart type, and title fields', () => {
    const names = allFieldNames(renderInto(renderBasicsSection, editor, makeCtx()));
    expect(names).toContain('mode');
    expect(names).toContain('type');
    expect(names).toContain('title');
  });

  it('shows the weather entity while a forecast is shown', () => {
    const names = allFieldNames(renderInto(renderBasicsSection, editor, makeCtx()));
    expect(names).toContain('weather_entity');
  });

  it('hides the weather entity in station-only mode', () => {
    const container = renderInto(
      renderBasicsSection,
      editor,
      makeCtx({ mode: 'station', showsForecast: false }),
    );
    expect(allFieldNames(container)).not.toContain('weather_entity');
  });
});

// ── renderSensorsSection ──────────────────────────────────────────────

describe('renderSensorsSection (schema-driven)', () => {
  it('exposes the past-source dropdown plus the 14 pickers for station source', () => {
    const container = renderInto(renderSensorsSection, makeEditor(), makeCtx());
    const names = allFieldNames(container);
    expect(names).toContain('past_source');
    for (const key of [
      'temperature', 'humidity', 'illuminance', 'precipitation',
      'precipitation_rate', 'pressure',
      'wind_speed', 'gust_speed', 'wind_direction', 'uv_index', 'dew_point',
      'sunshine_duration', 'zero_degree_level', 'next_rain',
    ]) {
      expect(names).toContain(key);
    }
  });

  it('pairs the rate picker with the precipitation counter (#253)', () => {
    const container = renderInto(renderSensorsSection, makeEditor(), makeCtx());
    const names = allFieldNames(container);
    expect(names.indexOf('precipitation_rate')).toBe(names.indexOf('precipitation') + 1);
  });

  // Z-Wave POPP rain sensors (and hand-rolled ESPHome templates) ship
  // mm/h with no device_class at all. Filtering on the class alone hid
  // the only working rate entity behind an unavailable one that had it.
  it('offers rate entities by unit as well as by device_class (#253)', () => {
    const hass = {
      states: {
        'sensor.popp_rain_rate': { state: '0.0', attributes: { unit_of_measurement: 'mm/h' } },
        'sensor.classy_rate': {
          state: '0.0',
          attributes: { device_class: 'precipitation_intensity', unit_of_measurement: 'mm/h' },
        },
        'sensor.imperial_rate': { state: '0.0', attributes: { unit_of_measurement: 'in/h' } },
        'sensor.counter': { state: '5.2', attributes: { unit_of_measurement: 'mm' } },
      },
    };
    const container = renderInto(renderSensorsSection, makeEditor({ hass }), makeCtx());
    const { field } = findField(container, 'precipitation_rate');
    const offered = field.selector.entity.include_entities;
    expect(offered).toContain('sensor.popp_rain_rate');
    expect(offered).toContain('sensor.classy_rate');
    expect(offered).toContain('sensor.imperial_rate');
    expect(offered).not.toContain('sensor.counter');
  });

  // Row-wise 2-column grid. Twelve slots, themes of 2+2+2+3+3, so one
  // row must straddle two themes — pin the order that keeps it at
  // exactly one and leaves every even group intact.
  it('keeps the thematic 2-column row order', () => {
    const container = renderInto(renderSensorsSection, makeEditor(), makeCtx());
    const names = allFieldNames(container).filter((n) => n !== 'past_source');
    expect(names).toEqual([
      'temperature', 'pressure',
      'humidity', 'dew_point',
      'precipitation', 'precipitation_rate',
      'wind_speed', 'gust_speed',
      'wind_direction', 'illuminance',
      'uv_index', 'sunshine_duration',
      'zero_degree_level', 'zero_degree_level_48h',
      'apparent_temperature', 'next_rain',
    ]);
  });

  // The zero-degree level has no device_class and shares its metre
  // unit with every altitude sensor, so the picker matches on the name.
  it('offers zero-degree-level entities by name', () => {
    const hass = {
      states: {
        'sensor.meteoswiss_bern_zero_degree_level': { state: '2450', attributes: { unit_of_measurement: 'm' } },
        'sensor.snowline': { state: '1800', attributes: { unit_of_measurement: 'm', friendly_name: 'Freezing level' } },
        'sensor.elevation': { state: '540', attributes: { unit_of_measurement: 'm' } },
      },
    };
    const container = renderInto(renderSensorsSection, makeEditor({ hass }), makeCtx());
    const { field } = findField(container, 'zero_degree_level');
    const offered = field.selector.entity.include_entities;
    expect(offered).toContain('sensor.meteoswiss_bern_zero_degree_level');
    expect(offered).toContain('sensor.snowline');
    expect(offered).not.toContain('sensor.elevation');
  });
  // The radar's sensor is found by registry identity, so a renamed
  // entity id is still offered.
  it('offers next-rain entities by registry identity and by name', () => {
    const hass = {
      entities: {
        'sensor.regen_bald': { platform: 'meteoswiss_radar', translation_key: 'next_rain' },
      },
      states: {
        'sensor.regen_bald': { state: '12 min', attributes: {} },
        'sensor.other_next_rain': { state: '17:00', attributes: {} },
        'sensor.rain_today': { state: '1.2', attributes: { unit_of_measurement: 'mm' } },
      },
    };
    const container = renderInto(renderSensorsSection, makeEditor({ hass }), makeCtx());
    const { field } = findField(container, 'next_rain');
    const offered = field.selector.entity.include_entities;
    expect(offered).toContain('sensor.regen_bald');
    expect(offered).toContain('sensor.other_next_rain');
    expect(offered).not.toContain('sensor.rain_today');
  });
  it('wraps the pickers in a 2-column grid container', () => {
    const container = renderInto(renderSensorsSection, makeEditor(), makeCtx());
    const gridForms = Array.from(container.querySelectorAll('ha-form'))
      .filter((form) => (form.schema || []).some((f) => f.type === 'grid'));
    expect(gridForms.length).toBe(1);
  });

  it('hides the pickers entirely when the source is Open-Meteo', () => {
    const container = renderInto(
      renderSensorsSection,
      makeEditor({ _pastSource: 'openmeteo' }),
      makeCtx(),
    );
    const names = allFieldNames(container);
    expect(names).toContain('past_source');
    expect(names).not.toContain('temperature');
  });

  it('is hidden in forecast-only mode while past data is available', () => {
    const container = renderInto(
      renderSensorsSection,
      makeEditor(),
      makeCtx({ showsStation: false, mode: 'forecast', pastDataAvailable: true }),
    );
    expect(container.querySelectorAll('ha-form').length).toBe(0);
  });

  it('stays reachable (recovery controls) when no past data exists', () => {
    const container = renderInto(
      renderSensorsSection,
      makeEditor(),
      makeCtx({ showsStation: false, mode: 'forecast', pastDataAvailable: false }),
    );
    expect(allFieldNames(container)).toContain('past_source');
  });

  // #451: the pickers and getStubConfig share one matcher, so the entity
  // a new card picks is always in its slot's list.
  it('offers the sensor a new card auto-picks', () => {
    const states = {
      'sensor.ws_dew': { state: '8', attributes: {} },
      'sensor.ws_gust': { state: '4', attributes: {} },
      'sensor.ws_rain_daily': { state: '1', attributes: { unit_of_measurement: 'mm' } },
    };
    const hass = { states };
    const pick = (key) => autoPickSensor(key, Object.keys(states), hass);
    const container = renderInto(renderSensorsSection, makeEditor({ hass }), makeCtx());
    for (const key of ['dew_point', 'gust_speed']) {
      expect(pick(key)).not.toBe('');
      expect(findField(container, key).field.selector.entity.include_entities).toContain(pick(key));
    }
  });

  it('marks the required picker and routes a source change to the editor', () => {
    const editor = makeEditor();
    const container = renderInto(renderSensorsSection, editor, makeCtx());
    const [sourceForm, sensorForm] = Array.from(container.querySelectorAll('ha-form'));
    expect(sensorForm.computeLabel({ name: 'temperature', required: true })).toBe('temperature (required_marker)');
    expect(sensorForm.computeLabel({ name: 'humidity' })).toBe('humidity');
    expect(sourceForm.computeLabel()).toBe('past_source_label');
    sourceForm.dispatchEvent(new CustomEvent('value-changed', { detail: { value: { past_source: 'station' } } }));
    expect(editor._setPastSource).not.toHaveBeenCalled();
    sourceForm.dispatchEvent(new CustomEvent('value-changed', { detail: { value: { past_source: 'openmeteo' } } }));
    expect(editor._setPastSource).toHaveBeenCalledWith('openmeteo');
  });
});

// ── renderChartSection ────────────────────────────────────────────────

describe('renderChartSection (schema-driven)', () => {
  let editor;
  beforeEach(() => {
    editor = makeEditor();
  });

  it('titles its panel with the chart heading', () => {
    const container = renderInto(renderChartSection, editor, makeCtx());
    expect(container.querySelector('.panel-title')?.textContent?.trim()).toBe('chart_section_heading');
  });

  it('emits the three subsection headings (time-range, rows, appearance)', () => {
    const container = renderInto(renderChartSection, editor, makeCtx());
    const subs = Array.from(container.querySelectorAll('h4.subsection')).map(
      (h) => h.textContent?.trim(),
    );
    expect(subs).toEqual([
      'chart_time_range_heading',
      'chart_rows_heading',
      'chart_appearance_heading',
    ]);
  });

  it('collapses the eight chart rows into one pill row', () => {
    const container = renderInto(renderChartSection, editor, makeCtx());
    expect(pillValues(container, 'chart_rows')).toEqual([
      'condition_icons', 'show_wind_arrow', 'show_wind_speed',
      'show_date', 'show_sunshine', 'show_precip_probability', 'show_mode_toggle',
      'show_jump_to_now', 'show_timeline',
    ]);
  });

  it('pre-selects the rows that are on (opt-out rows on, sunshine and chance of rain off by default)', () => {
    const container = renderInto(renderChartSection, editor, makeCtx());
    expect(pillsOn(container, 'chart_rows')).toEqual([
      'condition_icons', 'show_wind_arrow', 'show_wind_speed',
      'show_date', 'show_mode_toggle', 'show_jump_to_now', 'show_timeline',
    ]);
  });

  it('exposes the appearance fields (style, round_temp, disable_animation)', () => {
    const names = allFieldNames(renderInto(renderChartSection, editor, makeCtx()));
    expect(names).toContain('style');
    expect(names).toContain('round_temp');
    expect(names).toContain('disable_animation');
  });

  it('exposes number_of_forecasts and the (formerly YAML-only) chart_height', () => {
    const names = allFieldNames(renderInto(renderChartSection, editor, makeCtx()));
    expect(names).toContain('number_of_forecasts');
    expect(names).toContain('chart_height');
  });

  it('no longer owns the title field (moved to basics)', () => {
    expect(allFieldNames(renderInto(renderChartSection, editor, makeCtx()))).not.toContain('title');
  });

  it('does NOT call the sunshine availability hint when show_sunshine is off', () => {
    renderInto(renderChartSection, editor, makeCtx({ fcfg: { show_sunshine: false } }));
    expect(editor._renderSunshineAvailabilityHint).not.toHaveBeenCalled();
  });

  it('calls the sunshine availability hint and embeds its output when show_sunshine is on', () => {
    const container = renderInto(
      renderChartSection,
      editor,
      makeCtx({ fcfg: { show_sunshine: true } }),
    );
    expect(editor._renderSunshineAvailabilityHint).toHaveBeenCalledOnce();
    expect(container.querySelector('.sunshine-availability-mock')).toBeTruthy();
  });

  it('hides the days field when showsStation is false (forecast-only)', () => {
    const container = renderInto(
      renderChartSection,
      editor,
      makeCtx({ showsStation: false, mode: 'forecast' }),
    );
    expect(allFieldNames(container)).not.toContain('days');
  });

  it('hides the forecast_days field when showsForecast is false (station-only)', () => {
    const container = renderInto(
      renderChartSection,
      editor,
      makeCtx({ showsForecast: false, mode: 'station' }),
    );
    expect(allFieldNames(container)).not.toContain('forecast_days');
  });

  it('shows both days and forecast_days in combination mode', () => {
    const names = allFieldNames(renderInto(renderChartSection, editor, makeCtx()));
    expect(names).toContain('days');
    expect(names).toContain('forecast_days');
  });
});

// ── renderLivePanelSection ────────────────────────────────────────────

describe('renderLivePanelSection (schema-driven)', () => {
  let editor;
  beforeEach(() => {
    editor = makeEditor();
  });

  // Radar installed for the map, nowcast left at its opt-in default:
  // point at the switch instead of offering a row that can't fill.
  it('hints at the radar nowcast option when it is loaded without a next-rain sensor', () => {
    const cfg = { show_attributes: true };
    const without = { config: { components: ['meteoswiss_radar'] }, entities: {}, states: {} };
    const hinted = renderInto(renderLivePanelSection, makeEditor({ hass: without }), makeCtx({ cfg }));
    expect(hinted.textContent).toContain('next_rain_enable_hint');

    const withSensor = {
      ...without,
      entities: { 'sensor.x': { platform: 'meteoswiss_radar', translation_key: 'next_rain' } },
    };
    const quiet = renderInto(renderLivePanelSection, makeEditor({ hass: withSensor }), makeCtx({ cfg }));
    expect(quiet.textContent).not.toContain('next_rain_enable_hint');

    const noRadar = { config: { components: [] }, states: {} };
    const unrelated = renderInto(renderLivePanelSection, makeEditor({ hass: noRadar }), makeCtx({ cfg }));
    expect(unrelated.textContent).not.toContain('next_rain_enable_hint');
  });

  it('titles its panel with the live-panel heading', () => {
    const container = renderInto(renderLivePanelSection, editor, makeCtx());
    expect(container.querySelector('.panel-title')?.textContent?.trim()).toBe('live_panel_heading');
  });

  it('exposes show_main and show_attributes master toggles in default state', () => {
    const names = allFieldNames(renderInto(renderLivePanelSection, editor, makeCtx()));
    expect(names).toContain('show_main');
    expect(names).toContain('show_attributes');
  });

  it('hides the element pills and clock while show_main is off', () => {
    const container = renderInto(
      renderLivePanelSection,
      editor,
      makeCtx({ cfg: { show_main: false } }),
    );
    expect(pillRow(container, 'main_elements')).toBeNull();
    expect(allFieldNames(container)).not.toContain('clock_mode');
  });

  it('reveals the element pills and the clock dropdown when show_main is on', () => {
    const container = renderInto(
      renderLivePanelSection,
      editor,
      makeCtx({ cfg: { show_main: true } }),
    );
    expect(pillValues(container, 'main_elements')).toEqual([
      'show_temperature', 'show_apparent_temperature', 'show_current_condition', 'show_day', 'show_date',
    ]);
    const clock = findField(container, 'clock_mode');
    expect(selectOptionValues(clock.field)).toEqual([
      'off', 'on', 'on_seconds',
    ]);
  });

  it('offers the time format selector in the attributes row, defaulting to 24-hour', () => {
    const container = renderInto(
      renderLivePanelSection,
      editor,
      makeCtx({ cfg: { show_attributes: true } }),
    );
    const sel = findField(container, 'time_format');
    expect(selectOptionValues(sel.field)).toEqual(['24h', '12h']);
    expect(sel.form.data.time_format).toBe('24h');
  });

  it('puts a subheading directly above the time format selector', () => {
    const container = renderInto(
      renderLivePanelSection,
      editor,
      makeCtx({ cfg: { show_attributes: true } }),
    );
    const heading = container.querySelector('h4.subsection');
    expect(heading.textContent.trim()).toBe('time_format_scope');
    expect(heading.nextElementSibling.tagName.toLowerCase()).toBe('ha-form');
    expect(container.querySelector('.hint').textContent.trim())
      .toBe('time_format_hint');
  });

  it('shows the time format selector without the sun item or the main panel', () => {
    const container = renderInto(
      renderLivePanelSection,
      editor,
      makeCtx({ cfg: { show_main: false, show_attributes: true, show_sun: false } }),
    );
    expect(findField(container, 'time_format')).not.toBeNull();
  });

  it('reflects _timeFormat in the selector', () => {
    const container = renderInto(
      renderLivePanelSection,
      { ...editor, _timeFormat: '12h' },
      makeCtx({ cfg: { show_attributes: true, use_12hour_format: true } }),
    );
    expect(findField(container, 'time_format').form.data.time_format).toBe('12h');
  });

  it('hides the time format selector when the attributes row is off', () => {
    const container = renderInto(
      renderLivePanelSection,
      editor,
      makeCtx({ cfg: { show_main: true, show_attributes: false, show_sun: true } }),
    );
    expect(findField(container, 'time_format')).toBeNull();
  });

  it('offers only sun + moon attribute options when no sensors / live values report', () => {
    const container = renderInto(
      renderLivePanelSection,
      editor,
      makeCtx({ cfg: { show_attributes: true } }),
    );
    expect(pillValues(container, 'attributes')).toEqual(['show_sun', 'show_moon']);
  });

  it('offers exactly the attribute options whose backing value is present', () => {
    const container = renderInto(
      renderLivePanelSection,
      editor,
      makeCtx({
        cfg: { show_attributes: true },
        hasLiveValue: (k) => k === 'humidity' || k === 'pressure',
        hasSensor: (k) => k === 'precipitation',
      }),
    );
    const values = pillValues(container, 'attributes');
    expect(values).toContain('show_humidity');
    expect(values).toContain('show_pressure');
    expect(values).toContain('show_precipitation');
    expect(values).not.toContain('show_uv_index');
    expect(values).not.toContain('show_illuminance');
  });

  it('offers precipitation when only the rate sensor is wired (#253)', () => {
    const container = renderInto(
      renderLivePanelSection,
      editor,
      makeCtx({
        cfg: { show_attributes: true },
        hasSensor: (k) => k === 'precipitation_rate',
      }),
    );
    const values = pillValues(container, 'attributes');
    expect(values).toContain('show_precipitation');
  });

  it('lists humidity right after dew_point (shared line since v2.3)', () => {
    const container = renderInto(
      renderLivePanelSection,
      editor,
      makeCtx({
        cfg: { show_attributes: true },
        hasLiveValue: (k) => k === 'humidity' || k === 'dew_point',
      }),
    );
    const values = pillValues(container, 'attributes');
    expect(values.indexOf('show_humidity')).toBe(values.indexOf('show_dew_point') + 1);
  });

  it('pre-selects humidity only when explicitly opted in', () => {
    const hasLiveValue = (k) => k === 'humidity' || k === 'dew_point';
    const off = renderInto(
      renderLivePanelSection,
      editor,
      makeCtx({ cfg: { show_attributes: true }, hasLiveValue }),
    );
    expect(pillsOn(off, 'attributes')).not.toContain('show_humidity');

    const on = renderInto(
      renderLivePanelSection,
      editor,
      makeCtx({ cfg: { show_attributes: true, show_humidity: true }, hasLiveValue }),
    );
    expect(pillsOn(on, 'attributes')).toContain('show_humidity');
  });

  it('hides the attribute pills when show_attributes is off', () => {
    const container = renderInto(
      renderLivePanelSection,
      editor,
      makeCtx({ cfg: { show_attributes: false } }),
    );
    expect(allFieldNames(container)).toContain('show_attributes');
    expect(pillRow(container, 'attributes')).toBeNull();
  });
});
