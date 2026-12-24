# 0036: Sunshine from an illuminance sensor: calibrate the sensor, estimate the beam, cross-check with Open-Meteo

**Status:** Accepted

**Date:** 2026-12-13

## Context

With `sensors.illuminance` set and no `sensors.sunshine_duration`, the
daily view derives the measured sunshine from the sensor's history
(ADR-0002, method B2, #66): an interval counts when
`lux / (110 000 · sin(elevation)) ≥ 0.6`. A forum report
([post 30](https://community.home-assistant.io/t/weather-station-card-weather-station-meets-forecast/1011385/30))
showed 0.2 to 0.6 h on sunny December days while the hourly view, which
always takes past hours from Open-Meteo, showed 8 h for the same day.

Measured on the maintainer's station (Ecowitt WS90, 46.9° N, 1 110
daylight hours from 2026-08-25 to 2026-12-12, reference: direct normal
irradiance above 120 W/m² reconstructed from a PV plant with three array
orientations):

- The rule assumes the sensor shows 120 lx per W/m² at every sun height
  (ADR-0035, point 7). The station shows 61 to 69 lx per W/m² below 8°
  and 88 to 91 at 46 to 55°. Station sensors read low, and lowest at low
  sun.
- Against the 110 000 · sin(h) reference, fully sunny hours reach a
  median of 0.41 at 5 to 10°, 0.50 at 20 to 25°, 0.81 at 45 to 50°.
  Sunless hours stay below about 0.4 at every height. A fixed ratio
  cannot separate the two: 0.6 is never reached at low sun, 0.4 lets
  bright overcast through at high sun.
- Result of the shipped rule: 70 h of 250 h from 2026-09-24 to
  2026-12-12, 10 h of 105 h from 2026-10-19 on.

The calibration recorded in #6 (another Ecowitt station: 0.45 at 7°,
0.61 at 22°, 0.75 at 32°) shows the same curve; #66 shipped 0.6 anyway.

Alternatives measured on the same data (daily totals from hourly means;
spring and summer against MeteoSwiss Bern/Zollikofen, 5 km away):

| Method | 2026-09-24..12-12, reference 250 h | mean daily error | 2026-04-01..08-02, reference 1 104 h | mean daily error |
| --- | --- | --- | --- | --- |
| Shipped: fixed ratio 0.6 | 70 h | 2.3 h | 820 h | 2.4 h |
| Fixed ratio 0.4 | 227 h | 0.6 h | not run on this window; March to July: 5 of 10 overcast days above 1 h, up to 5 h | 1.5 to 2.2 h (March to July) |
| Ratio rising with sun height, fitted to this station | 208 h | 0.7 h | 1 014 h | 1.5 h |
| Météo-France pyranometer rule at 120 lx per W/m² | 8 h | 3.0 h | not run | |
| Erbs beam estimate at a fixed 120 lx per W/m² | 58 h | 2.4 h | 788 h | 2.6 h |
| **Erbs beam estimate, sensor calibrated on its own clear hours** | 268 h | 0.6 h | 1 095 h | 1.5 h |
| Open-Meteo alone, no sensor | 327 h | 1.2 h | 1 396 h | 2.4 h |

From raw samples (10 days in December): 6.5 h on 2026-12-03 and
2026-12-12 against references of 5.6 h and 6.7 h, where the shipped
rule gives 0.1 h and 0.3 h. Cost: 1.0 h on one bright overcast day
(2026-12-08, reference 0 h).

## Decision

The illuminance estimate becomes a physical chain with one
sensor-specific step, the calibration. It has no tunable ratio.

1. **When it applies.** Daily view, `sensors.illuminance` set,
   `sensors.sunshine_duration` not set, `forecast.sunshine_from_illuminance`
   not `false` (new YAML option, default `true`). With
   `condition_mapping.sunshine_lux_ratio` set, the previous fixed-ratio
   method runs unchanged (legacy). The hourly and today views keep
   Open-Meteo for past hours.
2. **Sun position.** Elevation from the NOAA declination and equation of
   time already in the card (`sunNoaa`). Below 3° nothing counts (the
   zenith limit of 87° pvlib applies to Erbs).
3. **Calibration.** Hourly `mean` statistics of the sensor for the 60
   days before now, each hour at its mid-hour elevation, at least 3°.
   Ratio = mean lux / Haurwitz clear-sky GHI. Elevation bins `[3,8)`,
   `[8,13)`, `[13,18)`, `[18,24)`, `[24,30)`, `[30,38)`, `[38,46)`,
   `[46,55)`, `[55,70)`, `[70,90]`. A bin needs 12 hours; its value is
   the 90th percentile (ascending sort, index `floor(0.9 · n)`). The
   curve is linear between bin centres and flat outside them. It is
   usable when at least one bin and 14 distinct days contributed and the
   median bin value lies within 25 to 250 lx per W/m². W/m² sensors pass
   through the existing × 120 first, so one band serves both.
4. **Estimate.** Per history sample, zero-order hold, gaps over 10 min
   skipped (unchanged): `GHI = lux / gain(elevation)`,
   `kt = GHI / (1361 · (1 + 0.033 · cos(2π · N / 365)) · sin(elevation))`,
   Erbs diffuse fraction `kd`, `DNI = GHI · (1 − kd) / sin(elevation)`.
   The interval counts when `DNI > 120 W/m²`.
5. **No usable calibration** (too little data, implausible gain, unknown
   unit, no history): the station columns stay empty instead of 0 h, so
   the Open-Meteo overlay fills them, and the info popup names the
   reason. "A configured source is authoritative, a day without a value
   is 0 h" (#160) keeps applying to a usable estimate and to
   `sensors.sunshine_duration`.
6. **Cross-check.** Over the completed days of the last 14 for which
   both exist (at least 7, Open-Meteo total at least 10 h):
   ratio = Σ estimate / Σ Open-Meteo daily `sunshine_duration`. Below 0.4
   or above 2.0 the info popup shows both totals and the info button its
   warning state. The chart keeps the estimate.
7. **Naming.** The popup calls the part "estimated from illuminance"
   and names the entity (the label #66 asked for).

Formulas and constants, with their sources:

| Item | Value | Source |
| --- | --- | --- |
| Sunshine | direct normal irradiance > 120 W/m² | WMO definition, e.g. [WMO TECO-2012, Vuerich et al.](https://old.wmo.int/extranet/pages/prog/www/IMOP/publications/IOM-109_TECO-2012/Session1/O1_07_Vuerich_Sunshine_Duration.pdf) |
| Clear-sky GHI | `1098 · cos(z) · exp(−0.059 / cos(z))` | Haurwitz 1945/46 as implemented in [pvlib `clearsky.haurwitz`](https://pvlib-python.readthedocs.io/en/stable/_modules/pvlib/clearsky.html) |
| Diffuse fraction | `kt ≤ 0.22`: `1 − 0.09·kt`; `0.22 < kt ≤ 0.8`: `0.9511 − 0.1604·kt + 4.388·kt² − 16.638·kt³ + 12.336·kt⁴`; `kt > 0.8`: `0.165` | Erbs, Klein, Duffie, Solar Energy 28(4), 1982; structure in [pvlib `irradiance.erbs`](https://pvlib-python.readthedocs.io/en/stable/reference/generated/pvlib.irradiance.erbs.html), coefficients as in the [pvlib-rust port](https://docs.rs/pvlib-rust/0.1.4/src/pvlib/irradiance.rs.html) |
| Extraterrestrial normal irradiance | `1361 · (1 + 0.033 · cos(2π · N / 365))` W/m² | Duffie & Beckman, Solar Engineering of Thermal Processes, eq. 1.4.1, with the solar constant of Kopp & Lean 2011 |
| Calibration window, bins, percentile, band 25..250, cross-check limits 0.4 / 2.0 | as above | measured on the fixtures in `tests/fixtures/illuminance/`; the station's own calibration values ranged from 37 to 98 lx per W/m² over April to December and its 14-day cross-check ratio from 0.50 to 1.05 |

## Consequences

**Pros**

- Measured sunshine is usable in winter and at high latitudes: 268 h
  against a reference of 250 h where the shipped rule gave 70 h.
- No user-facing threshold. The only fixed number in the decision rule
  is the WMO's.
- The calibration absorbs the sensor: brand, lux or W/m², dirt, tilt.
- An unusable sensor (indoor, shaded, unknown unit) is detected by its
  gain and no longer shows as "0 h measured".
- Twice as accurate as Open-Meteo alone on this station (0.6 h against
  1.2 h mean daily error), so the sensor is worth using.

**Cons**

- Still an estimate from total light. Weak sun through haze and bright
  overcast cannot be told apart; single days are off by 1 to 2 h.
- One more recorder request (60 days of hourly means) and one more
  localStorage entry per sensor.
- A new sensor has no statistics: until 14 days exist, the columns come
  from Open-Meteo.
- Validated on one station. The band and the cross-check limits are
  set from that station and may need widening.
- After 60 days without a clear hour at some sun height the curve is
  too low there and the estimate too high. The cross-check is the net.

**Tradeoffs**

- *Lower the fixed ratio to 0.4* — rejected: right from September to
  December, counts up to 5 h on overcast spring and summer days.
- *A ratio that rises with sun height* — rejected: it is this station's
  sensor response written as a threshold; another sensor needs another
  curve.
- *A pyranometer rule or Erbs at a fixed 120 lx per W/m²* — rejected:
  8 h and 58 h of 250 h, because station sensors read far below a
  calibrated pyranometer.
- *Calibrate against Open-Meteo's radiation* — measured as equally good
  (0.5 h and 1.7 h), rejected: it needs hourly radiation for 60 days in
  every request, and the cross-check would no longer be independent.
- *Replace the estimate with Open-Meteo when the cross-check fails* —
  rejected: Open-Meteo overcounts here by 30 % (327 h against 250 h) and
  is wrong for weeks under valley fog, exactly where a measurement is
  worth most. A failed cross-check is shown, not acted on.
- *Use the sensor in the hourly and today views too* — not decided
  here; those views stay on Open-Meteo.

## Amendment 2026-12-15 (#583): apparent sun elevation

Every sun elevation in this ADR (the 3° limit, the calibration bins,
Haurwitz, `kt` and Erbs) is the apparent elevation: the geometric
elevation from `sunNoaa` plus the atmospheric refraction correction of
the NOAA Solar Calculator (in arcseconds, h in degrees: above 5°
`58.1/tan h − 0.07/tan³ h + 0.000086/tan⁵ h`; from −0.575° to 5°
`1735 − 518.2·h + 103.4·h² − 12.79·h³ + 0.711·h⁴`; above 85° none).
pvlib's Haurwitz takes the apparent zenith too. It matters only at low
sun: +0.16° at 5.5° moves the lowest calibration bin by about 4 %; the
per-day estimate on the fixtures does not change. The reference values
in the fixture README are recomputed with it. Decided by: owner.

## Amendment 2026-12-24 (#592): bright overcast days, stricter rules rejected

A field check on the maintainer's station (Home Assistant, December
2026) shows that bright overcast days read higher than the "1 to 2 h"
named under Cons. On 17, 20, 21 and 22 December the card gave 3.14,
1.74, 2.74 and 2.26 h. The PV reference has 0.50, 0.17, 0.33 and 0.00 h
for those days, MeteoSwiss Bern/Zollikofen 0.00, 0.05, 0.12 and 0.00 h.
So the overcount can reach about 3 h. A separate implementation of this
ADR on the same raw samples matches the card within 0.03 h, so this is
the limit of the method, not an implementation bug.

Stricter rules were tested with a trailing 60-day calibration per day.
"Year" is 265 days from 2026-04-03 to 2026-12-23, hourly means, against
MeteoSwiss. "Cloudy" is the mean of 17, 20, 21 and 22 December from
5-minute means (PV reference 0.25 h). 12 December uses the fixture
samples (PV reference 6.73 h).

| Rule | Year, mean daily error | Cloudy | Sunny 12 Dec |
| --- | --- | --- | --- |
| P90 calibration, DNI > 120 (this ADR) | 1.39 h | 2.02 h | 6.31 h |
| P90, DNI > 140 | 1.32 h | 1.81 h | 6.11 h |
| P90, DNI > 160 | 1.29 h | 1.54 h | 5.19 h |
| P90, DNI > 200 | 1.27 h | 1.23 h | 4.47 h |
| P95, DNI > 120 | 1.32 h | 1.56 h | 4.99 h |

**Decision:** the calibration percentile (P90) and the 120 W/m²
threshold stay. Every stricter rule removes real sunshine on clear
winter days to remove some false sunshine on cloudy ones, and gains
about 0.1 h per day over the year. The limit is stated in
`docs/SUNSHINE.md`. Decided by: owner.

## Related

- [ADR-0002](./0002-sunshine-duration-tier-policy.md) — tier policy; amended by this ADR
- [ADR-0028](./0028-sunshine-entity-first.md) — forecast columns, unchanged
- [ADR-0031](./0031-live-value-provenance.md) — the info popup
- [ADR-0035](./0035-canonical-units-inside-display-units-at-the-edge.md) — W/m² enters as lux at 120 lm/W
- [`../../tests/fixtures/illuminance/README.md`](../../tests/fixtures/illuminance/README.md) — the data behind the numbers
- Issues [#6](https://github.com/chriguschneider/weather-station-card/issues/6), [#66](https://github.com/chriguschneider/weather-station-card/issues/66), [#160](https://github.com/chriguschneider/weather-station-card/pull/160), slices [#583](https://github.com/chriguschneider/weather-station-card/issues/583), [#584](https://github.com/chriguschneider/weather-station-card/issues/584), [#585](https://github.com/chriguschneider/weather-station-card/issues/585)
