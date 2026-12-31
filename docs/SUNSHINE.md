# How the sunshine bar works

The yellow bar shows hours of sunshine per column
(`forecast.show_sunshine: true`). This page says where the hours come
from and what to check when they look wrong. The measurements and
formulas behind the estimate are in
[ADR-0036](adr/0036-sunshine-from-illuminance-calibrated-beam.md).

> The estimate from illuminance described here ships in version 3.2.
> Earlier versions compare each reading with a fixed share of a
> clear-sky value and count far too little under a low sun.

## Two parts

- **Measured** (full colour): past days or hours, and today so far.
- **Forecast** (lighter): today as a whole, and the days or hours
  ahead.

In the daily view today appears twice: measured so far on the left, the
forecast for the whole day on the right. The right value is not "what is
left".

## Where the measured part comes from

| Under `sensors` you have | Daily view | Hourly and today views |
| --- | --- | --- |
| `sunshine_duration` | that sensor | Open-Meteo |
| `illuminance`, no `sunshine_duration` | estimated from the illuminance sensor | Open-Meteo |
| other sensors, neither of the two | Open-Meteo | Open-Meteo |
| no sensors at all | Open-Meteo with `forecast.openmeteo_history: true`, otherwise no measured part | the same |

- The hourly and today views never use your sensors for sunshine. They
  can show a different total for the same day than the daily view.
- A `sunshine_duration` sensor is the only source for the daily view. A
  day without a value shows no bar; Open-Meteo does not fill in.

## Where the forecast part comes from

The first of these that has a value: the weather entity's own sunshine
duration (MeteoSwiss Weather has one), then Open-Meteo, then, in the
daily view only, an estimate from the entity's cloud cover.

## Estimated from illuminance

A lux sensor measures brightness. Sunshine is defined by the direct beam
of the sun (WMO: more than 120 W/m²). The card gets from one to the
other in five steps:

1. **Sun position.** From location, date and time: how high the sun
   stands. Below 3° nothing counts.
2. **Calibration.** From the sensor's own hourly statistics of the last
   60 days the card takes the clearest hours at each sun height and
   compares them with a computed clear sky. That tells it how many lux
   this sensor shows per W/m². Brand, unit, dirt and tilt drop out.
3. **Irradiance.** Each reading is converted to W/m² with that curve.
4. **Direct beam.** A standard formula (Erbs) splits the irradiance into
   direct beam and sky light.
5. **Count.** Time with a direct beam above 120 W/m² counts as sunshine.
   Readings more than 10 minutes apart are not counted.

It stays an estimate. On the station it was developed with, the mean
daily error was 0.6 h in autumn and winter and 1.5 h in spring and
summer. Its weak spot is a bright, evenly overcast sky, which a light
sensor can hardly tell from weak sun. Such a day can show one to three
hours of sunshine that was not there. If you have a real sunshine
sensor, set it as `sensors.sunshine_duration`; it always takes
precedence.

**When the sensor cannot be calibrated** (too few days of statistics, a
sensor indoors or in the shade, an unknown unit, no history), the card
shows Open-Meteo for the measured part. The info popup says so as
`Open-Meteo · <sensor name> cannot be used: <reason>` with one of "not
enough statistics yet", "its readings do not look like outdoor light",
"unknown unit" or "no history available", and the info button turns
into a warning.

**Cross-check.** The card compares its estimate with Open-Meteo over the
completed days of the last 14 that both have (at least 7 days and 10 h
of Open-Meteo sunshine). When the estimate is below 0.4 times or above 2
times the Open-Meteo total, the info popup adds `last N days: X h
estimated, Y h Open-Meteo`, the line takes the warning colour and the info button
turns into a warning. The chart keeps the estimate: a station sees local
fog that a weather model misses. The cross-check does not run with
`condition_mapping.sunshine_lux_ratio` set.

## Switches

| Option | Effect |
| --- | --- |
| `forecast.show_sunshine` | shows the bar |
| `forecast.sunshine_from_illuminance: false` | no estimate; the measured part of the daily view comes from Open-Meteo |
| `condition_mapping.sunshine_lux_ratio` | keeps the earlier method: a reading counts from this share of a clear-sky value up |
| `forecast.openmeteo: false` | never contacts Open-Meteo; the hourly and today views then have no measured sunshine |

Open-Meteo is queried from the browser with your location. The privacy
note is in [Sensors](SENSORS.md#sunshine-duration).

## When the hours look wrong

1. Open the info popup (ⓘ). Its sunshine line names the source:
   `Station · <sensor name>` for a sunshine sensor, `Station · estimated
   from illuminance · <sensor name>` for the estimate, or `Open-Meteo ·
   <sensor name> cannot be used: <reason>`. Hover the line to see the
   entity id. A warning here is explained under Cross-check above.
2. A new card picks an illuminance sensor on its own. Check in the
   editor under Sensors → Illuminance that it is the outdoor sensor of
   your station, not one inside the house.
3. Compare with the hourly view. It shows Open-Meteo for the same day.
4. Still unclear? Press **Copy diagnostics** at the bottom of the info
   popup and paste the result into your forum post or issue. It holds
   the calibration points, the estimate and Open-Meteo's hours per day
   and the cross-check, which is what an answer needs; see
   [Asking for help](TROUBLESHOOTING.md#asking-for-help).
