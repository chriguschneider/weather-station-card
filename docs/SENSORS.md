# Sensors — setup recipes

Most sensors just need their entity ID under `sensors.*`. Two have additional considerations: precipitation (cumulative vs. rate) and sunshine duration (Open-Meteo integration).

→ Back to [README](../README.md)

## Setting up a precipitation sensor

The precipitation bars show **mm of rain per day**, not running totals.
Most weather-station integrations (Ecowitt, Pirateweather, BTHome,
ESPHome `pulse_meter`, …) expose a cumulative `total_increasing` counter
in mm — plug it into `sensors.precipitation` and the daily values come
out right. The data layer also accepts `total` counters and `measurement`
sensors that already represent "today's rain" (e.g. via a daily
`utility_meter`).

Note: for the **live "now" condition icon** to show rain, the card needs
a *rate*. Either the `sensors.precipitation` unit itself is a rate
(`mm/h`, `mm/hr`, `mm/hour`, `in/h`), or you wire a separate rate entity
into [`sensors.precipitation_rate`](#station-exposes-rate-and-total-separately).
A cumulative counter alone still feeds the daily chart correctly, but the
live icon falls through to cloud/wind/fog. See
[CONDITIONS.md → Precipitation in the live condition needs a *rate* unit](CONDITIONS.md#precipitation-in-the-live-condition-needs-a-rate-unit)
for the mechanic.

### Live precipitation rate from a cumulative sensor

If your weather station only exposes a cumulative `mm` counter
(Ecowitt `*_precipitation`, BTHome `*_rain_total`, similar
0.1 mm tipping buckets), point `sensors.precipitation` at the
cumulative sensor directly — **the card derives the live `mm/h` rate
itself**. No HA-side helper required.

How it works:

- The card keeps a 15-minute mini-buffer of recent samples per entity,
  persisted to `localStorage` so the rate is available immediately
  after a hard reload.
- Rate is computed as `(latest − anchor) / (now − anchor)` using a
  sliding 3-sample anchor and a `now`-driven denominator. The
  denominator advances with wall-clock time even between sensor ticks,
  so the rate decays smoothly toward 0 during dry spells.
- Counter resets (midnight `*_rain_today` rollover, utility-meter
  resets, device reboots) are detected via monotonicity scan and the
  rate is computed only from the post-reset suffix.

The attribute-row **precipitation cell** (`show_precipitation: true`)
shows the derived value as `mm/h` with a rate-driven icon
(`water-off` / `weather-rainy` / `weather-pouring`). If you point
`sensors.precipitation` at a sensor whose unit *already* ends in `/h`
— e.g. a station-native rate channel or your own Derivative helper —
the card passes the value through unchanged, no derivation, no
buffering.

> **Manual override with the HA Derivative helper.** If you want
> server-side smoothing (e.g. your tipping bucket is coarser than
> 0.1 mm and the card-side buffer can't reach 3 samples within 15
> minutes during sparse drizzle), build a Derivative helper:
> Settings → Devices & services → Helpers → **Create helper** →
> **Derivative sensor**, source = your cumulative counter, Unit Time =
> `h`, Time Window = `00:05:00`. Wire the resulting
> `sensor.*_rain_rate` into `sensors.precipitation_rate` (see below)
> and the card uses it as-is.

### Station exposes rate and total separately

Some stations publish **both** channels as their own entities — an
ESPHome rain gauge that computes mm/h alongside a daily total, Ecowitt's
`*_rain_rate` next to `*_rain_today`, WeatherFlow Tempest, or a hand-built
Derivative helper next to the counter it derives from. Wire both:

```yaml
sensors:
  precipitation: sensor.rain_today       # mm — chart bars
  precipitation_rate: sensor.rain_rate   # mm/h — live cell + condition
```

Who uses which:

| Slot | Feeds | Needs |
| --- | --- | --- |
| `sensors.precipitation` | precipitation bars in the chart, daily/hourly totals | a **cumulative** counter (or a "today's rain" measurement sensor) |
| `sensors.precipitation_rate` | the live attribute-row cell and the live condition classification | an **instantaneous rate** (`mm/h`, `in/h`) |

Notes:

- Keep the counter wired. It is the more important of the two — the
  chart bars have no other source, and a rate cannot be integrated back
  into a daily total.
- With the rate slot filled, the card skips the 15-minute derivation
  entirely: no sample buffer, no `localStorage` write, no 30-second
  recompute timer. A measured rate beats a reconstructed one.
- This is what makes the **live condition** react to rain when your
  precipitation sensor is a cumulative counter. Counter-only configs
  never classify rain (there is no rate to compare against the
  threshold); adding the rate entity fixes that.
- The rate slot may be used **alone**, without a counter — you get the
  live cell and the rain-aware condition, but no precipitation bars.
- Display unit follows the sensor's own base (`mm/h` or `in/h`) and is
  overridable via [`units.precipitation`](CONFIGURATION.md#units), same
  as the derived rate. An `in/h` sensor is converted before the
  classifier compares it against mm thresholds.
- If the rate entity goes `unavailable`, the card falls back to deriving
  a rate from the counter rather than blanking the cell.

## Sunshine duration

The short version of where the hours come from, per view and per
sensor, is in [How the sunshine bar works](SUNSHINE.md).

Set `forecast.show_sunshine: true` and you're done. The card adds a
yellow half-bar on the right of every column (precipitation keeps the
left half) and a small "Xh" label at the top of the column. Sunshine
values come from the weather entity first: when its forecast carries
`sunshine_duration` (MeteoSwiss Weather does, see
[ADR-0028](adr/0028-sunshine-entity-first.md)), the card uses that. Only
where the entity has none does it fall back to
[Open-Meteo](https://open-meteo.com/)'s `daily=sunshine_duration`
endpoint — no extra sensors, no YAML, nothing to set up. In the daily
view the measured days come from `sensors.sunshine_duration`, or are
estimated from `sensors.illuminance`; the card shows Open-Meteo there
only when neither is set or usable. Which one applies, per view, is in
[How the sunshine bar works](SUNSHINE.md).

```yaml
forecast:
  show_sunshine: true
```

The card uses your Home Assistant location (`hass.config.latitude`
/ `longitude`) to query Open-Meteo, fetches once on first render, and
re-fetches at most once an hour. The response covers the past N days
plus the next N forecast days in a single call. The bar colour is
`forecast.sunshine_color` (default `#FFD700` yellow).

Set the top-level `location: {latitude, longitude}` option to query
another place than your Home Assistant home (see
[CONFIGURATION.md](CONFIGURATION.md)).

**Privacy note**: enabling sunshine sends your Home Assistant latitude /
longitude (or `location` when set) to
`api.open-meteo.com` from each browser that renders the dashboard. The
data is fetched client-side, so it's not centralised on your HA server.
Open-Meteo's privacy policy is at
[open-meteo.com/en/terms](https://open-meteo.com/en/terms). If you'd
rather not have any browser call out, leave `show_sunshine` off
(default) or set `forecast.openmeteo: false`.

This also applies when the measured days are estimated from
`sensors.illuminance`: the daily view then always queries Open-Meteo,
to fill in when the sensor cannot be calibrated and for the
[cross-check](SUNSHINE.md#estimated-from-illuminance). With
`forecast.openmeteo: false` the estimate still runs, without both.

**Weather entities with their own sunshine forecast.** When the
forecast entries carry `sunshine_duration` in minutes
([hass-meteoswiss-weather](https://github.com/chriguschneider/hass-meteoswiss-weather)
does), the forecast columns use that value. Open-Meteo then only fills
the columns the entity leaves empty. If the entity covers every
forecast column, and the past columns are daily with a
`sensors.sunshine_duration`, the card does not call Open-Meteo for the
sunshine bar at all
([ADR-0028](adr/0028-sunshine-entity-first.md)).

In hourly mode the bars are per-hour fractions (full bar = full hour
of sun, empty bar = night or fully overcast). The numeric "Xh" box is
suppressed at hourly because 168 narrow columns over a 7-day window
can't fit a label per bar — the bar height alone encodes the value.

### Limitations

- **PV-output-derived sunshine** for users with a solar inverter — see
  [issue #6](https://github.com/chriguschneider/weather-station-card/issues/6).
- **Local-network-only operation** — the Open-Meteo path needs internet.

## Open-Meteo past block (no station sensors)

If you have a `weather_entity` but no weather station of your own, the
past (left) half of the chart is normally empty — there are no
`sensors.*` to draw history from. Set `forecast.openmeteo_history: true`
and the card fills that half from [Open-Meteo](https://open-meteo.com/)
instead: daily high/low temperature, precipitation, wind and condition
icons for the past days, sitting next to your weather entity's forecast.

```yaml
weather_entity: weather.home
forecast:
  type: daily
  openmeteo_history: true
```

What to know:

- It only kicks in when the card has **no** `sensors.*` configured.
  Wire even a single station sensor and the card uses that instead —
  the recorder is always preferred over the Open-Meteo model.
- It needs a `weather_entity` (which supplies the forecast half) and
  the station block left on (`show_station`, on by default).
- The values are Open-Meteo's model data for your location, not your
  own measurements. Humidity and pressure are not fetched, so those
  rows stay empty; the wind row shows the period's peak wind.
- Works in all three chart modes — daily, today and hourly.

**Privacy note**: same as the sunshine overlay — turning this on sends
your Home Assistant latitude / longitude (or `location` when set) to
`api.open-meteo.com` from every browser
that renders the dashboard. The call is client-side, so nothing is
centralised on your Home Assistant server. If you would rather no
browser call out, leave `openmeteo_history` off (default). To never
contact Open-Meteo at all (also for the sunshine bar and the chance-of-rain
fallback), set `forecast.openmeteo: false`. Open-Meteo's
privacy policy is at
[open-meteo.com/en/terms](https://open-meteo.com/en/terms).
