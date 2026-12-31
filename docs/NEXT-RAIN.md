# Next rain with MeteoSwiss Radar

Show when rain is next expected in the live panel, using the MeteoSwiss Radar integration's *Next rain* sensor.

→ Back to [README](../README.md)

The live panel can show when rain is next expected. The value comes from
the **Next rain** sensor of the
[MeteoSwiss Radar](https://github.com/chriguschneider/hass-meteoswiss-radar)
integration. That sensor in turn can draw on the hourly forecast of a
`weather.*` entity, for example from
[MeteoSwiss Weather](https://github.com/chriguschneider/hass-meteoswiss-weather):

```text
weather entity ──(hourly forecast)──▶ MeteoSwiss Radar ──(sensor …_next_rain)──▶ this card
```

Each link is an ordinary Home Assistant entity. The projects never call
each other directly, so any part can be swapped or left out.

## Setup

1. Install MeteoSwiss Radar and turn on *Rain sensors for my home* in its
   options (off by default). If the radar is installed but this is off,
   the card editor shows a hint pointing there.
2. Optional: in the same options, pick a *Weather entity for the hourly
   forecast*. Without one, "next rain" only looks as far as the radar
   does (2 h). If that entity is MeteoSwiss Weather, switch on its
   hourly forecast option; without it the forecast part has nothing
   to read.
3. In the card editor, pick the sensor under *Next rain* and switch on
   the *Next rain* attribute pill. New cards find the sensor
   automatically, even if the entity was renamed.

## What the row shows

| Situation | Row | Icon |
| --- | --- | --- |
| Radar sees rain coming within the hour | `in 12 min`, counting down live | radar |
| Radar or forecast answers further out | `17:00` (radar) or `~17:00` (forecast); weekday added beyond 24 h | radar / cloud-clock |
| It is raining — the radar says so, or your station's rain rate is above zero | `Now` | rain |
| Nothing in sight | `No rain` (hover to see how far the forecast was checked) | closed umbrella |

The tooltip names which source answered, so a forecast time is never
mistaken for a radar observation.

## Rain, sleet or snow

The row also tells you what falls. When it is rain, the row looks as
above. Sleet and snow get their own icon, and the tooltip names the
kind (and the time of a change, if one is shown).

| Situation | Row |
| --- | --- |
| Raining, no snow ahead | rain icon, `Now` |
| Raining, sleet or snow later | rain icon, `Now · <sleet/snow icon> ~19:00` |
| Sleet falling, snow later | sleet icon, `Now · <snow icon> ~23:00` |
| Snowing | snow icon, `Now` |
| Dry, sleet or snow comes next | sleet/snow icon, `~23:00` or the radar countdown |
| Dry, rain comes next, or nothing in sight | as above |

How the kind is decided:

- **Right now.** The forecast symbol comes first: the hourly forecast
  for the current hour decides, then the weather entity's current
  condition. This is the same rule that announces a coming change, so
  the row never contradicts itself. Only when neither says anything does
  your station's temperature decide: above 3 °C it is rain, at or below
  0 °C snow, sleet in between. These are the same thresholds the card
  uses for its own weather icon, so `condition_mapping.snow_max_c` and
  `snow_rain_max_c` change them too. Without a temperature sensor it is
  rain.
- **Next event.** The forecast hour that holds the time the sensor
  reports. If that hour says nothing, the icon stays as before.
- **Turns to sleet or snow.** Only while it is precipitating: the first
  forecast hour within the next 24 h that is snowier than now, with at
  least 0.1 mm and a chance of at least 50 % (the same thresholds
  MeteoSwiss Radar uses for its forecast). A forecast without a chance
  of precipitation is judged on the amount alone. The time is an hourly
  model value, so it always carries `~`.

The hours come from the `weather_entity` of the card. In the hourly and
today view the card already has them. In the daily view, the card opens
a second, hourly forecast subscription when the entity offers an hourly
forecast and something needs it: this row, the snow-line row
(`zero_degree_level_48h`) or the forecast days' rain, sleet and snow in
the precipitation bars. The same subscription serves all three. Without hourly
forecasts the row still works, it just has no hour to read. Any other timestamp sensor works in
the same slot. See `sensors.next_rain` and `show_next_rain` in
[CONFIGURATION.md](CONFIGURATION.md).
