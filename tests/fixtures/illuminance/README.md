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

A Python reference implementation of ADR-0036 gives on these files, with
`now` = 2026-12-13T00:00+01:00:

- calibration points (elevation, lux per W/m²): 5.5 → 67.7, 10.5 → 55.4,
  15.5 → 57.5, 21 → 63.2, 27 → 71.2, 34 → 77.3
- estimate: 0.04 h on 2026-12-10, 6.47 h on 2026-12-12
- the fixed-ratio rule at 0.6: 0.03 h and 0.28 h
