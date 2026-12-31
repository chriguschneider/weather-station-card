// The kind of precipitation a bar shows, from the column's own condition
// (the one its icon shows), so bar and icon always agree.

export type PrecipKind = 'rain' | 'sleet' | 'snow';

/** Snow bars; rain keeps `precipitation_color`. */
export const SNOW_COLOR = '#9b6fd6';

/** The `snowy` / `snowy-rainy` ids are Home Assistant weather conditions
 *  (https://www.home-assistant.io/integrations/weather/#condition-mapping);
 *  everything else is rain. */
export function precipKind(condition: unknown): PrecipKind {
  if (condition === 'snowy') return 'snow';
  if (condition === 'snowy-rainy') return 'sleet';
  return 'rain';
}

export interface PrecipBarColors {
  /** Plain base colour per bar; also the amount label's border. */
  base: string[];
  /** True where the fill is the base colour with sleet stripes on top. */
  sleet: boolean[];
}

/** Per-bar colours; `isForecast(i)` says which columns take the lighter
 *  variant. */
export function precipBarColors(
  count: number,
  conditions: ReadonlyArray<unknown> | undefined,
  rain: string,
  rainLight: string,
  snow: string,
  snowLight: string,
  isForecast: (i: number) => boolean,
): PrecipBarColors {
  const base: string[] = [];
  const sleet: boolean[] = [];
  for (let i = 0; i < count; i++) {
    const kind = precipKind(conditions?.[i]);
    const light = isForecast(i);
    base.push(kind === 'snow' ? (light ? snowLight : snow) : (light ? rainLight : rain));
    sleet.push(kind === 'sleet');
  }
  return { base, sleet };
}
