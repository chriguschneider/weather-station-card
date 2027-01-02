# Changelog

All notable changes to this project are documented in this file. The format is
based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this
project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [3.2.0-beta.5] — 2027-01-02

![Five days before and after the update: on the three days with wind from around north, the arrow pointed up as if the wind came from the south; now it points down. The other two days are unchanged.](https://raw.githubusercontent.com/chriguschneider/weather-station-card/master/images/3.2-beta5-wind-around-north.png)

**Wind from the north now gets the right arrow.** When the wind swung around north, the card averaged it to south and drew the arrow the wrong way round. That is fixed for your station's days and for the today view. Compass labels are also corrected in Greek, Spanish, Italian, Swedish, Danish and Norwegian.

**Beta.** Fifth beta of 3.2. HACS only offers it if you enabled beta versions for this card: HACS → Weather Station Card → ⋮ → Redownload → pick 3.2.0-beta.5. If anything looks or behaves differently from 3.1.0, please [open an issue](https://github.com/chriguschneider/weather-station-card/issues).

**What you need to do:** nothing. Refresh the browser cache after updating (hard reload, or clear the app cache in the Home Assistant companion app).

### Details

#### Fixed

- The wind arrow of past days and today (station data in the daily view) and of the 3-hour blocks in the today view averages directions the way a compass does, so 350° and 10° give north. If the directions cancel each other out, for example half north and half south, no arrow is shown.
- Greek compass labels were mixed up (east never appeared). Spanish and Italian now use O, SO and NO for the west side, Swedish uses its own letters, and northeast is NØ in Danish and Norwegian.
- Weather entities that give the wind direction as text: the arrows for `WNW` and `NNW` were swapped in the daily and hourly forecast columns, and an unknown text now shows a warning icon instead of nothing.

#### Under the hood

- Troubleshooting guide corrected: an entity that only has hourly forecasts works with `forecast.type: hourly` or `today`. Contributor guides updated.

## [3.2.0-beta.4] — 2026-12-31

![The card in the daily view: the snow-line row reads "< 580 m Fri 02:00" with a snowflake, the precipitation bars are plain for rain, striped for sleet and dotted for snow, with a legend below the card.](https://raw.githubusercontent.com/chriguschneider/weather-station-card/master/images/3.2-beta4-rain-sleet-snow.png)

**The card now shows from when it snows.** The snow-line row tells you when snow comes down to your place, for example "< 580 m Fri 02:00". The bars show what falls: plain for rain, striped for sleet, dotted for snow. The next-rain row says whether rain, sleet or snow comes next.

**Beta.** Fourth beta of 3.2. HACS only offers it if you enabled beta versions for this card: HACS → Weather Station Card → ⋮ → Redownload → pick 3.2.0-beta.4. If anything looks or behaves differently from 3.1.0, please [open an issue](https://github.com/chriguschneider/weather-station-card/issues).

**What you need to do:** nothing. Refresh the browser cache after updating (hard reload, or clear the app cache in the Home Assistant companion app). Two things look or work differently: the former zero-degree rows now show the snow line, so their figures are 300 m lower, and with the sunshine bar on, the daily view always asks Open-Meteo, which receives your location (`forecast.openmeteo: false` prevents that).

### Details

#### Added

- **Bars by kind of precipitation.** Rain is plain, sleet has white diagonal stripes, snow has white dots, all in your bar colour. A day with several kinds is stacked, rain at the bottom and snow on top. Forecast days follow the weather entity's hourly forecast; past days are worked out from your station's temperature, or from that day's weather symbol when they come from Open-Meteo.
- **Next rain tells rain, sleet and snow apart.** Sleet and snow get their own icon, and while it rains the row shows when it turns, for example `Now · ~19:00` with a snow icon. See [NEXT-RAIN.md](https://github.com/chriguschneider/weather-station-card/blob/master/docs/NEXT-RAIN.md).
- **Where the sunshine comes from.** The info popup (ⓘ) names the source of the measured sunshine. If the estimate from your illuminance sensor is far from Open-Meteo's total over the last 14 days, the info button turns into a warning and the popup shows both totals. See [SUNSHINE.md](https://github.com/chriguschneider/weather-station-card/blob/master/docs/SUNSHINE.md).
- **Copy diagnostics** and **Download** in the info popup collect what a forum answer or bug report needs: versions, card settings, sensors and data sources. Your location is rounded to about 10 km, the rest is as you set it, so read it before you post it. Nothing is sent anywhere. See [Asking for help](https://github.com/chriguschneider/weather-station-card/blob/master/docs/TROUBLESHOOTING.md#asking-for-help).

#### Changed

- **The zero-degree rows are now snow-line rows.** The first shows where the snow line is now. The second shows what comes next: `❄ < 580 m Sat 12:00` when snow comes down to your site and precipitation is expected, `> 580 m Sun 14:00` when the snow line rises above your site again, otherwise the 48 h trend. The zero-degree level is still in the tooltip and the popup. In the editor the rows are called *Snow line* and *Snow line, what comes next*; your configuration keeps working. See [SNOW-LINE.md](https://github.com/chriguschneider/weather-station-card/blob/master/docs/SNOW-LINE.md).
- **Sunshine from an illuminance sensor** no longer reads far too low in winter and at low sun: the card calibrates the sensor on its own last 60 days. It is an estimate; a bright overcast day can still show one to three hours too much. Until the sensor can be calibrated, the daily view shows Open-Meteo's sunshine. `forecast.sunshine_from_illuminance: false` switches the estimate off; if you set `condition_mapping.sunshine_lux_ratio`, the old method stays until you remove that key.
- The daily view now also fetches the weather entity's hourly forecast, which the bars and the rows above need.

#### Fixed

- The Portuguese forecast chart labels the lowest temperature as the minimum for the period.
- Editing `condition_mapping` updates the measured columns right away, without reloading the page.

#### Under the hood

- Build tools updated, among them Rollup 5; the build with it came out identical. A new check fails a change that makes the card's first drawing clearly slower.

## [3.2.0-beta.3] — 2026-12-08

![Three cards in the hourly view: on the left the day timeline under the chart as before, in the middle the same timeline with larger labels from labels_font_size 16, on the right the card with the timeline switched off.](https://raw.githubusercontent.com/chriguschneider/weather-station-card/master/images/3.2-beta3-day-timeline.png)

**The day timeline under the scrolling chart can now be hidden.** It is the thin strip with "Mon 7", "Tue 8" that appears in the hourly and today view. Switch it off in the editor if you don't need it, or keep it and let its labels grow with your chart text size.

**Beta.** Third beta of 3.2. HACS only offers it if you enabled beta versions for this card: HACS → Weather Station Card → ⋮ → Redownload → pick 3.2.0-beta.3. If anything looks or behaves differently from 3.1.0, please [open an issue](https://github.com/chriguschneider/weather-station-card/issues).

**What you need to do:** nothing. Refresh the browser cache after updating (hard reload, or clear the app cache in the Home Assistant companion app). If you set `forecast.labels_font_size` above 11, the timeline labels now grow with it; set `forecast.show_timeline: false` if you would rather not see the strip.

### Details

#### Added

- `forecast.show_timeline` (on by default, also in the editor) hides the day timeline under the scrolling chart. The chart still scrolls by swipe, with the arrows and with the jump-to-now button.
- The timeline labels follow `forecast.labels_font_size`: 2 px smaller than the chart labels and never smaller than 9 px, so with the default size nothing changes.

#### Fixed

- Wind directions in Portuguese now use the local abbreviations for west and nearby directions: O, SO and NO instead of W, SW and NW.

## [3.2.0-beta.2] — 2026-12-05

![The data sources popup on a phone: right under the temperature, the new feels-like line shows its value and that the card calculated it from the station.](https://raw.githubusercontent.com/chriguschneider/weather-station-card/master/images/3.2-beta2-feels-like-source.png)

**The data sources popup now explains the 'Feels like' value.** Tap the info button and the popup tells you where it comes from: your own feels-like sensor, the card's calculation from your station's temperature, humidity and wind, or your weather service.

**Beta.** Second beta of 3.2. HACS only offers it if you enabled beta versions for this card: HACS → Weather Station Card → ⋮ → Redownload → pick 3.2.0-beta.2. If anything looks or behaves differently from 3.1.0, please [open an issue](https://github.com/chriguschneider/weather-station-card/issues).

**What you need to do:** nothing. Refresh the browser cache after updating (hard reload, or clear the app cache in the Home Assistant companion app).

### Details

#### Fixed

- The data sources popup now lists the feels-like temperature and where it comes from (your sensor, the card's calculation from the station, or the weather entity).
- The Portuguese editor now explains that Open-Meteo uses the card’s location when one is configured.

#### Under the hood

- Development tools and CI actions updated. Nothing else changes in the card.

## [3.2.0-beta.1] — 2026-11-30

![Left: the new 'Feels like' line under the current temperature. Right: the attribute row and its icons set larger with attributes_size.](https://raw.githubusercontent.com/chriguschneider/weather-station-card/master/images/3.2-feels-like-and-text-size.png)

**A 'Feels like' line, and larger text where you need it.** Wind and humidity change how cold or warm it feels; the card can now show that under the temperature, off until you turn it on. If the card is hard to read from a distance, the attribute row and weather text can now be larger, and the icon size setting works again.

**Beta.** HACS only offers it if you enabled beta versions for this card: HACS → Weather Station Card → ⋮ → Redownload → pick 3.2.0-beta.1. If anything looks or behaves differently from 3.1.0, please [open an issue](https://github.com/chriguschneider/weather-station-card/issues).

**What you need to do:** nothing. Refresh the browser cache after updating (hard reload, or clear the app cache in the Home Assistant companion app). If you had set `icons_size`, the forecast and main icons follow it again, so check that they still have the size you want.

### Details

#### Added

- New `attributes_size` and `condition_size` options (YAML only) make the attribute row and the weather condition text larger; on narrow cards the attribute row moves onto two lines instead of squeezing.
- Optional 'Feels like' line under the current temperature. Turn on *Feels like temperature* in the main-panel settings (`show_apparent_temperature: true`); it shows your station's feels-like sensor (`sensors.apparent_temperature`); without one, the card works it out from your station's temperature, humidity and wind, and otherwise uses the value your weather entity provides. Off by default, existing dashboards do not change.

#### Fixed

- `icons_size` now changes the size of the forecast and main weather icons again.
- `forecast.labels_font_size` now also sizes the wind speed under the forecast, not only its unit.

#### Under the hood

- Configuration reference and code comments brought in line with these changes; development tools and CI actions updated. Nothing else changes in the card.

## [3.1.0] — 2026-11-18

![The same station twice: once in hPa, km/h and mm, once in inHg, mph and inches](https://raw.githubusercontent.com/chriguschneider/weather-station-card/master/images/3.1-units.png)

**Every unit, everywhere on the card.** Your station reports in °F, inHg, mph, knots or inches? The card now converts every value once and shows it in your unit: in the live panel, the tooltips, the chart and the weather symbol.

*My unit handling had the survival instincts of the Mars Climate Orbiter. It took seven bug reports to notice the smoke.*

**What you need to do:** nothing. Reload the browser after updating.

### Details

#### Added

- **Hide the jump-to-now button.** A new switch in the editor under Chart → Chart rows, or `forecast.show_jump_to_now: false` in YAML. The button stays on by default (#540).

#### Changed

- A pressure sensor in mbar, inHg or kPa is rounded like hPa (`940 hPa`, not `940.2 hPa`), and the main temperature carries the unit of your temperature sensor instead of Home Assistant's unit system.

#### Fixed

- **Live panel and tooltips.** Every unit Home Assistant offers is converted, knots, kPa and Kelvin included. The 3-hour pressure change and the dew-point spread use the unit of their row. A value in a unit the card does not know is shown as the sensor reports it, never under another unit's label.
- **Chart.** Temperature line, rain bars, scale and labels are in one unit, also when your station, your weather service and Open-Meteo report in different ones. The rain unit follows your rain sensor or `units.precipitation`.
- **Forecast wind in the today view** was up to 3.6 times too high when station and weather service reported wind in different units.
- **Weather symbol and pressure trend** read every unit, for the live symbol and for past days. Before, wind in knots was taken as m/s and a pressure sensor in kPa always showed "Pressure stable".
- **Rain, sunshine and snow line.** Rain sensors in mm/d, in/d or cm and sunshine sensors in minutes or seconds are read in their own unit. With a zero-degree sensor in feet, the snow-line estimate is in metres as labelled.
- **Jump-to-now button.** In the today view it was always visible and sat over the rain values. It now appears only after you paged away from today (#540).
- **card-mod.** A `card_mod:` block no longer shows an "Unknown option" warning; style the card directly, without `custom:mod-card` (#540).

#### Under the hood

- One table of units and conversion factors, taken from Home Assistant's own; every value enters the card through it and leaves in your display unit. The old converters are gone (#478).
- The code that draws the card moved out of the main file into its own tested modules; comments were brought in line with the code and dead code removed (#472, #478).

## [3.1.0-beta.2] — 2026-11-16

**Why this beta:** the card now handles units in one place. Every value, from your station, your weather service or Open-Meteo, is brought into one unit when it enters the card and converted into your display unit when it is shown. A forum report, the pressure change in hPa next to a value in inHg, was the seventh unit bug of this kind since May, so instead of one more patch the unit handling was rewritten. If your setup is not all-metric (°F, inHg, mph, knots, inches, kPa), this beta is for you: please check that every number carries the right unit.

**What may look different:** on an all-metric setup, almost nothing. A pressure sensor in mbar, inHg or kPa is rounded like hPa (`940 hPa`, not `940.2 hPa`), the main temperature carries the unit of your temperature sensor, and in the today view the forecast wind is no longer too high when your station and your weather service report wind in different units.

**Beta.** HACS only offers it if you enabled beta versions for this card: HACS → Weather Station Card → ⋮ → Redownload → pick 3.1.0-beta.2. Refresh the browser cache afterwards (hard reload, or clear the app cache in the Home Assistant companion app). If a number or a unit looks wrong, please [open an issue](https://github.com/chriguschneider/weather-station-card/issues).

### Fixed

- The weather symbol and the pressure trend now read every unit Home Assistant offers. Before, wind in knots was taken as m/s, a temperature in Kelvin as °C, and a pressure sensor in kPa always showed "Pressure stable". A sensor with a unit the card does not know no longer feeds the symbol; a sensor without any unit is read in Home Assistant's unit for that value (#478).
- **Pressure change in your unit.** With the pressure shown in inHg or mmHg, the tooltip still gave the 3-hour change in hPa; it now uses the unit of the row.
- Live values convert every Home Assistant unit. Before, 20 kn with `units.speed: km/h` read "20 km/h" (now 37 km/h), and a dew-point sensor in °F next to a °C thermometer kept its °F number. A value in a unit the card does not know is shown as the sensor reports it.
- The main temperature carries the unit of your temperature sensor instead of Home Assistant's unit system; pressure in inHg, mbar or kPa is rounded like hPa (#478).
- Rain rate: sensors in mm/d, in/d or cm are converted, and the rain symbol follows the measured rate in every unit. A rain sensor with a unit the card does not know shows its own value instead of a made-up mm/h (#478).
- Zero-degree level from a sensor in feet: the snow-line estimate in the tooltip is now in metres as labelled (it showed the feet figure), and the 48 h arrow treats a change within ±100 m as steady, not ±100 ft (#478).
- Forecast wind is converted from every unit Home Assistant offers, knots included. In the today view the forecast wind was read in your station's unit and could be off by a factor of 3.6; a gust sensor in another unit than the wind sensor no longer distorts the weather symbol of past days (#478).
- Past days and hours read every unit Home Assistant offers for temperature, rain and pressure. Before, only °F and inches were converted for the weather symbol: a station in Kelvin or with rain in cm got the wrong symbol. A sensor with a unit the card does not know leaves a gap instead of a number in the wrong unit; a sensor without any unit is read in Home Assistant's unit for that value (#478).
- **The chart draws everything in one unit.** A station in °F or inches next to a forecast in metric units (or next to Open-Meteo's past days, which are always metric) gave a temperature line and rain bars made of mixed numbers. The chart now converts every value into the unit the live panel shows.
- The chart's rain unit follows your rain sensor (or `units.precipitation`) instead of Home Assistant's unit system. With `units.precipitation` set, the bars and their scale are in that unit too, not only the label (#478).
- A sunshine sensor in minutes or seconds is read in its own unit. Before, the card took its number as hours, so 330 min filled the whole bar. With Open-Meteo, an hour or a day with less than 30 seconds of sun no longer shows as full sunshine (#478).
- An illuminance sensor in a unit the card does not know (anything but lx or W/m²) no longer feeds the weather symbol and the sunshine bar as if it were lux (#478).

### Under the hood

- One table of units and their conversion factors, taken from Home Assistant's own, as the base for a single units model. Nothing changes on the dashboard (#492).
- Every value now enters the card through the one units table and leaves it in your display unit; the old converters are gone (#478).
- Comments brought in line with the code and dead code removed; the built card is byte-identical before and after that part (#478).

## [3.1.0-beta.1] — 2026-11-15

![Nothing changes on the dashboard: the card looks exactly as in 3.0.0](https://raw.githubusercontent.com/chriguschneider/weather-station-card/master/images/main.png)

**Why this beta:** 3.0 rebuilt the card's sense of time so that a card can show any place. The last piece of that rebuild, the code that draws the card, now lives in its own tested parts as well; the card's main file shrank from about 5,300 lines before 3.0 to about 2,600. Nothing should change on your dashboard, and this beta is there to make sure of exactly that before it goes into 3.1.0.

**Beta.** HACS only offers it if you enabled beta versions for this card: HACS → Weather Station Card → ⋮ → Redownload → pick 3.1.0-beta.1. Refresh the browser cache afterwards (hard reload, or clear the app cache in the Home Assistant companion app). If anything looks or behaves differently from 3.0.0, please [open an issue](https://github.com/chriguschneider/weather-station-card/issues).

### Under the hood

- The card's render path (forecast block, banners, debug panel, info-popup content, scroll position) and the rain-rate derivation moved out of the main file into their own tested modules. Nothing changes on the dashboard (#472).

## [3.0.0] — 2026-11-14

![The same place, two clocks: a card for Denver in Denver time (top) and in the Home Assistant server's time (bottom)](https://raw.githubusercontent.com/chriguschneider/weather-station-card/master/images/3.0-location-two-time-zones.png)

**Why 3.0:** a card can now show any place, not only your Home Assistant home: a relative's house in another time zone, a holiday flat, a ski hut. Above, the same weather in Denver, once in Denver time and once in the server's time. To make that possible, the logic behind the card had to be rebuilt. Up to 2.x everything (the days in the chart, sun and moon, the clock, the caches) assumed one place and one clock, the server's. In 3.0 every card has its own place and its own calendar. It is a major version because the card's time model changes; your existing cards keep working as they are.

**What you need to do:** nothing in your configuration. After updating, refresh the browser cache (hard reload, or clear the app cache in the Home Assistant companion app), otherwise the old card keeps running. If a card still uses the top-level `elevation:`, the editor shows a hint to move it to `location.elevation`; it keeps working until 4.0 (see the [migration guide](https://github.com/chriguschneider/weather-station-card/blob/master/MIGRATION.md#v30)). Thanks to everyone who tried the four betas.

### Added

- **A card for another place.** Set `location` (latitude, longitude, time zone) and `time_zone: location`, and the clock, sun, moon, next rain and the chart's days and axes follow that place's time. With `time_zone: server` the card shows that place's weather in your own time. `time_zone` also accepts an IANA name such as `America/Denver` (#343, #351).
- **Location panel, first in the editor.** A place search, a map with a draggable marker and a button "Determine elevation and time zone" fill in the place (one Open-Meteo request per click, nothing is fetched on its own). The site elevation lives here now (`location.elevation`).
- **Info button ⓘ** in the top-right corner of every card. It lists every live value with where it comes from (your station, the weather service, or calculated from the location) and explains the chart's colours, lines and bars. It turns orange when a station sensor you configured has been unavailable for more than 5 minutes. Hide it with "Info button: data sources" in the editor or `show_sources: false`; rename the sources with `source_labels`. Thanks to carsmie for the idea and the first build (#424).
- **Time format** selector (24-hour / 12-hour) for the clock and the attributes row; the clock dropdown is now Off / On / On with seconds (#343).
- **Snow line at your site** in the zero-degree popup: a dashed line at your elevation + 300 m, labelled with the place and its elevation, plus a mark at the highest point of the curve.

### Changed

- Daily columns follow the card's own calendar, cut from hourly statistics. Daily forecasts are read as calendar days, so providers that write UTC midnight (Open-Meteo, MeteoSwiss) no longer show the previous day west of UTC.
- Sunrise, sunset, moon and sun strength are computed in the card from its location. The sunrise/sunset row is no longer a link to the `sun.sun` entity.
- After sunset at the card's location, the main condition icon shows a moon or the night icon instead of a sun.
- The 3.0 texts are translated into all languages (machine translation, corrections welcome). Where a language is missing a text, the card shows the English one instead of an empty spot.
- The editor's sensor pickers now also list the sensors the card picks on its own for a new card.

### Deprecated

- The top-level `elevation:` option moves to `location.elevation` and will be removed in 4.0. It keeps working until then; the editor shows a one-line hint and moves the value when you edit the location.

### Fixed

- No more "NaN m/s" or "NaN hPa" when a value is missing; the row is hidden instead.
- While a station sensor is unavailable, the value borrowed from the weather entity is converted into your sensor's unit (°C / °F, hPa / inHg), and wind direction falls back to the weather entity like the other values.
- Forecast wind in Beaufort is worked out from each forecast's own unit.
- Removing a card (for example when a wall tablet switches views) frees its chart instead of keeping it in memory.
- The card no longer fails when the browser blocks local storage.
- Open-Meteo: a longer `days` window loads right away, several cards at the same place no longer lose data when one of them closes, an error answer no longer empties the data, requests give up after 15 s, and the hours are right in half-hour time zones and across daylight-saving changes.
- Past days' sunshine from a sunshine sensor shows the day's final value, not its highest intermediate value.
- Moonrise and moonset are correct on the day the clocks change.
- The chart follows a view-level theme (also when casting to a Nest Hub), and `forecast.chart_text_color` / `forecast.chart_datetime_color` no longer show an "Unknown option" warning.
- Forecast wind speeds wrap evenly, and the clock no longer covers the configuration hint or the error band.
- The zero-degree popup and the snow-line tooltip use the same number format as the row, and the sun-strength row flips between sun and moon together with the condition icon.
- With `forecast.openmeteo: false`, the editor no longer shows Open-Meteo as the source of past data.

### Security

- A `url` tap or hold action opens only `http://`, `https://` or a path on your Home Assistant. Other links such as `javascript:`, `data:` or `mailto:` do nothing. If you used a `mailto:` link, open it another way.

### Removed

- Unused SVG weather icons left over from the animated icon set removed in v1.9. Nothing changes on screen.

### Under the hood

- Every card keeps its own time zone and calendar instead of sharing one per page. The card's main file was split into parts for the live panel, the forecast, reading the sensors and the data sources, so the place logic has clear boundaries and its own tests.
- The details of each beta are in the 3.0.0-beta.1 to 3.0.0-beta.4 sections below.

## [3.0.0-beta.4] — 2026-11-14

![The same place, two clocks: a card for Denver in Denver time (top) and in the Home Assistant server's time (bottom)](https://raw.githubusercontent.com/chriguschneider/weather-station-card/master/images/3.0-location-two-time-zones.png)

**Why 3.0:** a card can now show any place, not only your Home Assistant home: a relative's house in another time zone, a holiday flat, a ski hut. Above, the same weather in Denver, once in Denver time and once in the server's time. To make that possible, the logic behind the card had to be rebuilt. Up to 2.x everything (the days in the chart, sun and moon, the clock, the caches) assumed one place and one clock, the server's. In 3.0 every card has its own place and its own calendar. This beta finishes that rebuild: the card's main file is split into parts that each do one job (from about 5,300 to 3,350 lines), so the place logic has clear boundaries and its own tests.

**Beta**, fourth and last round before 3.0.0: beta.3 plus the fixes below. No new options, nothing to change in your configuration. If HACS does not offer the beta as an update, open the card in HACS, ⋮ → Redownload, and pick 3.0.0-beta.4. Refresh the browser cache afterwards (hard reload, or clear the app cache in the Home Assistant companion app). Report anything odd in [#358](https://github.com/chriguschneider/weather-station-card/issues/358); 3.0.0 follows shortly.

### Changed

- The visual editor now shows a one-line hint when your card still uses the deprecated top-level `elevation`; move it to `location.elevation` (it keeps working until 4.0).
- The sensor pickers in the visual editor now also list the sensors the card picks on its own for a new card, for example a dew-point, gust or wind-direction sensor named that way but without the matching sensor type. Before, the picker could hide the sensor the card had just chosen.

### Fixed

- The sun-strength row (UV and lux) now flips between sun and moon at the same moment as the main condition icon. Near sunrise and sunset the two could disagree by up to about 20 minutes.
- While a zero-degree sensor is unavailable, the zero-degree popup and the snow-line tooltip now show their numbers in the same format as the row, instead of a different format.
- Where a language is missing a text, the card shows the English text instead of an empty spot. This includes the condition text, unit labels and wind directions.
- With `forecast.openmeteo: false` in YAML, the visual editor no longer shows Open-Meteo as the source of past data. The card never fetched it in that case, so the past block stayed empty; the editor now treats the card as having no past data, as the card does.

### Under the hood

- The live panel's rows moved out of the main card file into their own modules (step 1 of the main-file split). The info button's popup now takes its values from the same code as the rows.
- The forecast pipeline moved out of the main card file (step 2): one plan now decides where each part of the chart comes from, and the Open-Meteo request, the chart and the info popup all read it. The card and the editor share one rule for the source of past data, and `days` / `forecast_days` are read once when the config loads.
- Reading the live sensors moved out of the main card file (step 3). Each live value now carries its unit and its source from the moment it is read, so the info popup can no longer name a different source than the one shown. A new card's sensor auto-pick and the editor's sensor pickers share one set of matching rules.
- The data sources' lifecycle moved out of the main card file (step 4): subscribing, the Open-Meteo source, the time zone, the pressure trend and the sensor-availability check now live in one controller that cleans up after itself when the card is removed. The chart builder now takes its inputs and returns the chart instead of writing into the card.
- The zero-degree and data-sources popups share one frame (keyboard, focus and closing behave the same), "is the sun up" comes from one solar model, and the lint and module-boundary rules now enforce what the architecture docs say.

## [3.0.0-beta.3] — 2026-11-09

**Beta**, third round: beta.2 plus the additions and fixes below. Same rules as before: only shown by HACS if you enabled beta versions for this card; 3.0.0 follows after about a week without problems. Report in [#358](https://github.com/chriguschneider/weather-station-card/issues/358).

What you will see: a small ⓘ in the top-right corner of every card (hide it with `show_sources: false` or the editor toggle), and the Location panel, snow line and info button texts in your language. Refresh the browser cache after updating (hard reload, or clear the app cache in the Home Assistant companion app).

### Added

- New option "Info button: data sources" (`show_sources`) in the live panel: a small ⓘ now appears in the top-right corner of every card (the clock moves slightly to the left) and opens a popup that lists every live value with where it comes from (your station, the weather service, or calculated from the location) and explains the chart's colours, solid (measured) versus dashed (forecast) lines and the bars. The ⓘ turns into an orange warning icon when a station sensor you configured has been unavailable for more than 5 minutes (after a Home Assistant restart or a short dropout it stays grey and the popup says "waiting for sensor data"; the card then shows its last value or the weather service instead), so you see it without opening the popup. Values that come from the weather service because you have no sensor for them stay grey. Tap a line to open that entity. To hide it, switch off "Info button: data sources" in the editor or set `show_sources: false` in YAML. Rename the sources with `source_labels` in YAML.

### Changed

- Location panel, snow line and info button texts translated into all languages (machine translation, corrections welcome). Pressure, dew point, UV, next-rain and editor heading texts that were still English in some languages are translated as well.
- The zero-degree popup shows where the snow line reaches your site: a dashed line in the precipitation colour at your elevation + 300 m, labelled with the location name and elevation (e.g. "Köniz 581 m"). Where the curve dips below it, snow can reach you. The highest point of the curve is now marked too when it is at least 200 m above the current level. Without a known elevation no line is drawn.
- The main condition icon and text now show a clear night (moon) or the night partly-cloudy icon after sunset at the card's location, instead of a sun, whether the condition is derived from your sensors or comes from the weather entity. Forecast rows and a weather entity's own `clear-night` are unchanged.

### Deprecated

- The top-level `elevation:` option is deprecated and will be removed in 4.0. It keeps working for now. Move it to `location.elevation`; the editor's Location panel shows it in the elevation field and moves it there when you edit the location. See the migration guide.

### Fixed

- The live panel no longer shows "NaN m/s" for wind speed or gust when there is no value (no wind sensor, a mistyped entity id, or a sensor unavailable after a restart); the row is hidden instead.
- While a station sensor is unavailable, the value borrowed from the weather entity is now converted into your sensor's unit. Before, a °F station could show a 20 °C entity reading as "20 °F" (and the condition icon took it as frost); the same applied to pressure (hPa / inHg) and dew point.
- Forecast wind in Beaufort is now worked out from each forecast's own unit. Open-Meteo forecasts (m/s) showed too low a Beaufort force when your station reports km/h.
- Removing a card (for example when a wall tablet switches views) now frees its chart; before, every removed card stayed in memory.
- The card no longer fails when the browser blocks local storage (some private modes, company policies). It just skips its caches.
- Raising `days` (for example from 7 to 30), or having two cards with different windows at the same place, now loads the longer Open-Meteo range right away. Before, the shorter cached range stayed for up to an hour.
- With several cards at the same place, closing or leaving one card while Open-Meteo data was loading no longer leaves the others without sunshine, chance of rain or past data.
- In time zones with a half-hour offset (India, Nepal, South Australia, Newfoundland), hourly sunshine, chance of rain and Open-Meteo past data now sit in the right hour instead of the hour before. Open-Meteo requests also give up after 15 s and retry later, instead of hanging.
- The live panel no longer shows "NaN hPa" when the weather entity has no pressure; the pressure row (and its trend), and a dew point or humidity without a numeric value, are hidden instead.
- Wind direction now falls back to the weather entity while your wind-direction sensor is unavailable (for example an anemometer with a flat battery), like the other live values. Before, the row stayed empty.
- `forecast.chart_text_color` and `forecast.chart_datetime_color` no longer show an "Unknown option" warning on the card.
- The forecast chart now follows a view-level theme instead of the global theme: weekday and date labels, the low-temperature line, precipitation pills and the temperature label halo no longer use the wrong colours when a view sets its own `theme:` (also seen when casting to a Nest Hub).
- Location panel: after moving the marker or changing the coordinates, a hint now tells you to click Determine so elevation and time zone follow the new place.
- Location panel: switching on "Use another location" without home coordinates in Home Assistant no longer writes latitude 0 / longitude 0; the fields stay empty until you pick a place.
- Location panel: a card with an explicit time zone such as `America/Denver` keeps it when "Use another location" is switched on, and the "Show times in" choice shows it.
- Moonrise and moonset are now correct on the day the clocks change (23- or 25-hour days): the moon row no longer shows the previous or next day's time near midnight.
- The clock no longer covers the amber configuration hint or the red error band at the top of the card.
- An error answer from Open-Meteo no longer empties the sunshine and forecast data until the cache expires.
- Wind speeds in the forecast now wrap evenly: either all below their arrows or none, regardless of screen size.
- Editor: "Determine elevation and time zone" and the place search no longer apply a late response to coordinates changed in the meantime; requests time out after 10 s. A search hit without elevation or time zone now clears both fields instead of keeping the previous place's values.
- A card for another place no longer compares the snow line with the Home Assistant home's elevation; set `location.elevation` (or click Determine in the editor) for the site comparison.
- A card for a place far east of the server showed its daily forecast one day early when the provider writes local midnight in UTC. Hourly forecast times without a time zone are now read in the card's time zone, too.
- Two cards for the same place in different time zones no longer share cached Open-Meteo sunshine and rain data; changing a card's time zone no longer shows the previous zone's hours until the cache expires.
- Today's sunshine on a card in another time zone no longer includes hours from the server's previous day.

### Security

- A `url` tap or hold action now opens only `http://`, `https://` or a path on your Home Assistant. Other links, such as `javascript:`, `data:` or `mailto:`, do nothing, and the opened page can no longer reach back into the dashboard. If you used a `mailto:` or other non-web link, open it another way.

### Under the hood

- One shared calendar per time zone, one resolver for the card's zone in card and editor, one hour-key helper.
- Documentation: README and the configuration reference describe the Location panel, its switch presets and where sun, moon and elevation come from; the editor hints for sunshine, chance of rain and past data mention the card's location.

## [3.0.0-beta.2] — 2026-10-30

**Beta**, second round: beta.1 plus the sunshine fix below. Same rules as beta.1: only shown by HACS if you enabled beta versions for this card; 3.0.0 follows after about a week without problems. Report in [#358](https://github.com/chriguschneider/weather-station-card/issues/358).

### Fixed

- Past days' sunshine bars from a sunshine sensor now show the day's final value. A sensor that revises its forecast during the day (MeteoSwiss «sunshine duration today») no longer keeps its highest intermediate value.

## [3.0.0-beta.1] — 2026-10-29

**Beta.** This pre-release is for testing cards at another place. Install it only if you enabled "Show beta versions" for this card in HACS; everybody else keeps 2.14.0 and gets 3.0.0 once the beta has run for about a week without problems. Please report what you see in [#358](https://github.com/chriguschneider/weather-station-card/issues/358). The version is 3.0 because the card's time model changes (see "Changed"); existing configurations keep working unchanged.

### Added

- **A card for another place.** With `location: {latitude, longitude, time_zone}` and `time_zone: location`, everything on the card, clock, sun, moon, next rain, the chart's days and axes, is in that place's time; with `time_zone: server` the card shows that place's weather in your own time. `time_zone` accepts `server` (default), `location` or an IANA name (#343, #351).
- **Location panel, first in the editor.** It shows your Home Assistant home until "Use another location" is switched on; then a place search, a map with a draggable marker and a button "Determine elevation and time zone" fill in coordinates, elevation and time zone (one Open-Meteo request per click, nothing is fetched on its own). Site elevation lives here now (`location.elevation`; the old top-level `elevation` still works). The new labels are English in all languages except German until native speakers translate them.
- "Time format" selector (24-hour / 12-hour) below the attributes board, for the clock and the attributes row; the clock dropdown is now Off / On / On with seconds (#343).

### Changed

- Daily columns are cut by the card's calendar from hourly statistics, so a card for another time zone shows that zone's days (#343). Daily forecasts are read as calendar days, so providers that write UTC midnight (core Open-Meteo, MeteoSwiss) no longer show the previous day west of UTC. Nothing to change in your configuration.
- Sunrise, sunset, moon and solar strength follow the card's `location` (#351). The sunrise/sunset row is computed in the card and shows today's times (tomorrow's once both have passed); it is no longer a link to the `sun.sun` entity.

### Fixed

- Open-Meteo sunshine and past-data hours were shifted when `location` lay in another time zone than the server, and by one hour across a daylight-saving change.
- Lux sunshine cache refetched the whole history every hour when the browser was east of the Home Assistant server.

### Removed

- Unused SVG weather icons in `dist/icons/`, left over from the animated icon set removed in v1.9. Nothing changes on screen.

### Documentation

- The README explains the snow line rows, the sunshine source order, the `forecast.openmeteo`, `location` and `debug` options and how this card works together with MeteoSwiss Weather and MeteoSwiss Radar; the configuration reference no longer marks shipped features as unreleased and corrects several defaults.

### Under the hood

- Each card keeps its own time zone instead of sharing one per page (#354, ADR-0030).

## [2.14.0] — 2026-10-21

### Changed

- **The zero-degree level in 48 h row now shows where the snow line is
  heading.** With the sensor's hourly forecast (the MeteoSwiss
  integration provides it), the row shows the next low or high point
  with its weekday and time, e.g. "1,586 m Thu 05:00", behind an arrow
  for direction and pace (rises fast, rises, stays, falls, falls fast).
  The tooltip spells it out, including the turn after it ("then up to
  2,556 m Fri 06:00"). If that low brings the estimated snow line down
  to your site, the value turns the chart's precipitation colour and a
  small ❄ appears in front of it. Without the forecast attribute the row shows the
  sensor's value with a trend arrow as before; if the sensor has an `at`
  attribute (time of the minimum), the tooltip shows the lowest level,
  when it happens and the current level.
- **The zero-degree level row's icon shows how close the snow line is
  to you.** The snow line is estimated 300 m below the zero-degree level
  (MeteoSwiss' rule of thumb); the snowflake icon changes when it comes
  within 300 m of your site's elevation and again when it reaches it.
  The elevation comes from Home Assistant's settings, the sensor, or the
  new `elevation` option (editor: *Elevation (m)* under the station
  sensors). Nothing to do if Home Assistant knows your elevation.

## [2.13.0] — 2026-10-21

### Added

- **Tap a zero-degree row to see how the snow line moves.** When the
  48 h zero-degree sensor carries an hourly `forecast` attribute (the
  MeteoSwiss integration's does), tapping either zero-degree row opens
  a chart of the forecast zero-degree level for the coming days, with
  the lowest point marked. *History* in the popup still opens the
  sensor's usual dialog. Without that attribute a tap opens the sensor
  dialog as before. Nothing to configure.

### Changed

- **The zero-degree level in 48 h row now says it shows the lowest
  value.** The marker reads "min 48 h". If the sensor has an `at`
  attribute (time of the minimum), hovering the row shows the lowest
  level, when it happens and the current level. The labels in the
  editor changed to "Zero-degree level, lowest in 48 h".

### Fixed

- **Serbian in Latin script (Srpski) now gets its own translation in the
  card and the editor.** Thanks to @cpmarexel2f.
- **`current_temp_size` changes the size of the current temperature again.**
  Since 2.2.0 it only moved the reading. The default (28) now actually
  applies, so the temperature looks larger than the 18px you have seen
  since 2.2.0 (set `current_temp_size: 18` to keep the old size), and
  it is drawn in the primary text colour again instead of grey.

## [2.12.0] — 2026-10-20

### Added

- **`forecast.openmeteo: false` switches Open-Meteo off completely.**
  When you would rather show no sunshine bar than one that disagrees
  with your local weather service, set it in the card's YAML: the card
  then sends no Open-Meteo request at all and uses only the weather
  entity and your own sensors. The default (`true`) changes nothing.

## [2.11.0] — 2026-10-20

### Added

- **`location` option for cards about another place.** A card for a
  ski area or a holiday home showed past sunshine bars and history for
  your Home Assistant home. Add `location: {latitude: …, longitude: …}`
  and the Open-Meteo data of that card follows the place you name.
  Without it nothing changes; a malformed value is ignored with a
  config warning. YAML only for now.

## [2.10.0] — 2026-10-20

### Added

- **Zero-degree level in 48 h.** Wire `sensors.zero_degree_level_48h`
  (for example the MeteoSwiss *Zero-degree level in 48 h* sensor) and
  switch on `show_zero_degree_level_48h`, or place `zero_degree_level_48h`
  in `attributes_layout`, to see where the snow line will be in two days
  next to the current one. The row shows a trend arrow when the sensor
  has a numeric `change` attribute. The visual editor has the matching
  sensor picker and toggle.

### Changed

- **The sunshine bar uses the weather entity's own sunshine forecast
  when it has one.** Forecast entries with `sunshine_duration` (in
  minutes, e.g. from hass-meteoswiss-weather) now fill the bar, and
  Open-Meteo only fills the columns the entity leaves empty. When the
  entity covers every column, the card no longer sends your location
  to Open-Meteo for the sunshine bar (ADR-0028).

## [2.9.0] — 2026-10-17

### Added

- **Serbian translation** (Latin script) for the card and the visual
  editor. Home Assistant set to Serbian in either script picks it up.
  Thanks @cpmarexel2f (#295).

## [2.8.1] — 2026-10-10

### Fixed

- **"Next rain" no longer says *No rain* while it is raining.** When
  your station reports a rain rate above zero, the row shows *Now*
  regardless of what the radar or forecast sensor says; the tooltip
  names your station as the source.
- **No false "will be ignored" banner after switching the chart mode.**
  Cards with `attributes_layout` showed a warning listing every
  `show_*` row toggle as soon as the view-switch button was used,
  although none of them was set in the config.

## [2.8.0] — 2026-10-09

### Added

- **Chance of rain in the chart.** Turn on *Chance of rain* in the
  editor's chart rows (`forecast.show_precip_probability`) and each
  forecast column's precipitation label shows the probability next
  to the amount: `4.2 / 85` over `mm %`. The value comes from your
  weather entity when its forecast provides it (MeteoSwiss,
  AccuWeather, OpenWeatherMap, …) and from Open-Meteo otherwise.
  Past, measured columns keep their plain amount; a dry forecast day
  shows the chance alone from 30 % up. Works in the daily, today and
  hourly views. Off by default. (#288,
  [ADR-0027](docs/adr/0027-precip-probability-entity-first.md))

## [2.7.0] — 2026-10-08

### Changed

- **Times follow your Home Assistant server's time zone.** The clock,
  date, sunrise/sunset, moon and next-rain times, the chart's day and
  hour labels, and where one day ends and the next begins now use the
  time zone configured in Home Assistant instead of your browser's.
  If your server is in Switzerland and you look at the card from the
  US, you see Swiss time — and the day columns now match Home
  Assistant's own daily statistics. Nothing changes if you are in the
  same time zone as your server. (#285)

### Fixed

- West of Greenwich, the Open-Meteo past/forecast day count was off by
  one day.

### Under the hood

- Security update for a build-time dependency (`source-map-js`). The
  published card is unaffected.

## [2.6.0] — 2026-10-03

### Added

- **Next rain in the live panel.** A new row tells you when rain is
  expected, using the nowcast from the
  [MeteoSwiss Radar](https://github.com/chriguschneider/hass-meteoswiss-radar)
  integration: *in 12 min* while the radar sees rain coming, *~17:00*
  when the hourly forecast answers further out, *Now* while it rains and
  *No rain* otherwise (hover it to see how far the forecast was checked).
  The text follows the card's language and keeps counting down between
  the integration's five-minute updates. Turn it on with the *Next rain*
  sensor and the *Next rain* attribute pill, or in YAML with
  `sensors.next_rain` and `show_next_rain: true`. Newly added cards find
  the sensor by themselves; if the radar integration is installed but its
  nowcast is switched off, the editor tells you where to enable it.

### Under the hood

- The build no longer depends on `rollup-plugin-copy`, whose dependency
  chain carried a security advisory without a fix; a few lines in the
  build config copy the icons instead. The published card is unchanged.

## [2.5.0] — 2026-09-17

### Added

- **Arrange the attribute row yourself.** A new `attributes_layout` key
  takes a list of columns, each a list of rows (`pressure`,
  `dew_point_humidity`, `dew_point`, `humidity`, `precipitation`,
  `zero_degree_level`, `uv_illuminance`, `uv_index`, `illuminance`,
  `sun`, `moon`, `wind_direction`, `wind_speed`, `wind_gust_speed`).
  Every row is one line; the two combined rows keep dew point +
  humidity and UV + illuminance on one line as before, the singles
  split them. When set, the layout decides which rows show and where;
  the `show_*` toggles keep working for cards without one. In the
  editor the attribute pills now edit the layout, and an *Arrangement*
  board under them shows the columns: drag a row between them (arrow
  keys work too), drop it on *New column* to open one, or go back to
  the automatic arrangement with one click. See
  [docs/CONFIGURATION.md → Attribute layout](docs/CONFIGURATION.md#layout--display)
  (ADR-0025).
- **Zero-degree level row.** Wire `sensors.zero_degree_level` (for
  example the MeteoSwiss integration's *Zero-degree level* sensor) and
  switch on `show_zero_degree_level` — or place `zero_degree_level` in
  your layout — to show the snow-line altitude in the live panel. The
  value is formatted by Home Assistant's own entity formatter, so the
  integration's display precision applies.

## [2.4.3] — 2026-09-16

### Fixed

- **Wind from the weather entity showed the wrong unit.** With no
  station wind sensor, the card takes wind speed and gusts from
  `weather_entity`, but still assumed the values were in m/s. A
  PirateWeather breeze of 13 mph was shown as "13 m/s", and the
  inflated value turned the live icon to *windy*. Values taken from the
  weather entity now use its `wind_speed_unit`, `pressure_unit` and
  `temperature_unit`. If a sensor of the same pair is wired (wind +
  gust, temperature + dew point), the entity value is converted to that
  sensor's unit ([#253](https://github.com/chriguschneider/weather-station-card/discussions/253)).
- **Without an illuminance sensor, the live icon was always cloudy.**
  The card can only measure cloud cover from a lux sensor, so without
  one the live icon stuck at *cloudy*. It now takes the sky state
  (sunny / clear night / partly cloudy / cloudy) from `weather_entity`
  when one is configured. Rain, fog and wind still come from the
  station ([#253](https://github.com/chriguschneider/weather-station-card/discussions/253)).

### Under the hood

- Development tooling updated (Playwright, ESLint, Rollup,
  typescript-eslint). No effect on the card.

## [2.4.2] — 2026-08-28

### Fixed

- **The sunshine bar over today showed yesterday's total.** A morning
  with half an hour of sun was drawn as yesterday's 11 h. A
  sunshine-duration sensor is a counter that resets at local midnight,
  but the reset lands a moment *after* the hour rolls over, so Home
  Assistant records the 00:00 hour as "lowest 0, highest <yesterday's
  final>" — and the card was reading the day's highest value. Today
  now reads the sensor directly, which is also fresher: daily
  statistics only summarise completed hours, so they lag by up to an
  hour and are empty entirely just after midnight.
- **The same leftover could land on any past day.** A day that was
  dimmer than the one before it inherited its neighbour's total —
  yesterday 11 h, today 3 h, and both bars said 11 h. It stayed
  invisible whenever the week kept getting sunnier, because a rising
  series is its own highest value, which is why this went unnoticed for
  so long. Past days are now recovered from hourly data, where the
  leftover can only ever sit in the midnight hour. Costs one extra
  recorder request, only when a sunshine sensor is configured, and it
  shares the same request de-duplication as everything else.

### Removed

- **The sunshine-duration row is gone from the live panel.** The daily
  sunshine total was printed as its own attribute cell next to UV and
  the sun times, while the chart below already shows the same number as
  a labelled bar per day — the panel row was saying twice what one
  glance at the bars tells you. The `show_sunshine_duration` option and
  its editor switch are removed with it. Nothing needs to change in
  your YAML: the key is still accepted and simply ignored, so no
  "unknown option" warning appears. `sensors.sunshine_duration` is
  untouched and keeps feeding the chart's sunshine bars.

## [2.4.0] — 2026-08-24

> **Highlights** — stations that publish rain rate and daily total as
> two separate entities can now feed both, which also lets the live
> weather icon show rain on a counter-based setup for the first time;
> every option in the editor's chart-row, element and attribute lists is
> visible again instead of hiding behind an add-dropdown; and a
> long-standing mismatch that made one attribute switch another one off
> is fixed.

### Fixed

- **Switching one attribute on could switch another one off.** Turning
  on humidity made the pressure row disappear — and nothing about
  pressure had been touched. The editor and the card disagreed about
  which values count as "default": the editor treated pressure as on by
  default, the card as off. Because the editor deletes any setting that
  sits on its default instead of writing it out, the explicit
  "pressure: on" your card was created with got dropped, and the card
  then fell back to off. The same mismatch existed for the condition
  text under the current temperature. Both are fixed, and a new test
  compares every editor default against the card's on every build, so
  the two cannot drift apart again. If you had worked around this by
  setting `show_pressure: true` by hand, that keeps working — nothing
  in your YAML needs to change.

### Changed

- **Every editor option is visible again.** The chart rows, main-panel
  elements and attribute cells were multi-select fields that showed only
  what you had already switched on, as chips with a small ×; everything
  else hid behind an add-dropdown. If you didn't know the card had a
  sunshine bar, you never found it. All three are now rows of toggle
  pills — filled means on, outlined means off, one click either way. The
  full option set is on screen at all times, adding and removing take the
  same single click, and the row no longer reflows under your pointer as
  you toggle. The YAML is untouched: same keys, same defaults, and a key
  that returns to its default is still dropped from the config.

### Added

- **Feed the card your station's rain rate directly** (#253) — a new
  `sensors.precipitation_rate` slot next to `sensors.precipitation`. If
  your station publishes rate and daily total as two separate entities
  (ESPHome rain gauges, Ecowitt's `*_rain_rate` next to `*_rain_today`,
  WeatherFlow Tempest, or your own Derivative helper), wire both: the
  counter keeps drawing the chart bars, and the rate sensor now drives
  the live precipitation cell instead of the card reconstructing a rate
  from the counter. Two things get better as a result. Your measured
  `mm/h` replaces a 15-minute reconstruction, and the card stops keeping
  the sample buffer, the `localStorage` write and the 30-second
  recompute timer that the reconstruction needed. More importantly, the
  **live weather icon can finally show rain on a counter-based setup** —
  it was never able to, because a cumulative total is not a rate and the
  classifier refuses to guess one. `in/h` sensors are converted before
  the rain thresholds are applied, the display unit still follows
  `units.precipitation`, and if the rate entity goes unavailable the card
  falls back to deriving a rate from the counter. The new slot appears in
  the visual editor next to the precipitation picker, and is never
  queried from the recorder.

## [2.3.0] — 2026-08-21

> **Highlights** — the visual editor was redesigned from a ~4,200 px
> scroll into one compact screen of collapsible panels; the whole card
> (editor included) now speaks **23 languages**; the moon line computes
> itself with no Moon integration; and two long-standing chart/live-row
> refresh bugs are fixed.

### Added

- **The editor speaks 23 languages.** Only English and German carried
  editor translations — every other language fell back to English
  across the entire visual editor. The card now ships a fully
  translated editor in Bulgarian, Catalan, Czech, Danish, Greek,
  Spanish, Finnish, French, Hungarian, Italian, Korean, Lithuanian,
  Norwegian Bokmål, Dutch, Polish, Portuguese, Romanian, Russian,
  Slovak, Swedish, and Ukrainian: panel headings and state summaries,
  sensor labels, the multi-selects, the clock and past-source
  dropdowns, unit labels, and the long hints. Terminology follows each
  language's Home Assistant frontend and national weather-service
  conventions, and a new parity test keeps every language complete
  (and placeholders intact) from now on.

### Changed

- **The visual editor collapses into expansion panels — from a ~4,200 px
  scroll to one screen.** (ADR-0023) The four basics (mode, chart type,
  title, weather entity) stay directly visible; everything else lives
  in five collapsed panels whose headers summarise the current state
  ("4+7 days · 8 columns · 5 rows"), so the closed editor reads as a
  configuration overview. Inside the panels: the sensor pickers sit in
  a two-column grid ordered as thematic pairs (temperature | pressure,
  humidity | dew point, wind | gusts, …); the six chart rows, the
  main-panel elements, and the attribute cells each become one
  multi-select field; the three clock booleans project onto a single
  clock dropdown; number fields and unit dropdowns pair up in
  two-column grids. A new "Past data" source dropdown replaces the
  buried Open-Meteo opt-in toggle — the runtime always prefers station
  sensors, so the choice is now explicit, and picking Open-Meteo hides
  the pickers (and drops `sensors:` from the config so editor and card
  agree). `forecast.chart_height` is now editable in the editor. The
  YAML schema is unchanged — every existing key keeps its meaning; the
  removed `condition_mapping` editor plumbing was dead code (the keys
  remain YAML-configurable).

- **Sunrise and sunset share one line again.** v2.2 cut the sun row
  down to only the next event; the row now shows both times side by
  side (rise first, set second), each with its own icon, while the
  moon line keeps the second line. Note `sun.sun` only exposes the
  *next* rise/set, so during the day the rise column shows tomorrow's
  sunrise.

- **Humidity moved onto the dew-point line — and is now opt-in.** The
  live panel's climate column no longer spends a full row on humidity:
  when `show_humidity: true` is set, the value appears right after the
  dew point on the same line (with its own icon and entity link). By
  default the line shows only the dew point. Humidity alone still
  renders on that line if no dew point is wired or `show_dew_point` is
  off. The editor toggle now correctly reflects the opt-in default
  (it previously showed "on" for configs that never set the key).

- **The moon line computes itself — HA's Moon integration is no longer
  needed.** The sun cell's moon line no longer reads any entity:
  illuminated fraction, waxing/waning, and the next moonrise/moonset
  are computed in-card from the clock and HA's configured location
  (ADR-0022). The 8-step phase icon is replaced by a dynamically drawn
  disc that shows the *exact* illumination (a 78 % gibbous looks
  different from a 60 % one), painted true to nature in both themes —
  lit side white, shadow black, with a thin theme-contrast outline —
  and mirrored on the southern hemisphere where the moon appears
  flipped. The localized phase name gives way to the illumination
  percentage plus the next moon event (`↑ 21:14` / `↓ 06:32`). The line now
  renders for every install with the sun cell enabled — no Moon
  integration, no configuration. Opt out with `show_moon: false`.
  `sensors.moon_phase` is deprecated and ignored (still accepted, so
  v2.2 configs keep validating).

### Fixed

- **The units section speaks your language.** The three unit labels
  ("Show pressure in", …) were hardcoded English — the only
  unlocalized strings in the editor. They now come from the locale
  files.

- **Three locale slips.** The Slovak file said Czech "Slunce" for
  sunshine (now "Slnko"); Ukrainian and Bulgarian carried the Russian
  "Солнце" (now "Сонце" / "Слънце").

- **Precipitation bars rescale as the rain develops — no reload needed.**
  The chart's y-axis ceilings were computed once when the chart was
  built; the in-place data refresh that runs while the card stays on
  screen kept drawing new values against that stale scale. During
  intensifying rain a bucket that outgrew the old ceiling clipped flat
  at the top (and neighbouring bars read as equally tall) until a page
  reload rebuilt the chart. The precipitation ceiling — and the
  temperature-axis padding, which had the same frozen-at-build-time
  problem on long-running dashboards — are now re-derived from the
  fresh data on every update, on the same redraw.
- **The pressure-trend arrow shows up again after a page load.** Since
  v2.2.0's stale-while-revalidate hydration, the first recorder result
  after opening a dashboard usually matches the persisted station
  payload, and the identical-payload guard skipped the 3-h
  pressure-delta fetch along with the redundant re-render — the
  pressure row stayed on the legacy gauge icon until the next hour
  bucket changed the payload. The delta refresh now runs on every
  station callback, ahead of the guard; its hourly cache keeps the
  extra invocations free.

## [2.2.4] — 2026-08-09

### Fixed

- **The today view stays on whole days.** After midnight (or whenever
  the weather provider extends its forecast) the day pager could end
  up showing a window like "yesterday 21:00 → today 18:00" instead of
  one full calendar day. The view now re-aligns itself to whole-day
  pages after every data refresh.
- **The first day no longer goes missing from the hourly timeline.**
  History used to start exactly N×24 hours before "now", so the oldest
  day appeared as a sliver too narrow to carry its label in the
  timeline below the chart. History now starts at that day's midnight
  — the first day is complete, in the chart and in the timeline.

## [2.2.3] — 2026-08-08

### Added

- **Solar-irradiance sensors (W/m²) work as the illuminance source.**
  Stations that report solar irradiance instead of lux (SWS-12500,
  Ecowitt solar sensors, …) can now be picked in the same
  `sensors.illuminance` slot — detected by unit (`W/m²`) or
  `device_class: irradiance` and converted internally at 120 lm/W
  daylight luminous efficacy. Feeds the condition classifier, the
  lux-derived station sunshine, and the live sun-strength row; the
  editor's sensor picker lists irradiance entities, and auto-detection
  falls back to them. Fine-tuning stays available via
  `condition_mapping.sunshine_lux_ratio`.
  ([community report](https://community.home-assistant.io/t/weather-station-card-weather-station-meets-forecast/1011385/15))

## [2.2.2] — 2026-08-08

Readability release, shaped by maintainer-guided visual reviews:
chart labels stay legible on every background, dark themes lose their
murky forecast gold, and a scroll-dependent bar-colour bug is gone.

### Changed

- **Temperature labels get a background-colour halo.** Every "16°"
  value is drawn with a 3-px outline in the card background colour, so
  labels stay readable on top of full-strength sunshine and
  precipitation bars — in both themes, without changing the palette.
- **The temperature line always leaves room for its labels.** The
  TempAxis padding is now pixel-aware: at small `chart_height` values
  the proportional top/bottom reserve fell below the label's fixed
  pixel need and values poked into the date/time band. The scale now
  pads until the labels fit; at the default chart height nothing
  changes, and the sunshine/precipitation bars (own axes) keep their
  exact heights.
- **Forecast sunshine bars look golden in dark themes.** The default
  gold at 45 % opacity blended with dark card backgrounds into a murky
  olive; dark themes now render the forecast side in a warmer honey
  gold (`rgba(255,193,7,0.58)`). The measured side stays full-strength
  original gold, light themes are unchanged, and a custom
  `sunshine_color` keeps the classic behaviour.
- **The low-temperature line's default blue is now theme-aware.** The
  single steel-blue default read washed-out on light backgrounds and
  dropped to ~2.5:1 contrast in dark themes. The DEFAULT now resolves
  per theme (deeper blue on light, brighter blue on dark, picked via
  the card background's luma); any colour set in YAML or the editor
  is untouched.
  ([community report](https://community.home-assistant.io/t/weather-station-card-weather-station-meets-forecast/1011385/15))

### Fixed

- **Measured bars no longer borrow the forecast tint after scrolling.**
  uPlot's bar renderer indexes per-bar colour arrays by absolute data
  index, but the card supplied window-relative arrays — once the
  virtualized canvas panned, every bar colour shifted by the window
  offset and (most visibly) today's measured rain rendered in the
  pale forecast colour. Colours are now supplied absolutely indexed.
- **Dew point shows at most one decimal.** Dew points sourced from a
  weather entity's attribute are often computed full-precision floats
  and rendered raw (`12.345678 °C`); the live panel now caps the
  display at one decimal, matching the main temperature. Clean sensor
  values pass through unchanged.
  ([community report](https://community.home-assistant.io/t/weather-station-card-weather-station-meets-forecast/1011385/15))

## [2.2.1] — 2026-08-07

Polish release for the v2.2.0 day pager plus a calmer restart
experience: pager pages are always full, the day timeline only shows
whole days, and an HA restart no longer paints the card red.

### Changed

- **Calmer handling of unavailable sensors (HA restart).** When
  sensors flip to `unavailable` — typically for a minute or two after
  a Home Assistant restart — the card no longer paints a red error
  banner listing every sensor. Instead: the live panel keeps showing
  the last known values, slightly dimmed, with a subtle
  "Waiting for sensor data…" line; the red treatment is gone entirely.
  Only when a sensor stays unavailable beyond a 5-minute grace period
  (and HA reports it is fully running) does a compact warning line
  appear. Fixes [#213](https://github.com/chriguschneider/weather-station-card/issues/213).

### Fixed

- **Hourly-ish data windows end on whole calendar days.** The
  count-based window (`days × 24` hours from now) ended mid-day, so
  the day timeline grew a sliver segment — a "day" holding a single
  trailing hour (e.g. a lone `Fri 00:00` column). The forecast tail
  now stops at the last fully covered day and the oldest station day
  starts at midnight; the current day ("now") is untouched. A forecast
  shorter than one day is never dropped.
- **The today view never opens on a half-empty page.** Single-sided
  setups anchor on their data instead of the calendar day:
  forecast-only pages start at the first forecast block (rolling
  next-24-h windows — previously an evening mount showed a blank grid
  with the forecast squeezed into the last columns), station-only
  pages end at the "now" block (rolling last-24-h window — previously
  the evening of the current day was empty grid). Combination keeps
  calendar pages, where both sides fill the day. Fully empty leading
  days (e.g. recorder history shorter than `days:`) are skipped in
  every mode.

### Under the hood

- Unit tests for the v2.2.0 leaf modules (`series-cache`,
  `shared-requests`) and day-pager helpers; both utils joined the
  vitest coverage scope (they were invisible to the coverage report
  and dragged SonarCloud's new-code coverage below the 80 % gate).
- The SonarCloud job now waits for the quality-gate verdict
  (`sonar.qualitygate.wait`) — a failing gate blocks the PR instead
  of surfacing on master after the merge.

## [2.2.0] — 2026-08-07

The "flip through your week" release: the today view becomes a day
pager, scrolling gets a navigable day timeline, the live panel links
every value to its sensor — and the chart pipeline was rebuilt so all
of this runs smoothly on Raspberry Pi dashboards and wall tablets.

### Added

- **The today view is now a day pager.** Instead of a fixed 24-hour
  window, the viewport frames exactly one calendar day (8 × 3-hour
  blocks, aligned to 00/03/…/21 o'clock) and pages day-wise through
  your whole `days:` window: the chevrons step one day at a time,
  free scrolling settles on day boundaries, and the view opens on the
  current day. Measured hours draw solid, forecast hours dashed —
  same rules as before. `forecast.number_of_forecasts` is ignored in
  this mode (the "one day per page" frame is the point).
- **Day timeline under the scrolling chart.** Hourly and today mode
  show a slim minimap below the chart: one segment per calendar day
  (today bold), with a translucent thumb marking the visible section.
  Click or scrub it to navigate. The date of the leftmost/rightmost
  visible column is also overlaid at the viewport edges, so you always
  know which day you're looking at mid-scroll.
- **Every live-panel value opens its sensor.** Temperature, humidity,
  pressure, wind, sun strength, condition — clicking (or keyboard-
  activating) a value opens Home Assistant's more-info dialog for the
  sensor behind it, same as HA's own entities card. Values without a
  backing entity render as plain text.
- **Moon phase in the live panel.** The sun cell now shows the current
  moon phase (icon + localized name) fed by HA's official
  [Moon integration](https://www.home-assistant.io/integrations/moon/).
  Auto-detected (`sensor.moon_phase`, legacy `sensor.moon`) or set
  explicitly via `sensors.moon_phase`. No entity → no line.
- **Only the next sun event is shown.** During the day that's the
  sunset, at night the sunrise — the other one was hours of stale
  information. The freed line carries the moon phase.

### Changed

- **Scrolling and redraws got dramatically cheaper.** The chart canvas
  is now viewport-sized and pans while you scroll, instead of being a
  full-content-width bitmap (~7 700 px at hourly) repainted on every
  frame. Label plugins skip off-screen columns. Redraw cost now scales
  with what's visible, not with how much data is loaded.
- **Sharper temperature line on standard-DPI screens.** The line is
  drawn at 2 px into a supersampled buffer on low-DPI displays (wall
  tablets, older monitors), eliminating the "pixelated" look; the
  forecast dash pattern is longer and calmer.
- **The card paints instantly after a reload.** The last fetched
  station and forecast series (up to 12 h old) are persisted and shown
  immediately while the live fetch — 0.5–3 s of recorder roundtrip on
  Pi-class hosts — runs in the background. The skeleton only appears
  on a genuinely cold cache.
- **Several cards share one request.** Dashboards with multiple
  weather-station-cards used to issue identical recorder / history /
  Open-Meteo requests once per card; identical requests now collapse
  into a single roundtrip shared by all cards in the tab.
- **The lux-sunshine derivation stopped refetching history it already
  knows.** Sunshine hours for completed days are cached per day; each
  hourly poll now only fetches today's illuminance samples (~1/8 of
  the previous payload).
- **Hidden dashboards go fully idle.** When the tab or dashboard is
  not visible, the 1 Hz clock stops and the hourly station poll is
  deferred; both resume (and refresh immediately) the moment the
  dashboard is shown again.

### Fixed

- Calendar-aligned 3-hour aggregation: recorder gaps no longer shift
  later blocks off their wall-clock slot in the today view.
- The 1 Hz clock timer was re-created on every render and kept running
  when `show_main` was turned off; it is now managed idempotently and
  stops with the panel.
- Sensor state changes no longer trigger a full chart repaint per tick
  — the chart only redraws when the plotted series actually changed.

### Under the hood

- New ADRs: [0019](docs/adr/0019-virtualized-chart-canvas.md)
  (virtualized canvas + supersampling),
  [0020](docs/adr/0020-cross-card-request-dedup-and-persistent-caches.md)
  (request dedup + persistent caches),
  [0021](docs/adr/0021-today-mode-day-pager.md) (today day pager).
- New leaf modules `src/utils/shared-requests.ts` (keyed in-flight
  dedup + result TTL; results are shared references — derive, don't
  mutate) and `src/utils/series-cache.ts` (versioned localStorage
  stale-while-revalidate with expired-slot pruning). Cache keys carry
  the full fetch signature including the sensor role=entity mapping.
- `effectiveVisibleBars` is resolved in the chart orchestrator and
  passed to `draw.ts` via `BuildChartOpts` — config interpretation
  stays out of the render module (dependency-cruiser gate is green).
- scroll-ux rebinds when the timeline appears/disappears on a reused
  wrapper element; programmatic day-page navigations declare their
  destination so the settle-snap can't cancel them mid-flight, with a
  failsafe snap if an animation is interrupted.
- The moon-phase entity joins the entity-delta gate's watch list;
  it is excluded from the recorder statistics fetch (enum sensor).

## [2.1.9] — 2026-06-12

### Fixed

- **The temperature line stays sharp when the card changes width.** When
  the card got wider or narrower after the chart was first drawn — for
  example when opening or closing the Home Assistant sidebar, resizing
  the browser window, or while the dashboard grid was still settling —
  the chart canvas was stretched to the new width instead of being
  redrawn, leaving the temperature line pixelated and blurry (most
  visibly in the hourly view). The card now redraws the chart at the
  new width, so the line stays crisp. Nothing to change in your
  configuration.
- **The card reliably notices width changes again.** Two related gaps
  meant the card could stop reacting to size changes entirely: the
  size observer could attach before the card's frame existed (and then
  watched nothing forever), and after switching dashboard views it was
  never re-attached. Both paths are fixed, so the sharp-line fix above
  also holds across view switches and slow first renders.

### Under the hood

- `measureCard()`'s skip-rebuild guard now calls `chart.resize()`
  (→ `uplot.setSize()`) when the `.chart-container` width changed while
  the bar count did not. The guard previously assumed Chart.js's
  `responsive: true` observer would handle this — that observer died
  with the uPlot swap (ADR-0012). Regression spec:
  `tests-e2e/chart-resize-sharpness.spec.ts`.
- ResizeObserver wiring made self-healing: `_observeResizeTarget()`
  re-pins the observer to the live `<ha-card>` on every render (Lit can
  swap the element between render branches; the delayed attach could
  fire before the first render committed), and `detachResizeObserver()`
  resets `resizeInitialized` so a reconnect re-attaches instead of
  staying observer-less for the rest of the element's life.
- Removed the v2.0 feedback call-out from the README.
- The README's release badge refreshes right after a release instead of
  lagging up to a day: `build.yml` now dispatches `badges.yml` after the
  release-asset upload. The workflow's `release: published` trigger had
  never fired — the release is created with `GITHUB_TOKEN`, whose events
  never trigger other workflows (GitHub's recursion guard); an explicit
  `gh workflow run` is exempt from that guard.

## [2.1.8] — 2026-06-11

A pure performance release: the card now sits idle between weather
updates instead of redrawing continuously, which noticeably lowers CPU
use and battery drain on wall tablets, Raspberry Pi dashboards and the
Companion app. Nothing to change in your configuration.

### Changed

- **The card no longer redraws on every Home Assistant state change.**
  Home Assistant notifies every card a few times per second whenever
  *anything* in your home updates — a light, a motion sensor, a media
  player. The card used to re-render and redraw its chart on each of
  those notifications even though its own weather data hadn't moved.
  It now checks first whether one of *its* sensors actually changed
  and otherwise does nothing, so on a busy installation the card's
  continuous background CPU load drops to near zero. Updates from your
  weather sensors still appear immediately.
- **The icon rows below the chart appear faster.** The per-hour
  condition icons and wind arrows (up to 168 of each in hourly view)
  now render as lightweight built-in graphics instead of one Home
  Assistant icon element per column, which removes most of the delay
  before the rows fill in after the chart appears. They look the same
  as before.

### Under the hood

- Entity-delta gate in `set hass` with reference-compared snapshots
  (ADR-0017); `weather` synthesis keeps a stable object identity and
  `_hass` is no longer a reactive property.
- Per-column `<ha-icon>` replaced by an in-bundle MDI SVG sprite with
  `<ha-icon>` fallback for unknown names (ADR-0018).
- Cumulative-precipitation buffer persists to localStorage only when
  its content changed; CSS sheet generation memoized; dead per-column
  day/night Date math removed.
- New advisory steady-state perf spec
  (`tests-e2e/perf-steady-state.spec.ts`) asserts zero renders / zero
  chart redraws on unrelated hass ticks (50 ticks: ~547 ms → ~1 ms on
  the dev machine).

## [2.1.7] — 2026-06-10

### Added

- **You can now hide the daily / today / hourly switch button.** If you
  only ever use one forecast view, the small button that toggles between
  them is just clutter — you can now turn it off. In the visual editor
  open the **Chart** section and switch off **View-switch button** (in
  YAML: `forecast: { show_mode_toggle: false }`). The button stays on by
  default, so existing cards are unchanged.

### Fixed

- **The hourly temperature line is no longer blurry.** On the scrolling
  hourly view the temperature line could look pixelated or fuzzy, because
  the chart was drawn before its full width was known and then stretched
  to fit. The chart now waits until its real width is settled before
  drawing, so the line is sharp. Nothing to change in your configuration.
- **The forecast no longer goes blank after switching dashboard views.**
  Navigating away to another dashboard view and back could leave the
  forecast chart empty — the condition icons were there but the chart
  area stayed blank until a reload. The card now rebuilds the chart when
  it comes back, so the forecast is always drawn.

## [2.1.6] — 2026-06-04

### Fixed

- **Forecast numbers now keep up with the bars on always-on dashboards.**
  On wall-mounted tablets and other screens that stay on the card for a
  long time, a rain bar could grow taller while the millimetre figure
  printed on it stayed stuck at an older, smaller value — and the same
  could happen to the temperature and sunshine figures. The numbers now
  refresh together with the bars on every update, so the value you read
  always matches the bar you see. Nothing to change in your
  configuration.

## [2.1.5] — 2026-06-01

### Fixed

- **The current day no longer goes missing from the daily forecast right
  after midnight.** In the first hour or so of a new day — before your
  weather station has recorded a full hour for it — today's column could
  end up with no temperature, leaving a gap between the past days and the
  forecast. The card now uses your station's live temperature reading for
  today, so the current day always shows a measured temperature and the
  chart line stays connected. As the day goes on and more is recorded,
  today's high and low fill in as usual. Nothing to change in your
  configuration.

## [2.1.4] — 2026-05-31

### Fixed

- **Rain bars now show how much rain is forecast.** On the "today" view,
  once heavier rain was expected the bars stopped growing past a certain
  point — so a downpour and a moderate shower could end up the same
  height, and the bars no longer told you which hours were the wettest.
  The bars now scale to the rainiest period on screen, so a taller bar
  always means more rain. Light-rain days look the same as before — a
  drizzle still shows as a small bar.

## [2.1.3] — 2026-05-29

### Added

- **Rain can now be shown in inches.** If your rain sensor measures in
  inches, the precipitation reading in the attributes row now shows
  inches (for example `0.10 in/h`) instead of being labelled with
  millimetres. This happens automatically — nothing to set up. You can
  also force a unit either way: in the visual editor open **Units** and
  pick **Convert precipitation to** → millimetres or inches (in YAML:
  `units: { precipitation: in }` or `mm`). When you set this, the
  precipitation amounts on the chart bars switch to the same unit too.
  Cards that already show millimetres look exactly the same as before.

## [2.1.2] — 2026-05-28

### Fixed

- **Weather-condition icons no longer misread sensors that report in
  km/h, °F or inches.** If your station reports wind in km/h,
  temperature in °F, or rain in inches, the card could choose the wrong
  condition icon — most visibly a warning symbol (a circle with an
  exclamation mark) next to the temperature and on the past days, even
  in perfectly calm, mild weather. Snowy days could also show up as
  rain. The card now reads those units correctly, so the "now" icon and
  the past-day icons match the real weather. Cards already using m/s, °C
  and mm are unaffected, and there is nothing to change in your
  configuration.

## [2.1.1] — 2026-05-28

### Fixed

- **Temperatures now show one decimal everywhere when rounding is off.**
  With **"Round temperatures"** turned off, every temperature on the
  chart — in the daily, today and hourly views — now shows one digit
  after the decimal point (for example `28.0°`). Before, some views
  showed whole numbers while others showed a decimal, depending on where
  the weather data came from. Turning **"Round temperatures"** on still
  shows whole numbers, exactly as before. Nothing to change in your
  configuration.

## [2.1.0] — 2026-05-21

### Added

- **The chart can now show a past section without a weather station.**
  If your card uses a weather entity for the forecast but you own no
  sensors, the left (past) half of the chart used to stay empty. Switch
  on **"Open-Meteo past data"** in the visual editor and the card fills
  it with recent temperature, rain, wind and weather-condition data
  from the free Open-Meteo service, right beside your forecast. It
  works in the daily, today and hourly chart views.

  It is off by default, and only used when you have no sensors of your
  own — add even one sensor and your own measurements take over.
  Switching it on sends your Home Assistant location to Open-Meteo, the
  same as the existing sunshine feature. Existing cards are unaffected.

### Changed

- **The editor explains an empty past section instead of leaving you
  guessing.** When a card has no sensors and Open-Meteo past data is
  off, the editor now switches it to forecast-only and tells you how to
  bring the past section back — wire up a sensor, or turn on Open-Meteo
  past data.

## [2.0.1] — 2026-05-20

### Changed
- **A freshly-added card starts with a fuller layout.** When you add
  the card to a dashboard it now arrives with the live panel, the
  current-condition line, the attributes row, the clock and date, and
  a 5-day past/forecast window already switched on — closer to a
  finished card, with less to configure. Sensors and the weather
  entity are still auto-detected. Existing cards are unaffected.

### Fixed
- **The configuration check no longer warns about standard Home
  Assistant settings.** A card placed in a dashboard's grid — which
  Home Assistant tags with its own sizing options — is no longer
  reported as a problem, and number settings entered through the visual
  editor (which Home Assistant stores as text) are accepted as-is.
  Genuine typos and truly unknown options are still flagged.
- **Card icons are the right colour again.** v2.0.0 accidentally
  painted the card's icons a fixed blue on Home Assistant themes that
  don't define an icon colour of their own. Icons now follow the
  card's normal text colour again, the same as before v2.0.
- **Adding a new card no longer fails outright.** A freshly-added card
  whose automatic sensor detection found nothing used to error out
  completely — before its editor could even open. It now shows a calm
  placeholder inviting you to pick your sensors in the editor, instead
  of a wall of `NaN` values and a red error box, and stays fully
  usable.

## [2.0.0] — 2026-05-20

A stability-and-polish milestone. The card no longer shows a blank box
when a sensor sends bad data, points out typos in your YAML settings,
follows your custom Home Assistant theme's colours, lays out cleanly on
phones and narrow dashboard columns, and starts up a little faster. No
configuration change is needed — your existing card keeps working
exactly as before.

### Added
- **A typo in your card settings is now pointed out instead of being
  silently ignored.** If you misspell an option or use one that
  doesn't exist, the card shows a short amber message naming the
  problem — for example "did you mean `forecast_days`?" — and, where
  it can, suggests the correct spelling. It also flags a value of the
  wrong kind, like text where a number is expected. The card still
  works normally with its defaults; the message is just a heads-up so
  a forgotten setting no longer goes unnoticed.
- **A clear message when your Home Assistant is too old for the card.**
  If the card runs on a Home Assistant version older than it supports,
  it now shows a short notice asking you to update Home Assistant,
  instead of possibly showing a blank card. On a current Home Assistant
  you see nothing new.
- **New optional `debug` setting for troubleshooting.** Add `debug: true`
  to the card's YAML and a small foldable diagnostics panel appears at
  the bottom of the card. It shows what the card actually detected — the
  weather and sensor entities it resolved, whether each one was found in
  Home Assistant, the display mode it chose, and a plain-language reason
  if a part of the chart came up empty. Handy when the card isn't
  showing what you expect. It is off by default and invisible unless you
  switch it on, so leave `debug` out entirely once you are done. There is
  no toggle for it in the visual editor — it is YAML-only on purpose, to
  keep the editor uncluttered.

### Changed
- **The card now follows your custom Home Assistant theme's colours.**
  If you use a custom theme, the chart frame, the scroll and toggle
  buttons, the date and time text, and other card details now pick up
  your theme's colours instead of fixed ones. On the standard light or
  dark theme nothing changes — the card looks exactly as before. No
  configuration change needed.
- **First load is a bit lighter.** The card's visual editor (the
  one you see when clicking the pencil on a card) now loads
  on-demand instead of on every card display. You save a few
  kilobytes per fresh dashboard load; the editor still works
  exactly the same when you do open it.
- **The card now ships only the language you actually use.**
  Previously every install carried the translation strings for
  all 23 supported languages. Now your browser only fetches your
  own language; you savely 15 kilobytes per fresh load.
  No configuration change needed.
- **The chart should appear faster, especially on phones and tablets.**
  The card uses a smaller, lighter charting library under the hood
  now. You should notice a quicker first paint when opening the
  dashboard in the HA Companion app or after a fresh browser tab,
  particularly on older devices. No configuration change needed.
- **The chart now fades into view when it first appears.** Instead of
  the per-bar grow-from-baseline that the old charting library played,
  the whole chart now gently slides in and fades up over a quarter of
  a second. Smooth on phones, tablets and older devices. The `Disable
  animation` toggle in the editor (and `forecast.disable_animation`
  in YAML) skips this animation entirely; the system-wide "reduce
  motion" setting is also respected automatically.
- **Precipitation row now shown by default.** If a precipitation sensor
  is wired in the card config, the live panel now shows the current
  precipitation rate automatically — no extra toggle needed. To hide
  the row, set `show_precipitation: false` in YAML or flip the toggle
  off in the visual editor.
- **Chart area shows a placeholder while data loads instead of a blank
  box.** Right after opening the card on the dashboard, the chart
  area now shows a faint grid that previews where columns will appear;
  the real chart slides in once the weather data has finished loading.
  Most noticeable when first opening the HA Companion app or
  refreshing a browser tab. No layout shift when the chart commits —
  the rows below stay put. No configuration change needed.
- **The card now lays out cleanly in narrow dashboard columns and on
  phones.** When the card sits in a slim column — for example in the
  Home Assistant Companion app, or a multi-column phone dashboard —
  the live panel, the readings row and the chart now shrink and
  rearrange to fit instead of being clipped or spilling off the edge.
  The weather icon and clock scale down, the readings wrap onto a
  second line when space is tight, and in very narrow slots the clock
  moves below the temperature. On a normal-width dashboard the card
  looks exactly as before. No configuration change needed.
- **Smoother scrolling and easier-to-tap controls on the hourly chart.**
  Swiping the hourly chart sideways on a phone or tablet now feels
  smoother — the card no longer briefly holds up your finger drag.
  The little round buttons (switch view, jump back to now, the left
  and right arrows) now have a larger invisible tap zone, so they are
  easier to hit accurately on a touchscreen. The buttons look exactly
  the same; only the area that responds to your finger is bigger. No
  configuration change needed.

### Fixed
- **24-hour view now shows real high and low temperatures from the
  actual hourly readings.** The high-temp line now traces the warmest
  hour of each 3-hour block, the low-temp line the coolest — both are
  real measured or forecast values, not averages. The second line also
  shows up consistently across both halves of the chart (the past
  observations and the future forecast), regardless of which weather
  integration you use.
- **Hourly view no longer draws a duplicate temperature line.** Some
  weather integrations (notably the Open-Meteo hourly forecast)
  publish a "low" value per hour that is identical to the regular
  temperature. The card was drawing both, leaving a dashed line
  directly on top of the solid one. The hourly view now shows a single
  temperature line — the dual high/low pair stays in the 24-hour and
  daily views where it is meaningful.
- **Column labels in the 24-hour view stay on the 3-hour grid across
  all providers.** With some forecast providers the chart used to show
  a small 2-hour gap in the time labels at the boundary between
  observed and forecast data (e.g. "...13:00, 15:00, 18:00..." instead
  of "...13:00, 16:00, 19:00..."). The boundary is now de-duplicated
  so both halves stay on the same 3-hour grid regardless of which
  integration emits the hourly forecast.
- **Date label always visible in the hourly view.** When you open the
  hourly chart or scroll horizontally, the current date now stays
  pinned to the left edge of the visible portion. Day boundaries also
  carry their own date label so it is always clear which day a column
  belongs to, including after a midnight crossing.
- **Weather icons now align with their chart columns.** The condition
  icon row underneath the chart used to drift out of column alignment
  when the icons had slightly different widths. Each icon now occupies
  an equal-width cell matched to the column above it.
- **Today's daily column no longer goes missing in the first quarter
  hour after midnight.** Right after midnight (until your station has
  aggregated its first reading of the new day) the chart used to drop
  today's station column entirely — the weekday label for yesterday
  vanished and today's label slid one column to the left. The column
  is now always shown: any values your station already has (for
  example a few mm of rain that fell since midnight) appear
  immediately, and fields that aren't measured yet draw as gaps —
  same look as a sensor that was offline on a historical day.
- **The card no longer shows a blank box when a sensor sends unexpected
  data.** If a weather entity or sensor briefly becomes unavailable, or
  reports a value in an unexpected format, the card used to risk going
  completely white. It now skips the bad readings, draws everything it
  still can, and shows a short red message explaining what went wrong
  instead of disappearing.

## [1.13.0] — 2026-05-12

Minor release that sharpens the live panel with three at-a-glance
hints. The pressure row's icon turns into a directional arrow that
shows whether the pressure is rising or falling over the last three
hours. The dew-point row's icon flips between frost-risk, fog-risk,
muggy, dew-likely, and comfortable to summarise current conditions in
one glyph. And the two separate sun rows (UV and illuminance) merge
into one combined row whose icon mirrors how cloudy it is right now
and switches to a moon at night. Hover any of these rows for a short
explanation. Forecast-chart cleanup smooths out a few first-render
glitches as well.

### Added
- **Pressure tendency arrow in the live panel.** The pressure row's
  icon now shows at a glance whether the pressure is rising or falling
  over the last 3 hours — a directional arrow replaces the static
  gauge icon. Five steps: rising fast, rising, stable, falling,
  falling rapidly. Hovering the row reveals how much the pressure has
  moved in the last 3 hours and what that typically means for the
  weather (rapid clearing, improving, no change, deteriorating, storm
  likely). Once your pressure sensor has been recording for three
  hours, the arrow appears automatically; sensors with less history
  keep the original gauge icon. Works with any pressure unit (hPa,
  mmHg, inHg). (#115)
- **Dew-point row now shows a comfort hint.** The icon next to the
  dew-point value changes to reflect what the current dew point and
  air temperature suggest about conditions: frost risk, fog risk,
  muggy air, dew likely, or comfortable. Hover the icon to see a
  short explanation. No configuration change needed — it appears
  automatically whenever the dew-point row is enabled and an air
  temperature is available. When the air temperature is missing, the
  original thermometer icon stays.
- **Live panel shows UV and illuminance on one combined row.** The two
  separate sun rows (UV and illuminance) merge into one, with a single
  icon that reflects how cloudy it is right now — a clear sun, a sun
  behind a cloud, or a full cloud. Hover the row to see the WHO band
  name for the current UV value and a sunscreen hint when UV is 3 or
  higher. At night (or when illuminance is reported as zero) the row
  switches to a moon icon and hides the UV value, since UV at night is
  always zero anyway. The existing "show UV" and "show illuminance"
  toggles continue to control whether each piece of information
  appears — no YAML changes needed.

### Fixed
- **Forecast chart now mounts smoothly without bar widths jumping.**
  When you opened a dashboard, the bars could briefly start wide and
  then snap narrower as the station history and sunshine values
  finished loading in the background. The card now waits for both
  data sources before showing the chart, so the layout you see at
  first glance is the one that stays. While the data is still
  arriving, a blank space the size of the chart keeps the rest of
  the card from shifting around.
- **Switching forecast views no longer flashes to the wrong edge.**
  Cycling between the daily, today, and hourly views could briefly
  leave the chart scrolled to the right edge before snapping back to
  the now line. The chart now lands at the correct centred position
  on the first paint after the switch.
- **Grow-from-below entry animation is visible again on first
  render.** Earlier polish work moved the chart mount through enough
  preparation steps that the bars-grow-from-the-baseline animation
  could complete before the chart became visible. The animation now
  triggers reliably after the chart is in place. (#152)

## [1.12.0] — 2026-05-12

Minor release that lets the card derive a live `mm/h` precipitation
rate from a cumulative rain counter, so weather stations that only
expose a running total (Ecowitt `*_precipitation`, BTHome
`*_rain_total`, similar 0.1 mm tipping buckets) no longer need a
side-car Derivative helper to populate the attribute-row precip cell.
The rate cell now also picks a rain-intensity icon (`water-off` →
`weather-rainy` → `weather-pouring`) so the pictogram matches the
numeric mm/h.

### Added
- **Card-side rate derivation from cumulative precipitation sensors.**
  When `sensors.precipitation` points at a cumulative `mm` counter
  (unit does NOT end in `/h`), the card keeps a 15-minute mini-buffer
  of recent samples — persisted to `localStorage` per entity so the
  rate is available immediately after a hard reload — and computes
  `rate = (latest − anchor) / (now − anchor)` using a sliding 3-sample
  anchor and a `now`-driven denominator. The denominator advances with
  wall-clock time even between sensor ticks, so the rate decays
  smoothly toward 0 during dry spells (no cliff-edge when the buffer
  ages out). Counter-reset monotonicity breaks (midnight `*_rain_today`
  rollover, utility-meter resets, device reboots) are detected via
  forward scan and the rate is computed only from the post-reset suffix.
  Native rate sensors (unit ending in `/h`) keep their v1.9 pass-through
  behaviour, untouched. (#150, resolves #117)
- **Rate-driven icon on the precipitation attribute row.** The cell's
  pictogram now follows the rate: `hass:water-off` at 0 mm/h,
  `hass:weather-rainy` for drizzle and light rain (< 2.5 mm/h),
  `hass:weather-pouring` for moderate and heavy rain (≥ 2.5 mm/h).
  Sun-themed glyphs (`weather-partly-rainy`) are deliberately avoided
  — sun-in-rain reads as visually contradictory.

### Changed
- `docs/SENSORS.md` — the "live precipitation rate from a cumulative
  sensor" section now documents the built-in derivation as the default
  path. The HA Derivative-helper recipe stays as a manual override for
  users who want server-side smoothing or coarser-than-0.1 mm tipping
  buckets where the card-side buffer can't reach N=3 within 15 minutes.

## [1.11.1] — 2026-05-10

Patch release that fixes a forecast wind-speed mis-conversion. When
the station sensor (e.g. `m/s`) and the HA weather entity (e.g.
`km/h` for MeteoSwiss) reported wind in different units, every
forecast column was multiplied by the m/s↔km/h factor of ~3.6, so a
real 20 km/h forecast showed up as 72 km/h. Past-day measured
aggregates (which originate at the station sensor) kept converting
correctly the whole time — the symptom only appeared on the
forecast side of the chart.

### Fixed
- Forecast wind columns now read in the correct unit when the station
  sensor and the weather entity disagree on `wind_speed_unit`.
  Previously the renderer used the station sensor's unit for all
  entries, causing a ~3.6× over-statement on forecast cells (e.g.
  72 km/h instead of 20 km/h). `ForecastDataSource` now tags each
  emitted entry with the weather entity's `wind_speed_unit`, and
  `_convertWindSpeed` honours the per-entry tag. (#145)

### Under the hood
- `_convertWindSpeed` no longer carries its own copy of the
  conversion ladder; it now delegates to the lookup-table utility
  in `src/utils/unit-converters.ts`, restoring the single source of
  truth mandated by ADR-0009.

## [1.11.0] — 2026-05-09

Chart bar and curve colours now use predictable defaults that don't
drift per HA theme. Sunshine bars render yellow, precipitation bars
light blue, high-temperature curve orange, low-temperature curve dark
blue — on every theme. Previously some of these inherited theme tokens
that didn't mean what their names suggested (sunshine adopted the
alert / warning colour, low-temperature adopted the info-banner
colour) or pointed at HA tokens that don't exist, so the behaviour
varied across themes in ways no one expected. No YAML changes needed
— if you'd set custom colours, those still win, and you can still pass
a `var(--your-token, fallback)` string in YAML to opt back into
theme-driven colouring.

### Fixed
- Sunshine bars no longer adopt the theme's warning / alert colour
  on standard HA themes — the default is now a fixed yellow that
  doesn't drift per theme. (#121)
- Low-temperature curve, high-temperature curve, and precipitation bar
  defaults now also pin to predictable literal colours instead of
  guessing at HA theme tokens (some of which didn't actually exist).

### Under the hood
- New `AGENTS.md` at repo root with the conventions for AI-assisted
  contributions; the maintainer's local-only `CLAUDE.md` content
  migrated into tracked docs (`docs/QUALITY-GATES.md`, additions to
  `TESTING.md` / `CONTRIBUTING.md` / `STYLE-GUIDE.md` /
  `TROUBLESHOOTING.md`) so external contributors no longer hit broken
  references. (#131)
- New `LOCAL-TESTING.md` with a Docker recipe so contributors can
  verify a build against a real HA instance without the maintainer's
  Pi setup. (#130)
- New "Card colour tokens" section in the style guide pinning each
  concept colour to a single source of truth across the codebase, plus
  a regression test that simulates a hostile theme to catch the
  v1.9.0 token-mismatch pattern on future colour changes.
- README hero shows a light/dark theme pair of the strongest layout
  instead of two light renders of different layouts. (#128)
- CI workflow runs now cancel earlier in-flight runs when a new push
  lands on the same branch, cutting the GHA cost on iterative PRs.
  Tag-push behaviour is unchanged so release builds run end-to-end.
  (#129)
- SonarCloud noise reduction: `src/locale.ts` excluded from
  copy-paste detection (its per-language repetition is intentional);
  the void-floating-promise pattern that typescript-eslint actively
  requires is no longer flagged project-wide. (#57, #123)

## [1.10.2] — 2026-05-09

Schema-driven editor migration release — closes the last three v1.10
plan items (#87, #92, #93) that needed local HA verification on each
section. The editor now renders every input through HA's `<ha-form>`
or `<ha-selector>` (no more hand-rolled `<ha-textfield>` /
`<ha-switch>` markup), every section header gains a one-click
reset-to-defaults button, and a CI-enforced drift guard makes the
schema, the SECTION_KEYS map, and DEFAULTS three-way consistent.

### Editor — fully schema-driven (closes #87)

Two sections still ran on hand-rolled HTML at v1.10.1:

- **Diagramm** (`render-chart.ts`) — 8× `<ha-textfield>` + 14× `<ha-switch>`
  replaced by 4 logical `<ha-form>` blocks (top-level title + days,
  forecast count, chart rows, style + appearance). Each form has its
  own dynamically-built schema with `computeLabel` for DE/EN locale
  support. Conditional fields preserved (`days` only when station
  visible, `forecast_days` only when forecast visible, sunshine
  availability hint subsection only when `forecast.show_sunshine` is
  on).

- **Live-Anzeige** (`render-live-panel.ts`) — 12+ `<ha-switch>`
  toggles in two groups (main panel + attributes) replaced by two
  schema-driven `<ha-form>` blocks. Schema is built dynamically based
  on the gating flags (`show_main`, `show_attributes`) and the
  configured sources — `hasLiveValue` / `hasSensor` predicates
  determine which attribute toggles appear, matching the previous
  conditional-rendering behaviour exactly.

The five sections that already used `<ha-form>` (units, mode, sensors,
forecast, tap) are unchanged structurally — they only gain the new
reset button (see below).

New editor handlers:
- `_chartTopChanged` — top-level title / days / forecast_days
- `_chartForecastChanged` — forecast.* nested keys (number_of_forecasts,
  condition_icons, show_*, style, round_temp, disable_animation)
- `_livePanelChanged` — top-level cfg.show_* toggles for both
  main-panel and attributes forms
- `_resetSection(sectionKey)` — see below

All four use the same diff/delete pattern: keys with empty-string or
undefined values are pruned from config so unset fields don't leak
into the YAML.

### Editor — per-section reset-to-defaults buttons (closes #92)

Every section header gains a small `mdi:restore` icon button on the
right. Click drops every key the section owns from the config (lets
DEFAULTS take over on the next render). No confirm dialog — reset is
reversible by closing the editor without saving (HA shows the
unsaved-changes indicator).

Implementation:

- **`src/editor/section-keys.ts`** (new) — `SECTION_KEYS` map (sectionKey
  → list of dot-paths) for all 7 sections. Includes
  conditionally-rendered fields too, so the reset is exhaustive (e.g.
  `live_panel` lists every `show_*` even when the matching sensor
  isn't currently configured).
- **`src/editor/section-header.ts`** (new) — `renderSectionHeader()`
  helper used by all 7 render-*.ts.
- **`_resetSection(sectionKey)`** in the editor walks
  `SECTION_KEYS[sectionKey]` and deletes each path. The `_deleteByPath`
  helper cleans up empty parent objects (e.g. resetting every
  `forecast.*` removes the empty `forecast: {}` block too).
- New locale strings: `'reset_section'` (DE: "Diese Sektion auf
  Standardwerte zurücksetzen", EN: "Reset this section to defaults").

### Schema-coverage drift guard (closes #93)

`tests/defaults.test.js` gains the second half of the v1.9.0 drift
guard. The existing tests verified that every DEFAULTS key is referenced
by `setConfig` / `getStubConfig`. New checks:

1. Every `SECTION_KEYS["<section>"]` path resolves to a real DEFAULTS
   path (or is in `DELETE_ONLY_PATHS` for runtime-fallback fields like
   `title` that have no default but are still resettable).
2. Every schema field exposed by an editor `<ha-form>` appears in the
   corresponding `SECTION_KEYS` entry, OR is in the `SCHEMA_KEY_SKIPLIST`
   (UI-only abstractions like `mode`), OR the section uses a parent-path
   reset (`sensors` / `units`) that implicitly covers all child fields.

Catches: adding a field to a render-*.ts schema without listing it in
SECTION_KEYS (reset would skip the field), removing a key from DEFAULTS
while leaving it in SECTION_KEYS (reset would dangle), or renaming a
SECTION_KEYS path without updating both sides.

### Tests

The two `editor-render-*.test.js` files (chart, live-panel) that
asserted on the old hand-rolled HTML structure are deleted. Replaced
by `tests/editor-schema.test.js` — 22 tests that read each `<ha-form>`'s
`.schema` property and assert on the field names directly. Total suite:
510 → 522 (+12).

### Internal

- ESLint warnings: 63 → 60 (the hand-rolled live-panel ternary chain
  was the largest remaining nested-conditional cluster outside main.ts;
  combined with v1.10.0/v1.10.1: **168 → 60 (-64%)**).
- New file `src/editor/section-keys.ts` (90 LOC) — single source of
  truth for the per-section config-key inventory.

### Bundle

Bundle: ~360 KB raw / ~115 KB gzipped (within the 800/250 caps).

### Issues closed

- #87 — Schema-driven editor sections via `<ha-form>` (chart +
  live-panel migration completes the previous-five-already-migrated
  set; all 7 sections now schema-driven)
- #92 — Per-section reset-to-defaults buttons
- #93 — Schema-coverage assertion (drift guard second half)

## [1.10.1] — 2026-05-09

Aftercare for v1.10.0 plus the larger-scope items the original v1.10
plan deferred. Zero user-facing behaviour change — internal sweep
that closes the structural items left open from the v1.10.0 quality
release: branch-coverage uplift, full `drawChartUnsafe` phase split,
three more complexity hot-spot refactors, render-time CI advisory,
and two ADRs codifying the patterns the v1.10 sweeps established.

The schema-driven editor migration (#87, #92, #93) remains deferred —
it depends on local HA verification on each section migration, which
this release cycle still couldn't accommodate.

### Internal — v1.10 aftercare

- `WIND_CONVERSION` / `PRESSURE_CONVERSION` lookup tables and the
  three `_convertDisplayWindSpeed` / `_convertDisplayPressure` /
  `_formatSunshineHours` helpers extracted from `main.ts` into
  `src/utils/unit-converters.ts`. Pure functions, Beaufort injected
  as a callback to keep utils leaf-only. `convertPressure` return
  type narrowed from `number | string` to `number` (inHg now uses
  `Math.round(x * 100) / 100` for 2-decimal precision instead of
  `.toFixed(2)`).
- New `tests/unit-converters.test.js` covers all three with 31 cases
  (round-trip, identity, undefined units, Beaufort delegation, edge
  cases). Total suite: 469 → 510 tests.
- Per-row helpers extracted from `_renderClimateGroup` /
  `_renderSunGroup` (e.g. `_climateRow_humidity`,
  `_sunRow_uv`, `_windRow_speed`). Removes 4 nested-conditional
  warnings; group renderers now compose row helpers instead of
  inlining ternaries.

### Internal — three more complexity hot-spot refactors

- `main.ts _classifyLiveCondition` (CC=23) split into
  `_resolveLiveClassifierInputs` (sensor states + numeric inputs +
  precip-rate detection), `_pickLiveCondition` (cache lookup +
  classify decision tree), `_synthesizeWeatherEntity` (build the
  stand-in `weather` object).
- `main.ts _refreshForecasts` (CC=22) split into `_sliceForecast`
  (bound the forecast block by mode), `_buildTodayForecasts` (today
  pipeline with hourly sunshine + 3-hour aggregation), and
  `_buildDailyOrHourlyForecasts` (standard pipeline with F3-fallback
  cloudExp threading).
- `action-handler.ts runAction` (CC=28) refactored into 7 dedicated
  `_run*` handlers + an `ACTION_RUNNERS` dispatch table. The legacy
  `call-service` alias and `perform-action` share the `_runService`
  handler.

### Internal — `drawChartUnsafe` full phase split (chart/orchestrator.ts)

v1.10.0 only extracted `pickPerBarColor`. v1.10.1 completes the
phase split: `buildSegmentHelpers`, `buildDatasets`,
`applyStyle2DataLabels`, `buildPlugins`, `computePrecipMax`,
`applyChartDefaults` are now standalone helpers. `drawChartUnsafe`
itself drops from 232 LOC / CC=36 to 105 LOC / CC=24, with
cognitive-complexity now under the gate. The function is now a
straight orchestrator (validate → theme → setup → datasets +
plugins → buildChart).

### Internal — quality lock-in (round 2)

Mechanical lint sweep round 2: 5× type-alias / function-return-type /
floating-promises / prefer-optional-chain cleanups. ESLint warnings:
**76 → 63 (-13 across v1.10.1)**. Combined with v1.10.0: **168 → 63
(-62.5%)**.

### Internal — branch-coverage uplift

Test additions:
- `MeasuredDataSource` lifecycle: subscribe/unsubscribe timer cleanup,
  unsubscribe idempotency, 3-failure threshold notify, failure-counter
  reset on success.
- `OpenMeteoSunshineSource.ensureFresh`: no-fetch / non-finite-coords
  early-returns, ok:true / ok:false / AbortError listener notifications,
  in-flight coalescing.

Coverage: global branches 84.18% → 85.98% (+1.8pp);
data-source.ts branches 70.19% → 76.92% (+6.7pp).

### CI

- New `tests-e2e/perf-render-time.spec.ts` measures end-to-end mount
  → chart-rendered timing for three configs (daily/today/hourly
  combination), 5 iterations, median + p95.
- New "Render-time advisory summary" CI step renders the timings in
  the GitHub Actions build summary. **Advisory only** — no CI gate
  (GHA-runner CPU variability would create false positives). Trend
  signal across multiple PRs.
- Closes the render-time portion of #111.

### ADRs

- **ADR-0009** — Lookup-table pattern for unit conversions (codifies
  the v1.10 `WIND_CONVERSION` / `PRESSURE_CONVERSION` shape as a
  precedent for future Map-based conversions).
- **ADR-0010** — Group-renderer pattern for conditional template
  blocks (parent + ctx + per-group + per-row split, from
  renderAttributes; references ADR-0007 as the same flavour at the
  data path).

### Deferred to v1.10.2 / v1.11

- **#87** — Schema-driven editor sections via `<ha-form>` (still
  needs HA-side verification on each section migration).
- **#92** — Per-section reset-to-defaults (depends on #87).
- **#93** — Schema-coverage assertion (depends on #87).
- Per-file branch-coverage uplift in `data-source.ts` and
  `openmeteo-source.ts` to 80%+ (currently 76.92% / 79.36%; global
  gate at 85.98% holds).
- Remaining complexity hot-spots: `_extractSensorReadings` (CC=18),
  `_resolveLiveClassifierInputs` (CC=17, new from this release),
  `_syncDataSources` (CC=19), `_ensureSunshineSource` (CC=22),
  `getWindDirIcon` (CC=18), `calculateBeaufortScale` (CC=16),
  `classifyDay` (CC=34), `setupScrollUx` (136 LOC), `cardStyles`
  (246 LOC), `_buildHourlyForecast` (CC=21), `_maybeApplyInitialScroll`
  (CC=21), `sunshineFromLuxHistory` (CC=16), `pickHourlyTickIndices`
  (CC=20), `drawChartUnsafe` itself (CC=24, down from 36).

### Issues closed

- #111 — Render-time advisory in CI summary

## [1.10.0] — 2026-05-09

Quality-and-modernisation release. Zero user-facing behaviour change —
this is an internal sweep that targets SonarCloud / ESLint backlog,
splits the worst complexity hot-spots, removes the abandoned icon-set
assets, and tightens the CI bundle budget. The schema-driven editor
work (#87, #92) that was originally planned for this release is
deferred to v1.11 — it depends on undocumented HA `<ha-form>` API
behaviour and needs HA-side verification on each section migration.

### Removed assets — `dist/icons2/` is gone

The `icon_style` / `animated_icons` / `icons` config keys lost their
code path in v1.9.x; the asset directory they served is now removed
too (~132 KB of dead SVGs no longer copied into the build). Old HACS
installs may still contain a stale `dist/icons2/` until a fresh
download — nothing in the bundle references it.

### Internal — complexity hot-spot extraction

- `main.ts renderAttributes` (CC=99, the worst hot-spot in the
  codebase) split into six helpers: `_convertDisplayWindSpeed` and
  `_convertDisplayPressure` (driven by lookup tables for mph / m/s /
  km/h / mmHg / hPa / inHg conversions), `_formatSunshineHours`, plus
  three `_renderClimateGroup` / `_renderSunGroup` / `_renderWindGroup`
  composers. `renderAttributes` itself is now ~25 lines.
- `sunshine-source.ts findInDateArray` (CC=42 → under 15): per-item
  match logic extracted into `matchDailyEntry`, so the array loop
  becomes a 2-line `result !== undefined ? return : continue`.
- `chart/orchestrator.ts drawChartUnsafe`: `pickPerBarColor` extracted,
  clearing four nested-ternary warnings on the precip + sunshine
  per-bar colour maps. Full phase split (datasets, plugins,
  style2-datalabels) remains for a future pass.

### Internal — quality lock-in

- 7 zero-violation lint rules promoted from warn → error:
  `max-depth`, `lit/no-useless-template-literals`,
  `lit/attribute-value-entities`, `sonarjs/no-identical-functions`,
  `sonarjs/no-collapsible-if`, `sonarjs/prefer-single-boolean-return`,
  `sonarjs/no-redundant-jump`. Prevents regression on each.
- Mechanical SonarCloud / ESLint sweep:
  - 47 `prefer-nullish-coalescing` warnings cleared (`||` → `??`
    where the LHS is non-primitive). Includes a few `?? ?? ??` chain
    collapses where 4-deep `!= null ? a : b` ternaries reduced to a
    single line, plus `tempMax ??= tempMean` / `tempMin ??= tempMean`
    in data-source.ts.
  - 8 standalone nested-ternary smells flattened (data-source.ts,
    main.ts limit / sunshine-divisor, openmeteo-source.ts storage
    fallback, sunshine-source.ts date-key resolution).
  - 5 unnecessary type assertions dropped from main.ts +
    weather-station-card-editor.ts (the documented intentional
    `this as unknown as ...` double-casts are preserved).
  - 4 small fixes: dead-store `let i = 9` / `default: i = 9` collapse
    in `getWindDirIcon`, ignored-exception binding `(_)` →
    bare `catch`, and two `== true` / `== false` config checks
    converted to `===`.
- ESLint warnings: 168 → 76 (-55%). Remaining backlog (target for
  v1.11: < 50) is primarily complexity ceilings on
  `_classifyLiveCondition`, `_refreshForecasts`, `_ensureSunshineSource`,
  and `getWindDirIcon`, plus defensive runtime null/undefined checks
  at the HA boundary that the eslint config explicitly allows.

### CI

- Bundle budget gate gains a gzipped-size cap (250 KB) alongside the
  existing raw 800 KB cap. Bytes-on-the-wire is what HACS download
  size and HA's frontend cache pay for; raw size only matters once
  the file lands. Current bundle: ~355 KB raw / ~114 KB gzipped.
  Closes #111 (the autonomously-actionable subset; render-time
  gating remains an open research item).

### Deferred to v1.11

- **#87** — Schema-driven editor sections via `<ha-form>`. The
  ADR-0008 DEFAULTS-as-single-source-of-truth foundation is in place;
  the migration itself needs HA-side verification on each section.
- **#92** — Per-section reset-to-defaults buttons (depends on #87).
- **#93** — Schema-coverage assertion (depends on #87).
- Per-file branch-coverage uplift in `data-source.ts` (70.19%),
  `openmeteo-source.ts` (77.77%), `scroll-ux.ts` (79.81%). Global
  coverage gate stays green at 84%+ branches.

### Issues closed

- #57 — SonarCloud code-smell backlog (mechanical subset; complexity
  refactors continue in v1.11)
- #111 — CI bundle-size gate (gzipped-size variant)
- #112 — `dist/icons2/` asset removal

## [1.9.1] — 2026-05-09

Polish round on top of v1.9.0. The editor surface tightens further (now
seven sections instead of eight), several v1.x icon / sizing / colour
configuration keys disappear from the editor, and the precipitation cell
in the live panel switches to showing the configured sensor's raw value.
Internally, `set hass` is split into three phases, the console banner now
sources its version from `package.json` at build time, and 28 orphaned
locale keys are gone.

### Editor: 8 → 7 sections

The "Symbole" / Icons section is removed; the "Experten-Einstellungen"
section is folded into Advanced topics that live in YAML only. The
remaining seven sections, in the order they render:

1. **Karte einrichten** / Card setup — mode, chart type, title
2. **Wettervorhersage** / Weather forecast — `weather_entity` picker
3. **Sensoren** / Sensors — sensor pickers + past-data window
4. **Diagramm** / Chart — time range, chart rows, appearance
5. **Live-Anzeige** / Live panel — main panel + attributes row
6. **Einheiten** / Units — pressure / wind-speed display units
7. **Aktionen** / Actions — tap, hold, double-tap

### Removed config keys (no longer parsed)

- `icon_style` — the icon-set switcher is gone; HA's MDI icons are used directly.
- `animated_icons` — animated SVG path removed.
- `icons` (custom URL) — custom icon paths are no longer plumbed in.

Old YAML configs that still set these keys are silently ignored. See
[MIGRATION.md → v1.9](MIGRATION.md#v19) for the full upgrade list.

### Deprecated

- **`forecast.show_wind_forecast`** — legacy master-off shim for the
  forecast wind row, kept as a hard kill-switch for v1.x configs that
  set it to `false`. The editor never exposes it. Slated for **removal
  in v2.0**. New configs should use the independent `forecast.show_wind_arrow`
  and `forecast.show_wind_speed` toggles (set both to `false` for the
  same effect).

### Removed editor UI for chart sizes / colours / font sizes

Three sub-sections that were rarely touched have been moved out of the
editor surface — the keys keep working in YAML:

- Chart sizes: `forecast.labels_font_size`, `forecast.chart_height`, `forecast.precip_bar_size`
- Live-panel font sizes: `icons_size`, `current_temp_size`, `time_size`, `day_date_size`
- Colour overrides: `forecast.temperature1_color`, `forecast.temperature2_color`, `forecast.precipitation_color`, `forecast.sunshine_color`, `forecast.chart_text_color`, `forecast.chart_datetime_color`

Colour defaults are also now theme-aware (`var(--token, fallback)` —
already shipped in v1.9.0; the editor row exposing the literal RGBA
default went away in this polish round).

### Wind row toggles in the chart are now independent

`forecast.show_wind_arrow` (per-day direction arrow) and
`forecast.show_wind_speed` (per-day numeric speed) are independent
toggles in the editor. Either toggle alone surfaces the wind row.

### Live panel: opt-out semantics, attribute-row gating

Headline attribute toggles (`show_humidity`, `show_pressure`,
`show_uv_index`, `show_wind_direction`, `show_wind_speed`) default to
"shown when a backing value is present" — opt-out. Detail toggles
(`show_dew_point`, `show_wind_gust_speed`, `show_illuminance`,
`show_precipitation`, `show_sunshine_duration`, `show_sun`) stay opt-in.

The editor surfaces sub-toggles only for attributes whose backing value
is actually available — either a sensor under `sensors.*` or the
matching attribute on `weather_entity`.

### Forecast-only mode reads weather-entity attributes

When station sensors aren't wired but `weather_entity` is, the card
now falls back to the configured weather entity's attributes for live
values: `temperature`, `humidity`, `pressure`, `dew_point`, `uv_index`,
`wind_speed`, `wind_bearing`, `wind_gust_speed`. The attribute row in
the live panel surfaces correspondingly. `illuminance`,
`precipitation`, and `sunshine_duration` stay sensor-only (no
weather-entity counterpart).

### Precipitation cell shows raw sensor value

The live-panel precipitation attribute shows the configured
`sensors.precipitation` sensor's raw value with its native unit —
cumulative `mm` or rate `mm/h`. Card-side auto-derivation of a `mm/h`
rate from a cumulative counter was attempted and rolled back; the
canonical solution is HA's built-in **Derivative helper** (see
[SENSORS.md → Live precipitation rate from a cumulative sensor](docs/SENSORS.md#live-precipitation-rate-from-a-cumulative-sensor)
and tracking [issue #117](https://github.com/chriguschneider/weather-station-card/issues/117)).

### Internal — `set hass` 3-phase decomposition (ADR-0007)

The 240-line `set hass` setter is split into three private phase
methods:

1. `_extractSensorReadings(hass)` — sensor entity reads, source-unit detection, weather-entity attribute fallback.
2. `_classifyLiveCondition(hass)` — minute-memoized classifier + synthesized weather stand-in.
3. `_syncDataSources(hass)` — subscribe / unsubscribe + missing-sensor scan.

The setter itself is now a 12-line orchestrator. ESLint's
cognitive-complexity warnings on this region are gone; refactor lays
the groundwork for future phase-level testing.

### Internal — build-time `__CARD_VERSION__` injection (ADR-0006)

`rollup.config.mjs` now applies a small inline `injectCardVersion`
plugin that replaces the literal `'__CARD_VERSION__'` in `src/main.ts`
with the version from `package.json` at build time. The console
banner on card load is sourced from `package.json` automatically; no
manual sync at release time.

### Internal — DEFAULTS as single source of truth (ADR-0008)

`src/defaults.ts` exports `DEFAULTS`, `DEFAULTS_FORECAST`,
`DEFAULTS_UNITS`. Both `setConfig` and `getStubConfig` consume the
same object — earlier branches had two divergent default sources.
The schema-drift CI test (issue #93) keeps it that way.

### Internal — Editor partial reorg (ADR-0005)

`src/editor/render-{layout,style,advanced}.ts` removed; replaced by
new user-intent-clustered partials `render-{mode,chart,live-panel}.ts`.
`render-icons.ts` deleted entirely (icon configuration removed).
A shared `editor/types.ts` exports `EditorLike`, `EditorContext`,
`TFn`, and `ChangeEvt` for the partials to consume.

### Internal — Locale cleanup

28 orphan keys removed from `src/locale.ts` (DE + EN editor blocks):
`icon_style`, `animated_icons`, `custom_icons_url`, `show_chart_wind`,
`show_chart_wind_arrow`, `expert_settings_heading`,
`icons_section_heading`, `chart_sizing_heading`,
`live_panel_sizing_heading`, `actions_heading`, `sizing_heading`,
`icons_heading`, `colours_heading`, `forecast_type`,
`forecast_type_label`, `forecast_type_hint`, `icon_size`,
`current_temp_size`, `time_size`, `day_date_size`,
`labels_font_size`, `chart_height`, `precip_bar_size`,
`temperature1_color`, `temperature2_color`, `precipitation_color`,
`sunshine_color`, `chart_text_color`, `chart_datetime_color`,
`color_theme_aware_placeholder` (~63 lines removed from `locale.ts`).

### Tests

- New: `tests/editor-render-chart.test.js` (13 cases) — jsdom + Lit
  `render()` smoketest for the chart partial.
- New: `tests/editor-render-live-panel.test.js` (10 cases) — same for
  the live-panel partial. Covers gating by `hasSensor` /
  `hasLiveValue` and master toggles.
- 469 tests across 15 files (was 446 / 13 before this round).

## [1.9.0] — 2026-05-08

Configuration-UX overhaul. The editor's six technical-clustered sections
are now eight user-intent-clustered ones with plain-language headings
("Was zeigt die Karte?", "Wettervorhersage", "Sensoren deiner
Wetterstation", "Was wird angezeigt?", "Aussehen", "Einheiten", "Was
passiert beim Tippen?", "Experten-Einstellungen"). Combination is now
the default mode for newly added cards. The chart picks up theme
colours automatically. The classifier-override fields finally have
human-readable labels.

### Combination is the default — and forecast-only finally validates

New cards added via the picker now default to **Combination** mode
(station + forecast side-by-side) instead of Station-only, showcasing
the card's strength out of the box. Existing cards are unaffected.

`setConfig` validation became mode-aware:

- `show_station: true` requires `sensors.temperature` (was already
  enforced, now scoped to the station block).
- `show_forecast: true` requires a `weather.*` entity in
  `weather_entity` (newly enforced — before, an empty `weather_entity`
  in forecast mode silently produced an empty forecast block).

A pure forecast-only card no longer needs station sensors; a pure
station card no longer needs a weather entity. The error messages
name which mode triggered the check.

### Editor: 8 sections, plain-language headings, collapsible advanced

The editor was reorganised from six technical-clustered sections
("Einrichtung", "Aufbau", "Stil & Farben"…) into eight
user-intent-clustered ones with plain-language headings. The mode
radio gates section visibility — Station-only hides "Wettervorhersage";
Forecast-only hides "Sensoren deiner Wetterstation". The advanced
block (locale + classifier overrides) is now collapsed by default.

A 📖 documentation link sits in the editor footer, pointing at
`docs/CONFIGURATION.md` on master. `documentationURL` only surfaces
in the card-picker; once the editor is open, the link used to be
gone.

### Theme-aware chart colours

The four chart-colour defaults now follow the user's HA theme via CSS
custom properties:

| Setting | Theme token | Fallback |
| --- | --- | --- |
| `forecast.temperature1_color` | `--state-sensor-temperature-color` | rgba(255, 152, 0, 1.0) |
| `forecast.temperature2_color` | `--info-color` | rgba(68, 115, 158, 1.0) |
| `forecast.precipitation_color` | `--state-sensor-precipitation-color` | rgba(132, 209, 253, 1.0) |
| `forecast.sunshine_color` | `--warning-color` | rgba(255, 215, 0, 1.0) |

A light/dark theme switch now shifts the chart hues automatically.
User-set RGBA / hex / hsl strings still win — pass-through.

The colour input fields in the editor hide the wrapped `var(...)`
defaults so users see an empty field with a "theme default"
placeholder instead of a wall of `var(--state-sensor-temperature-color, rgba(...))`.

### Translated classifier override labels

The 13 condition-mapping override fields under "Experten-Einstellungen"
used to render their snake_case key as the label
(`rainy_threshold_mm`, `exceptional_gust_ms`…) — meaningless out of
context. They now show readable labels ("Regen ab" / "Rainy from",
"Extreme Böen ab" / "Exceptional gust from"). The original key is
preserved as a `title=` tooltip for technical users.

### Smarter sensor auto-detection

`getStubConfig` no longer picks the first device-class match
arbitrarily when the user has several candidates
(`sensor.outdoor_temperature` + `sensor.living_room_temperature` +
`sensor.fridge_temperature`). The new ranking biases toward outdoor
/ garden / pool / weather-station naming and away from indoor /
kitchen / fridge / bedroom names, with last-changed activity as the
tie-breaker.

### Picker preview now shows a real thumbnail

The HA card-picker renders each card with its `getStubConfig()` to
generate the thumbnail. The previous stub set `show_main: false` so
the preview tried to draw the past chart — which depends on
`recorder/statistics_during_period` data that isn't available
synchronously inside the picker. Result: an empty render and a
description-only tile. The stub now overrides `show_main`,
`show_current_condition`, and `show_attributes` to `true` so the
live now-panel renders immediately, giving the picker an honest
visual driven by `hass.states` only.

### Sections-view sizing

`getCardSize()` now reflects the actual height of enabled blocks
(chart row, optional main panel with/without time, attributes row)
instead of returning a fixed 4. Masonry layouts reserve space
proportional to the real card height.

### Internal cleanup

- **Single source of truth for defaults.** The `setConfig` and
  `getStubConfig` paths used to declare overlapping default sets
  that had drifted (`forecast.condition_icons` / `disable_animation`
  / number-vs-string types). A new `src/defaults.ts` exports
  `DEFAULTS` / `DEFAULTS_FORECAST` / `DEFAULTS_UNITS` consumed by
  both paths. A new drift-guard test (`tests/defaults.test.js`)
  asserts the contract so a future PR can't silently re-introduce
  the divergence.
- **`assertConfig` lifecycle hook.** When a YAML config is
  structurally incompatible with the visual editor (e.g.
  `condition_mapping` is an array, `sensors.foo: light.bar` instead
  of `sensor.bar`), HA falls back to the YAML editor instead of
  showing a broken visual editor.

### Issues closed

- #83 — single source of truth for configuration defaults
- #84 — validate `weather_entity` and add `assertConfig`
- #85 — conditional `getCardSize`
- #86 — restructure editor sections + relabel for end users
- #88 — translate `condition_mapping` field labels
- #89 — ranked sensor auto-detection in `getStubConfig`
- #90 — theme-aware default chart colours via CSS custom properties
- #91 — documentation link in editor footer
- #93 — schema-drift CI test (partial — schema-coverage assertion
  deferred to v1.10 with #87)

### Deferred to v1.10

- #87 — schema-driven editor sections (`<ha-form>` migration of the
  hand-rolled sections). Foundational for cleaner per-section reset
  buttons (#92) and the schema-coverage half of #93.
- #92 — per-section reset-to-defaults button. Lands naturally on
  top of the schema migration.

## [1.8.0] — 2026-05-07

Quality-stack-finalisation release. No new user-facing features — the
release closes out the typing and static-analysis backlog that's
accumulated over v1.5–v1.7. Headline behind-the-scenes wins: main.ts
finally drops `@ts-nocheck`, the chart's biggest plugin file is split
along its natural seams, and SonarCloud's quality gate finally goes
green.

### TypeScript: main.ts is now strict-checked

The card's main file (`main.ts`) carried a top-of-file
`// @ts-nocheck` since the v1.2 TypeScript migration — disabling all
type checking for ~1,500 lines of LitElement / HA / Chart.js wiring.
v1.8 removes the opt-out. Real types throughout: a `HassMain` shape
extends the data-source `HassLike` with the locale fields the live-
condition / clock paths read; `HassEntityState` types the
`hass.states[eid]` index access; lifecycle hooks are typed
`Map<PropertyKey, unknown>`; data-source fields use the actual class
references so subscribe-callback events infer end-to-end.

The remaining `any` annotations cluster at the HA-shape boundary
(user YAML in `setConfig`, the synthesised `weather` attribute bag,
chart args) — each carries an `// eslint-disable no-explicit-any`
so future tightening passes can grep them. Refactor-safety in the
file goes from "trust the runtime" to "tsc says yes".

### Chart-plugin file split

The `chart/plugins.ts` file had grown to 600 lines through organic
v0.6→v1.x additions. SonarCloud flagged the `dailyTickLabelsPlugin`
afterDraw at cognitive complexity 46 — the worst function in the
codebase. v1.8 splits the file along natural seams: one file per
plugin under `chart/plugins/`, with the old `chart/plugins.ts` kept
as a barrel re-export so existing imports work unchanged. Inside
the daily-tick-labels file, the afterDraw hook is now a 4-line
dispatch on `forecast.type` — extract helpers for the
'today / hourly' and 'daily' branches drop the cognitive
complexity to ~7.

### SonarCloud quality gate: green

The new-code coverage measure was failing the gate at 75 %. v1.8
adds tests for the v1.7-introduced `_fetchLuxSunshine` WS path
(B2 lux derivation) — eight cases mocking `hass.callWS` for the
no-illuminance / no-lat-lon / WS-failure / threshold-sweep /
malformed-sample paths. Coverage on `data-source.ts` rises from
77 % to 83 % (line) and 62 % to 71 % (branch); the gate flips to
**PASS**.

### Code-smell trim

Six smaller SonarCloud findings cleared:

- 3 redundant `Promise.resolve()` calls in async functions (a
  no-op; bare `return` is sufficient).
- 6 of 7 nested ternaries in the editor's attribute-toggle cluster
  flattened into single ternaries that combine the outer + inner
  predicate via `&&`.

The full 127-finding backlog still has the `void` operator false
positives (intentional discard pattern, won't-fix in code) and the
~90 MINOR style-rule longtail. Both stay open for ongoing
incremental cleanup.

### Issues closed

- #33 — main.ts `@ts-nocheck` removal (full strict pass)
- #56 — SonarCloud new_coverage quality gate (now PASS)
- #57 — SonarCloud code-smells cleanup (cognitive-complexity
  refactors + nested-ternary partial; the MINOR-rule backlog
  continues)

## [1.7.0] — 2026-05-07

Quality + sunshine pass. The headline visible win is for users who
have a lux/illuminance sensor but no dedicated sunshine-duration
sensor — the past chart's sunshine row now fills in automatically
from your sensor's history rather than coming up empty when
Open-Meteo isn't reachable. Everything else is internal: tighter
typing on the card's main file, a SonarCloud-coverage-gate fix,
and a small cleanup of the static-analysis backlog.

### Past sunshine: works for users with just an illuminance sensor

If your weather-station has an illuminance sensor (BH1750, TSL2591,
Ecowitt lux, …) but no dedicated `sensor.sunshine_duration` and no
internet connection from Home Assistant to Open-Meteo, the past
block's sunshine row used to come up empty. v1.7 derives sunshine
duration directly from the lux sensor's history: it walks the
high-resolution recorder samples and counts time intervals where
the measured illuminance is at least 60 % of the theoretical clear-
sky illuminance for that lat/lon and time of day. The threshold is
tunable via `condition_mapping.sunshine_lux_ratio`.

The result is honest about being a proxy — it's an estimate from
the sensor, not a WMO-conformant measurement. If you have
`sensors.sunshine_duration` configured (e.g. via the FL550 / DWD or
an Open-Meteo REST sensor), that still wins.

### Internal cleanup

- **Field-declaration block on the card class.** The card's main
  file (`main.ts`) had ~50 instance fields declared implicitly via
  runtime assignments. They're now explicit class properties with
  category comments — IDE intellisense lists them, refactor and
  rename are safer. The full strict-type pass on this file is
  scheduled for v1.8 (it surfaces the expected ~110 typecheck
  errors that need a focused refactor).
- **SonarCloud coverage gate.** The new-code coverage measure
  was failing the quality gate at 77.9 %. v1.7 adds tests for the
  silent error-handlers in the Open-Meteo source (corrupted
  storage, quota exceeded, double-abort polyfills) so the gate
  flips to passing.
- **Code-smell cleanup, part one.** Six SonarCloud findings cleared
  via mechanical fixes — three redundant `Promise.resolve()` calls
  in async functions, three unnecessary type assertions. The bulk
  of the 132-finding backlog (cognitive-complexity refactors and
  Lit-html nested-ternary idioms) stays open for v1.8.

### Issues closed

- #66 — Sunshine past-tier lux derivation (Method B2 from #6)
- #56 — SonarCloud new-code coverage gate close (partial — see PR
  #69)
- #33 — main.ts `@ts-nocheck` field-declaration pass (partial — full
  strict pass deferred to v1.8 per PR #70)
- #57 — SonarCloud code-smells cleanup (partial — 6 of 132 cleared
  per PR #71)

## [1.6.0] — 2026-05-07

User-facing follow-ups to v1.5 plus dependency hygiene. Two visible
fixes (multi-card cross-talk on the dashboard; today's sunshine value
again reflects what was measured), one new under-the-hood feature
(sunshine forecast now estimates from the weather provider's cloud
coverage when no dedicated sunshine sensor is configured), and a
quiet upgrade to Lit 3 that shaves 400 bytes off the bundle.

### Multi-card dashboards: no more sibling reloads on toggle

If you have **two or more weather-station-cards on the same Lovelace
dashboard**, clicking the daily ↔ today ↔ hourly button on one card
no longer triggers an unnecessary chart redraw on the others. HA's
WebSocket layer fan-outs the entity's forecast to every active
subscriber whenever any one of them resubscribes — the card now
short-circuits when the incoming payload is identical to what it
already shows.

### Today's sunshine column now reflects what's actually measured

The v1.4 substitution that swapped today's column for the Open-Meteo
forecast value (to avoid the "tiny number in the morning" surprise)
created a worse problem in the afternoon: an overcast afternoon would
still display "11 h" because the morning had predicted it,
contradicting what was visible out the window. **Reverted** — today
now reads the recorder running daily-max like every other day, even
when the value is small early on. Empirical truth wins over
predicted truth.

### Sunshine forecast: works on more weather providers

The forecast block now estimates sunshine duration from the weather
provider's `cloud_coverage` field as a fallback when neither a
dedicated sunshine sensor nor the Open-Meteo overlay resolves a
value. Affects users on **Met.no**, **AccuWeather**, **hg1337/dwd**
— their forecast rows previously came up empty without a separate
sunshine setup. The estimate is honest about being a proxy
(Kasten-style empirical formula); users with the FL550/dwd_weather
"Sun duration" sensor or an Open-Meteo REST sensor still get the
WMO-grade source as the preferred path. Tunable via
`condition_mapping.sunshine_cloud_exponent` (default 1.7).

### Library upgrade — Lit 2 → 3

Internal upgrade from the Lit web-components library to its current
major release. No behaviour change visible to users. Shaves ~400
bytes off the bundle thanks to better tree-shaking. The card uses
the property-declarations API (not decorators), so the upgrade was
mechanical — no migration risk visible in the test suite or the
visual baselines.

### README screenshots render correctly on mobile

Long `<picture>` blocks in the hero table previously confused
GitHub's mobile-web sanitizer, which rendered the raw HTML next to
the image. Single-line `<picture>` form now renders consistently on
desktop and mobile.

### Issues closed

- #6 — Daily sunshine-duration row (F3 cloud-coverage Kasten
  fallback; B2 lux derivation deferred to v1.7)
- #24 — `@types/chart.js` deprecated stub removed (chart.js v4
  ships its own types)
- #25 — Lit 2 → 3
- #31 — ESLint warning reduction (270 → 157, -42 %; cognitive-
  complexity refactors deferred to v1.7)
- #36 — SonarCloud baseline triage (closed in v1.5; #6/#42 are the
  remaining surfaces)
- #37 — Sunshine today-value (Option A, measured)
- #43 — README mobile picture-block rendering
- #55 — Multi-card dashboard mode-toggle cross-talk

`#33` (main.ts `@ts-nocheck` removal) deferred to v1.7 — the
strict-type pass surfaced 404 errors that need a focused refactor
of their own.

## [1.5.0] — 2026-05-07

Performance + tech-debt release. The big visible win is the daily ↔ today
↔ hourly toggle: it used to leave the chart blank for 1–3 seconds while
the new mode's data fetched; now toggling between modes you've already
visited is instant. Everything else is internal cleanup that lays the
groundwork for the v1.6 sunshine-duration row.

### Mode toggle: instant on the second click

- The toggle button (top-left of the chart) now caches both daily and
  hourly forecast data after the first time you visit each mode.
  Switching back is a pure UI reflow — typically under 50 ms on
  Pi-class hardware. The first time you visit a mode is still bound
  by the WebSocket round-trip to Home Assistant (1–3 s on quiet
  instances), but every subsequent toggle is perceptually instant.
- Toggling between **hourly** and **today** now skips the data refetch
  entirely — both modes feed off the same hourly buckets and only
  differ in render-time aggregation, so there's no reason to round-trip.

### Documentation

- Every README screenshot now sources from the e2e snapshot pipeline
  and updates from the GHA visual-baseline run, instead of the
  hand-curated PNGs that drifted between releases. The "visual editor"
  hero cell and the styles grid (3 modes × 2 styles) ship fresh from
  every release-CI baseline regen, matching the pattern the two main
  chart screenshots already used.

### Reliability

- Fixed a small Promise/void mismatch in the forecast unsubscribe path
  (`data-source.ts`) — the only Bug-classified finding in the v1.4.2
  SonarCloud baseline. No user-visible behaviour change; locks the
  static-analysis baseline at zero bugs going forward.
- Documented the 7 deliberately-silent catch blocks in the data
  sources and scroll-ux with explicit fail-mode reasons. Each one is
  a known fire-and-forget at a documented degraded-environment path
  (storage quota, idempotent abort, unsupported pointer-capture, …) —
  the annotations make that intent legible to future contributors.

### Quality

- ESLint surface widened: 3 new rules promoted to error (optional-chain,
  prefer-readonly, no-useless-return) plus 2 to warn for visibility
  (prefer-nullish-coalescing, no-nested-ternary). The auto-fixable
  subset of the 149-finding SonarCloud baseline is cleared in this
  release; the remaining ~150 nullish-coalescing cases stay as
  warnings for a per-call-site v1.6 sweep.
- `scroll-ux.ts` branch coverage goes from 53 % to 80 % — 14 new test
  cases covering the drag-vs-tap state machine, click handlers, and
  scroll-rAF coalescing. The v1.4.2 coverage gate no longer relies on
  global aggregation to mask this single under-threshold module.
- `TeardownRegistry` is now wired into the card's lifecycle. The
  eight-block manual cleanup in `disconnectedCallback` collapses to a
  single `drain()`, and the `no-orphans` dependency-cruiser rule no
  longer needs the file in its allow-list.
- SonarCloud's coverage dashboard now matches Vitest's local report
  (~92 % line coverage instead of the previously-misleading ~78 %) —
  the configuration was scanning files that lcov doesn't measure.

### Issues closed

- #10 — Mode-toggle latency
- #30 — README screenshots → e2e snapshots
- #32 — `scroll-ux.ts` branch-coverage gap
- #34 — Wire `teardown-registry.ts` into `main.ts`
- #36 — SonarCloud baseline triage
- #39 — TypeScript modernization sweep (auto-fixable subset)
- #40 — Promise/void unsubscribe Bug
- #41 — Empty catch blocks
- #42 — SonarCloud line-coverage divergence

`#31` (ESLint warning reduction to <50) deferred to v1.6 — the
warning-count target needs the manual nullish-coalescing sweep.

## [1.4.2] — 2026-05-07

Quality-tooling release. Closes the gaps in the build-time quality
gates flagged in #19. Zero user-facing behaviour changes, zero runtime
diff in the bundle.

### Build & CI

- **ESLint re-activated.** ESLint 10 with `typescript-eslint`,
  `eslint-plugin-lit`, and `eslint-plugin-sonarjs` (flat-config in
  `eslint.config.mjs`). The `npm run lint` step in `build.yml` runs
  before typecheck/test/build and fails CI on any error. 7 unused
  imports in `main.ts` removed as part of the first run; 1 useless
  escape in `chart/styles.ts` fixed. 123 warnings remain as
  refactoring backlog (Cognitive-Complexity / function-length in
  `main.ts`, `scroll-ux.ts`, `sunshine-source.ts`) — explicitly
  warn-only so legacy hot-spots don't block CI; promote to error
  once addressed.
- **Coverage gate restored.** `vitest.config.js` listed `.js` paths
  after the v1.2 TypeScript migration; v8 matched zero files and the
  80% threshold gated nothing (`Statements 0/0 (Unknown%)`). Paths
  flipped to `.ts`. Real numbers now: 90.7 % statements, 80.9 %
  branches, 84.2 % functions, 92.8 % lines — all above the 80 % gate.
  `scroll-ux.ts` is the single under-threshold module (53 % branch);
  the global thresholds still pass because they aggregate.
- **Security baseline.** `npm audit --audit-level=high` step in
  `build.yml`; `dependabot.yml` weekly for npm + github-actions;
  CodeQL workflow with `security-extended` queries on PR/push +
  weekly schedule.
- **Architecture rules as code.** `dependency-cruiser` enforces
  no-circular, no-orphans, and module-boundary rules:
  `src/chart/`, `src/editor/`, `src/utils/` may not uplevel-import.
  `npm run depcheck` in `build.yml`.
- **SonarCloud configured but disabled.** `sonar-project.properties`
  + `.github/workflows/sonarcloud.yml` (guarded with `if: false`).
  Activate by signing into sonarcloud.io and adding `SONAR_TOKEN` —
  see `sonar-project.properties` header for the steps.

### Internal cleanup

- 7 unused imports removed from `src/main.ts` (`lightenColor`,
  4 chart-plugin factories, `buildChart`, `property` decorator).
- `chart/styles.ts`: fixed an unnecessary `\'` escape inside a CSS
  comment.
- `vitest.config.js`: added `lcov` to the coverage reporter list so
  SonarCloud (when activated) can read coverage data.

### Issue closed

- #19 — Software-Quality-Tooling

## [1.4.1] — 2026-05-07

Quality release after the v1.4 feature push: performance polish,
test-coverage gap-fill, and small dead-code cleanup. No user-facing
behaviour changes — same modes, same look, smoother on touch devices
and better protected against regressions.

### Performance

- **rAF-coalesced scroll redraws.** Scrolling the hourly chart on a
  touch device fires scroll events at 60+ Hz; the v1.4 redraw on
  every event was visibly janky on Pi-class hardware. Now multiple
  scroll events between two paint frames collapse into a single
  `chart.draw()` via `requestAnimationFrame`, with the latest
  `scrollLeft` always read inside the rAF callback.
- **Per-tick label cache in the daily/hourly tick-labels plugin.**
  Hourly mode at 168 ticks was constructing 168 `Date` objects and
  making 168+ `Intl` calls every frame; with scroll-driven redraws
  that compounded into the dominant per-frame cost. The plugin now
  caches the derived per-column values keyed on `dataIdx` (cache
  invalidates automatically when the orchestrator rebuilds the
  plugin on data refresh), and pre-instantiates
  `Intl.DateTimeFormat` formatters (~3× faster than calling
  `toLocaleTimeString` per tick).

### Tests (+19 unit tests; total 366 → 385)

- `aggregateThreeHour` (3-hour-block aggregator for `today` mode):
  10 new unit tests covering the mean / sum / mode aggregators,
  partial trailing blocks, null-handling, and one-decimal rounding.
- `dailyTickLabelsPlugin` today-branch: left-aligned time + sparse
  date label rendering, bold midnight day-boundary stroke, and the
  scroll-aware `leftmostVisibleIdx` detection (mocks the
  `.forecast-scroll` wrapper's `scrollLeft`).
- `MeasuredDataSource` `today`-mode branching: combination mode
  fetches a 12 h station window, station-only expands to 24 h, and
  the user's `days:` config is correctly ignored when
  `forecast.type` is `today`.
- `nextForecastType` (3-way mode-toggle cycle): cycle integrity and
  unknown-input fallback.

### Code health

- `aggregateThreeHour` extracted from `main.ts` (62 LOC) into
  `forecast-utils.ts` alongside the other forecast aggregators
  (`filterMidnightStaleForecast`, `dropEmptyStationToday`).
- `nextForecastType` extracted from `_onModeToggleClick` so the
  mode-cycle logic is testable in isolation as a pure function.
- Removed dead `backgroundColor` parameter from
  `createDailyTickLabelsPlugin` (leftover from the v1.4 mask-and-
  redraw rewrite).
- Removed dead `language` field from `BuildChartOpts` and the
  orchestrator call site (the chart's tick callback returns empty
  strings, so `draw.ts` never used `language` for label
  formatting).

### Documentation

- README slimmed to a hero-and-overview shape; reference content
  extracted into `docs/CONFIGURATION.md`, `docs/CONDITIONS.md`,
  `docs/SENSORS.md`. New `docs/STYLE-GUIDE.md` codifies file
  conventions; `docs/TROUBLESHOOTING.md` lists common setup pitfalls.
- Hero block now sources adaptive light / dark previews directly
  from the e2e visual baselines so README screenshots stay aligned
  with what the card actually renders, with no manual upkeep.

### Bundle

- `dist/weather-station-card.js`: 348 KB unchanged (cache machinery
  is closure-level and adds < 0.1 KB).

## [1.4.0] — 2026-05-06

UX polish release. Two user-visible features that came up during real
use of v1.0–v1.3.

### Added

- **`forecast.type: 'today'`** — single-day hourly view as a first-class
  third mode alongside `daily` and `hourly`. Renders a rolling 24-hour
  window centred on "now" (12 hours back as station + 12 hours forward
  as forecast in combination mode). No scrolling, all 24 bars fit the
  viewport. Labels thinned to one per 3-hour block for legibility:
  - Tick labels: every 3rd column
  - Condition icons: every 3rd column
  - Wind row: every 3rd column
  - Temperature labels: every 3rd column
  Closes [#17](https://github.com/chriguschneider/weather-station-card/issues/17).
- **Mode-toggle button cycle** is now 3-way:
  `daily → today → hourly → daily`. Icon variants per current mode.
- **Editor radio** in section A (Setup) gains a third option for the
  new mode.
- **`sensors.sunshine_duration`** is now actually consumed in the
  daily station fetch (was previously listed in the editor but not
  wired to the recorder).

### Changed

- **Sunshine for today's station column** (`#16`): previously today's
  station entry showed the recorder's daily-max-so-far — a partial
  running total that grew through the day. Now the station entry's
  sunshine for *today* is overridden by the Open-Meteo forecast value
  (the full-day prediction). Past days still use the recorder value
  when `sensors.sunshine_duration` is configured. Closes
  [#16](https://github.com/chriguschneider/weather-station-card/issues/16).
- `attachSunshine` preserves any pre-existing `entry.sunshine` value
  and only overlays Open-Meteo where the upstream is null. This is
  what makes the today-substitution work without disturbing past-day
  recorder values.
- `forecast.type` union extended to `'daily' | 'hourly' | 'today'`
  across all type contracts.

### Deferred to v1.5

- **Mode-toggle performance (#10)** — the slow daily↔hourly transition
  was originally scoped here but stayed; it deserves its own release
  given the architectural depth of the fix.

### Tests

- 18 systematic visual baselines (3 forecast types × 3 modes × 2
  sunshine variants), generated via the `update-baselines.yml`
  workflow on the GHA runner.
- 4 new unit tests for `attachSunshine`'s upstream-value preservation
  and today-substitution behaviour.
- `mode-toggle-jump-to-now.spec.ts` updated for the 3-way cycle.

## [1.3.1] — 2026-05-06

Tighten the visual-regression toolchain: baselines now live in the
same environment as CI, threshold drops from 5 % to 0.2 %. Closes
[#18](https://github.com/chriguschneider/weather-station-card/issues/18).

### Added

- `.github/workflows/update-baselines.yml` — manually-dispatched
  GitHub Action that regenerates the Playwright snapshots on the
  actual GHA ubuntu-latest runner (the same image regular CI uses)
  and commits the result back. Trigger via Actions → Update E2E
  Baselines → Run workflow, or
  `gh workflow run update-baselines.yml --ref <branch>`.

### Changed

- `playwright.config.ts#maxDiffPixelRatio`: 0.05 → 0.002 (5 % → 0.2 %).
  With baselines and assertion in the same exact environment, the
  remaining drift is sub-pixel anti-aliasing on chart strokes, well
  under the new threshold.
- `tests-e2e/snapshots/render-modes.spec.ts/*.png`: 13 baselines
  replaced with GHA-native renders (committed by the bot via the
  new workflow).

### Notes

WSL-local iteration still works for fast-feedback cycles (no
need to dispatch a workflow for every chart tweak), but
WSL-generated baselines diff ~1–4 % against GHA baselines and must
not be committed. Workflow for deliberate UI changes:
`gh workflow run update-baselines.yml --ref <branch>` →
review the bot's commit → merge.

Bundle byte-identical to v1.3.0.

## [1.3.0] — 2026-05-06

E2E + visual-regression test suite. Playwright drives the bundled
card against a fake-hass mock and compares 7 baseline screenshots
covering every render mode. Closes
[#14](https://github.com/chriguschneider/weather-station-card/issues/14).

### Added

- **Playwright E2E suite** under `tests-e2e/`. 18 specs across four
  files:
  - `render-modes.spec.ts` — 13 visual baselines: 3 modes
    (combination, station-only, forecast-only) × 2 forecast types
    (daily, hourly) × 2 sunshine variants (off, on) plus a 24-hour
    hourly-zoom baseline that exercises the "fits all bars, no
    scroll" code path.
  - `scroll-and-actions.spec.ts` — drag-to-scroll, indicator
    chevrons, tap-suppression-on-drag.
  - `mode-toggle-jump-to-now.spec.ts` — daily↔hourly toggle config
    round-trip, jump-to-now show/hide on scroll.
  - `editor.spec.ts` — `_setMode`, `_sensorPickerChanged`,
    `_actionChanged`, `_valueChanged` (nested keys),
    `_conditionMappingChanged` mutator contracts.
- **Fake-hass mock** (`tests-e2e/pages/hass-mock.js` + types in
  `hass-mock.types.ts`). Routes `recorder/statistics_during_period`,
  `weather/subscribe_forecast`, and logs `callService` events for
  spec-side assertion. Unhandled WS types throw so typos surface
  loudly.
- **`window.fetch` stub for Open-Meteo** in the harness page —
  returns canned, anchor-aligned sunshine data so the show_sunshine
  baselines stay deterministic. The live OpenMeteoSunshineSource
  hits api.open-meteo.com; we don't want network dependency or
  day-of-year drift in the visual contract.
- **`<ha-icon>` polyfill** in the harness — registers a custom
  element that renders icon-name-suffix as a Unicode glyph (☁ for
  weather-cloudy, ↑ for arrow-up, etc.). Without it, every condition
  icon in the chart row and every attribute glyph (humidity %, wind
  direction arrow, sunrise/sunset, …) would render as an empty
  unknown element, leaving baselines silent on regressions in those
  rows.
- **Deterministic fixture generators** (`tests-e2e/fixtures/generate.ts`).
  Sinusoidal sensor signals rounded to 1 decimal, anchored to a
  fixed `2026-05-06` "today" so visual baselines stay stable run to
  run regardless of when CI fires.
- `npm run test:e2e` and `npm run test:e2e:update` scripts.
- CI job: Playwright browsers installed alongside npm deps;
  `playwright-report` + `test-results` uploaded as artifacts on
  failure with 14-day retention.
- `TESTING.md` rewritten to cover both unit and E2E layers, fake-hass
  contract, baseline-update procedure, and debugging tips.

### Changed

- `package.json` adds `@playwright/test` and `http-server` as dev
  dependencies. The harness page is served by `http-server` from the
  repo root via `playwright.config.ts#webServer`.

## [1.2.0] — 2026-05-06

TypeScript migration. Every `src/*.js` file (except `main.ts`,
which stays opted-out via a documented `@ts-nocheck` boundary) is
now `.ts` and strict-checked. Public API surface is unchanged —
no YAML keys move, no locale keys rename, no card-tag rename.
Closes [#13](https://github.com/chriguschneider/weather-station-card/issues/13).

### Added

- `tsconfig.json` with `strict: true`, `noImplicitAny`, ES2020
  target, ES module output, Bundler resolution. `experimentalDecorators`
  on for Lit's `@property` decorator (Lit 2 still uses the legacy
  decorator proposal). `allowJs: true` so the v1.2 migration could
  proceed file-by-file without breaking the build.
- `@rollup/plugin-typescript` first in the rollup pipeline. Output
  contract unchanged — same single `dist/weather-station-card.js`.
- `npm run typecheck` (= `tsc --noEmit`) wired into CI as a build
  gate, alongside lint, test, coverage, and bundle budget.
- Strict types exported from boundary modules so downstream
  contributors get IDE hover types when they import from us:
  - `ConditionId` (HA's standard weather condition ID literal union)
    + typed `weatherIcons` / `weatherIconsDay` / `weatherIconsNight`
    as `Readonly<Record<ConditionId, string>>` — adding a new
    condition fails the compiler at every lookup site.
  - `ForecastEntry` (the per-row contract the chart consumes).
  - `ConditionThresholds` / `ClassifyInputs` / `Period` for the
    classifier.
  - `DailySunshineEntry` / `HourlySunshineEntry` / `SunshineSource`
    interface for the overlay pipeline.
  - `OpenMeteoResponse` / `StorageLike` / `FetchLike` for the
    sunshine fetcher.
  - `StatBucket` / `StatsResponse` / `SensorMap` / `DataSourceConfig`
    / `HassLike` for the recorder data source.
  - `ChartPlugin` / `ChartLike` (subset of chart.js types we
    actually touch) + per-plugin opts interfaces.
  - `EditorContext` / `EditorLike` / `TFn` for editor partials.

### Changed

- All 19 source files (excluding `main.ts`) now use TypeScript and
  type-check under `tsc --strict`.
- `main.ts` carries `@ts-nocheck` with a header explaining why: the
  integration boundary file is ~1.5K LOC of LitElement + HA frontend
  + Chart.js wiring with implicit-any field declarations across
  ~30 instance fields. Strict-typing it would mean adding multiple
  HA frontend type imports we don't otherwise depend on, for no
  v1.2 deliverable. Tracked as future follow-up; the boundary
  modules main.ts pulls in ARE all strict-typed.
- `package.json#module` and `rollup.config.mjs#input` point at
  `src/main.ts`.
- `weather-station-card-editor.ts` adds explicit field declarations
  for `hass` and `_config` so they're TS-visible alongside Lit's
  `static get properties()` runtime registration.
- Mode-radio in `editor/render-setup.ts` uses `as const` so the
  selected value flows through to `_setMode`'s union-typed
  parameter without a cast.

### Removed

- Nothing — public API is unchanged.

## [1.1.0] — 2026-05-06

Architecture refactor — `main.js` 2,178 → 1,471 LOC (−32 %), editor
914 → 313 LOC (−66 %). No public-API changes; YAML / locale keys /
card tag identical. Closes
[#12](https://github.com/chriguschneider/weather-station-card/issues/12).

### Changed

- **`main.js` split into focused modules** under the same source
  tree:
  - `src/scroll-ux.js` — drag-to-scroll, indicator chevrons,
    jump-to-now, scroll-date overlays. `setupScrollUx(card)` returns
    a teardown.
  - `src/action-handler.js` — pointer-based tap / hold / double-tap
    detection on ha-card + the `runAction(card, actionConfig)`
    dispatcher (more-info, navigate, url, toggle, perform-action,
    assist, fire-dom-event).
  - `src/chart/orchestrator.js` — `drawChartUnsafe(card, args)`,
    the dataset + plugin assembly that used to live in main.js's
    largest method (~290 LOC).
  - `src/teardown-registry.js` — primitive used by extracted modules
    so disconnectedCallback drains them in lockstep.
  - `src/utils/safe-query.js`, `src/utils/numeric.js` — small
    helpers (`safeQuery`, `parseNumericSafe`) replacing 6+ inline
    null-checks each across main.js.
- **Editor `weather-station-card-editor.js` split** into 5 render
  partials under `src/editor/`: `render-setup.js`, `render-sensors.js`,
  `render-layout.js`, `render-style.js`, `render-units.js`,
  `render-advanced.js`. The editor stays as the orchestrator (mutator
  methods + thin render that calls each partial).
- `vitest.config.js`: coverage scope expanded to include every
  extracted module. Editor file deliberately not in scope (render
  paths covered by Playwright E2E in v1.3 — issue #14).

### Internal

- 361 vitest tests pass (+33 since v1.0.2 — see T1 below). Coverage
  ≥ 80 % on statements / branches / functions / lines.
- T1: 33 unit tests for editor mutator methods (`_valueChanged`
  with dotted-key writes, `_sensorPickerChanged` add / replace /
  delete, `_actionChanged`, `_conditionMappingChanged`, `_setMode`,
  `_mode` getter). jsdom-environment per-file directive keeps the
  rest of the suite on node for speed.
- Plus per-module unit tests in v1.1: `tests/utils.test.js` (16),
  `tests/teardown-registry.test.js` (9), `tests/scroll-ux.test.js`
  (17), `tests/action-handler.test.js` (26).
- `ARCHITECTURE.md` rewritten with the post-refactor module map,
  Mermaid dependency graph, lifecycle diagram, and updated testing
  scope.

### Migration

Public API is unchanged — existing YAML configs work unchanged. The
refactor is purely internal: file paths inside `src/` differ, but
the card behaves bit-identically to v1.0.2.

## [1.0.2] — 2026-05-06

### Fixed

- **Midnight-transition phantom column.** Just past local midnight in
  combination mode (especially with HA's Open-Meteo integration), the
  chart sometimes rendered an extra unlabelled column between the
  station-today and forecast-today columns. Two HA-side mismatches
  combined to produce it:
  1. The forecast array still carried yesterday's daily entry. HA
     weather integrations refresh on their own cadence (Open-Meteo
     a few times per day), so for some minutes after midnight the
     array can lead with a date that is now yesterday.
  2. The station array's "today" daily bucket was empty —
     temperature / templow / precipitation all null because the
     recorder hadn't aggregated anything for the new day yet. The
     Open-Meteo sunshine overlay then filled `sunshine` from today's
     forecast, producing a hybrid entry: sunshine bar visible, no
     temperature line, no date label.

  Both filters now run in `_refreshForecasts`:
  `filterMidnightStaleForecast` drops forecast entries dated before
  today, and `dropEmptyStationToday` drops the trailing station entry
  if it's today AND has no recorded data yet.

  Test coverage: +15 unit tests in `tests/forecast-utils.test.js`
  for the new helpers (entry filtering, idempotency on clean inputs,
  defensive paths for malformed datetime / non-array inputs, the
  offline-historical-day case where a null-fields entry must NOT be
  dropped).

## [1.0.1] — 2026-05-06

### Fixed

- **Low-temperature line restored in daily mode.** Since v0.8 the
  `hourlyTempSeries` helper used an "all-or-nothing" rule: if **any**
  past day had a missing `min` reading from the recorder (sensor
  offline, fresh sensor with no history yet, etc.), the entire
  low-temp dataset was returned as `null` and the chart hid the
  second blue line in combination + station modes. Now individual
  missing days render as gaps in the line; the dataset is hidden
  only when **no** entry carries `templow` (pure hourly). Forecast-
  only mode was unaffected because weather integrations populate
  `templow` for every day.

  Test surface: existing `hourlyTempSeries` tests updated, +1 new
  test ("returns tempLow null only when EVERY entry lacks templow").

## [1.0.0] — 2026-05-06

A user-visible quality release: faster card, real test coverage gate,
polished docs, accessibility-pass. Architectural refactors
(main.js / editor split, TypeScript migration, E2E tests) are
deliberately deferred to v1.1+ so this release ships cleanly.

### Changed

- **Bundle size dropped from 797 KB → 355 KB (−55 %).** Production
  builds now run through `@rollup/plugin-terser` (passes:2,
  classes preserved). Halves bytes-on-the-wire even after HA's
  gzip layer; mobile dashboards and HACS downloads benefit.
- **Live "current condition" memoized.** `set hass` no longer
  re-runs `classifyDay` and `clearSkyLuxAt` when the relevant
  inputs are unchanged at minute precision. Across the 2–5 hass
  ticks per second that arrive when many entities update, this
  saves ~1–2 ms/frame.
- **Hourly clearsky-lux factory** caches lat-trig (`sinφ`, `cosφ`)
  once and per-day declination (`sinδ`, `cosδ`) per dayOfYear.
  Repeated calls within the same day reuse all but
  `cos(hourAngle)`. For a 7-day hourly fetch (168 rows) that's
  840 → 168 trig ops.

### Added

- **Coverage gate ≥ 80 %** on statements, branches, functions, lines.
  Configured in `vitest.config.js`, enforced by a new CI step. Scope
  is the data / classifier / format / chart-plugin layer (7 modules);
  Lit / editor / Chart.js orchestration covered later by Playwright
  E2E (v1.3, issue #14).
- **Bundle budget** of 800 KB enforced in CI as a regression guard.
- 7 new tests for `createPrecipLabelPlugin` (was 64 % branch coverage,
  now 88 %): bail-out on missing dataset meta, null/zero skip,
  large-value rounding, fallback paths, colour-resolution priority.

### Fixed

- **Chart animations** retuned for the post-v0.9 dataset density
  (split-column precip + sunshine bars). Earlier easings, calibrated
  for the v0.7-era simpler layout, looked unsynchronized when many
  bars animated at once. (Phase H — see PR for specifics.)
- **Accessibility**: aria-labels on all card-internal control buttons
  (mode-toggle, jump-to-now, scroll-indicators); focus management on
  mode-toggle; keyboard activation (Enter/Space) on every interactive
  control. Lighthouse / axe pass on default + dark themes.

### Documentation

- New **`MIGRATION.md`** — single source of truth for every removed
  YAML key (v0.8.3 `precipitation_type` / `show_probability`,
  v0.8.4 `autoscroll`) with before / after snippets, plus an
  upstream-`weather-chart-card` migration section.
- `ARCHITECTURE.md` refreshed: 236 tests across 7 modules (was "61
  tests on 3 modules"); hourly forecast moved from "future
  directions" to current capability; testing-scope section lists
  every covered module and notes which paths v1.3 will cover.
- `TESTING.md` rewritten: full module list, new "Coverage gate"
  section documenting the 80 % threshold.
- `README.md`: coverage badge added; `sensors.sunshine_duration`
  row added to the sensor reference table (was missing from the
  v0.9 doc pass).

### Internal

- `var` → `const`/`let` cleanup in `_drawChartUnsafe` and
  `getWindDirIcon`. No behaviour change.
- 243 vitest tests pass (+7 since v0.9).

### Out of scope (tracked for later)

- v1.1 ([#12](https://github.com/chriguschneider/weather-station-card/issues/12)) — main.js + editor split (architecture refactor)
- v1.2 ([#13](https://github.com/chriguschneider/weather-station-card/issues/13)) — TypeScript migration
- v1.3 ([#14](https://github.com/chriguschneider/weather-station-card/issues/14)) — Playwright E2E + visual regression
- v1.4 ([#15](https://github.com/chriguschneider/weather-station-card/issues/15)) — Mode-toggle perf (closes #10)

## [0.9.0] — 2026-05-05

### Added

- **Sunshine-duration row in the chart** (issue #6). Off by default;
  enable with `forecast.show_sunshine: true`. The chart splits each
  column in half — precipitation keeps the left half, a new yellow
  sunshine bar fills the right half. **Zero setup beyond the toggle**:
  the card fetches `daily=sunshine_duration` (and `hourly=…` in hourly
  chart mode) directly from Open-Meteo using the Home Assistant
  `latitude`/`longitude`, refreshes hourly, and caches in
  `localStorage` so reloads don't repeat the round-trip. Past + forecast
  data covered in one call via `past_days` + `forecast_days`.
  - **Daily mode**: per-column `Xh` box at the top with the day's total
    in hours (matched against the daily array by local date).
  - **Hourly mode**: bar-only — the height of each bar is the fraction
    of that hour spent in sun (matched against the hourly array by
    local YYYY-MM-DDTHH:00). Empty bar = night or fully overcast.
  - `forecast.sunshine_color` — bar colour, default Material amber
    `rgba(255, 193, 7, 1.0)`.

  Users who'd rather wire up their own data path will find a brief
  decision history in
  [issue #6](https://github.com/chriguschneider/weather-station-card/issues/6) —
  the v0.9 implementation deliberately drops user-configurable sensor
  slots in favour of "one toggle, no YAML".
- **Editor availability hint**: when sunshine is on, the editor reads
  the cached Open-Meteo response from `localStorage` and shows
  "Sunshine available: N past, M forecast days" under the
  `forecast_days` field. If the configured forecast_days exceeds the
  available data, a warning makes clear that the trailing columns will
  render as empty bars (e.g. when Open-Meteo's model only delivers
  5 days but the card is configured for 7).

### Changed

- **No behaviour change** for users who don't enable the new row. The
  chart layout is byte-identical to v0.8.4 when `forecast.show_sunshine`
  is unset / `false`.

## [0.8.4] — 2026-05-05

### Changed

- **Hourly classifier thresholds rescaled.** When `forecast.type:
  hourly`, station hours and the live "current condition" snapshot
  now classify with precipitation thresholds calibrated for 1-hour
  totals instead of 24-hour totals: `rainy ≥ 0.1 mm/h` (was 0.5),
  `pouring ≥ 4 mm/h` (was 10), `exceptional ≥ 30 mm/h` (was 50).
  Wind / gust / fog / cloud thresholds are unchanged (those are
  instantaneous values, not totals). Daily classification is
  unaffected. `condition_mapping` overrides apply on top of the
  per-period defaults — same key names, no editor change. Closes
  [#7](https://github.com/chriguschneider/weather-station-card/issues/7).
- `classifyDay(day, overrides, period)` API: third parameter accepts
  `'day'` (default) or `'hour'`. Existing callers stay daily.

### Removed

- **`autoscroll` config key** — was upstream-vestigial and never
  actually scrolled. The timer fired every hour but only triggered a
  redraw, with no horizontal pan logic anywhere. v0.8's hourly
  viewport scrolling and the v0.8.2 jump-to-now button cover the
  intent better. The key has been hidden from the editor since v0.6.
  Now removed from `setConfig` defaults, the `autoscroll()` /
  `cancelAutoscroll()` methods, the cleanup in `disconnectedCallback`,
  the `updated()` lifecycle re-trigger, the `computeForecastData`
  cutoff filter, the locale strings (DE + EN), and the README config
  table / known-limitations. Closes
  [#3](https://github.com/chriguschneider/weather-station-card/issues/3).

  YAML configs that still set `autoscroll: true` continue to load —
  unknown keys are ignored. Drop it from your YAML for cleanliness.

### Internal

- 138 vitest tests pass (+10 hourly-classifier tests covering the
  rescaled precipitation thresholds, the cloud/wind no-change path,
  user-override layering, and backwards-compatibility of the default
  period parameter).

## [0.8.3] — 2026-05-05

### Removed

- **`forecast.precipitation_type` and `forecast.show_probability`** —
  both upstream-vestigial since this card forked: they read
  `precipitation_probability` directly from `weather/get_forecasts`,
  which most integrations relevant in DACH (Open-Meteo daily,
  MeteoSchweiz, Met.no on certain entities) don't populate, so the
  toggles silently produced no visible effect even with a forecast-
  only setup. The fork's `MeasuredDataSource` never had a probability
  field at all, so probability mode + station data was always inert.
  Both keys have been hidden from the editor since v0.6 and the
  feature is now removed entirely from the renderer, the data shape
  (`precipitation_probability` no longer flows through), the locale
  strings (DE + EN), and the README config table. Closes
  [#4](https://github.com/chriguschneider/weather-station-card/issues/4).

  YAML configs that still set `precipitation_type` or
  `show_probability` will continue to load — extra keys are ignored —
  they just do nothing. Drop them from your YAML for cleanliness.

## [0.8.2] — 2026-05-05

### Added

- **Mode-toggle button** overlaid on the chart at the precipitation-
  baseline level (left edge of the forecast block): one click
  switches between daily and hourly resolution. Goes through the
  same `setConfig` path the editor uses, so station and forecast
  data sources rebuild on the new period immediately. Visible
  whenever any chart block renders (station-only, forecast-only, or
  combination) — `forecast.type` drives both `MeasuredDataSource`
  (`period: hour|day`) and `ForecastDataSource` (`forecast_type`).
  The change does **not** persist to the saved YAML — refresh
  resets to whatever the editor configured.
- **Jump-to-now button** centred at the precipitation-baseline,
  visible only when the user has scrolled the viewport away from
  the canonical "now" position by more than ~10 % of one viewport
  width. Click smooth-scrolls back to the same position the card
  lands on at first paint (combination → boundary centred;
  station-only → right edge; forecast-only → left edge).

### Fixed

- Touch-swipe scrolling no longer fires `tap_action`. The drag
  detection in `_setupScrollUx` previously bailed out on non-mouse
  pointer types, so a horizontal touch-swipe to scroll the chart
  on mobile would also fire the configured tap action on pointerup.
  Movement detection now runs for all pointer types — actual
  `scrollLeft` manipulation and pointer capture stay mouse-only so
  native touch overflow scrolling continues to work. `pointercancel`
  (browser claiming the gesture for native scroll) is also treated
  as a drag. Closes
  [#9](https://github.com/chriguschneider/weather-station-card/issues/9).
- Mouse drag-to-scroll on desktop no longer fires `tap_action` after
  the gesture ends. The `_dragMoved` flag was reset via a Promise
  microtask, but V8/Blink flushes microtasks between event-listener
  invocations in the same dispatch — so the wrapper's `pointerup`
  scheduled the reset, the microtask fired before the ha-card's
  `pointerup` listener bubbled up, and the action handler saw
  `_dragMoved = false`. Switched to `setTimeout(0)` (a macrotask)
  so the reset deterministically happens after the entire event
  dispatch completes.
- Card-internal control buttons (mode-toggle, jump-to-now, scroll
  indicators) no longer trigger the card-level `tap_action` /
  `hold_action` / `double_tap_action`. The action handler now
  ignores pointer events that originate inside any
  `button` / `ha-icon-button` / `[role="button"]` descendant —
  fixes the latent issue where clicking a scroll-indicator chevron
  would also fire `tap_action` after the 250 ms double-tap window.

### Internal

- Plugin unit tests for `createSeparatorPlugin` (daily + hourly
  modes, bail-out branches) and `createDailyTickLabelsPlugin`
  (hourly early-return, doubled-today seam handling, `show_date`
  toggle). Closes the README "Plugin tests" optional-improvement
  note.
- 128 vitest tests pass (+12 plugin tests since v0.8.1).

## [0.8.1] — 2026-05-05

### Changed

- CI: bumped `actions/checkout` and `actions/setup-node` to `v6`,
  `softprops/action-gh-release` to `v3`, and the runner Node version
  from `20` to `22` LTS — ahead of the GitHub Actions Node 20
  deprecation (Node 24 default 2026-06-02, Node 20 removal
  2026-09-16). Closes
  [#8](https://github.com/chriguschneider/weather-station-card/issues/8).
- `_maybeApplyInitialScroll` no longer polls `requestAnimationFrame`
  for up to 30 frames waiting for layout to settle. It tries once
  synchronously after Lit's `updateComplete`; if the wrapper hasn't
  overflowed yet, a `ResizeObserver` on `.forecast-content` fires
  exactly when Chart.js finishes sizing the canvas. Hard 1 s cap
  prevents observer leaks if the wrapper never overflows. Cheaper
  on slow devices and avoids the corner case where the 30-frame
  retry budget ran out before Chart.js settled.

### Docs

- README "Known limitations" links the hourly-classifier-thresholds
  row to [#7](https://github.com/chriguschneider/weather-station-card/issues/7)
  instead of the bare "v0.9 follow-up" placeholder.

## [0.8.0] — 2026-05-05

### Added

- **Hourly resolution for both blocks.** `forecast.type: 'hourly'` is
  reactivated as a first-class mode: `MeasuredDataSource` reads sensor
  history with `period: 'hour'` (mean per slot, single temperature
  line), and `ForecastDataSource` subscribes with `forecast_type:
  'hourly'`. Combination mode at hourly renders past hours + future
  hours joined at a single "now" line — no doubled-today column.
  Closes [#2](https://github.com/chriguschneider/weather-station-card/issues/2).
- **Viewport scrolling.** `forecast.number_of_forecasts` now controls
  how many bars are visible at once (was vestigial, see
  [#5](https://github.com/chriguschneider/weather-station-card/issues/5)).
  When fewer bars are visible than loaded, the chart row + conditions
  row + wind row scroll horizontally in lockstep inside an
  `overflow-x: auto` wrapper. Initial scroll position is "now":
  centred at the station/forecast boundary in combination mode,
  right edge in station-only, left edge in forecast-only.
- Editor: `forecast.type` radio (Daily / Hourly) and
  `forecast.number_of_forecasts` numeric field, both in Setup. Locale
  strings (DE + EN) for the new fields.
- `bucketPrecipitation` helper in `src/data-source.js` (renamed from
  `dailyPrecipitation`, alias kept for backwards compatibility) — the
  three-state-class fan-out (`change` / `sum` / `max`-diff) is
  bucket-size-agnostic, so the same logic powers daily and hourly
  precipitation extraction.
- New pure helpers in `src/format-utils.js` and `src/forecast-utils.js`:
  `computeInitialScrollLeft`, `pickHourlyTickIndices`,
  `hourlyTempSeries`, `normalizeForecastMode`. All fully covered by
  vitest.

### Changed

- **`forecast.number_of_forecasts` semantic flipped from "crop" to
  "viewport"** (issue #5 fix). The old behaviour cropped
  `this.forecasts` from the left and broke combination mode; the
  cropping path is removed. Existing daily configs with the field at
  `0` (default) are bit-identical to v0.7. Configs that explicitly
  set a positive value will now scroll instead of crop.
- `computeBlockSeparatorPositions` (`src/format-utils.js`) accepts a
  `mode` parameter. At hourly combination it returns a single boundary
  line between station and forecast; daily combination keeps the
  doubled-today frame.
- Hourly forecast wind cells render defensively: when the upstream
  weather integration omits `wind_speed` and/or `wind_bearing` for
  hourly entries (HA's Open-Meteo integration currently does this),
  the cell stays empty rather than rendering a default-direction
  arrow with an orphan `km/h` unit.
- README: new "Daily vs. hourly resolution" section under Three Modes;
  Known Limitations table updated to drop the v0.8-fixed entries
  (#2 / #5) and add notes about the upstream Open-Meteo hourly-wind
  gap and the hourly-classifier-threshold caveat.

### Internal

- Phase-A revert layer dropped the v1-plan tick-decimation code and
  associated `<ha-alert>` editor block — viewport scrolling makes
  decimation unnecessary.
- `MeasuredDataSource` invalidation table now includes `forecast.type`
  in the station rebuild keys (toggling daily↔hourly rebuilds the
  station data source, not just the forecast one).
- 111 vitest tests pass; +21 net new since v0.7 (hourly-tick
  helpers, hourly tempSeries, normalize, bucketPrecipitation hourly
  cases, MeasuredDataSource hourly path, separator hourly mode,
  computeInitialScrollLeft).

## [0.7.0] — 2026-05-05

### Added

- **Whole-card click actions.** New `tap_action`, `hold_action`, and
  `double_tap_action` config keys, edited via HA's standard `ui_action`
  selector (same picker Bubble / Mushroom / built-in cards use). Supported
  actions: `more-info`, `navigate`, `url`, `toggle`, `perform-action`,
  `assist`, `fire-dom-event`, `none`. The action runs on the whole card —
  a click anywhere on the chart, main panel, or attribute row triggers the
  same configured action.
- Editor: new "Actions" subsection in Setup with three pickers (tap / hold
  / double-tap).

### Changed

- **Default click behaviour: `none` (read-only).** Previously, clicking
  the forecast-conditions row opened more-info on the temperature sensor.
  That implicit handler is replaced by the configurable `tap_action`,
  defaulting to `none`. Configs that want the old behaviour back should
  set `tap_action: { action: more-info, entity: sensor.<your_temp> }` —
  or any other action they prefer. The cursor only switches to a hand
  when at least one action is wired, so the default card looks read-only.

### Internal

- Pointer-based tap / hold / double-tap detection (500 ms hold threshold,
  250 ms double-tap window) bound to the `<ha-card>` root, rebound on
  every render so a re-mounted card never silently loses its handlers.
- Inline `_runAction` helper avoids depending on HA's internal
  `handle-action` module path (renamed across HA versions).

## [0.6.0] — 2026-05-05

### Changed

- **Default chart style is now `style2` ("without boxes")** — temperature
  labels render as plain text beside the lines instead of inside bordered
  boxes. The previous `style1` ("with boxes") remains available as an
  opt-in. Existing configs that pin `forecast.style: style1` are
  unaffected.
- Visual editor restructured into 6 sections (A. Setup / B. Sensors /
  C. Layout / D. Style & Colours / E. Units / F. Advanced). Section C uses
  `show_main` and `show_attributes` as disclosure masters — sub-toggles
  appear only when the master is on.
- Mode selection (Station only / Forecast only / Combination) is now a
  single radio in Setup, derived from `show_station` / `show_forecast`
  (YAML schema unchanged).
- README Configuration section uses collapsible `<details>` blocks
  matching the editor's A–F order.
- main.js shrunk by ~23 % after extracting `src/chart/draw.js` (Chart.js
  options builder), `src/chart/plugins.js` (separator / dailyTickLabels
  / precipLabel as factory functions), and `src/chart/styles.js` (CSS
  template). Plugins now declare their dependencies via parameters
  instead of closing over component state.

### Added

- `ARCHITECTURE.md` — module map, data-flow diagram, lifecycle
  invariants, Chart.js plugin contract, build pipeline, testing scope.
- Visual editor: `condition_mapping` override block under Advanced — 13
  threshold fields with units as suffixes and defaults as placeholders.
  Empty fields are not written to the YAML.
- README: precipitation-sensor setup guide (state_class detection plus
  utility_meter and integration sensor templates), live-condition
  rate-unit explanation, Troubleshooting section mapping each error
  banner to its cause.
- `CONTRIBUTING.md` opening pointer to ARCHITECTURE.md.

### Fixed

- TempAxis NaN bounds when temperature arrays are empty (sensor offline
  for the full window).
- `ForecastDataSource.unsubscribe()` is now finally-safe — the slot is
  cleared before awaiting so a subsequent unsubscribe never re-throws on
  a rejected promise.
- Chart-render errors carry a phase tag (`compute` / `init` / `draw`)
  in the banner instead of a generic message.
- Subscribe-callback bodies in `set hass` wrapped in `try / catch` so a
  bad render path can't detach HA's WebSocket listener.

### Internal

- Dropped unused `relative-time` dependency.
- `lightenColor` handles hsl/hsla in addition to rgba/hex.
- `_invalidateStaleSources` replaces seven hand-rolled change-detection
  branches with two declarative key tables.
- `disconnectedCallback` uses the new `_teardownStation` /
  `_teardownForecast` helpers shared with the invalidation path.
- Editor: chart-style, precipitation-type, forecast-type, and icon-style
  selectors converted from `ha-select` (whose `@change` handler turned
  out to silently drop selections) to `ha-radio` pairs that hard-code
  the new value in the change handler — proven to work and easier to
  reason about.

### Removed (from editor only — YAML keys still honoured)

- `forecast.type` radio (Daily / Hourly) is no longer surfaced in the
  visual editor. Hourly was accepted by the data layer but the chart
  rendered as daily-only. Tracked as
  [#2](https://github.com/chriguschneider/weather-station-card/issues/2).
- `autoscroll` switch is no longer surfaced in the visual editor.
  The hourly timer was firing but only triggered a redraw — no actual
  scroll. Tracked as
  [#3](https://github.com/chriguschneider/weather-station-card/issues/3).
- `forecast.precipitation_type` radio (Rainfall / Probability) and the
  `forecast.show_probability` switch are no longer surfaced.
  MeasuredDataSource emits `precipitation_probability: null` for every
  station entry, so probability mode produced empty bars for past
  columns and the overlay had nothing to display. Tracked as
  [#4](https://github.com/chriguschneider/weather-station-card/issues/4).
- `forecast.number_of_forecasts` textfield is no longer surfaced.
  Vestigial from upstream — `days` and `forecast_days` already control
  column counts, and a positive value cropped the merged array from the
  left, breaking combination mode (lost today + forecast block).
  Tracked as
  [#5](https://github.com/chriguschneider/weather-station-card/issues/5).
- All YAML keys still parse and flow through unchanged — only the
  editor stops advertising them as working features.

## [0.5.0] — 2026-05

### Added

- **Optional forecast block** alongside the existing station-history block,
  driven by a `weather.*` entity via `weather/subscribe_forecast`. New config
  keys: `weather_entity`, `forecast_days`, `show_forecast`, `show_station`.
  Both blocks can be toggled independently. Today appears as a doubled
  column ("Soll vs. Ist"): the station's measured aggregate on the left,
  the forecast on the right, framed by two vertical separators with no
  line in between.
- **Forecast lines dashed** (6 / 4 px) so predicted values don't visually
  flow into measured values; the line segment between station-today and
  forecast-today is suppressed entirely, markers stay visible.
- **Forecast precipitation bars at ~45 % opacity**, station bars stay full
  colour, so "less certain" data reads as such at a glance.
- **Centered today label** above the doubled-today column when both blocks
  are active — the weekday (and date row, when enabled) renders once
  centred between the two today columns instead of twice.
- **`forecast.show_date` toggle** for the chart's date row. When off, the
  X-axis reclaims the freed line of tick height.
- **`ForecastDataSource`** in `data-source.js` mirroring the
  `MeasuredDataSource` lifecycle (`subscribe(cb) → unsubscribe`, event
  shape `{forecast, error?}`). The render layer stays source-agnostic.
- **Custom precipitation-label renderer** so the unit ("mm" / "in") draws
  at ~50 % of the value's font size next to the number, instead of full
  size — fits narrow cards without dropping the unit.
- **Vitest test suite** covering `condition-classifier` (full decision
  tree), `data-source` (`dailyPrecipitation` state-class paths,
  `_buildForecast` shape, `ForecastDataSource` subscribe/error/dispose),
  and `format-utils`. 58 tests, ~80 % statement coverage on those
  modules. CI runs `npm test` between lint and build; failure blocks
  the release pipeline. See `TESTING.md`.

### Changed

- Outer chart borders (TempAxis left, PrecipAxis right) are no longer
  drawn. Today's framing is carried by the block-separator plugin alone.
- `forecast.number_of_forecasts: 0` now expands to the merged
  station + forecast column count instead of an auto-fit width
  calculation. Necessary so the doubled-today layout doesn't get cropped.
- Card-bottom precipitation labels are centred on the precip-axis
  baseline (zero line) rather than the variable bar tops, matching the
  pre-MVP look across both station and forecast columns.
- Editor: new "Forecast block" section under "Card" with weather-entity
  picker, `forecast_days` field, `show_station` / `show_forecast`
  toggles, and the `forecast.show_date` switch.

### Fixed

- **Race condition** between the asynchronous statistics fetch and the
  immediate forecast subscription: the chart used to render station-only
  whenever forecast events arrived first and a `ResizeObserver` tick set
  `forecastItems` before the merge.
- **ResizeObserver storm** when a Sections-grid card was resized: the
  observer now coalesces ticks via `requestAnimationFrame`, so layout
  changes can't trigger dozens of synchronous `Chart.destroy + new Chart`
  cycles within one frame.
- **Null `shadowRoot` crash** when a data callback fires before the
  first Lit render. `measureCard` now bails out cleanly; the next
  `firstUpdated` tick redraws.
- **Card vanishing on config edits** (e.g. toggling `forecast.round_temp`):
  the legacy `updated()` lifecycle used to overwrite `this.forecasts`
  with station-only and re-throw on stale Chart.js state. The hook now
  reads the changed-key set, tears down only the affected data sources,
  and routes through `_refreshForecasts` inside a `try/catch`. `drawChart`
  is wrapped end-to-end so a Chart.js failure can no longer drop the
  whole card from the render tree.

### Internal

- Extracted `lightenColor` and `computeBlockSeparatorPositions` to
  `src/format-utils.js` (pure module, unit-tested).
- Extracted `dailyPrecipitation` from `MeasuredDataSource` as a free
  exported function (no `this` dependency).

## [0.4.0] — 2025-05

### Breaking changes

The following config keys have been removed because the underlying data was
never available in a sensor-history-driven card. They are silently ignored
when set:

- `show_feels_like` — apparent-temperature attribute is not synthesized
- `show_description` — narrative weather description is not available
- `show_visibility` — no visibility sensor is mapped
- `show_last_changed` — `weather.last_changed` was never set on the synthesized
  entity; the value rendered as empty regardless

If you set any of these to `true`, simply remove them from the YAML.

### Added

- Render-time error banner. Persistent statistics-fetch failures and configured
  sensor entities reporting `unavailable` / `unknown` are now surfaced in the
  card itself instead of only in the browser console.
- `CHANGELOG.md`, `CONTRIBUTING.md`, `info.md`.
- GitHub Actions build workflow that lints, builds, verifies the committed
  bundle matches source, and uploads `dist/weather-station-card.js` as a
  release asset on tag push. Version-tag alignment is enforced.

### Changed

- Full README rewrite: hero + screenshots + HACS install + manual install +
  minimal config + complete configuration reference + condition-determination
  reference. The previous "Not yet ready for end users" placeholder is gone.
- Expanded `package.json` metadata: HTTPS repository URL, `homepage`, `bugs`,
  `main`, additional keywords for HACS discoverability.

### Fixed

- ESLint config (`.eslintrc.json`) raised to ES2022 so optional chaining and
  nullish coalescing parse correctly. Until v0.3.1 the lint pipeline silently
  errored on `??`, masking real findings.
- `npm run lint` script now uses `eslint src` instead of a quoted glob, so it
  actually lints files on Windows shells.
- `setInterval` clock leak in `renderMain`. The 1 Hz clock interval was
  recreated on every render without cleanup. It is now stored on the instance
  and cleared before re-creation and on `disconnectedCallback`.
- `autoscroll()` typo: a misnamed inner call (`drawChartOncePerHour`) would
  throw `ReferenceError` if the user enabled `autoscroll: true`.
- `calculateBeaufortScale` no longer throws on missing `wind_speed_unit`; it
  falls back to m/s.
- `_poll` in `data-source.js` now surfaces persistent fetch failures (after
  three consecutive failures) instead of silently leaving the card with stale
  data.

## [0.3.1] — 2025-05

### Added

- Live current-condition rendering in the main panel. The synthesized weather
  entity now has a `state` field derived from a fresh classification of
  current sensor states.
- `clearSkyLuxAt(lat, lon, date)` — instantaneous solar reference for live
  cloud-cover ratios (replaces the noon-only model used for daily rows).
- README "Current (now) condition" section.

### Notes

- Live-condition precipitation only contributes when the sensor's
  `unit_of_measurement` is a rate (`mm/h`, `mm/hr`, `mm/hour`). With a
  cumulative counter the live path falls through to cloud / wind / fog rules.

## [0.3.0] — 2025-05

### Breaking changes

- Default for `condition_mapping.windy_threshold_ms` changed from 14 to 10.8
  m/s to align with Beaufort 6 ("strong breeze", WMO No. 306).

### Added

- Sensor-driven daily condition classifier (`src/condition-classifier.js`)
  with WMO / NOAA / NWS / AMS / METAR / IES citations on every threshold.
- `clearSkyNoonLux(lat, day_of_year)` — theoretical clear-sky illuminance at
  solar noon for the cloud-cover ratio.
- New `condition_mapping` override keys: `pouring_threshold_mm`,
  `exceptional_gust_ms`, `exceptional_precip_mm`, `snow_max_c`,
  `snow_rain_max_c`, `fog_humidity_pct`, `fog_dewpoint_spread_c`,
  `fog_wind_max_ms`, `windy_mean_threshold_ms`, `sunny_cloud_ratio`,
  `partly_cloud_ratio`.
- README "How daily conditions are determined" section with the full decision
  tree and source list.

### Changed

- Daily icon now reflects every available statistic (temperature min/max,
  humidity, illuminance max, precipitation total, wind mean, gust max, dew
  point) instead of only `(precipitation, lux, gust)`.
- Worst-of-day priority: `exceptional` → `snowy` / `snowy-rainy` / `pouring` /
  `rainy` → `fog` → `windy` / `windy-variant` → `sunny` / `partlycloudy` /
  `cloudy`.

### Notes

- `lightning`, `lightning-rainy`, and `hail` are intentionally never emitted —
  reliable detection requires dedicated hardware (AS3935, hail-pad).

## [0.2.0] — 2025-05

### Added

- "Today" highlighting in the past-7-day chart: bold weekday and high/low
  temperatures for today's column, lighter date subtitle.
- DE + EN editor translations; remaining 21 languages fall back to English.

### Changed

- Visual editor: device-class-aware sensor pickers, flat layout (tabs
  removed), unified section headings.

## [0.1.x] — 2025-04 / 2025-05

Initial fork of [`mlamberts78/weather-chart-card`](https://github.com/mlamberts78/weather-chart-card)
v1.0.1. Replaced the `weather.*`-entity data path with a `recorder/statistics_during_period`
driver. Iterative refinement of unit handling, sensor pickers, today-column
emphasis, and date / weekday rendering.
