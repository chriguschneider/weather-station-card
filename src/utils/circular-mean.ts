// Circular mean of degrees, in [0, 360): the angle of the summed unit
// vectors, which is how Home Assistant averages an angle
// (`StatisticMeanType.CIRCULAR`, `weighted_circular_mean` in
// homeassistant/components/recorder/statistics.py). Each sample has
// equal weight, because it is already one hour's mean.
//
// Opposing angles (0° and 180°) leave a resultant of a few ulps. That
// is not north. HA records it as a mean_weight of 0 next to an angle;
// the card has no such field, so the mean is absent.
const CANCELLED_RESULTANT = 1e-6;

export function circularMean(degrees: readonly number[]): number | null {
  let sinSum = 0;
  let cosSum = 0;
  let count = 0;
  for (const deg of degrees) {
    if (!Number.isFinite(deg)) continue;
    const rad = deg * (Math.PI / 180);
    sinSum += Math.sin(rad);
    cosSum += Math.cos(rad);
    count += 1;
  }
  if (count === 0) return null;
  // Mean resultant length, so the tolerance does not grow with the
  // number of hours.
  if (Math.hypot(sinSum, cosSum) <= CANCELLED_RESULTANT * count) return null;
  // Trigonometry turns a steady 202.5° into 202.49999999999997°, which
  // falls into the neighbouring arrow sector.
  const deg = Math.atan2(sinSum, cosSum) * (180 / Math.PI) + 360;
  return (Math.round(deg * 1e6) / 1e6) % 360;
}
