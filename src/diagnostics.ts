// Support export of the info popup (#586): everything a forum answer or
// a bug report needs in one block. Pure: a context in, a plain object or
// text out; the popup owns clipboard and download. Nothing leaves the
// browser unless the user pastes it somewhere.

import { WeatherEntityFeature } from './const.js';
import { resolveLocation } from './location.js';
import { unitOf } from './sensor-readings.js';
import type { SourcePlan } from './forecast-pipeline.js';
import type { IlluminanceSunshineState } from './data-source.js';
import type { SunshineCheck } from './sunshine-check.js';
import { pad2, type Calendar } from './utils/time-zone.js';
import {
  emptyColumnReasons,
  forecastSourceStatus,
  renderModeOf,
  stationSourceStatus,
  type DebugSources,
} from './render/debug-panel.js';

export interface DiagnosticsHass {
  language?: string;
  selectedLanguage?: string;
  config?: {
    version?: string;
    latitude?: number | null;
    longitude?: number | null;
    time_zone?: string;
    unit_system?: unknown;
  } | null;
  states?: Record<string, {
    state: string;
    attributes?: Record<string, unknown>;
    last_changed?: string;
  } | undefined>;
  /** HA's entity registry display list; `platform` is the integration. */
  entities?: Record<string, { platform?: string } | undefined>;
}

export interface DiagnosticsSunshine {
  state: IlluminanceSunshineState | null;
  /** Estimated hours per local day (ADR-0036). */
  days: Readonly<Record<string, number>> | null;
  /** Open-Meteo hours for the same days. */
  openMeteo: Readonly<Record<string, number>> | null;
  check: SunshineCheck | null;
}

export interface DiagnosticsCtx {
  cardVersion: string;
  hass: DiagnosticsHass | null | undefined;
  config: Record<string, unknown> | null | undefined;
  userAgent: string;
  now: number;
  sources: DebugSources;
  plan: SourcePlan | null;
  chartBuilt: boolean;
  /** First entry of each forecast the card holds; only its keys are read. */
  firstDaily: object | null | undefined;
  firstHourly: object | null | undefined;
  sunshine: DiagnosticsSunshine;
}

// Never part of the export, at any depth: HA's session objects would
// carry tokens. The builder does not read them; this is the backstop.
const BLOCKED_KEYS = new Set(['access_token', 'auth', 'user', 'connection']);

/** One decimal ≈ 11 km of latitude: enough to tell the climate, not the house. */
function roundCoord(v: unknown): unknown {
  return typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 10) / 10 : v;
}

function roundLatLon(obj: unknown): unknown {
  if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) return obj;
  const out: Record<string, unknown> = { ...obj };
  if ('latitude' in out) out.latitude = roundCoord(out.latitude);
  if ('longitude' in out) out.longitude = roundCoord(out.longitude);
  return out;
}

const byText = (a: string, b: string): number => a.localeCompare(b);

function configSection(config: Record<string, unknown> | null | undefined): Record<string, unknown> | null {
  if (!config) return null;
  return 'location' in config ? { ...config, location: roundLatLon(config.location) } : { ...config };
}

function integrationOf(hass: DiagnosticsHass | null | undefined, id: string): string | null {
  return hass?.entities?.[id]?.platform ?? null;
}

function sensorsSection(ctx: DiagnosticsCtx): Record<string, unknown> {
  const sensors = (ctx.config?.sensors ?? {}) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [key, id] of Object.entries(sensors)) {
    if (typeof id !== 'string' || !id) continue;
    const st = ctx.hass?.states?.[id];
    if (!st) {
      out[key] = { entity_id: id, integration: integrationOf(ctx.hass, id), missing: true };
      continue;
    }
    out[key] = {
      entity_id: id,
      integration: integrationOf(ctx.hass, id),
      device_class: st.attributes?.device_class ?? null,
      unit: unitOf(st) ?? null,
      state: st.state,
      last_changed: st.last_changed ?? null,
    };
  }
  return out;
}

function forecastTypesOf(features: unknown): string[] {
  if (typeof features !== 'number') return [];
  const types: string[] = [];
  if (features & WeatherEntityFeature.FORECAST_DAILY) types.push('daily');
  if (features & WeatherEntityFeature.FORECAST_HOURLY) types.push('hourly');
  if (features & WeatherEntityFeature.FORECAST_TWICE_DAILY) types.push('twice_daily');
  return types;
}

function fieldNames(entry: object | null | undefined): string[] | null {
  return entry && typeof entry === 'object' ? Object.keys(entry).sort(byText) : null;
}

function weatherSection(ctx: DiagnosticsCtx): Record<string, unknown> | null {
  const id = ctx.config?.weather_entity;
  if (typeof id !== 'string' || !id) return null;
  const st = ctx.hass?.states?.[id];
  return {
    entity_id: id,
    integration: integrationOf(ctx.hass, id),
    ...(st ? { state: st.state } : { missing: true }),
    forecast_types: forecastTypesOf(st?.attributes?.supported_features),
    daily_fields: fieldNames(ctx.firstDaily),
    hourly_fields: fieldNames(ctx.firstHourly),
  };
}

function sourcesSection(ctx: DiagnosticsCtx): Record<string, unknown> {
  const cfg = ctx.config ?? {};
  const src = ctx.sources;
  const wantStation = cfg.show_station !== false;
  const wantForecast = cfg.show_forecast === true && !!cfg.weather_entity;
  // The forecast slice holds values; the counts say enough.
  const plan = ctx.plan
    ? (({ forecastSlice, ...rest }) => ({ ...rest, forecast_slice_length: forecastSlice.length }))(ctx.plan)
    : null;
  return {
    plan,
    render_mode: renderModeOf(wantStation, wantForecast),
    station: stationSourceStatus(cfg, src),
    forecast: forecastSourceStatus(cfg, src),
    station_error: src.stationError,
    forecast_error: src.forecastError,
    all_expected_data_ready: src.allExpectedDataReady(),
    chart_built: ctx.chartBuilt,
    missing_sensors: src.missingSensors ? [...src.missingSensors] : [],
    empty_column_reasons: emptyColumnReasons({
      config: cfg,
      hasEntity: (id) => !!ctx.hass?.states?.[id],
      haVersion: ctx.hass?.config?.version,
      cardVersion: ctx.cardVersion,
      sources: src,
      chartBuilt: ctx.chartBuilt,
    }),
  };
}

function sunshineSection(s: DiagnosticsSunshine): Record<string, unknown> | null {
  if (!s.state) return null;
  const days = s.days ?? {};
  return {
    method: s.state.method,
    usable: s.state.usable,
    reason: s.state.reason ?? null,
    calibration_points: s.state.points ?? [],
    days: Object.keys(days).sort(byText).map((date) => ({
      date,
      estimate_hours: days[date],
      open_meteo_hours: s.openMeteo?.[date] ?? null,
    })),
    cross_check: s.check,
  };
}

/** Plain, JSON-safe object: undefined and non-finite numbers come out as
 *  JSON would write them, so `formatDiagnostics` round-trips. */
export function buildDiagnostics(ctx: DiagnosticsCtx): Record<string, unknown> {
  const hass = ctx.hass;
  const hc = hass?.config ?? {};
  const loc = resolveLocation(ctx.config, hass);
  const obj = {
    generated: new Date(ctx.now).toISOString(),
    card: { version: ctx.cardVersion },
    ha: {
      version: hc.version ?? null,
      language: hass?.selectedLanguage || hass?.language || null,
      unit_system: hc.unit_system ?? null,
      time_zone: hc.time_zone ?? null,
      location: roundLatLon({ latitude: hc.latitude ?? null, longitude: hc.longitude ?? null }),
    },
    browser: { user_agent: ctx.userAgent },
    location_used: loc ? roundLatLon(loc) : null,
    config: configSection(ctx.config),
    sensors: sensorsSection(ctx),
    weather: weatherSection(ctx),
    sources: sourcesSection(ctx),
    sunshine: sunshineSection(ctx.sunshine),
  };
  const json = JSON.stringify(obj, (k, v: unknown) => (BLOCKED_KEYS.has(k) ? undefined : v));
  return JSON.parse(json) as Record<string, unknown>;
}

/** Markdown: one collapsed block on GitHub and the HA forum. */
export function formatDiagnostics(obj: Record<string, unknown>): string {
  return [
    '<details><summary>Weather Station Card diagnostics</summary>',
    '',
    '```json',
    JSON.stringify(obj, null, 2),
    '```',
    '',
    '</details>',
    '',
  ].join('\n');
}

/** `weather-station-card-diagnostics-YYYYMMDD-HHmm.json`, in the card's zone. */
export function diagnosticsFilename(now: number, calendar: Calendar): string {
  const p = calendar.zonedParts(now);
  return `weather-station-card-diagnostics-${p.year}${pad2(p.month)}${pad2(p.day)}-${pad2(p.hour)}${pad2(p.minute)}.json`;
}
