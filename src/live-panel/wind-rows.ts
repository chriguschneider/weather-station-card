// Wind rows: the live panel's direction / speed / gust lines and the
// forecast block's per-column wind row (display units: ADR-0035).

import { html } from 'lit';
import { cardinalDirectionsIcon } from '../const.js';
import { MDI_PATHS } from '../icons/mdi-paths.js';
import { sanitizeForecastEntries } from '../chart/sanitize.js';
import { CANONICAL_UNIT, fromCanonical, parseUnit, roundForDisplay } from '../utils/units.js';
import { attrEntity, shownText, shownValue, unitLabel, type LivePanelCtx } from './context.js';

const ICON_INDEX_BY_DIR: Readonly<Record<string, number | undefined>> = {
  N: 0, NNE: 1, NE: 1, ENE: 2, E: 2, ESE: 3, SE: 3, SSE: 4, S: 4,
  SSW: 5, SW: 5, WSW: 6, W: 6, WNW: 7, NW: 7, NNW: 8,
};

const UNKNOWN_DIR_ICON = 'alert-circle-outline';

/** Arrow icon for a bearing in degrees or a compass label; an unknown
 *  label falls back to `alert-circle-outline`. */
export function windDirIcon(deg: number | string): string {
  if (typeof deg === 'number') {
    return cardinalDirectionsIcon[Math.floor((deg + 22.5) / 45.0)];
  }
  const idx = ICON_INDEX_BY_DIR[deg];
  if (typeof idx !== 'number') {
    return UNKNOWN_DIR_ICON;
  }
  return cardinalDirectionsIcon[idx];
}

/** Localised compass label of a bearing; a label passes through. */
export function windDirText(directions: readonly string[], deg: number | string): string {
  if (typeof deg === 'number') return directions[Math.floor((deg + 11.25) / 22.5)];
  return deg;
}

/** A forecast entry's wind (m/s, ADR-0035) in the display unit, rounded.
 *  `blockMean` marks a 3-hour mean of the 'today' view, which is cut to
 *  one decimal in the display unit before the display rounding. */
export function convertWind(
  ctx: Pick<LivePanelCtx, 'displayUnits'>,
  ms: unknown,
  blockMean = false,
): number | null {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return null;
  const unit = ctx.displayUnits.speed;
  let shown: number;
  // No round trip for m/s itself, as in `displayNumber`.
  if (parseUnit('speed', unit) === CANONICAL_UNIT.speed) {
    shown = ms;
  } else {
    const converted = fromCanonical('speed', ms, unit);
    if (converted === null) return null;
    // Twelve digits drop the float noise of the way through m/s: 30.5 km/h
    // comes back as 30.499999999999996 and would show 30.
    shown = Number(converted.toPrecision(12));
  }
  if (blockMean) shown = Math.round(shown * 10) / 10;
  return roundForDisplay('speed', shown, unit);
}

export function windSpeedText(ctx: LivePanelCtx, key: 'wind_speed' | 'gust_speed'): string {
  const shown = shownValue(ctx, key);
  return shown ? shownText(shown) : '';
}

export function windRowDirection(ctx: LivePanelCtx, show: boolean, windDirection: unknown) {
  if (!show || windDirection === undefined) return null;
  const dir = windDirection as number | string;
  return html`${ctx.entityLink(attrEntity(ctx.config, 'wind_direction'),
    html`<ha-icon icon="hass:${windDirIcon(dir)}"></ha-icon> ${windDirText(ctx.cardinalDirections, dir)}`)}`;
}

export function windRowSpeed(ctx: LivePanelCtx, show: boolean) {
  const text = show ? windSpeedText(ctx, 'wind_speed') : '';
  if (!text) return null;
  return html`${ctx.entityLink(attrEntity(ctx.config, 'wind_speed'),
    html`<ha-icon icon="hass:weather-windy"></ha-icon>
    ${text}`)}`;
}

export function windRowGust(ctx: LivePanelCtx, show: boolean) {
  const text = show ? windSpeedText(ctx, 'gust_speed') : '';
  if (!text) return null;
  return html`${ctx.entityLink(attrEntity(ctx.config, 'gust_speed'),
    html`<ha-icon icon="hass:weather-windy-variant"></ha-icon>
    ${text}`)}`;
}

// ADR-0018: the wide forecast rows render inline-SVG <use> references
// against the card's hidden sprite; names outside it fall back to <ha-icon>.
export function spriteIcon(fullName: string | undefined, cls = '') {
  const name = (fullName ?? '').replace(/^.*:/, '');
  if (MDI_PATHS[name]) {
    return html`<svg class="wsc-icon${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true"><use href="#wsc-i-${name}"></use></svg>`;
  }
  return html`<ha-icon class="${cls}" icon="${fullName}"></ha-icon>`;
}

interface ForecastWindEntry {
  wind_speed?: unknown;
  wind_gust_speed?: unknown;
  wind_bearing?: number | string | null;
}

// Toggles: show_wind_arrow (direction) and show_wind_speed (speed). The
// deprecated show_wind_forecast: false still switches the whole row off.
export function renderForecastWind(
  ctx: LivePanelCtx,
  forecasts: readonly unknown[] | null | undefined,
  forecastItems: number,
) {
  const fc = ctx.config.forecast ?? {};
  if (fc.show_wind_forecast === false) return html``;
  const showArrow = fc.show_wind_arrow !== false;
  const showSpeed = fc.show_wind_speed !== false;
  if (!showArrow && !showSpeed) return html``;

  const forecast = sanitizeForecastEntries(forecasts ? forecasts.slice(0, forecastItems) : []) as ForecastWindEntry[];
  const unit = unitLabel(ctx, ctx.displayUnits.speed);

  // Every speed gets the width of the longest one, so all cells wrap
  // (speed below the arrow) or none does, whatever the screen width.
  const speeds = forecast.map((item) =>
    convertWind(ctx, item.wind_gust_speed ?? item.wind_speed, fc.type === 'today'));
  const maxChars = Math.max(0, ...speeds.map((v) => (v === null ? 0 : String(v).length)));
  const speedStyle = maxChars > 0 ? `min-width: ${maxChars}ch` : '';

  // Integrations that omit wind fields (HA's Open-Meteo at hourly) get
  // each piece suppressed on its own: no default arrow, no orphan unit.
  return html`
    <div class="wind-details">
      ${forecast.map((item, i) => {
        const dWindSpeed = speeds[i];
        const hasBearing = item.wind_bearing != null;
        return html`
          <div class="wind-detail">
            ${showArrow && hasBearing ? spriteIcon(`hass:${windDirIcon(item.wind_bearing as number | string)}`, 'wind-icon') : ''}
            ${showSpeed && dWindSpeed !== null ? html`
              <span class="wind-value">
                <span class="wind-speed" style=${speedStyle}>${dWindSpeed}</span>
                <span class="wind-unit">${unit}</span>
              </span>
            ` : ''}
          </div>
        `;
      })}
    </div>
  `;
}
