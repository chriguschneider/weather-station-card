# Illuminance fixtures

Real readings of an Ecowitt WS90 illuminance sensor near Bern, read from
Home Assistant on 2026-12-13. They back the numbers in
[ADR-0036](../../../docs/adr/0036-sunshine-from-illuminance-calibrated-beam.md).
Use latitude 46.9, longitude 7.4 and the zone `Europe/Zurich` with them;
the entity id was renamed to `sensor.weather_station_illuminance`.

| File | What it is | Trimming |
| --- | --- | --- |
| `illuminance-statistics-hourly-60d.json` | hourly `mean` from the recorder's long-term statistics, 2026-10-14 to 2026-12-12, in the shape of `recorder/statistics_during_period` (`start` / `end` in ms) | hours with the sun below the horizon removed; only `mean` kept |
| `illuminance-history-2026-12-10-and-12.json` | state history of 2026-12-10 (overcast) and 2026-12-12 (sunny), in the compact shape of `history/history_during_period` (`s` state, `lu` seconds) | every third row kept (about one per 50 s); read through the REST history API and reshaped |

Reference for the two days, from a sensor that counts direct normal
irradiance above 120 W/m² (reconstructed from a PV plant): 0.00 h on
2026-12-10, 6.73 h on 2026-12-12.

Reference values, recomputed on 2026-12-15 by an independent
implementation of ADR-0036 with the apparent sun elevation (see the
ADR's amendment of 2026-12-15), with `now` = 2026-12-13T00:00+01:00:

- calibration points (elevation, lux per W/m²): 5.5 → 70.1, 10.5 → 56.6,
  15.5 → 58.7, 21 → 64.5, 27 → 72.0, 34 → 78.1
- estimate: 0.02 h on 2026-12-10, 6.31 h on 2026-12-12
- the fixed-ratio rule at 0.6, with the card's own clear-sky reference
  (`clearSkyLuxFactory`, no equation of time): 0.01 h and 0.53 h; with
  the NOAA sun position it would be 0.32 h on 2026-12-12

The first Python reference behind ADR-0036 (calibration 67.7, 55.4, 57.5,
63.2, 71.2, 77.3; estimate 0.04 h and 6.47 h; fixed ratio 0.03 h and
0.28 h) was not kept and its sun position cannot be reproduced exactly.
With the geometric elevation the lowest bin comes out at 73.0.
