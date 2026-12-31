// Sleet and snow patterns over the precipitation bars (#604): the bar
// keeps its colour; on top of it, clipped to the bar and to each kind's
// segment, sleet gets white diagonal stripes and snow white dots. Rain
// stays plain. Segments stack bottom-up: rain, sleet, snow.
//
// Everything is anchored to the bar's own left and bottom edge, never
// to the canvas, so a pan of the virtual canvas (ADR-0019) moves the
// pattern with its bar. Drawn in CSS px (draw.ts scales by pxRatio), so
// DPR 1 and 2 look alike.

import type { ChartLike, ChartPlugin, PluginRenderData, PrecipSharesLike } from './_shared.js';

export interface PrecipPatternPluginOpts {
  data: PluginRenderData;
  /** Share of the column the bar is wide (uPlot `size[0]`, see buildSeries). */
  sizeFactor: number;
  /** Bar position in its column, as uPlot's bars `align`: -1 left half,
   *  0 centred, 1 right half. */
  align: -1 | 0 | 1;
}

// The look the issue (#604) specifies, in CSS px.
const STRIPE_COLOR = 'rgba(255,255,255,0.8)';
const STRIPE_WIDTH = 2;
const STRIPE_PERIOD = 6;
const DOT_COLOR = '#ffffff';
const DOT_RADIUS = 1.5;
const DOT_ROW_GAP = 4.5;
const DOT_GAP = 6;
const DOT_ROW_OFFSET = 3;
const MIN_SEGMENT_PX = 2;

type Ctx = ChartLike['ctx'];

/** Bar rectangle in CSS px. */
export interface BarRect {
  left: number;
  width: number;
  top: number;
  bottom: number;
}

export interface Segment {
  kind: 'rain' | 'sleet' | 'snow';
  top: number;
  bottom: number;
}

/** The bar's segments bottom-up, heights by share; segments under 2 px
 *  are left out. */
export function barSegments(bar: BarRect, shares: PrecipSharesLike): Segment[] {
  const height = bar.bottom - bar.top;
  const out: Segment[] = [];
  let bottom = bar.bottom;
  for (const kind of ['rain', 'sleet', 'snow'] as const) {
    const h = Math.max(0, shares[kind] || 0) * height;
    const top = bottom - h;
    if (h >= MIN_SEGMENT_PX) out.push({ kind, top, bottom });
    bottom = top;
  }
  return out;
}

/** Stripes rising to the right at 45°, one every STRIPE_PERIOD measured
 *  across the stripe; positioned from the bar's bottom-left corner. */
function drawStripes(c: Ctx, bar: BarRect): void {
  const step = STRIPE_PERIOD * Math.SQRT2;
  const height = bar.bottom - bar.top;
  c.strokeStyle = STRIPE_COLOR;
  c.lineWidth = STRIPE_WIDTH;
  c.beginPath();
  // A stripe through (left + k, bottom) covers the bar for k in [-height, width].
  for (let k = Math.floor(-height / step) * step - step; k <= bar.width + step; k += step) {
    c.moveTo(bar.left + k, bar.bottom);
    c.lineTo(bar.left + k + height, bar.bottom - height);
  }
  c.stroke();
}

/** Dot rows counted up from the bar's bottom; only rows whose dots fit
 *  whole between the segment's edges are drawn. */
function drawDots(c: Ctx, bar: BarRect, seg: Segment): void {
  c.fillStyle = DOT_COLOR;
  c.beginPath();
  for (let row = 0; ; row++) {
    const cy = bar.bottom - DOT_ROW_GAP / 2 - row * DOT_ROW_GAP;
    if (cy - DOT_RADIUS < seg.top) break;
    if (cy + DOT_RADIUS > seg.bottom) continue;
    const offset = row % 2 === 1 ? DOT_ROW_OFFSET : 0;
    for (let x = DOT_GAP / 2 + offset - DOT_GAP; x <= bar.width + DOT_RADIUS; x += DOT_GAP) {
      if (x < -DOT_RADIUS) continue;
      const cx = bar.left + x;
      c.moveTo(cx + DOT_RADIUS, cy);
      c.arc(cx, cy, DOT_RADIUS, 0, Math.PI * 2);
    }
  }
  c.fill();
}

function frozen(s: PrecipSharesLike | null | undefined): s is PrecipSharesLike {
  return !!s && ((s.sleet || 0) > 0 || (s.snow || 0) > 0);
}

/** Each frozen segment of one bar, clipped to the bar and the segment. */
function drawBarPatterns(c: Ctx, bar: BarRect, shares: PrecipSharesLike): void {
  for (const seg of barSegments(bar, shares)) {
    if (seg.kind === 'rain') continue;
    c.save();
    c.beginPath();
    c.rect(bar.left, seg.top, bar.width, seg.bottom - seg.top);
    c.clip();
    if (seg.kind === 'sleet') drawStripes(c, bar);
    else drawDots(c, bar, seg);
    c.restore();
  }
}

/** How far the bar's left edge sits left of the column centre, as
 *  uPlot's bars builder places it. */
function leftShift(width: number, align: -1 | 0 | 1): number {
  if (align === 0) return width / 2;
  return align === -1 ? width : 0;
}

export function createPrecipPatternPlugin({ data, sizeFactor, align }: PrecipPatternPluginOpts): ChartPlugin {
  return {
    id: 'precipPattern',
    afterBarsDraw(chart: ChartLike): void {
      // Read at draw time: updateChart() swaps the arrays in place.
      const shares = data.precipShares;
      if (!shares?.some(frozen)) return;
      const meta = chart.getDatasetMeta(2); // tempHigh, tempLow, precip
      const xScale = chart.scales.x;
      if (!meta?.data || !xScale?.ticks.length) return;
      // The same width uPlot's bars builder gives the bar: a gap under
      // 1 px is dropped and the bar fills the column.
      const colW = xScale.width / xScale.ticks.length;
      const width = colW * (1 - sizeFactor) < 1 ? colW : colW * sizeFactor;
      const shift = leftShift(width, align);
      const { left, right, bottom } = chart.chartArea;
      const c = chart.ctx;
      c.save();
      meta.data.forEach((point, i) => {
        const s = shares[i];
        const value = data.precip ? data.precip[i] : null;
        if (!frozen(s) || value == null || value <= 0) return;
        const cx = xScale.getPixelForTick(i);
        if (cx < left - colW || cx > right + colW || point.y >= bottom) return;
        drawBarPatterns(c, { left: cx - shift, width, top: point.y, bottom }, s);
      });
      c.restore();
    },
  };
}
