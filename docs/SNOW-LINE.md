# Snow line

Two attribute rows show the snow line: where it is now and what it does
next.

→ Back to [README](../README.md)

Both rows read ordinary sensors, so they need the
[MeteoSwiss Weather](https://github.com/chriguschneider/hass-meteoswiss-weather)
integration's *Zero-degree level* and *Zero-degree level, lowest in 48 h*
sensors (both disabled by default there: enable them in the entity
settings) or any sensor of your own. Wire them as
`sensors.zero_degree_level` and `sensors.zero_degree_level_48h` and
switch on `show_zero_degree_level` (*Snow line*) /
`show_zero_degree_level_48h` (*Snow line, what comes next*).

The snow line is estimated 300 m below the zero-degree level, MeteoSwiss'
rule of thumb during precipitation, an estimate only. Both rows show it
in the sensor's own unit, rounded to 10 of that unit; the zero-degree
level itself is in the tooltip and in the popup.

## What the rows show

Site in the examples: 581 m. `<` and `>` refer to your site's elevation.

| Situation | Row 1 (now) | Row 2 (next) |
|---|---|---|
| Snow comes down to the site while precipitation is expected | `1140 m` with its usual icon | `❄ < 580 m Sat 12:00` |
| Snow line is at or below the site and rises again | snowflake icon, `480 m` | `> 580 m Sun 14:00` |
| Snow line is at or below the site, no rise in the data | snowflake icon, `480 m` | arrow and level as today, as snow line |
| No snow in sight | `1400 m` with its usual icon | `↘ 900 m Fri 06:00` (arrow and level as today, as snow line) |

- **Row 1, snow line now.** The icon tells how close the snow line is to
  your site: it changes when the snow line comes within 300 m of your
  site and again when it reaches it. The tooltip names the snow line, the
  zero-degree level and where the snow line lies relative to your site.
- **Row 2, what comes next.** With the sensor's `forecast` curve, in
  this order:
  1. *Snow line above your site now:* the first hour from now in which
     the snow line is at or below your site **and** precipitation is
     expected. Shown as `❄ < 580 m` with weekday and time in the chart's
     precipitation colour; the snowflake replaces the arrow.
     Precipitation is expected when the weather entity's hourly forecast
     gives at least 0.1 mm at a chance of at least 50 % (the amount alone
     when it has no chance). An hour the forecast does not cover counts
     as dry; without any hourly forecast the snow line alone decides.
  2. *Snow line at or below your site now:* the first hour from which the
     snow line stays above your site for 3 hours in a row (or to the end
     of the curve, if fewer hours are left). Shown as `> 580 m` with
     weekday, time and the rising arrow.
  3. *Otherwise* the trend of the next 48 h: an arrow for direction and
     pace (rises fast · rises · stays · falls · falls fast) and the next
     low or high as snow line, with weekday and time. No snowflake, no
     colour.

  Steps 1 and 2 look at the whole curve, not only 48 h. Without a known
  site elevation only step 3 runs. The tooltip says the case in a full
  sentence ("Snow down to Köniz 581 m from Sat 12:00", "Snow line above
  Köniz 581 m from Sun 14:00"), then the trend with the zero-degree
  levels and the turn after it ("then up to …").
- **Without a curve** the next row shows the sensor's value as snow line,
  marked "48 h", with an arrow from its `change` attribute. A sensor in
  an unknown unit shows its value as reported.
- **Popup on tap.** Tapping either row opens the forecast curve of the
  zero-degree level with day separators, the low point marked and a
  *History* button. Any sensor with a `forecast` attribute of
  `{datetime, level}` points works for the popup.

## Site elevation

Your site's elevation comes from, in this order: `location.elevation`,
the card's top-level `elevation:` option (deprecated, move it to
`location.elevation`; removal is planned for 4.0), the sensor's
`elevation` attribute, and last Home Assistant's settings
(Settings → System → General). With a `location`, Home Assistant's
elevation is not used (it describes another place).

Thresholds and details: [CONFIGURATION.md](CONFIGURATION.md#zero-degree-rows).
