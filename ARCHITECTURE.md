# Architecture

How the card is wired together. The current shape is the result of
several refactor rounds: v1.1 split the original 2,200-line `main.js`
monolith into focused modules, v1.2 migrated everything to TypeScript,
v1.9.x reorganized the editor partials around user intent rather than
technical structure, and the v2 cycle (May 2026) added a resilience
layer (config validation, graceful degradation, debug overlay), swapped
the charting library from Chart.js to uPlot (ADR-0012), moved to an
ESM code-split bundle with a lazy editor chunk (ADR-0013), and made the
card theme-token-aware. The v3.0 split (#449–#452) moved the live-panel
rows, the forecast pipeline, the sensor readings and the data-source
lifecycle out of `main.ts`; step 5 (#472, ADR-0034) moved the render
path (forecast block, banners, debug panel, sources-popup content,
scroll math) into `render/` and the precip-rate derivation into its own
controller. `main.ts` is now about 2,600 lines (3,354 before step 5).
It holds the reactive properties, the `set hass` gate and its phases,
the chart lifecycle, the live panel's main block and clock, the popups
and the Lit hooks, and delegates the rest to the modules below.

If you're new to the codebase, read this in order: **[Module map](#module-map)**
→ **[Lifecycle](#lifecycle)** → **[Data flow](#data-flow)**, then dive
into the file you need to change.

## Module map

```
src/
├── main.ts                    LitElement WeatherStationCard. Entry
│                              point + thin orchestrator. Holds reactive
│                              properties (hass, config, forecasts),
│                              wires the data sources, calls into the
│                              modules below. The `set hass` setter is
│                              a 12-line orchestrator that delegates to
│                              three private phase methods (see
│                              [Lifecycle](#lifecycle)). This is the
│                              HA integration boundary — strictly typed
│                              under `tsc`, with `any` confined to the
│                              undocumented HA-frontend slots and
│                              eslint-disable lines limited to those
│                              exact spots (ADR-0004).
│
├── defaults.ts                (v1.9)  Single source of truth for the
│                              card's configuration defaults: DEFAULTS,
│                              DEFAULTS_FORECAST, DEFAULTS_UNITS. Both
│                              `setConfig` (user YAML merge) and
│                              `getStubConfig` (visual-editor "first
│                              add" path) consume this object so the
│                              two cannot drift (ADR-0008).
│
├── card-config.ts             (v3.0, #450)  `CardConfig`, typed from
│                              DEFAULTS, and `normalizeConfig`: the
│                              merge `setConfig` runs, which also turns
│                              `days` / `forecast_days` into positive
│                              integers once. Pure.
│
├── past-source.ts             (v3.0, #450)  The one past-data rule
│                              (ADR-0015), shared by card and editor:
│                              `pastSource` (sensors win, then the
│                              Open-Meteo opt-in) and `pastFromOpenMeteo`
│                              (the card also needs the station block
│                              on and a weather entity). Pure.
│
├── forecast-pipeline.ts       (v3.0, #450)  Forecast pipeline.
│                              `planSources` returns the source plan:
│                              past source, forecast slice, sunshine
│                              parts, cloud-cover exponent, and why the
│                              Open-Meteo source is needed (ADR-0015 /
│                              0027 / 0028). `buildForecastEntries`
│                              merges station + forecast into the chart
│                              entries (3-hour blocks in today mode);
│                              `openMeteoStationWindow` /
│                              `openMeteoFetchWindow` shape the
│                              Open-Meteo past block and request. The
│                              fetch gate, the chart and the info
│                              popup's legend read the same plan. Pure.
│
├── sensor-readings.ts         (v3.0, #451)  Live sensor extraction.
│                              `extractSensorReadings` returns one
│                              `{ value, unit, canonical, source }` per
│                              live key: the source (station / stale /
│                              weather, ADR-0031) is picked first and the
│                              value and unit follow from it, as that
│                              side gives them; `canonical` is the value
│                              in its quantity's canonical unit
│                              (ADR-0035). A sensor without a unit is
│                              read in its quantity's assumed unit. Also
│                              the card's `displayUnits`, the rate-sensor
│                              reading, `liveSourcesOf` for the info
│                              popup and the unavailable test the
│                              availability scan shares. `stationUnits`
│                              and `weatherEntityUnits` give the unit each
│                              station sensor and the weather entity
│                              deliver in, for the data sources;
│                              `illuminanceUnit` the unit an illuminance
│                              sensor is read in (`W/m²` for
│                              `device_class: irradiance`, else its own,
│                              else `lx`). An irradiance reading enters
│                              as lux. Pure apart from the caller's
│                              last-good map.
│
├── display-units.ts           (ADR-0035)  The card's display units:
│                              `resolveDisplayUnits` picks one unit per
│                              quantity (temperature, pressure, speed,
│                              precipitation) from an ordered candidate
│                              list, `displayNumber` gives the rounded
│                              number shown in that unit. Pure.
│
├── sensor-match.ts            (v3.0, #451)  Which entity fits which
│                              sensor slot: per-slot auto tiers plus
│                              list-only predicates. `autoPickSensor`
│                              (getStubConfig) and `sensorCandidates`
│                              (editor pickers) read the same table, so
│                              every auto-pick is a picker candidate.
│
├── config-validation.ts       (v2)  Advisory config validator —
│                              raw user YAML → list of human-readable
│                              problems (unknown keys, wrong-typed
│                              values, "did you mean X?" typo hints).
│                              Never throws; the allowed key set is
│                              derived from DEFAULTS so it cannot
│                              drift (ADR-0008). Surfaced through
│                              `renderErrorBanner()`.
│
├── data-source-controller.ts  (v3.0, #452)  The card's data-source
│                              lifecycle as a Lit ReactiveController:
│                              creates / keeps / drops the station,
│                              forecast and Open-Meteo sources to match
│                              the config (`sync`, `invalidate`,
│                              `ensureOpenMeteo`), owns their data,
│                              errors, ready flags and mode lazy-cache,
│                              the card calendar (`syncCalendar`), the
│                              3-h pressure delta and the availability
│                              scan with its grace timer. Its own
│                              TeardownRegistry drains on
│                              hostDisconnected. Talks back to the card
│                              only through `DataSourceHost`
│                              (onSourceData / onOverlayData /
│                              onSourceDropped / requestUpdate).
│
├── precip-rate-controller.ts  (v3.x, #472)  Counter → mm/h derivation
│                              as a Lit ReactiveController: the sample
│                              buffer (persisted per entity), the entity
│                              it was hydrated for and the 30-s decay
│                              tick, cleared on hostDisconnected. Talks
│                              back through `PrecipRateHost`
│                              (precipUnits / applyDerivedPrecip /
│                              onDerivedPrecipTick). ADR-0034.
│
├── data-source.ts             MeasuredDataSource (recorder polling)
│                              and ForecastDataSource (weather/subscribe_
│                              forecast). Both expose subscribe(cb) →
│                              unsubscribe and emit { forecast, error? }.
│                              Daily columns are reduced from hourly
│                              statistics in the card's calendar
│                              (`reduceHourlyToDays`, ADR-0030).
│                              Both sources emit entries in canonical
│                              units (ADR-0035: °C, mm, m/s, hPa),
│                              converted from the sensor's or the
│                              weather entity's unit; the condition
│                              classifier reads them without a unit.
│                              Also hosts `fetchPressure3hDelta` +
│                              `PressureDeltaCache` for the live
│                              pressure-trend row.
│
├── condition-classifier.ts    Pure decision-tree classifier — feed it
│                              temp/humidity/wind/lux/precip and it
│                              returns one of HA's weather condition
│                              IDs. Day / hour period dispatch. Also
│                              exports `clearSkyLuxAt` (clear-sky lux
│                              reference used by the live rows).
│
├── precip-rate.ts             (v2)  Live precipitation-rate derivation
│                              from a cumulative rain counter. Keeps a
│                              15-min sliding sample buffer and divides
│                              Δvalue by wall-clock Δtime so the rate
│                              decays to zero when ticks stop.
│
├── pressure-trend.ts          (v2)  Pressure-tendency classifier for
│                              the live-panel pressure row. 5-class WMO
│                              3-hour scheme; hard-coded thresholds.
│
├── dew-point-comfort.ts       (v2)  Dew-point comfort classifier for
│                              the live-panel dew-point row. Five
│                              first-match-wins bands (Raureif > Nebel
│                              > Schwül > Tau > Komfort).
│
├── sun-strength.ts            (v2)  Sun-strength classifier for the
│                              live-panel sun row — merges UV index +
│                              illuminance into a cloud-aware sun/moon
│                              icon; WHO 5-tier UV bands. Pure.
│
├── location.ts                (v3.0)  The card's place: `location`
│                              parse, coordinates and elevation
│                              resolution (card location first, Home
│                              Assistant's home otherwise) and
│                              `resolveCardTimeZone` (ADR-0030). Pure.
│
├── moon.ts                    (v2.3)  Moon astronomy for the live
│                              panel's moon line (ADR-0022): illuminated
│                              fraction + waxing/waning, moonrise/set,
│                              next-event scan, and the SVG terminator
│                              path for the dynamically drawn disc.
│                              Meeus/suncalc low-precision series, no
│                              entity, no dependency. Pure.
│
├── attributes-layout.ts       (v2.5)  Attribute-row layout (ADR-0025):
│                              the row-token vocabulary, the default
│                              three-column arrangement, the resolver
│                              (explicit `attributes_layout` wins, else
│                              default filtered by show_*), the shared-
│                              line map, and the editor's insert /
│                              remove helpers. Pure; live-panel/attributes
│                              maps the resolved tokens onto the rows.
│
├── live-panel/                (v3.0, #449)  Live-panel row renderers
│                              (ADR-0010 as module functions): climate,
│                              zero-degree, sun/moon and wind rows, the
│                              attribute composer, the forecast wind row
│                              and the sources-popup value text. Plain
│                              functions over one `LivePanelCtx`
│                              (context.ts) that main.ts builds in
│                              `_liveCtx()`; link callbacks keep event
│                              wiring in main.ts. context.ts also holds
│                              `formatEntityNumber`, the one "format like
│                              HA formats entity X" helper. Never imports
│                              main.ts (`live-panel-no-uplevel`).
│
├── render/                    (v3.x, #472)  Card-section renderers
│                              (ADR-0010 pattern, ADR-0034): plain
│                              functions over small contexts that
│                              main.ts builds per render.
│   ├── forecast-block.ts      Forecast block: chart container, deferred
│   │                          / real per-column rows (ADR-0016), mode
│   │                          toggle, scroll controls, scroll timeline,
│   │                          loading skeleton.
│   ├── banners.ts             Error and config-warning bands, the
│   │                          availability hint, the onboarding and
│   │                          no-weather placeholder cards.
│   ├── debug-panel.ts         `debug: true` diagnostics and the
│   │                          empty-column reasons.
│   ├── source-lines.ts        Sources popup content (ADR-0031): shown
│   │                          live keys, one line per value with its
│   │                          origin, alert state, the chart legend.
│   └── scroll-position.ts     Initial "scroll to now" target and the
│                              day-pager realignment, from measured
│                              sizes. Never imports main.ts, the
│                              controllers or the DOM-behaviour modules
│                              (`render-no-uplevel`).
│
├── next-rain.ts               "Next rain" live row: reads the
│                              radar nowcast schema (`at`, `source`,
│                              `checked_until`) and formats the
│                              countdown card-side. Pure.
│
├── precip-kind.ts             (#603)  Rain, sleet or snow for the
│                              next-rain row: station temperature
│                              against the classifier's snow thresholds,
│                              then the hourly forecast. Pure. The daily
│                              view gets its hours from a second, hourly
│                              subscription in data-source-controller.ts,
│                              opened for the next-rain row or the daily
│                              forecast columns; it never feeds the chart
│                              data or its caches.
│
├── precip-shares.ts           (#604)  Rain / sleet / snow shares per
│                              precipitation column: forecast days from
│                              the hourly forecast's symbols, past days
│                              from the station's hourly temperature
│                              (set by data-source.ts as `precip_shares`).
│                              Pure. chart/plugins/precip-pattern.ts draws
│                              them as stripes (sleet) and dots (snow)
│                              over the bar, from the `afterBarsDraw`
│                              hook (below the lines and labels).
│
├── zero-degree-trend.ts       (#333)  Zero-degree rows: 48 h trend of
│                              the 0 °C isotherm and the snow line
│                              relative to the location, and the hour it
│                              reaches or leaves the site (#605). Pure,
│                              metres.
│
├── live-source.ts             (ADR-0031)  Provenance of each live
│                              value (station / stale / weather) and the
│                              source labels the info popup shows.
│
├── sources-popup.ts           (ADR-0031)  Data-sources popup behind the
│                              ⓘ button: one line per live value plus
│                              the chart legend (chart-legend.ts, pure),
│                              and the Copy diagnostics / Download
│                              buttons (clipboard, Blob link).
│
├── diagnostics.ts             (#586)  Support export of the popup:
│                              versions, config (location rounded to
│                              0.1°), sensors, weather field names,
│                              source state (reuses debug-panel.ts),
│                              sunshine estimate. Pure, no DOM, no
│                              network.
│
├── popup-shell.ts             Shared overlay shell of both popups:
│                              backdrop, close, Escape, Tab trap, focus
│                              return, mounted outside ha-card.
│
├── weather-code-map.ts        WMO weather code → HA condition lookup for
│                              the Open-Meteo past block (ADR-0009).
│
├── zero-degree-popup.ts       Popup behind the zero-degree rows
│                              (#330): parses the 48 h sensor's
│                              `forecast` attribute, builds a small
│                              uPlot line chart in a plain-DOM overlay
│                              mounted in the shadow root (outside the
│                              `.card` container, whose containment
│                              would pin `position: fixed`). One
│                              instance per card, closed from the
│                              TeardownRegistry on disconnect.
│
├── forecast-utils.ts          Pure helpers: hourlyTempSeries,
│                              normalizeForecastMode, startOfTodayMs,
│                              filterMidnightStaleForecast,
│                              aggregateThreeHourCalendar, the forecast-fetch
│                              key/equality helpers + the v1.0.2
│                              midnight-transition guards.
│
├── format-utils.ts            Pure helpers for color parsing,
│                              separator-position algebra,
│                              computeInitialScrollLeft.
│
├── sunshine-source.ts         attachSunshine + overlayFromOpenMeteo —
│                              tags every forecast entry with a daily
│                              or hourly sunshine value.
│
├── precip-probability.ts      (v2.8)  Chance-of-rain overlay for the
│                              precip pill (ADR-0027): keeps the weather
│                              entity's precipitation_probability, fills
│                              gaps from Open-Meteo by date / hour, and
│                              tells main.ts whether the fallback fetch
│                              is needed at all. Forecast entries only —
│                              measured columns never get one. Pure.
│
├── openmeteo-source.ts        Open-Meteo API fetcher with localStorage
│                              caching, abortable on disconnect.
│
├── scroll-ux.ts               Wraps the .forecast-scroll-block: drag-
│                              to-scroll, indicator chevrons, jump-to-now
│                              button, scroll-date overlays.
│                              setupScrollUx(card) returns a teardown.
│
├── action-handler.ts          Pointer-based tap / hold / double-tap
│                              detection on ha-card + dispatcher
│                              (more-info, navigate, url, toggle,
│                              perform-action, assist, fire-dom-event).
│                              setupActionHandler(card) + runAction.
│
├── teardown-registry.ts       Lifecycle-cleanup primitive: push on
│                              setup, drain on disconnect. The card and
│                              the DataSourceController each own one.
│
├── const.ts                   weatherIcons / cardinal-direction tables,
│                              MIN_HA_VERSION + isHaVersionBelow (v2
│                              HA-version compatibility check).
│
├── locale.ts                  Locale registry + on-demand loader. Only
│                              English is eager (guaranteed fallback);
│                              every other language is a lazy chunk.
│
├── locale-types.ts            Shared locale types, split into their own
│                              file so per-language tables can import
│                              them without forming a dependency cycle.
│
├── locales/                   23 per-language string tables, one file
│                              each (de.ts, fr.ts, …). Lazy-loaded
│                              chunks — only the user's language is
│                              fetched at runtime.
│
├── icons/                     MDI path strings for the inline icon
│                              sprite (ADR-0018); compiled into the bundle.
│
├── utils/
│   ├── safe-query.ts          shadowRoot?.querySelector helper.
│   ├── numeric.ts             parseNumericSafe — returns null instead
│   │                          of NaN on un-parseable input.
│   ├── intl-cache.ts          (v2)  Process-wide cache of
│   │                          Intl.DateTimeFormat / NumberFormat
│   │                          instances keyed by (language, options).
│   ├── resolve-css-var.ts     (v2)  Expands a `var(--token, fallback)`
│   │                          string against computed style for the
│   │                          chart colour path; pass-through for
│   │                          plain colour literals.
│   ├── theme-tokens.ts        (v2)  Caches the HA theme CSS custom
│   │                          properties the chart re-reads on every
│   │                          redraw; a MutationObserver on <html>
│   │                          invalidates the cache on theme switch.
│   ├── units.ts               Units table per quantity: canonical unit,
│   │                          factors, spellings, decimals (ADR-0035).
│   ├── availability-grace.ts  (#213)  Grace-period bookkeeping for
│   │                          unavailable sensors (in grace vs overdue).
│   ├── fetch-signal.ts        Abort signal + 15 s timeout for the
│   │                          Open-Meteo requests.
│   ├── safe-storage.ts        Guarded localStorage access (blocked
│   │                          storage returns null instead of throwing).
│   ├── solar.ts               Solar declination for the clear-sky and
│   │                          day-length estimates.
│   ├── shared-requests.ts     (v2.2)  Module-level request dedup —
│   │                          identical recorder / Open-Meteo calls
│   │                          from sibling cards collapse into one
│   │                          roundtrip (ADR-0020). Results are
│   │                          shared references; never mutate.
│   ├── series-cache.ts        (v2.2)  Versioned localStorage
│   │                          stale-while-revalidate cache for the
│   │                          station / forecast series — instant
│   │                          paint after reload (ADR-0020).
│   └── time-zone.ts           (v2.7)  `Calendar`: day / hour math in
│                              one IANA zone (ADR-0030). Each card owns
│                              one (server zone) and passes it to every
│                              module that cuts days or formats times;
│                              no page-wide zone. `calendarFor` /
│                              `serverCalendar` memoize one immutable
│                              instance per zone; `cardCalendar`
│                              (location.ts) resolves a card's zone.
│                              Replaces Date's local getters.
│
├── chart/
│   ├── orchestrator.ts        buildForecastChart(inputs) — pure inputs
│   │                          (target, config, canonical data, counts,
│   │                          the card's display units, theme host) in,
│   │                          assembles datasets + plugins, calls
│   │                          buildChart and returns the chart handle.
│   │                          toDisplayData is the one place the chart
│   │                          converts: temperature and precipitation go
│   │                          into the display units once, so line, bars,
│   │                          axes and labels share one unit (ADR-0035).
│   │                          Never touches the card; a failure comes
│   │                          back as ChartBuildError tagged 'compute' or
│   │                          'init' (#452).
│   │
│   ├── draw.ts                uPlot instance builder — buildChart(ctx,
│   │                          opts) returns a configured uPlot chart
│   │                          (replaced the Chart.js builder, ADR-0012).
│   │
│   ├── plugins.ts             Barrel re-export of the five chart
│   │                          plugin factories under plugins/.
│   │
│   ├── plugins/               Per-plugin source: _shared.ts (the
│   │                          ChartLike contract), separator.ts,
│   │                          daily-tick-labels.ts, precip-label.ts,
│   │                          sunshine-label.ts, temp-labels.ts.
│   │
│   ├── sanitize.ts            (v2)  Pure defensive sanitisers for the
│   │                          chart data path — drop null/malformed
│   │                          forecast entries before they reach the
│   │                          chart. Never throws.
│   │
│   ├── skeleton.ts            (v2)  Loading placeholder rendered in
│   │                          place of the chart while data sources
│   │                          are still firing — a CSS shimmer sweep
│   │                          that reserves the chart's vertical
│   │                          space so the swap doesn't reflow.
│   │
│   └── styles.ts              cardStyles({...}) — returns the CSS
│                              string for the card's <style> block.
│
├── editor/                    (v1.9 reorg)  Editor render partials.
│   │                          Sections cluster by user intent rather
│   │                          than by technical concern — see ADR-0005.
│   ├── types.ts               Shared types: EditorLike, EditorContext,
│   │                          TFn.
│   ├── expansion-panel.ts     Shared <ha-expansion-panel> wrapper for
│   │                          the collapsible sections (ADR-0023):
│   │                          icon + title + state summary + reset
│   │                          button in the header.
│   ├── section-keys.ts        Per-section config-key inventories the
│   │                          reset buttons delete. A CI drift guard
│   │                          (tests/defaults.test.js) keeps this in
│   │                          sync with the section schemas.
│   ├── render-location.ts     (v3.0)  "Location" panel, first in
│   │                          the editor: home shown, *Use another
│   │                          location* switch, place search, map,
│   │                          elevation / zone fields.
│   ├── location-lookup.ts     (v3.0)  Open-Meteo geocoding and
│   │                          elevation / zone lookups, run on a
│   │                          button click in the editor only.
│   ├── render-basics.ts       Basics (always visible, no panel): mode,
│   │                          chart type, title, weather_entity.
│   ├── render-sensors.ts      "Sensoren" panel. Past-data source
│   │                          dropdown (station sensors vs Open-Meteo
│   │                          history) + sensor pickers in a 2-column
│   │                          grid (ha-form, ranked auto-detect).
│   ├── render-chart.ts        "Diagramm" panel. Time range grids,
│   │                          chart-rows multi-select, appearance.
│   ├── render-live-panel.ts   "Live-Anzeige" panel. Main-panel gate +
│   │                          element multi-select + clock dropdown;
│   │                          attributes gate + pills + layout board.
│   │                          The pills read from / write into
│   │                          `attributes_layout` when one is set.
│   ├── layout-board.ts        (v2.5)  Attribute-row layout board
│   │                          (ADR-0025): drop zones per column,
│   │                          pointer-event drag with a preview
│   │                          layout + body-level ghost, arrow-key
│   │                          moves. Pure helpers (previewLayout,
│   │                          dropTargetFor, moveToken) + one render
│   │                          function.
│   ├── render-units.ts        "Einheiten" panel (localized labels).
│   └── render-tap.ts          "Aktionen" panel. Tap / hold /
│                              double-tap selectors.
│
└── weather-station-card-editor.ts   LitElement editor host. Owns
                               mutator methods (_valueChanged,
                               _sensorsChanged, _setMode, _setPastSource,
                               _setClockMode, _applyTogglePaths,
                               _applyAttributeToggles,
                               _setAttributesLayout, _resetSection,
                               _renderSunshineAvailabilityHint, etc.);
                               render() delegates to the seven partials
                               above. Lazy-loaded as its own chunk
                               (ADR-0013).
```

### Module dependency graph

```mermaid
graph TD
    main[main.ts]
    main --> defaults[defaults.ts]
    main --> cfgval[config-validation.ts]
    main --> data[data-source.ts]
    main --> classifier[condition-classifier.ts]
    main --> fcutils[forecast-utils.ts]
    main --> fmtutils[format-utils.ts]
    main --> sunshine[sunshine-source.ts]
    main --> openmeteo[openmeteo-source.ts]
    main --> scroll[scroll-ux.ts]
    main --> action[action-handler.ts]
    main --> liverows[precip-rate / pressure-trend / dew-point-comfort / sun-strength]
    openmeteo --> wmo[weather-code-map.ts]
    main --> orchestrator[chart/orchestrator.ts]
    main --> ctrl[data-source-controller.ts]
    ctrl --> data
    ctrl --> openmeteo
    ctrl --> pipeline
    ctrl --> pastsrc
    ctrl --> location
    ctrl --> readings
    ctrl --> teardown[teardown-registry.ts]
    main --> teardown
    main --> moon[moon.ts]
    main --> nextrain[next-rain.ts]
    main --> zdpopup[zero-degree-popup.ts]
    zdpopup --> popupshell[popup-shell.ts]
    main --> srcpopup[sources-popup.ts]
    srcpopup --> popupshell
    main --> legend[chart-legend.ts]
    pipeline --> precipprob[precip-probability.ts]
    zdpopup --> zdtrend
    main --> livepanel[live-panel/*]
    main --> render[render/*]
    render --> livepanel
    render --> legend
    render --> skeleton
    render --> sanitize
    main --> precipctrl[precip-rate-controller.ts]
    precipctrl --> liverows
    livepanel --> moon
    livepanel --> zdtrend[zero-degree-trend.ts]
    livepanel --> liverows
    readings --> livesrc
    main --> skeleton[chart/skeleton.ts]
    main --> styles[chart/styles.ts]
    main --> locale[locale.ts]
    main --> const[const.ts]
    main --> utils[utils/*]
    main -. lazy import .-> editor[weather-station-card-editor.ts]
    editor --> defaults
    editor --> editorTypes[editor/types.ts]
    editor --> editorParts[editor/render-*.ts + section-*.ts]
    editorParts --> editorTypes
    editor --> location[location.ts]
    editor --> lookup[editor/location-lookup.ts]
    main --> location
    main --> pipeline[forecast-pipeline.ts]
    pipeline --> pastsrc[past-source.ts]
    pipeline --> sunshine
    pipeline --> fcutils
    editor --> pastsrc
    main --> readings[sensor-readings.ts]
    readings --> livesrc[live-source.ts]
    main --> match[sensor-match.ts]
    editorParts --> match
    main --> cardcfg[card-config.ts]
    cardcfg --> defaults
    cfgval --> defaults
    locale -. lazy import .-> locales[locales/*.ts]
    locale --> localeTypes[locale-types.ts]
    sunshine --> openmeteo
    data --> classifier
    liverows --> classifier
    orchestrator --> draw[chart/draw.ts]
    orchestrator --> plugins[chart/plugins.ts]
    orchestrator --> sanitize[chart/sanitize.ts]
    orchestrator --> fcutils
    orchestrator --> fmtutils
    orchestrator --> sunshine
    orchestrator --> themeUtils[utils/theme-tokens.ts + resolve-css-var.ts]
    plugins --> fmtutils
    scroll --> utils
    action --> utils
```

## Lifecycle

The card is a Lit reactive element. The interesting hooks:

```
static assertConfig(config)
  └─ structural pre-flight check — throws so HA falls back to the
     YAML editor instead of trying (and failing) to render the
     visual editor against an invalid config.

setConfig(config)
  ├─ normalizeConfig(config) — DEFAULTS merged, days / forecast_days
  │     normalised once (card-config.ts)
  ├─ validateConfig(config) — advisory; problems queued for the
  │     error banner, never blocks the render
  ├─ invalidation flags reset
  └─ mode-aware required-key validation
     (station mode → sensors.temperature; forecast → weather_entity)

set hass(hass)               ← v1.9.x: 12-line orchestrator (ADR-0007)
  ├─ this._hass / _sources.syncCalendar / language
  ├─ entity-delta gate (ADR-0017): nothing watched changed →
  │     _sources.setHass(hass) and return
  ├─ sun
  ├─ _extractSensorReadings(hass)
  │     Phase 1 — sensor entity reads (value, unit, canonical),
  │     weather_entity attribute fallback for forecast-only mode,
  │     display units (ADR-0035). Stores this._readings, mutates
  │     this.<reading> + this.unitTemperature / unitPressure / unitSpeed.
  ├─ _classifyLiveCondition(hass)
  │     Phase 2 — minute-memoized classifier + synthesized weather
  │     stand-in. Same classifier as forecast columns, fed with
  │     instantaneous values + an instantaneous clear-sky reference.
  └─ _sources.sync(hass)       (DataSourceController, #452)
        Phase 3 — subscribe / unsubscribe MeasuredDataSource and
        ForecastDataSource to match show_station / show_forecast,
        scan for missing sensor entities. Symmetrical to the
        controller's hostDisconnected teardown.

constructor()
  └─ _sources = new DataSourceController(this)   ← host.addController

connectedCallback()
  ├─ schedules attachResizeObserver
  └─ controller.hostConnected — registers the source teardowns

firstUpdated()
  └─ measureCard → drawChart  (skeleton shown until first data lands)

updated(changedProperties)
  ├─ setupActionHandler(this)        ← idempotent on stable ha-card
  ├─ _maybeApplyInitialScroll(...)
  ├─ setupScrollUx(this)             ← idempotent on stable wrapper
  └─ if config changed:
       _sources.invalidate(oldConfig) — tears down a stale source and
       restores cached data for the new mode; on true the card re-enters
       `set hass` to resubscribe at once

data callbacks (from sources, inside the controller):
  _sources.stationData / forecastData ← event.forecast
  └─ host.onSourceData() → _refreshForecasts()
       ├─ _sources.ensureOpenMeteo() → planSources (the source plan)
       ├─ buildForecastEntries(station, plan) — slice, midnight guard,
       │   de-overlap, entity sunshine, Open-Meteo / estimate overlays
       └─ measureCard → drawChart
            └─ buildForecastChart(inputs) → this.forecastChart

disconnectedCallback()
  ├─ controller.hostDisconnected — station / forecast / Open-Meteo
  │     teardown, grace timer
  ├─ detachResizeObserver
  ├─ _teardownInitialScrollObserver
  ├─ _scrollUxTeardown / _actionHandlerTeardown
  └─ clearInterval(this._clockTimer)
```

`render()` is wrapped so a thrown section never blanks the card: each
sub-section renders through `_safeSection(...)`, which records the cause
into `_sectionError` and lets `renderErrorBanner()` surface a degraded
banner instead of Lit aborting into a white card (v2 graceful-
degradation slice). With `debug: true` in YAML, `renderDebugPanel()`
appends a diagnostics panel showing the resolved entities, the chosen
render mode, and why a column came up empty.

The phase tag comes back on the error: `buildForecastChart` rethrows
any failure as `ChartBuildError` with `phase` `'compute'` or `'init'`
(the card tags a throwing `computeForecastData` as `'compute'` too).
The catch block in `main.ts` `drawChart()` reads it to label the error
banner, `'draw'` for anything untagged — useful when the error message is generic
and you need to know whether the crash was during data shaping vs.
chart init vs. plugin draw. `_refreshForecasts` follows the same
safe/unsafe split (`_refreshForecasts` → `_refreshForecastsUnsafe`).

## Data flow

The render layer always reads from `this.forecasts` — a single array
of merged station + forecast entries. Every entry has:

```ts
{
  datetime: ISOString,             // midnight of the day, local
  temperature: number | null,      // daily max
  templow: number | null,          // daily min
  precipitation: number | null,    // mm or in (depending on length unit)
  wind_speed: number | null,       // mean
  wind_gust_speed: number | null,  // daily max
  wind_bearing: number | null,     // mean degrees
  pressure: number | null,
  humidity: number | null,
  uv_index: number | null,
  condition: string,               // HA condition ID
  sunshine?: number | null,        // hours of sunshine for the day
  day_length?: number | null,      // hours from sunrise to sunset
}
```

`_refreshForecasts` is the single concatenation point; the merge
itself is pure (`src/forecast-pipeline.ts`):

```js
const plan = this._sources.ensureOpenMeteo();  // planSources(config, forecastData, calendar)
// plan.forecastSlice: midnight-guarded, cut to forecast_days
const { entries, stationCount, forecastCount } =
  buildForecastEntries(this._sources.stationData, { plan, calendar, hass, openMeteo, location });
this.forecasts = entries;
```

The two midnight-transition guards (added in v1.0.2) handle the corner
case where station's "today" bucket is empty (recorder hasn't
aggregated yet) and forecast's first entry is still labeled "yesterday"
(weather integration's daily forecast hasn't refreshed).

Before the merged array reaches the chart, `chart/sanitize.ts` drops
entries that cannot be drawn (null entries, missing `datetime`, NaN
numerics) so a malformed upstream shape degrades gracefully instead of
blanking the card.

## How chart labels are rendered

uPlot has no datalabels-plugin ecosystem, so **every** value label on
the chart is a custom plugin that draws directly to the canvas:

- `temp-labels.ts` — the temperature numbers above / below the line
  points (`forecast.style: 'style2'`). Replaces the
  `chartjs-plugin-datalabels` configuration from the pre-uPlot era.
- `precip-label.ts` — the precipitation amount, rendered with the
  number at base font size and the unit suffix at half size (a single
  datalabels label could never carry two font sizes — that constraint
  is now moot since all labels are custom anyway).
- `sunshine-label.ts`, `daily-tick-labels.ts`, `separator.ts` — the
  sunshine value, the daily tick captions, and the station/forecast
  boundary line.

All five plugins consume a Chart.js-shaped `ChartLike` object
(`scales.x.getPixelForTick`, `ctx`, `chartArea`, `getDatasetMeta`).
uPlot exposes none of that directly — `chart/draw.ts` builds a thin
shim from the uPlot instance at draw time and runs each plugin against
it. Keeping that contract stable across the Chart.js → uPlot swap
(ADR-0012) meant the plugin files and their unit tests carried over
unchanged; the shim costs about one object per plugin per frame.

## Build pipeline

```
npm run lint       →  eslint src tests-e2e   (ESLint 10 flat-config)
npm run typecheck  →  tsc --noEmit
npm run test       →  vitest run             (1,975 tests across 90 files)
npm run depcheck   →  depcruise src          (architecture rules)
npm run rollup     →  rollup -c              (ESM code-split, dist/)
npm run build      =  lint + typecheck + test + rollup
```

Rollup outputs an **ESM code-split bundle** (ADR-0013): a stable
`dist/weather-station-card.js` facade that re-exports the content-
hashed `main-<hash>.js` entry chunk, plus a lazily-imported editor
chunk and 23 lazily-imported per-language locale chunks.
`preserveEntrySignatures: 'strict'` in `rollup.config.mjs` is load-
bearing — without it the hashed chunks import the entry directly and
collide with HACS's `?hacstag=` cache-buster query, breaking
`customElements.define`.

A small inline `injectCardVersion` plugin (since v1.9.x — see ADR-0006)
replaces the literal `'__CARD_VERSION__'` in `src/main.ts` with the
version from `package.json`, so the console banner on card load stays
in sync with the released version with no manual bump.

CI (`.github/workflows/build.yml`) runs the same chain on every push,
extended with these gates:

- **Security audit**: `npm audit --omit=dev --audit-level=high` blocks
  the build on high/critical advisories in runtime dependencies; the
  full audit (dev tooling included) only reports. Fixes come as
  Dependabot PRs (`.github/dependabot.yml`, weekly, 7-day cooldown).
- **Lint**: ESLint 10 with `typescript-eslint`, `eslint-plugin-lit`,
  `eslint-plugin-sonarjs`. Zero errors required; complexity warnings
  tracked as an accepted refactoring backlog (see `eslint.config.mjs`
  and `docs/QUALITY-GATES.md`). Each rule starts as `warn` while
  legacy hot-spots exist and is promoted to `error` once it reaches
  zero violations.
- **Coverage gate at ≥ 80 %** (statements, branches, functions, lines)
  for the leaf modules listed in `vitest.config.js`. `main.ts` and the
  editor host are out of coverage scope — covered by Playwright.
- **Architecture rules**: `dependency-cruiser` enforces no-circular,
  no-orphans, and module boundaries (`src/chart/`, `src/editor/`,
  `src/utils/` may not uplevel-import).
- **Bundle budget** (CI-enforced since v1.10, #111). Tripping it
  signals a tree-shaking regression or an accidental large dep.
- **Perf regression gate**: `scripts/perf-gate.cjs` compares the
  per-scenario median cold-mount timing from
  `tests-e2e/perf-render-time.spec.ts` against `perf-baseline.json`
  plus a +25 % tolerance (ADR-0014). While `perf-baseline.json` carries
  `"placeholder": true` the gate is **warn-only** — it prints the
  measured medians so the first `master` run can pin real GHA numbers.
- **Steady-state perf spec**: `tests-e2e/perf-steady-state.spec.ts`
  asserts the entity-delta gate (ADR-0017) — zero Lit update passes and
  zero uPlot redraws across 50 hass ticks where no watched entity
  changed, plus the inverse guard that a watched-entity tick still
  updates. Counter assertions gate; timing output is advisory only.
- **CodeQL** (`security-extended` queries) on every PR + weekly
  schedule, covering JS/TS security smells ESLint doesn't catch.
- **SonarCloud** (`.github/workflows/sonarcloud.yml`) reads the Vitest
  LCOV output and reports Cognitive Complexity, Code Smells, Security
  Hotspots, and Coverage trend. Advisory only — not a required check.
- **E2E + visual regression**: Playwright render-mode, editor, mobile-
  layout and scroll specs, with PNG baselines pinned to the GHA runner
  (ADR-0003).
- On tag pushes, verifies `package.json` version matches the tag,
  builds `dist/` from the tagged commit and attaches every
  `dist/*.js` to the release (`dist/` is not committed, ADR-0032).

`permissions: contents: write` is set at job level so the release action
can attach the bundle.

The `master` branch is protected: PRs only, with `build` and
`Analyze (javascript-typescript)` required-green before merge,
linear history enforced, force-push and deletion blocked.

## Distribution

HACS pulls the latest GitHub release. The card ships as an ESM code-
split bundle (ADR-0013):

- `weather-station-card.js` — the stable filename the Lovelace
  resource URL points at; a thin facade re-exporting the hashed entry.
- `main-<hash>.js` — the actual card code.
- `weather-station-card-editor-<hash>.js` — the visual editor, fetched
  only when the user opens it.
- `<lang>-<hash>.js` — 23 per-language locale chunks, fetched on
  demand; only the user's language is loaded.

Home Assistant serves each file precompressed (`.js.gz`) when the
browser supports gzip. After a local deploy to a test HA instance,
regenerate the `.gz` or HA keeps serving the stale compressed version.
Cache-busting goes through the resource URL's `?hacstag=` query — see
[`LOCAL-TESTING.md`](LOCAL-TESTING.md) (and the maintainer's local
`CLAUDE.local.md`) for the deploy recipe.

## Testing scope

What's tested (Vitest, `tests/*.test.js`, **1,975 tests across 90
files**):

- `condition-classifier.ts` — every decision-tree branch, threshold
  edges, override merging, per-period (daily / hourly) thresholds.
- `data-source.ts` — `bucketPrecipitation` for all three state-class
  paths, `_buildForecast` / `_buildHourlyForecast` chronology / shape /
  live-fallback, both data-source classes' subscribe / error / dispose,
  the 3-hour pressure-delta fetch; `card-calendar-days.test.js` covers
  the hour-to-day reduction (other zone, DST, half-hour zone) and the
  daily forecast day keys.
- `config-validation.ts` — unknown key, wrong type, typo suggestion,
  valid config passes clean.
- `format-utils.ts`, `forecast-utils.ts` — colour parsers, separator
  algebra, scroll positioning, tick selection, midnight guards.
- `sunshine-source.ts`, `openmeteo-source.ts` — attach + URL-build +
  parse paths.
- `chart/plugins/*` — every plugin factory (separator, dailyTickLabels,
  precipLabel, sunshineLabel, tempLabels).
- `chart/sanitize.ts` — every malformed-shape drop path.
- `chart/skeleton.ts` — placeholder shape + space reservation.
- `scroll-ux.ts`, `action-handler.ts`, `teardown-registry.ts` — the
  extracted interaction modules.
- `data-source-controller.ts` — source create / keep / drop, callbacks
  and their identical-payload guard, invalidate + lazy cache, calendar
  change, Open-Meteo gating, pressure delta, availability grace timer,
  teardown on disconnect (driven through a plain host object).
- `chart/orchestrator.ts` — `buildForecastChart` inputs → chart options
  and the ChartBuildError phases (buildChart stubbed).
- `render/*` — forecast block branches, timeline segments, banners,
  debug panel, sources-popup lines and legend, scroll-position math
  (`tests/render-modules.test.js`).
- `precip-rate-controller.ts` — derive, persist, decay tick, stop and
  disconnect, driven through a plain host object.
- The live-row classifiers — `precip-rate.ts`, `pressure-trend.ts`,
  `dew-point-comfort.ts`, `sun-strength.ts`.
- `utils/*` — safe-query, numeric, intl-cache, resolve-css-var,
  theme-tokens, units, shared-requests, series-cache, time-zone.
- `defaults.ts` — DEFAULTS shape + schema-drift CI test (issue #93).
- Editor mutator methods (`tests/editor.test.js`) + per-partial
  render smoketests + the `section-keys.ts` schema-drift guard
  (`tests/editor-schema.test.js`).
- Debug panel (`tests/debug-panel.test.js`).

CI gates statement / branch / function / line coverage at **80 %**
(vitest v8 provider) for the modules in `vitest.config.js`.

What's intentionally **not** unit-tested (covered by Playwright E2E
since v1.3 — issue #14):

- `main.ts` Lit lifecycle — framework contract (LitElement spec).
- uPlot render output — it's a canvas; asserting pixels is brittle in
  unit tests. Playwright visual regression covers it.
- Editor render() integration — the mutator methods + per-partial
  smoketests cover the config-shape and structure; the host's full
  render() is a Playwright concern.
- Pointer / touch gesture sequences — the macrotask vs. microtask
  ordering only manifests in a real browser.

If you're adding logic that crosses these boundaries, prefer extracting
the decision into a pure helper and testing it there.

## Future-friendly directions

The current design supports several near-term extensions without rework:

- **New data source type** — implement `subscribe(cb) → unsubscribe`
  emitting the forecast shape; merge logic in `_refreshForecasts`
  already concatenates arbitrary segments.
- **New metric on the chart** — add the field to `_buildForecast`, then
  a new dataset assembly in `chart/orchestrator.ts`. The plugins read
  from the chart-meta generically.

Things that would require structural work:

- **Per-bar widths or non-uniform column spacing.** Tried during v0.5
  development and reverted; revisit only with a clear UX contract.
- **Sub-hour granularity.** Daily and hourly are both supported as of
  v0.8. Going finer would need a new bucket-size primitive in
  `bucketPrecipitation` and likely a different chart layout.

## Architecture decision records

Substantial architectural decisions are captured under `docs/adr/`. The
template (`docs/adr/template.md`) follows the Nygard format. Existing
records:

- **0001** dist committed for HACS distribution (superseded by 0032)
- **0002** Sunshine-duration tier policy
- **0003** E2E baselines pinned to GHA runners
- **0004** TypeScript strict for leaf modules, `any` at the HA boundary
- **0005** Editor partial reorg (user-intent clustering, 7 sections)
- **0006** Build-time `__CARD_VERSION__` injection via Rollup
- **0007** `set hass` 3-phase decomposition
- **0008** DEFAULTS as single source of truth (`src/defaults.ts`)
- **0009** Lookup-table pattern for unit conversions
- **0010** Group-renderer pattern for conditional template blocks
- **0011** Track `package-lock.json` for reproducible builds
- **0012** Chart library — uPlot replaces Chart.js
- **0013** ESM output with content-hashed chunks for lazy editor
- **0014** Cold-mount perf regression gate in CI
- **0015** Open-Meteo as a no-station data source
- **0016** Two-phase forecast render (rows deferred past first paint)
- **0017** Entity-delta gate in `set hass` + non-reactive `_hass`
- **0018** In-bundle SVG sprite for the per-column forecast rows
- **0019** Virtualized chart canvas
- **0020** Cross-card request dedup and persistent caches
- **0021** 'today' mode as a day pager over 3-hour blocks
- **0022** Computed moon line
- **0023** Editor expansion panels with state summaries
- **0024** Toggle pills for editor multi-selects
- **0025** Attribute row layout as a list of columns
- **0026** Calendar math follows the HA server's time zone
- **0027** Chance of rain: weather entity first, Open-Meteo as fallback
- **0028** Sunshine bar: weather entity first, Open-Meteo as fallback
- **0029** Agent guardrails and CI conventions from repo-standard
- **0030** Per-card calendar
- **0031** Provenance of live values
- **0032** Build `dist/` only in the release job
- **0033** Data-source lifecycle as a Lit ReactiveController, pure chart builder
- **0034** Render path as module functions, precip-rate derivation as a controller

Add a new ADR when a decision is hard to reverse, surprising without
context, *and* the result of a real trade-off — see
[`docs/adr/README.md`](docs/adr/README.md) for the AND-of-three test.
