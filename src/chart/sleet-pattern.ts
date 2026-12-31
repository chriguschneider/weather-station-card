// Sleet bar fill: the base colour with white diagonal stripes, rising to
// the right, 2 CSS px wide, repeating every 6 CSS px across the stripe.

export const STRIPE_COLOR = 'rgba(255, 255, 255, 0.7)';
const STRIPE_WIDTH = 2;
const STRIPE_PERIOD = 6;

const cache = new Map<string, CanvasPattern | null>();

/** A repeating pattern for uPlot's context, whose units are device
 *  pixels (`pxRatio` per CSS px); the draw hook may also pre-scale the
 *  context by `superSample` (ADR-0019). The tile is rasterised at the real
 *  pixel density and scaled back, so the stripes keep their CSS size and
 *  stay sharp at any ratio. Null where there is no 2D canvas; the caller
 *  then uses the plain base colour. */
export function sleetPattern(base: string, pxRatio: number, superSample = 1): CanvasPattern | null {
  const key = `${pxRatio}|${superSample}|${base}`;
  if (cache.has(key)) return cache.get(key) ?? null;
  let pattern: CanvasPattern | null = null;
  try {
    const density = pxRatio * superSample;
    // A 45 degree stripe pattern tiles in a square whose side is the
    // period measured across the stripe times sqrt(2).
    const size = Math.max(2, Math.round(STRIPE_PERIOD * Math.SQRT2 * density));
    const tile = document.createElement('canvas');
    tile.width = size;
    tile.height = size;
    const c = tile.getContext('2d');
    if (c) {
      c.fillStyle = base;
      c.fillRect(0, 0, size, size);
      c.strokeStyle = STRIPE_COLOR;
      // The stroke is measured across the stripe, so the line width is
      // the stripe width as is.
      c.lineWidth = STRIPE_WIDTH * density;
      c.beginPath();
      // Rising to the right: bottom-left to top-right, plus the two
      // corner pieces that make the tile seamless.
      c.moveTo(0, size);
      c.lineTo(size, 0);
      c.moveTo(-size / 2, size / 2);
      c.lineTo(size / 2, -size / 2);
      c.moveTo(size / 2, size * 1.5);
      c.lineTo(size * 1.5, size / 2);
      c.stroke();
      pattern = c.createPattern(tile, 'repeat');
      if (pattern && superSample !== 1 && typeof DOMMatrix !== 'undefined') {
        pattern.setTransform(new DOMMatrix().scale(1 / superSample));
      }
    }
  } catch {
    pattern = null;
  }
  cache.set(key, pattern);
  return pattern;
}
