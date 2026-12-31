// Snow-line rows (#330, #333, #605): the estimated snow line now (the
// zero-degree level minus 300 m) and what it does next. Sensor-only. The
// texts stay in the sensor's own unit (length has no display unit); the
// classification runs on metres (ADR-0035).

import { html, nothing } from 'lit';
import { getDateTimeFormat } from '../utils/intl-cache.js';
import { deltaToCanonical, fromCanonical, toCanonical } from '../utils/units.js';
import { expectsPrecip, hourContaining, type HourlyEntryLike } from '../precip-kind.js';
import {
  classifySiteState,
  classifyZeroDegreeTrend,
  reachesSite,
  resolveElevation,
  siteStateIcon,
  snowLine,
  snowLineRisesAboveSiteAt,
  snowReachesSiteAt,
  zeroDegreeTrendIcon,
  type ZeroDegreePoint,
  type ZeroDegreeTrend,
} from '../zero-degree-trend.js';
import { attrEntity, formatEntityNumber, isPresent, type LivePanelCtx } from './context.js';

const CURRENT = 'zero_degree_level';
const TREND = 'zero_degree_level_48h';
const STEADY_BAND_M = 100;

/** Site elevation in metres (card option > sensor attribute > HA config). */
export function zeroDegreeElevation(ctx: LivePanelCtx): number | undefined {
  const attrsOf = (key: string) => {
    const eid = attrEntity(ctx.config, key, false);
    return eid ? ctx.hass?.states?.[eid]?.attributes : undefined;
  };
  return resolveElevation(ctx.config, [attrsOf(TREND), attrsOf(CURRENT)], ctx.hass);
}

/** A curve level as the 48 h sensor would show it; axis ticks drop the unit. */
export function zeroDegreeFormat(ctx: LivePanelCtx, level: number, withUnit = true): string {
  return formatEntityNumber(ctx, attrEntity(ctx.config, TREND, false), level, {
    unit: ctx.values.zero_degree_48h_unit,
    withUnit,
  });
}

/** Metres in the user's HA number format. The snow-line estimate and the
 *  elevation are always metres, whatever unit the sensor reports. */
export function formatMetres(ctx: LivePanelCtx, metres: number): string {
  const eid = attrEntity(ctx.config, CURRENT, false) || attrEntity(ctx.config, TREND, false);
  return formatEntityNumber(ctx, eid, metres, { unitOverride: 'm' });
}

/** "Köniz 581 m": the card title names the place when there is one. */
export function zeroDegreePlace(ctx: LivePanelCtx, elevation: number): string {
  const metres = formatMetres(ctx, elevation);
  const name = typeof ctx.config.title === 'string' ? ctx.config.title.trim() : '';
  return name ? `${name} ${metres}` : metres;
}

/** Weekday + clock of a curve point, and whether it falls on the card's
 *  current day. The weekday sits in its own span so the narrow-card
 *  breakpoint can drop it for today and keep the time (#612). */
export function zeroDegreeWhen(ctx: LivePanelCtx, t: number): { day: string; time: string; today: boolean } {
  const d = new Date(t);
  const timeZone = ctx.calendar.timeZone;
  return {
    day: getDateTimeFormat(ctx.language, { weekday: 'short', timeZone }).format(d),
    time: getDateTimeFormat(ctx.language, {
      hour: 'numeric', minute: 'numeric', hour12: ctx.config.use_12hour_format, timeZone,
    }).format(d),
    today: ctx.calendar.isSameDay(t, Date.now()),
  };
}

/** Metres in the sensor's unit, rounded to 10 of that unit (#605). The
 *  rows only call it for a unit the curve or reading already converted. */
function roundedInUnit(metres: number, unit: string | undefined): number {
  const v = fromCanonical('length', metres, unit) ?? metres;
  // `|| 0` turns a rounded -0 into 0, so the row never prints "-0 m".
  return Math.round(v / 10) * 10 || 0;
}

// Snow-line row (`sensors.zero_degree_level`, #333, #605): the estimated
// snow line in the sensor's unit. The icon tells where it lies relative
// to the site; without a known elevation it stays the plain snowflake.
// An unknown unit keeps the zero-degree level as the sensor reports it.
export function climateRowZeroDegree(ctx: LivePanelCtx, show: boolean, value: unknown, unit: string | undefined) {
  if (!show || !isPresent(value)) return null;
  const eid = attrEntity(ctx.config, CURRENT, false);
  const levelText = formatEntityNumber(ctx, eid, value, { unit });
  const metres = ctx.readings.zero_degree_level?.canonical ?? null;
  if (metres === null) {
    return html`${ctx.zeroDegreeLink(eid,
      html`<ha-icon icon="${siteStateIcon('unknown')}"></ha-icon> ${levelText}`)}`;
  }
  const lineText = formatEntityNumber(ctx, eid, roundedInUnit(snowLine(metres), unit), { unit });
  const elevation = zeroDegreeElevation(ctx);
  const state = classifySiteState(metres, elevation);
  const parts = [
    ctx.str('zero_degree_snow_line').replace('{level}', lineText),
    `${ctx.str('zero_degree_popup_title')} ${levelText}`,
  ];
  if (state !== 'unknown' && elevation !== undefined) {
    parts.push(zeroDegreePlace(ctx, elevation), ctx.str(`zero_degree_site_${state}`));
  }
  const title = parts.join(' · ');
  const row = html`${ctx.zeroDegreeLink(eid,
    html`<ha-icon icon="${siteStateIcon(state)}"></ha-icon> ${lineText}`)}`;
  return html`<span title=${title} aria-label=${title}>${row}</span>`;
}

// The classification in metres with every point swapped back for the
// sensor's own: a round trip through metres would print 8200.000000000001 ft
// (HA's formatter keeps a state's decimals).
function inSensorUnit(view: ZeroDegreeTrend, byTime: ReadonlyMap<number, ZeroDegreePoint>): ZeroDegreeTrend {
  const own = (p: ZeroDegreePoint): ZeroDegreePoint => byTime.get(p.t) ?? p;
  return {
    trend: view.trend,
    target: own(view.target),
    next: view.next && own(view.next),
    min: own(view.min),
    max: own(view.max),
  };
}

interface ClassifiedCurve {
  /** The classification in metres. */
  metresView: ZeroDegreeTrend;
  /** The same with the sensor's own points. */
  view: ZeroDegreeTrend;
  /** The current level as the sensor reported it. */
  nowLevel: number | undefined;
  /** The whole curve, the current level and now, in metres / epoch ms. */
  metres: ZeroDegreePoint[];
  nowMetres: number;
  now: number;
}

// The curve classified in metres (48 h window); null without a curve, with an
// unknown unit or without a current level. Now: the current sensor in
// metres, else the first curve point ahead.
function classifyCurve(ctx: LivePanelCtx, unit: string | undefined, nowValue: unknown): ClassifiedCurve | null {
  const curve = ctx.values.zero_degree_curve;
  if (!curve) return null;
  const metres = curve.map((p) => ({ t: p.t, level: toCanonical('length', p.level, unit) }));
  if (!metres.every((p): p is ZeroDegreePoint => p.level !== null)) return null;
  const now = Date.now();
  const current = ctx.readings.zero_degree_level?.canonical ?? null;
  const ahead = curve.findIndex((p) => p.t >= now);
  let nowMetres: number;
  let nowLevel: number | undefined;
  if (current !== null) {
    nowMetres = current;
    const raw = Number(nowValue);
    nowLevel = Number.isFinite(raw) ? raw : undefined;
  } else if (ahead >= 0) {
    nowMetres = metres[ahead].level;
    nowLevel = curve[ahead].level;
  } else {
    return null;
  }
  const metresView = classifyZeroDegreeTrend(metres, nowMetres, now);
  if (!metresView) return null;
  return {
    metresView, view: inSensorUnit(metresView, new Map(curve.map((p) => [p.t, p]))), nowLevel, metres, nowMetres, now,
  };
}

function trendTitle(ctx: LivePanelCtx, view: ZeroDegreeTrend, nowLevel: number | undefined, whenText: string): string {
  const fmt = (level: number, withUnit = true) => zeroDegreeFormat(ctx, level, withUnit);
  if (view.trend === 'stable') {
    return ctx.str('zero_degree_stays_between')
      .replace('{min}', fmt(view.min.level, false))
      .replace('{max}', fmt(view.max.level));
  }
  const { target, next } = view;
  const sentence = ctx.str('zero_degree_trend_to')
    .replace('{trend}', ctx.str(`zero_degree_trend_${view.trend}`))
    .replace('{level}', fmt(target.level))
    .replace('{time}', whenText);
  let title = sentence.charAt(0).toUpperCase() + sentence.slice(1);
  if (nowLevel !== undefined) title += ` · ${ctx.str('next_rain_now').toLowerCase()} ${fmt(nowLevel)}`;
  if (next) {
    const nextWhen = zeroDegreeWhen(ctx, next.t);
    title += ` · ${ctx.str(next.level > target.level ? 'zero_degree_then_up' : 'zero_degree_then_down')
      .replace('{level}', fmt(next.level))
      .replace('{time}', `${nextWhen.day} ${nextWhen.time}`)}`;
  }
  return title;
}

// Precipitation expected in the forecast hour holding `t`. Without an
// hourly forecast the snow line alone decides; an hour the forecast does
// not cover counts as dry.
function wetAt(hours: ReadonlyArray<HourlyEntryLike> | undefined): (t: number) => boolean {
  if (!hours?.length) return () => true;
  return (t) => {
    const h = hourContaining(hours, t);
    return h !== undefined && expectsPrecip(h);
  };
}

interface SiteEvent {
  /** Snow comes down to the site, or the snow line rises above it. */
  kind: 'down' | 'up';
  t: number;
}

// Steps 1 and 2 of the next-row rule (#605) over the whole curve; null
// sends the row to step 3, the 48 h classification.
function siteEvent(ctx: LivePanelCtx, c: ClassifiedCurve, elevation: number): SiteEvent | null {
  if (!reachesSite(c.nowMetres, elevation)) {
    const p = snowReachesSiteAt(c.metres, c.now, elevation, wetAt(ctx.values.zero_degree_hours));
    return p && { kind: 'down', t: p.t };
  }
  const p = snowLineRisesAboveSiteAt(c.metres, c.now, elevation);
  return p && { kind: 'up', t: p.t };
}

// The chart bars' colour, a CSS colour or var(...) from the card config.
const precipColour = (ctx: LivePanelCtx): string =>
  `color: ${ctx.config.forecast?.precipitation_color || 'rgba(132, 209, 253, 1.0)'}`;

// Next row (`sensors.zero_degree_level_48h`, #333, #605), with the
// sensor's `forecast` curve and in this order: snow coming down to the
// site in an hour with precipitation (❄ < site), the snow line rising
// above the site for good (> site), else the 48 h trend with the target
// as snow line. Without a curve: the fallback.
export function climateRowZeroDegree48h(
  ctx: LivePanelCtx,
  value: unknown,
  unit: string | undefined,
  change: number | undefined,
  at?: string,
  nowValue?: unknown,
) {
  if (!isPresent(value)) return null;
  const classified = classifyCurve(ctx, unit, nowValue);
  if (!classified) return zeroDegree48hFallback(ctx, value, unit, change, at, nowValue);
  const { view, metresView, nowLevel } = classified;

  const eid = attrEntity(ctx.config, TREND, false);
  const fmt = (metres: number) => zeroDegreeFormat(ctx, roundedInUnit(metres, unit));
  const targetWhen = zeroDegreeWhen(ctx, view.target.t);
  const trend = trendTitle(ctx, view, nowLevel, `${targetWhen.day} ${targetWhen.time}`);
  const elevation = zeroDegreeElevation(ctx);
  const event = elevation === undefined ? null : siteEvent(ctx, classified, elevation);

  let icon: string | null = zeroDegreeTrendIcon(view.trend);
  let lead = '';
  let style: string | typeof nothing = nothing;
  let level = fmt(snowLine(metresView.target.level));
  let when = targetWhen;
  let sentence = ctx.str('zero_degree_snow_line').replace('{level}', level);
  if (event && elevation !== undefined) {
    when = zeroDegreeWhen(ctx, event.t);
    level = fmt(elevation);
    const key = event.kind === 'down' ? 'zero_degree_snow_to_site' : 'zero_degree_snow_line_above_site';
    sentence = ctx.str(key)
      .replace('{place}', zeroDegreePlace(ctx, elevation))
      .replace('{time}', `${when.day} ${when.time}`);
    if (event.kind === 'down') {
      // The snowflake takes the arrow's place.
      icon = null;
      lead = '❄ < ';
      style = precipColour(ctx);
    } else {
      icon = zeroDegreeTrendIcon('rising');
      lead = '> ';
    }
  }
  const title = `${sentence} · ${trend}`;
  const iconTpl = icon ? html`<ha-icon icon="${icon}"></ha-icon> ` : '';
  const row = html`${ctx.zeroDegreeLink(eid,
    html`${iconTpl}<span class="wsc-zd-target" style=${style}>${lead}${level} <span class="wsc-zd-day${when.today ? ' wsc-zd-today' : ''}">${when.day}</span> ${when.time}</span>`)}`;
  return html`<span title=${title} aria-label=${title}>${row}</span>`;
}

// The `at` tooltip of the fallback row: the lowest zero-degree level
// with weekday / time, and the current level. Empty without a valid `at`.
function lowestParts(ctx: LivePanelCtx, text: string, unit: string | undefined, at?: string, nowValue?: unknown): string[] {
  const atDate = at ? new Date(at) : null;
  if (!atDate || Number.isNaN(atDate.getTime())) return [];
  const when = getDateTimeFormat(ctx.language, {
    weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: ctx.config.use_12hour_format,
    timeZone: ctx.calendar.timeZone,
  }).format(atDate);
  const parts = [`${ctx.str('zero_degree_lowest')} ${text} ${when}`];
  if (isPresent(nowValue)) {
    const nowText = formatEntityNumber(ctx, attrEntity(ctx.config, CURRENT, false), nowValue, { unit });
    parts.push(`${ctx.str('next_rain_now').toLowerCase()} ${nowText}`);
  }
  return parts;
}

// Next row without a usable curve: the value as snow line + arrow from
// the `change` attribute (within ±100 m counts as steady, #333). An
// unknown unit shows the value as reported, without an arrow. An `at`
// attribute (ISO datetime of the minimum) adds the lowest-value tooltip
// with the zero-degree levels.
export function zeroDegree48hFallback(
  ctx: LivePanelCtx,
  value: unknown,
  unit: string | undefined,
  change: number | undefined,
  at?: string,
  nowValue?: unknown,
) {
  const eid = attrEntity(ctx.config, TREND, false);
  const text = formatEntityNumber(ctx, eid, value, { unit });
  const metres = toCanonical('length', parseFloat(String(value)), unit);
  const shown = metres === null ? text : formatEntityNumber(ctx, eid, roundedInUnit(snowLine(metres), unit), { unit });
  let trendIcon = '';
  const changeMetres = deltaToCanonical('length', change, unit);
  if (changeMetres !== null) {
    if (Math.abs(changeMetres) < STEADY_BAND_M) trendIcon = 'mdi:trending-neutral';
    else trendIcon = changeMetres > 0 ? 'mdi:trending-up' : 'mdi:trending-down';
  }
  const parts: string[] = [];
  if (metres !== null) parts.push(ctx.str('zero_degree_snow_line').replace('{level}', shown));
  parts.push(...lowestParts(ctx, text, unit, at, nowValue));
  const title = parts.join(' · ');
  const row = html`${ctx.zeroDegreeLink(eid,
    html`<ha-icon icon="mdi:snowflake-thermometer"></ha-icon> <small>48 h</small> ${shown}${trendIcon ? html` <ha-icon icon="${trendIcon}"></ha-icon>` : ''}`)}`;
  return title ? html`<span title=${title} aria-label=${title}>${row}</span>` : row;
}
