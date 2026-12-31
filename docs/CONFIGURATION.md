# Configuration reference

This document describes every YAML key supported by the card.

→ Back to [README](../README.md)

## Minimal examples

Three typical starting points — every other key below is optional.
(Adding the card through the UI pre-fills the sensors via ranked
auto-detect, so most cards never need hand-written YAML at all.)

**Combination** (the default: past station history + forecast):

```yaml
type: custom:weather-station-card
weather_entity: weather.home
sensors:
  temperature: sensor.outdoor_temperature
```

**Station only** (no `weather.*` entity needed):

```yaml
type: custom:weather-station-card
show_forecast: false
sensors:
  temperature: sensor.outdoor_temperature
  precipitation: sensor.rain_counter
```

**Forecast only, no station** (the past half of the chart comes from
Open-Meteo — see [SENSORS.md](SENSORS.md#open-meteo-past-block-no-station-sensors)):

```yaml
type: custom:weather-station-card
weather_entity: weather.home
forecast:
  openmeteo_history: true
```

## Editor-section mapping

The visual editor (redesigned in the v2.3 cycle, ADR-0023) shows the
basics directly and collapses everything else into seven panels. The
reference below stays organised by config-key category (easier when
you're searching for a specific YAML key); this table maps each editor
block to where its keys live in the reference.

| Editor block | Where the keys are documented |
| --- | --- |
| Basics (always visible) | [General](#general) — `show_station` + `show_forecast` (the mode dropdown), `forecast.type`, `title`, `weather_entity` |
| Location (first panel) | [Advanced](#advanced) — `location` (`latitude`, `longitude`, `elevation`, `time_zone`); [Layout & Display](#layout--display) — `time_zone`. First panel in the editor; see *Switch presets* below |
| Your weather station's sensors | [Sensors](#sensors) — `sensors.*`; the "Past data" source dropdown drives `forecast.openmeteo_history` |
| Chart | [General](#general) (`days`, `forecast_days`) and [Chart appearance](#chart-appearance) (`forecast.number_of_forecasts`, `forecast.chart_height`, the chart-row toggles, `forecast.style`) |
| Live panel | [Layout & Display](#layout--display) — the main-panel elements, the clock dropdown (Off / On / On with seconds: `show_time`, `show_time_seconds`), the attribute pills, the *Arrangement* board (`attributes_layout`) and the *Time format* selector (`use_12hour_format`) |
| Units | [Units](#units) |
| Actions | [Actions](#actions) |

**Switch presets.** The Location panel shows Home Assistant's home until *Use another location* is switched on. The switch then sets `location` to the home coordinates, `location.time_zone` to the server's zone, no `location.elevation` (empty until you enter one or let *Determine elevation and time zone* fill it) and `time_zone: location`. Switching it off removes `location` and `time_zone` again.

Some keys (label/precip-bar sizes, individual colour overrides, font
sizes, `locale`, `condition_mapping`, `debug`) are not surfaced in the
editor but remain working YAML keys — see the relevant tables below
for "YAML-only" markers.

## General

A top-level `card_mod` block is accepted without an "Unknown option" warning. Style the card with card-mod directly, not through `custom:mod-card`.

The mode selector decides which blocks render. The YAML keeps two
separate booleans (`show_station`, `show_forecast`) for backwards
compatibility — the editor projects them onto a single radio.

**New cards default to combination** (both flags `true`) — past
station data on the left, forecast on the right. Set one to `false`
for a single-block card.

**Forecast-only mode without station sensors** is supported: the card
falls back to the configured `weather_entity`'s attributes for live
values (`humidity`, `pressure`, `dew_point`, `uv_index`, `wind_speed`,
`wind_bearing`, `wind_gust_speed`), in the entity's own units
(`wind_speed_unit`, `pressure_unit`, `temperature_unit`). The same
fallback fills single gaps in a station setup — e.g. no wind sensor —
and rescales the value to match a wired sensor of the same pair
(wind + gust, temperature + dew point). The attributes row in the live
panel only surfaces toggles for keys that have a backing value — a
sensor under `sensors.*` or an attribute on the weather entity.

**Past block without station sensors.** A card needs *something* to
draw the past (station) half of the chart: either a station sensor, or
the `forecast.openmeteo_history` opt-in (Open-Meteo backfill — see the
chart-rows table below and [SENSORS.md](SENSORS.md#open-meteo-past-block-no-station-sensors)).
When neither is set, the visual editor disables the Station and
Combination mode options, switches the card to forecast-only, and
shows a hint in the Sensors section explaining how to get the past
block back — turn the opt-in on, or wire a station sensor. Enabling
either re-enables the mode options. (A hand-written YAML config that
sets `show_station: true` with no sensors and the opt-in off keeps the
old behaviour — an empty past area; only the editor steers you away
from it.)

**Invalid YAML safety net (since v1.9.0)**: structural errors in the
config (wrong types, malformed `condition_mapping`, non-`sensor.*`
entity IDs under `sensors.*`, non-`weather.*` under `weather_entity`)
make HA fall back to the YAML editor instead of trying to render the
visual editor against a config that can't be edited safely.

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `type` | string | — | Always `custom:weather-station-card`. |
| `title` | string | _none_ | Card header. Omit for a header-less card. |
| `show_station` | bool | `true` | Render the past station-history block on the left. (Editor: Mode.) |
| `show_forecast` | bool | `true` | Render the forecast block on the right. (Editor: Mode.) Requires `weather_entity`. |
| `weather_entity` | string | _none_ | `weather.*` entity used for the forecast block. Required when `show_forecast: true`. |
| `days` | integer | `7` | Number of past days (station block). 1–14. |
| `forecast_days` | integer | `7` | Number of forecast columns. |
| `tap_action` | object | `{ action: none }` | Action triggered by a single click on the card. See [Actions](#actions) below. |
| `hold_action` | object | `{ action: none }` | Action triggered by holding the card for ≥ 500 ms. |
| `double_tap_action` | object | `{ action: none }` | Action triggered by a double click within 250 ms. |
| `debug` | bool | `false` | When `true`, appends a collapsible diagnostics panel below the card content showing what the card detected — resolved sensor entities, the chosen render mode, each data source's subscription status, and the reason a chart column may be empty. Use it to troubleshoot a misconfigured card, then remove the key. YAML-only — there is no editor toggle. |

### Actions

The card exposes the standard Home Assistant action selector for tap, hold,
and double-tap. The supported `action` values are the ones HA's UI editor
offers — `more-info`, `navigate`, `url`, `toggle`, `perform-action`,
`assist`, and `none` (the default). The action runs on the **whole card**;
clicks anywhere on the chart, the main panel, or the attribute row trigger
the same configured action.

```yaml
tap_action:
  action: navigate
  navigation_path: /lovelace-garden
hold_action:
  action: more-info
  entity: sensor.outdoor_temperature
double_tap_action:
  action: perform-action
  perform_action: light.toggle
  target:
    entity_id: light.terrace
```

For `more-info` and `toggle`, if no `entity` is set the action falls back to
`sensors.temperature`. The cursor only switches to a hand when at least one
action is non-`none`, so the default read-only card looks read-only.

## Sensors

All keys are sensor `entity_id`s. Values populate the chart, the live "now"
classifier, and (where relevant) the attribute readouts. Only
`sensors.temperature` is strictly required.

| Key | Used for |
| --- | --- |
| `sensors.temperature` | Temperature curves (high/low), main-panel temperature, classifier |
| `sensors.pressure` | Pressure attribute |
| `sensors.humidity` | Humidity attribute, fog detection |
| `sensors.dew_point` | Fog detection (combined with humidity) |
| `sensors.apparent_temperature` | Optional "feels like" temperature for the main panel (`show_apparent_temperature`), e.g. an Ecowitt `sensor.<station>_feels_like_temperature`. Without it the weather entity's `apparent_temperature` attribute is shown where the provider sets one. Without either, the card works it out from the station's own temperature, humidity and wind sensors (Australian BoM apparent temperature, no radiation term); this needs all three live. A configured sensor that is unavailable keeps showing its last value rather than falling back to the computed one. Order: sensor, computed, weather attribute |
| `sensors.precipitation` | Precipitation bars, rainy/pouring/snowy classification. A cumulative counter is what the bars need; the live rate is derived from it |
| `sensors.precipitation_rate` | Optional dedicated **rate** entity (`mm/h`, `in/h`) for the live cell and the live condition. Use it when your station publishes rate and total as separate entities — the counter keeps feeding the bars, this replaces the card-side rate derivation and lets a counter-based setup classify rain. Never queried from the recorder. See [SENSORS.md → Station exposes rate and total separately](SENSORS.md#station-exposes-rate-and-total-separately). *(since v2.4)* |
| `sensors.wind_speed` | Mean-wind classification, attribute readout |
| `sensors.gust_speed` | Gust-based windy/exceptional classification |
| `sensors.wind_direction` | Wind direction attribute & arrow |
| `sensors.illuminance` | Cloud-cover ratio for live + daily conditions, and the lux-derived station sunshine. Accepts a plain illuminance sensor (lx) **or a solar-irradiance sensor (W/m², `device_class: irradiance`)** — irradiance readings are converted internally at 120 lm/W (daylight luminous efficacy). The daily view estimates measured sunshine from it, calibrated on the sensor's own clear hours; see [SUNSHINE.md](SUNSHINE.md#estimated-from-illuminance) and `forecast.sunshine_from_illuminance`. *(irradiance support since v2.2.3)* |
| `sensors.uv_index` | UV attribute |
| `sensors.zero_degree_level` | *Snow line now* row: the estimated snow line (the sensor's zero-degree level minus 300 m), with an icon for where it lies relative to your site. E.g. the MeteoSwiss integration's *Zero-degree level* (disabled by default there; enable it in the entity settings). Unit follows the entity (m or ft). No weather-entity fallback; see [Zero-degree rows](#zero-degree-rows). *(since v2.5)* |
| `sensors.zero_degree_level_48h` | *Snow line, what comes next* row, e.g. from the MeteoSwiss integration's *Zero-degree level, lowest in 48 h* (disabled by default there; enable it). With an hourly `forecast` attribute (list of `{datetime, level}`) it shows snow coming down to your site, the snow line rising above it, or else the 48 h trend as snow line, each with weekday/time; without it the sensor's value as snow line, marked "48 h", with an arrow from a numeric `change` attribute. An `elevation` attribute (metres) on this or the current-level sensor is used as the site elevation. See [Zero-degree rows](#zero-degree-rows). |
| `sensors.next_rain` | Next-rain row. Built for the [MeteoSwiss Radar](https://github.com/chriguschneider/hass-meteoswiss-radar) integration's *Next rain* sensor (its nowcast entities are opt-in in the integration's options): the card reads the `at`, `source` and `checked_until` attributes, counts down in minutes while the radar sees rain coming, shows a clock time for forecast answers (`~17:00`) and "No rain" otherwise (the tooltip says how far the forecast was checked). Any timestamp sensor works too; other sensors show their state as-is. Auto-detected on new cards. |
| `sensors.sunshine_duration` | Today's live sunshine value (read in the sensor's unit: h, min, s or d; a sensor without a unit is taken as hours below 30 and as seconds from 30 on). Past columns read this same sensor's recorder history. The sensor may be a measured counter (resets at midnight) or a forecast total that is revised during the day; the card uses the day's final value. Only used when `forecast.show_sunshine: true`. *(since v0.9; fully wired in daily fetch since v1.4.)* |
| `sensors.moon_phase` | **Deprecated (v2.3, ADR-0022)** — the moon line is now computed in-card and reads no entity, so [HA's Moon integration](https://www.home-assistant.io/integrations/moon/) is no longer needed. The key is accepted and ignored so older configs keep validating. Use [`show_moon`](#layout--display) to control the line. *(entity-fed v2.2 only)* |

## Layout & Display

Three master toggles (`show_main`, `show_attributes`, plus the chart-row
toggles). In the editor each master expands its sub-fields only when
ON; in YAML the sub-keys are evaluated regardless.

**Main panel** (gated by `show_main: true`)

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `show_main` | bool | `false` | Show the live "now" panel (icon + temperature + condition). |
| `show_temperature` | bool | `true` | Show current temperature. |
| `show_current_condition` | bool | `false` | Show condition text under temperature. |
| `show_time` | bool | `false` | Live clock. |
| `show_time_seconds` | bool | `false` | Include seconds in the clock. |
| `use_12hour_format` | bool | `false` | Use 12-hour times for every time value: the clock, the attributes row (sunrise/sunset, next rain, moon line) and the zero-degree pop-up; the chart time labels are not affected. Works without `show_time`; the editor offers it as the *Time format* selector (24-hour / 12-hour) below the attributes board. |
| `time_zone` | string | `server` (the editor presets `location` when *Use another location* is switched on) | The time zone the whole card is shown in: the clock, sunrise/sunset, moon, next rain, the chart's days and axis labels. `server` uses the Home Assistant server's zone, `location` uses `location.time_zone`, an IANA name (e.g. `America/Denver`) forces that zone (YAML only; the editor offers only home / location time). Turning on *Use another location* in the editor presets `location` here. `location` without a valid `location.time_zone`, or an unknown IANA name, falls back to the server zone with a config warning. |
| `show_day` | bool | `false` | Day-of-week label. |
| `show_date` | bool | `false` | Date label. |

**Attributes row** (gated by `show_attributes: true`; each entry
requires a backing value — either a sensor under `sensors.*` or the
matching attribute on `weather_entity`)

> **Opt-out semantics for the headline attributes**: pressure, UV,
> wind-direction, wind-speed, and precipitation default to *visible* when their
> backing value is present. The `false` defaults in the table mean
> "absent unless the renderer sees a value"; the runtime check is
> `cfg.show_x !== false`, so omitting the key keeps the attribute
> visible. Set `show_x: false` explicitly to hide.
> `show_humidity`, `show_dew_point`, `show_wind_gust_speed`,
> `show_illuminance`, and `show_sun` are opt-in (require an explicit
> `true`).

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `show_apparent_temperature` | bool | `false` | "Feels like" line under the current temperature (opt-in, under `show_main`). Shows `sensors.apparent_temperature`, else a value computed from the station's temperature, humidity and wind sensors, else the weather entity's `apparent_temperature` attribute; no line when neither has a value. |
| `show_attributes` | bool | `false` | Show humidity / pressure / dew point / sun / wind row. |
| `show_humidity` | bool | `false` | Humidity, rendered on the dew-point line after the dew point (opt-in). When `show_dew_point` is off or no dew-point value is wired, humidity takes the line alone. *(changed in v2.3: was its own row)* |
| `show_pressure` | bool | opt-out (`true` when value present) | Pressure attribute. |
| `show_dew_point` | bool | `false` | Dew-point attribute (opt-in). |
| `show_uv_index` | bool | opt-out (`true` when value present) | UV index attribute. |
| `show_illuminance` | bool | `false` | Illuminance attribute (opt-in, requires `sensors.illuminance`). |
| `show_precipitation` | bool | opt-out (`true` when a value is present) | Precipitation attribute (requires `sensors.precipitation` or `sensors.precipitation_rate`). A dedicated rate sensor is used as-is; otherwise a rate sensor in the `precipitation` slot shows its live rate and a cumulative counter is turned into one. The display unit follows the sensor's own unit (`mm`/`mm/h` or `in`/`in/h`) and can be overridden via [`units.precipitation`](#units). See [SENSORS.md → Setting up a precipitation sensor](SENSORS.md#setting-up-a-precipitation-sensor) for live-rate guidance. |
| `show_wind_direction` | bool | opt-out (`true` when value present) | Wind-direction arrow. |
| `show_wind_speed` | bool | opt-out (`true` when value present) | Wind-speed value. |
| `show_wind_gust_speed` | bool | `false` | Gust speed (opt-in, requires `sensors.gust_speed` or weather-entity attribute). |
| `show_zero_degree_level` | bool | `false` | Snow line row: the estimated snow line now (opt-in, requires `sensors.zero_degree_level`). Renders in the climate column after precipitation; use `attributes_layout` to place it elsewhere. Formatted through HA's entity formatter (display precision, number locale) when available. *(since v2.5)* |
| `show_zero_degree_level_48h` | bool | `false` | Snow line, what comes next (opt-in, requires `sensors.zero_degree_level_48h`). Renders in the climate column after the snow-line row; reads the hourly forecast of `weather_entity` (see [Zero-degree rows](#zero-degree-rows)); use `attributes_layout` to place it elsewhere. |
| `show_next_rain` | bool | `false` | Next rain (opt-in, requires `sensors.next_rain`). Renders in the climate column after precipitation; the tooltip names whether the radar or the hourly forecast answered. |
| `show_dew_point_humidity` | bool | `false` | Force the combined dew point + humidity line. Without it the two share a line whenever both `show_dew_point` and `show_humidity` are on. *(since v2.5)* |
| `show_uv_illuminance` | bool | `false` | Force the combined UV + illuminance line. Without it the two share a line whenever both `show_uv_index` and `show_illuminance` are on. *(since v2.5)* |
| `show_sun` | bool | `false` | Sunrise / sunset row (opt-in). |
| `show_moon` | bool | `true` (renders with the sun cell) | Moon line inside the sun cell: dynamically drawn disc showing the exact illuminated fraction, the percentage, and the next moonrise/moonset. Computed in-card (ADR-0022) — no sensor or Moon integration required; rise/set times come from the card's [`location`](#advanced) (Home Assistant's home when none is set) and are omitted when there are no coordinates. On the southern hemisphere the disc is mirrored to match the local view. Set `false` to keep the sun cell sun-only. *(since v2.3)* |
| `show_sources` | bool | `true` | Info button for the data sources: a small `mdi:information-outline` button in the top-right corner of the live panel (the clock moves left to make room; next to the chart's mode-toggle button when `show_main: false`; no button when neither is shown). Set `show_sources: false` to hide it. It opens a popup with two sections. **Live values** lists every value the card shows, in the card's order, with its source and entity: **Station** (your sensor), **Weather service** (the value fell back to `weather_entity` because no sensor is wired or the sensor has no value), a station sensor that is unavailable and still shows its last good value ("last value, unavailable since …"), or **Calculated from the location** (sun, moon). The feels-like temperature is listed when `show_apparent_temperature` is on and `show_main` is not off; its source is your sensor, the card's own calculation from station temperature, humidity and wind (**Calculated from the station**), or the weather entity. Next rain shows the source its tooltip names; zero-degree rows are not listed. Entities are shown by their name (`friendly_name`, falling back to the entity id); hover a line to see the id. Tap a line to open that entity's more-info dialog. **Chart** lists the high/low colours, solid line = measured (station, or Open-Meteo when it feeds the past block), dashed line = forecast, the precipitation bar and the sunshine bar with its source per part (the measured column: your sunshine sensor, the estimate from your illuminance sensor or Open-Meteo, named with the sensor and the reason when Open-Meteo steps in; a warning icon also shows when that estimate is far from Open-Meteo, see [SUNSHINE.md](SUNSHINE.md#estimated-from-illuminance);  forecast columns: the weather entity, Open-Meteo, or both when the entity covers only some days). The button is muted while every value comes from where it is configured (a weather-service value because no sensor is wired is normal). When a configured station sensor is unavailable and the card shows its last value or the weather service instead, the button becomes a warning icon (`mdi:alert-circle-outline`, `--warning-color`), and the popup colours only the affected lines. At the bottom, **Copy diagnostics** and **Download** collect versions, config, sensors and source state for a support question, see [Asking for help](TROUBLESHOOTING.md#asking-for-help). *(since v3.0)* |
| `source_labels` | object | — | Rename the sources in the info popup, e.g. `{station: Netatmo, weather: met.no, computed: calc}`. Each key is optional, must be text; missing keys keep the localized default. Entity names are not affected. YAML only. *(since v3.0)* |

**Attribute layout** (`attributes_layout`, *since v2.5*, ADR-0025)

By default the attribute row is three columns — climate, sun, wind —
filtered by the `show_*` toggles above. `attributes_layout` replaces
that arrangement with your own: a list of columns, each a list of rows,
top to bottom.

```yaml
attributes_layout:
  - [pressure, dew_point_humidity, precipitation]
  - [uv_index, sun, moon]
  - [zero_degree_level, wind_speed, wind_gust_speed]   # zero-degree level where wind direction was
```

Rules:

- **The layout wins.** When it is set (non-empty), it decides *which* rows
  render and *where*. The `show_*` row toggles are ignored — the card
  warns once, naming the ignored keys. Leave the key out (or `[]`) to
  get the automatic arrangement back.
- **A row is a line.** Every token is one line in its column. Rows
  without a value still vanish, exactly as with the toggles; a column with
  nothing to show is dropped.
- **Combined lines.** `dew_point_humidity` draws dew point and humidity on
  one line, `uv_illuminance` draws UV index and illuminance on one line —
  what the card has always shown when both were on. The singles
  (`dew_point`, `humidity`, `uv_index`, `illuminance`) give each value its
  own line. Listing `moon` without `sun` is allowed here (in automatic
  mode the moon only shows with the sun).
- **Editor.** The attribute pills edit the layout: a pill switched on
  lands next to its nearest default neighbour (or opens a new column),
  switched off it is removed; the first toggle on a card that still runs
  on `show_*` keys starts from the arrangement those keys resolve to and
  replaces them. Below the pills, the *Arrangement* board shows the
  columns; drag a row between them (or use the arrow keys on a focused
  row) to reorder or move it, drop it on *New column* to open one. *Back
  to the automatic arrangement* removes the layout again and keeps the
  rows that are on.

| Row token | Shows | Needs |
| --- | --- | --- |
| `pressure` | Pressure + 3-h trend icon | `sensors.pressure` or weather entity |
| `dew_point_humidity` | Dew point + comfort icon and humidity on one line | both of the next two |
| `dew_point` | Dew point + comfort icon | `sensors.dew_point` or weather entity |
| `humidity` | Humidity | `sensors.humidity` or weather entity |
| `precipitation` | Live precipitation rate | `sensors.precipitation` / `sensors.precipitation_rate` |
| `zero_degree_level` | Snow line now (zero-degree level − 300 m); the icon shows where it lies relative to your site (see [Zero-degree rows](#zero-degree-rows)) | `sensors.zero_degree_level` |
| `zero_degree_level_48h` | Snow line, what comes next: snow down to your site, the snow line rising above it, or the 48 h trend as snow line, with weekday/time | `sensors.zero_degree_level_48h` |
| `next_rain` | Next rain (countdown / clock time / dry-until) | `sensors.next_rain` |
| `uv_illuminance` | UV index and illuminance on one sun-strength line | both of the next two |
| `uv_index` | UV index with sun-strength icon | `sensors.uv_index` or weather entity |
| `illuminance` | Illuminance with sun-strength icon | `sensors.illuminance` |
| `sun` | Sunrise / sunset | nothing (computed from the card's location) |
| `moon` | Moon disc, illumination, next rise/set | nothing (computed) |
| `wind_direction` | Wind-direction arrow + cardinal | `sensors.wind_direction` or weather entity |
| `wind_speed` | Wind speed | `sensors.wind_speed` or weather entity |
| `wind_gust_speed` | Gust speed | `sensors.gust_speed` or weather entity |

Tapping a row opens the more-info dialog of the sensor behind it. The
two zero-degree rows are the exception when `sensors.zero_degree_level_48h`
carries a `forecast` attribute — a list of `{datetime, level}` entries
(ISO 8601 time, level in the sensor's unit), as the MeteoSwiss
integration provides. Then a tap (or Enter / Space) opens a popup with
the forecast zero-degree level as a line chart from now to the end of
the data: day separators, the lowest point marked (the highest too,
when it is at least 200 m above the current level), a dashed line in the
precipitation colour at your elevation + 300 m labelled with the
location name and elevation (the level at which the estimated snow
line reaches you; drawn only when the elevation is known, from
`location.elevation` as for the snow-line icon), a cursor readout
and a *History* button that opens the sensor's more-info dialog. Esc,
the close button or a click next to the popup close it. With no
attribute, or fewer than two valid entries, the tap opens more-info as
before.

**Chart rows**

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `forecast.condition_icons` | bool | `true` | Condition icons row above the chart. |
| `forecast.show_wind_arrow` | bool | `true` | Per-day wind-direction arrow. Independent of `show_wind_speed` since v1.9.x — either toggle alone surfaces the wind row. When both are on and a column is too narrow to fit the arrow + speed side-by-side, the speed wraps onto a second line below the arrow. |
| `forecast.show_wind_speed` | bool | `true` | Per-day wind-speed value. Independent of `show_wind_arrow` since v1.9.x. |
| `forecast.show_wind_forecast` | bool | `true` | ⚠️ **Deprecated in v1.9.x; still accepted, will be removed in a future major.** Legacy master toggle that hides the entire wind row when set to `false`. The editor doesn't expose it. New configs should use the independent `show_wind_arrow` and `show_wind_speed` toggles instead — set both to `false` for the same effect. |
| `forecast.show_date` | bool | `true` | `dd/mm` date row in the X-axis. When off, only the weekday is rendered. |
| `forecast.show_mode_toggle` | bool | `true` | Show the small in-card button that cycles the view daily → today → hourly. On by default; set to `false` to hide it and lock the card to its configured `forecast.type` (the change is not persisted otherwise — a refresh resets it). |
| `forecast.show_jump_to_now` | bool | `true` | Show the small button that scrolls the chart back to now. It appears only after you scrolled or paged away. Set to `false` to hide it; swiping back does the same job. |
| `forecast.show_timeline` | bool | `true` | Show the slim day timeline under the scrolling chart (hourly and today view). Set to `false` to hide it; the chart still scrolls by swipe, the chevrons and the jump-to-now button. The timeline labels are 2 px smaller than `labels_font_size` and never smaller than 9 px. |
| `forecast.show_sunshine` | bool | `false` | Sunshine-duration column inside the chart — half-bar in yellow on the right of every column (precipitation keeps the left half), with the day's hours rendered as a small "Xh" label at the top of the column. Off by default; turning it on without configuring at least one of the sunshine sensors below renders empty bars and labels (no warning, no banner). See [SENSORS.md → Sunshine duration](SENSORS.md#sunshine-duration) for setup. |
| `forecast.show_precip_probability` | bool | `false` | Chance of rain next to the amount in each forecast column's precipitation label: `4.2 / 85` over `mm %`. The value comes from the weather entity's forecast when it provides `precipitation_probability` (MeteoSwiss, AccuWeather, OpenWeatherMap, Pirate Weather, Tomorrow.io do); otherwise from Open-Meteo, on the same request the sunshine bar makes — which sends your Home Assistant location, or the card's `location` when set, to Open-Meteo. Past (measured) columns never show a chance. A dry forecast day shows the chance alone from 30 % up. In `today` mode each 3-hour block shows the maximum of its hours. Off by default. *(since v2.8, [ADR-0027](adr/0027-precip-probability-entity-first.md))* |
| `forecast.openmeteo` | bool | `true` | Master switch for Open-Meteo. Set `false` to switch **every** Open-Meteo request of the card off (sunshine bar, `openmeteo_history` past block, chance-of-rain fallback): the card then uses only the weather entity and its own sensors, and columns nothing fills simply have no sunshine bar / chance. YAML only, no editor toggle. |
| `forecast.sunshine_from_illuminance` | bool | `true` | Daily view only: estimate the measured sunshine from `sensors.illuminance` when no `sensors.sunshine_duration` is set. The card calibrates the sensor on its own hourly statistics of the last 60 days ([SUNSHINE.md](SUNSHINE.md#estimated-from-illuminance)); a sensor that cannot be calibrated (too few days, implausible readings, unknown unit) leaves those columns to Open-Meteo. Set `false` to always take the measured sunshine from Open-Meteo. YAML only, no editor toggle. *(since v3.2)* |
| `forecast.openmeteo_history` | bool | `false` | Fills the **past** (left) half of the chart from Open-Meteo's historical model data — temperature, precipitation, wind and condition icons — for cards that have a `weather_entity` but no station `sensors.*`. Works in daily, today and hourly modes. Off by default. Has no effect once any station sensor is configured (the recorder is always preferred) or when there is no weather entity. Sends your Home Assistant location, or the card's `location` when set, to Open-Meteo — see [SENSORS.md → Open-Meteo past block](SENSORS.md#open-meteo-past-block-no-station-sensors). |

### Zero-degree rows

The two zero-degree rows show the **snow line**: where it is now and
what it does next. The snow line is estimated as the zero-degree level
minus 300 m (MeteoSwiss' rule of thumb for precipitation, an estimate
only). Both rows show it in the sensor's own unit, rounded to 10 of that
unit; the zero-degree level itself is in the tooltip and the popup. Both
sensors are disabled by default in the MeteoSwiss integration; enable
them in its entity settings.

**Snow line now** (`zero_degree_level`): the value is the snow line
now. The icon tells where it lies relative to your site's elevation.

| Icon | Snow line |
| --- | --- |
| `mdi:snowflake-thermometer` | more than 300 m above your site (or elevation unknown) |
| `mdi:snowflake-alert` | up to 300 m above your site |
| `mdi:snowflake` | at your site or below |

The tooltip reads e.g. "Snow line about 970 m (estimated) · Zero-degree
level 1,265 m · Köniz 581 m · far above you" (the place name is the
card's `title`; place and state only with a known elevation).

**Snow line, what comes next** (`zero_degree_level_48h`, needs the
sensor's `forecast` attribute). In this order, with your site at 581 m:

1. The snow line is above your site now: the first hour in which it is
   at or below your site **and** precipitation is expected shows as
   "❄ < 580 m Sat 12:00" in the chart's precipitation colour
   (`forecast.precipitation_color`); the snowflake replaces the arrow.
   Precipitation is expected when the hourly forecast of
   `weather_entity` gives at least 0.1 mm at a chance of at least 50 %
   (the amount alone when it has no chance); an hour the forecast does
   not cover counts as dry. Without an hourly forecast the snow line
   alone decides.
2. The snow line is at or below your site now: the first hour from which
   it stays above your site for 3 hours in a row (or to the end of the
   data) shows as "> 580 m Sun 14:00" with the rising arrow.
3. Otherwise the 48 h trend: the target of the next movement as snow
   line, with weekday and time after the trend icon, e.g. "580 m Fri
   06:00".

Steps 1 and 2 look at the whole curve the sensor delivers, step 3 at the
next 48 h, and both need a known site elevation (without one only step 3
runs). `<` and `>` refer to your site's elevation.

For the trend the card looks at the lowest and the highest point of the
next 48 h; the one that comes first is the target if it differs from
now by at least 200 m, otherwise the later one if that does. If neither
moves 200 m the level counts as stable and the row shows the 48 h
minimum. A movement of 40 m/h or more on average is "fast".

| Icon | Trend |
| --- | --- |
| `mdi:arrow-up` | rises fast |
| `mdi:arrow-top-right` | rises |
| `mdi:arrow-right` | stays |
| `mdi:arrow-bottom-right` | falls |
| `mdi:arrow-down` | falls fast |

The tooltip first says what the row shows ("Snow down to Köniz 581 m from
Sat 12:00", "Snow line above Köniz 581 m from Sun 14:00" or "Snow line
about 580 m (estimated)"), then the trend in zero-degree levels: the
movement, the current level and, when the level turns again by 200 m or
more afterwards, the next extreme ("Falls to 876 m Fri 06:00 · now
1,265 m · then up to …"); a stable level reads "Stays between 2,450 and
2,600 m". On a narrow card the weekday is dropped for a time today and
kept for any other day (the card's calendar decides what today is).

Without the `forecast` attribute the row shows the sensor's value as
snow line, marked "48 h", with an arrow from its `change` attribute.
A sensor in an unknown unit shows its value as reported.

**Site elevation** comes from, in this order: `location.elevation`,
the legacy top-level `elevation` option, an `elevation` attribute on the 48 h sensor, then on the
current-level sensor, then Home Assistant's configured elevation
(Settings → System → General). Without any, the snow-line-now row keeps its
plain icon and the next row shows only the 48 h trend.

## Chart appearance

**Chart appearance**

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `forecast.style` | `'style2' \| 'style1'` | `'style2'` | Temperature-label rendering. `style2` (default) shows plain text beside the lines; `style1` boxes each value with the line-coloured border. |
| `forecast.round_temp` | bool | `true` | Round temperature labels to integers. |
| `forecast.disable_animation` | bool | `false` | Disable chart redraw animation. |

**Sizing** (YAML-only since v1.9.x — most users never adjust these)

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `icons_size` | number (px) | `25` | Icon size in px. Sets the forecast-row icons; the main weather icon is twice this value, or 1.5× on cards ≤ 360 px. |
| `current_temp_size` | number (px) | `28` | Main-panel temperature font size. |
| `time_size` | number (px) | `26` | Clock font size. |
| `day_date_size` | number (px) | `15` | Day / date label font size. |
| `attributes_size` | number (px) | `0` (unset) | Attribute-row font size (pressure, humidity, wind, …); its icons scale with it. `0` keeps the inherited size. When set, whole columns wrap onto a second line once they no longer fit, at any card width, so a large value puts the row on two lines in a narrow card. Cards ≤ 360 px use 85 % of it. YAML only (not in the visual editor). |
| `condition_size` | number (px) | `18` | Font size of the condition text under the temperature. Long states wrap between words beside the clock instead of running under it. Cards ≤ 360 px use 85 % of it. YAML only (not in the visual editor). |
| `forecast.labels_font_size` | number (px) | `11` | Chart axis tick label size. The wind speed number follows this size; the wind unit and the precip unit ("mm" / "km/h") render at half this size. The day timeline labels are 2 px smaller (at least 9 px). |
| `forecast.chart_height` | number (px) | `180` | Chart canvas height. |
| `forecast.precip_bar_size` | number (%) | `100` | Width of precipitation bars (0–100 %). |

**Colours** (YAML-only since v1.9.x — defaults are literal RGBA)

Each default is a literal RGBA string. Theme-aware colour tokens were
tried in v1.9.0 but caused bugs (`--warning-color` resolved to orange
for sunshine; some `--state-sensor-*-color` tokens we picked don't
actually exist in HA), so the defaults are now pinned to predictable
literals. Pass your own `var(--ha-token, fallback)` string in YAML to
opt back into theme-driven colouring for any of these — the resolver
expands user-supplied `var(...)` exactly as before.

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `forecast.temperature1_color` | CSS colour | `rgba(255, 152, 0, 1.0)` | High-temperature curve. |
| `forecast.temperature2_color` | CSS colour | `rgba(68, 115, 158, 1.0)` | Low-temperature curve. |
| `forecast.precipitation_color` | CSS colour | `rgba(132, 209, 253, 1.0)` | Precipitation bars. Forecast bars (combination mode) render at ~45 % of this colour's alpha. |
| `forecast.sunshine_color` | CSS colour | `rgba(255, 215, 0, 1.0)` | Sunshine bars. Same forecast-side alpha treatment as precipitation. |
| `forecast.chart_datetime_color` | CSS colour or `'auto'` | _none_ | X-axis weekday / date colour. |
| `forecast.chart_text_color` | CSS colour or `'auto'` | _none_ | All other chart text colour. |

**Rain, sleet and snow.** The precipitation bars keep `precipitation_color`
and show what falls with a white pattern on top: rain plain, sleet with
diagonal stripes, snow with dots. In the daily view a day with more than
one kind is stacked: rain at the bottom, sleet, snow on top; a kind under
5 % of the day is left out. Forecast days follow the symbols of the weather
entity's hourly forecast, weighted by its amounts. Today counts whatever
hours are still ahead; a later day needs at least 18 of its hours in the
hourly forecast. Without hourly forecast (or for a later day it covers less
than 18 hours of) the day's own symbol decides, and for a dry symbol the
mean of high and low. Past days are recalculated from your station: each
hour's rain counts as rain, sleet or snow by that hour's measured
temperature (the `condition_mapping` snow thresholds, `snow_max_c` and
`snow_rain_max_c`). Past days from Open-Meteo (`openmeteo_history`) have no
hours, so the day's own symbol decides there, and a dry symbol is rain.
In the hourly view each column shows one kind, the one its symbol shows;
a past hour with a dry symbol goes by its measured temperature. The today
view's 3-hour columns follow the symbol they show.

## Units

| Key | Values | Description |
| --- | --- | --- |
| `units.pressure` | `'hPa' \| 'mmHg' \| 'inHg'` | Display unit; auto-converts from the sensor's native unit. |
| `units.speed` | `'m/s' \| 'km/h' \| 'mph' \| 'Bft'` | Display unit; auto-converts. |
| `units.precipitation` | `'mm' \| 'in'` | Display unit for the precipitation attribute; auto-converts (mm ↔ in) for both rate sensors and cumulative-counter-derived rates. Defaults to the sensor's own unit, so an inch sensor reads `in` / `in/h` with no config. The same unit applies to the chart's rain bars, their axis and labels. |

## Advanced

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `forecast.type` | `'daily' \| 'hourly' \| 'today'` | `'daily'` | At hourly, station data is fetched at hour resolution (mean per hour, single temperature line) and the forecast is subscribed with `forecast_type: hourly`. `days` / `forecast_days` define the data window (so `days: 4` at hourly = 96 hours of station history). The `'today'` mode (since v1.4; reworked as a **day pager** in v2.2) frames exactly one calendar day of 3-hour blocks per viewport and pages day-wise through the whole `days` window — chevrons step ±1 day, free scrolling snaps to day boundaries. Editor: the dropdown in the Basics section. See [Daily vs. hourly resolution](#daily-vs-hourly-resolution) below. |
| `forecast.number_of_forecasts` | integer | `8` | Number of bars visible in the viewport at once. Default `8` works across the modes — at daily with `days: 7` everything fits without scrolling, at hourly it caps the viewport at ~8 hours and the user scrolls. Set `0` for "fit all" (no scrolling). **Ignored in `'today'` mode**, which always frames one calendar day (8 × 3-h blocks). When more bars are loaded than visible, the chart row + wind row + conditions row scroll horizontally in lockstep, and a slim day timeline below the chart shows where you are (click/scrub it to navigate; its labels follow `forecast.labels_font_size`, and `forecast.show_timeline: false` hides it). Initial scroll position is "now" (centred at the station/forecast boundary in combination mode; the current day's page in `'today'`). |
| `elevation` | number | sensor / Home Assistant elevation | Site elevation in metres for the [zero-degree rows](#zero-degree-rows). **Deprecated since v3.0, removal planned for v4.0:** move it to `location.elevation` (see [MIGRATION.md](../MIGRATION.md#v30)); it keeps working until then, and the editor's Location panel moves it for you when you edit the location. `location.elevation` wins when both are set. Overrides an `elevation` attribute on the zero-degree sensors and Home Assistant's configured elevation. Ignored when `location` has coordinates: set `location.elevation` there. |
| `locale` | string | HA's selected language | Override locale (e.g. `de`, `fr`). Falls back to English for missing keys. |
| `location` | object | Home Assistant's home location | `{latitude, longitude, elevation, time_zone}`: decimal degrees (−90..90 / −180..180), the elevation in metres (used by the [zero-degree rows](#zero-degree-rows); with `location` coordinates but no `elevation` the rows skip the site comparison and a config warning appears, because Home Assistant's home elevation does not describe that place) and the IANA zone of the place (e.g. `America/Denver`). Every Open-Meteo request of the card (sunshine bars, the `openmeteo_history` past block, the chance-of-rain fallback) and the sunshine day length use these coordinates instead of Home Assistant's, so a card for another place (e.g. a ski area) shows that place's past data. Sunrise, sunset, moon rise/set, solar strength and the lux-based sunshine derivation use them too. `time_zone` is only read when `time_zone: location` is set, and is then required. A malformed value is ignored with a config warning. The editor's *Location* panel (first in the editor) shows Home Assistant's home until *Use another location* is switched on; then a place search, a map and a *Determine elevation and time zone* button fill the fields on request (Open-Meteo, only on a click in the editor; the card never looks them up). *(since v2.11; `time_zone` since v3.0; `elevation` since v3.0)* |

### `condition_mapping` — override classifier thresholds

Every value documented in [CONDITIONS.md → How conditions are determined](CONDITIONS.md#how-conditions-are-determined)
can be overridden. Defaults are meteorologically grounded — only set what you
want to change. YAML only: the editor has no field for it. Omitted keys use
the default.

| Key                        | Unit  | Default | Used by rule |
| -------------------------- | ----- | ------- | ------------ |
| `rainy_threshold_mm`       | mm    | 0.5     | Precipitation tier (rainy / snowy / snowy-rainy) |
| `pouring_threshold_mm`     | mm    | 10      | Precipitation tier (pouring) |
| `exceptional_gust_ms`      | m/s   | 24.5    | Exceptional (Beaufort 10) |
| `exceptional_precip_mm`    | mm    | 50      | Exceptional (NWS heavy-rain outlook) |
| `snow_max_c`               | °C    | 0       | snowy cutoff (temp_max ≤ value) |
| `snow_rain_max_c`          | °C    | 3       | snowy-rainy cutoff |
| `fog_humidity_pct`         | %     | 95      | Fog rule (humidity ≥ value) |
| `fog_dewpoint_spread_c`    | °C    | 1       | Fog rule (temp_min − dew_point ≤ value) |
| `fog_wind_max_ms`          | m/s   | 3       | Fog rule (wind_mean < value — fog dissipates with wind) |
| `windy_threshold_ms`       | m/s   | 10.8    | windy / windy-variant on gust |
| `windy_mean_threshold_ms`  | m/s   | 8.0     | windy / windy-variant on mean wind |
| `sunny_cloud_ratio`        | ratio | 0.70    | sunny cutoff (cloud_ratio ≥ value) |
| `partly_cloud_ratio`       | ratio | 0.30    | partlycloudy cutoff |
| `sunshine_lux_ratio`       | ratio | unset   | Legacy: set it to keep the old fixed-ratio method for the daily measured sunshine from illuminance (a reading counts when it reaches this share of a clear-sky value; 0.6 was the old default). Unset uses the calibrated estimate ([SUNSHINE.md](SUNSHINE.md#estimated-from-illuminance)). |
| `sunshine_cloud_exponent`  | number | 1.7    | Daily view: exponent `p` of the last-resort estimate for a column no other source has sunshine for: day length × (1 − cloud cover^p), with cloud cover as a 0..1 share ([SUNSHINE.md](SUNSHINE.md#where-the-forecast-part-comes-from)). A higher exponent gives more sunshine on partly cloudy days. |

```yaml
# Example: warmer-climate station that should never report snow,
# and a sheltered location where 5 m/s gusts already feel "windy".
condition_mapping:
  snow_max_c: -5
  snow_rain_max_c: 1
  windy_threshold_ms: 5
```

```yaml
# Example: indoor-mounted illuminance sensor that maxes out earlier
# than outdoor; lower the sunny cutoff so noon still classifies as sunny.
condition_mapping:
  sunny_cloud_ratio: 0.55
  partly_cloud_ratio: 0.20
```

## Daily vs. hourly resolution

`forecast.type` (added in v0.8) flips both blocks to hour resolution:
station data is aggregated per hour from the recorder (`period: 'hour'`,
mean per slot, single temperature line), and the forecast subscribes
with `forecast_type: 'hourly'`. Combination mode renders past hours +
future hours joined at a "now" line — no doubled-today column.

`days` and `forecast_days` keep their meaning at hourly: they're
the **data window in days**, so `days: 7` at hourly loads `7 × 24 =
168` hours of station history. `forecast.number_of_forecasts`
controls how many of those bars are visible at once — the chart
row, conditions row, and wind row all scroll horizontally in
lockstep. Default `8` works for both modes (fits 7-day daily without
scrolling and caps the hourly viewport at ~8 hours); set `0` to
disable the viewport and show everything.

### Day boundaries

The card cuts days in its own calendar: the zone from the
[`time_zone`](#layout--display) option (the Home Assistant server's zone unless
set otherwise). Daily station columns come from the recorder's
**hourly** statistics, reduced per day by the card: low = lowest hour
minimum, high = highest hour maximum, rainfall = sum of the hours,
averages (humidity, pressure, wind, dew point) = mean of the hourly
means, each hour weighted equally. Daylight-saving days have 23 or 25
hours. A sunshine-duration counter still resets at its own midnight;
the card follows that reset when it adds up the day.

Limits:

- **Half-hour zones** (Asia/Kolkata, Australia/Adelaide,
  America/St_Johns): the recorder's hours start on the full UTC hour,
  so one hour straddles the card's midnight. It counts for the day it
  starts in: the 23:30–00:30 hour belongs to the earlier day.
- **Daily forecasts** are read as calendar days, whatever the
  integration writes: a bare date, UTC midnight, the provider's local
  midnight in UTC or a local offset all land on the date the provider
  meant.
