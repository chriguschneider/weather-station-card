// Sleet / snow patterns over the precipitation bars (#604), drawn against
// a recording 2D context.
import { describe, it, expect } from 'vitest';
import { barSegments, createPrecipPatternPlugin } from '../src/chart/plugins.js';

/** A 2D context that records every call with its arguments. */
function recordingCtx() {
  const calls = [];
  const state = { fillStyle: '', strokeStyle: '', lineWidth: 0 };
  const rec = (name) => (...args) => calls.push({ name, args, style: { ...state } });
  const ctx = new Proxy(state, {
    get(target, prop) {
      if (prop in target) return target[prop];
      return rec(String(prop));
    },
    set(target, prop, value) {
      target[prop] = value;
      return true;
    },
  });
  return { ctx, calls };
}

const COL_W = 50;
const BOTTOM = 200;

/** A chart of `n` columns, 50 px each, whose x-window starts at `min`
 *  columns (a panned virtual canvas). Bar tops come from `tops`. */
function chart(tops, { min = 0 } = {}) {
  const { ctx, calls } = recordingCtx();
  const n = tops.length;
  return {
    calls,
    chart: {
      ctx,
      chartArea: { top: 0, bottom: BOTTOM, left: 0, right: 300 },
      scales: {
        x: {
          ticks: Array.from({ length: n }, (_, i) => ({ value: i })),
          width: n * COL_W,
          getPixelForTick: (i) => (i - min + 0.5) * COL_W,
        },
      },
      getDatasetMeta: (idx) => (idx === 2
        ? { data: tops.map((y, i) => ({ x: (i - min + 0.5) * COL_W, y })) }
        : null),
    },
  };
}

const plugin = (precip, precipShares, opts = {}) =>
  createPrecipPatternPlugin({ data: { precip, precipShares }, sizeFactor: 0.8, align: 0, ...opts });

const clips = (calls) => calls.filter((c) => c.name === 'rect').map((c) => c.args);

describe('barSegments', () => {
  it('stacks rain, sleet, snow bottom-up by share and drops a segment under 2 px', () => {
    const bar = { left: 0, width: 40, top: 100, bottom: 200 };
    expect(barSegments(bar, { rain: 0.5, sleet: 0.25, snow: 0.25 })).toEqual([
      { kind: 'rain', top: 150, bottom: 200 },
      { kind: 'sleet', top: 125, bottom: 150 },
      { kind: 'snow', top: 100, bottom: 125 },
    ]);
    expect(barSegments(bar, { rain: 0.99, sleet: 0.01, snow: 0 }).map((s) => s.kind)).toEqual(['rain']);
  });
});

describe('createPrecipPatternPlugin', () => {
  it('draws nothing for all-rain data or without shares', () => {
    const rain = { rain: 1, sleet: 0, snow: 0 };
    for (const shares of [[rain, rain], null, undefined, [null, null]]) {
      const { chart: c, calls } = chart([100, 150]);
      plugin([4, 2], shares).afterBarsDraw(c);
      expect(calls).toEqual([]);
    }
  });

  it('clips each frozen segment to the bar, in stacking order', () => {
    const { chart: c, calls } = chart([100]);
    plugin([4], [{ rain: 0.5, sleet: 0.25, snow: 0.25 }]).afterBarsDraw(c);
    // Bar: centred, 80 % of the 50 px column → x 5..45.
    expect(clips(calls)).toEqual([
      [5, 125, 40, 25], // sleet
      [5, 100, 40, 25], // snow on top
    ]);
    const sleetStroke = calls.find((k) => k.name === 'stroke');
    expect(sleetStroke.style).toMatchObject({ strokeStyle: 'rgba(255,255,255,0.8)', lineWidth: 2 });
    const snowFill = calls.find((k) => k.name === 'fill');
    expect(snowFill.style.fillStyle).toBe('#ffffff');
    expect(calls.filter((k) => k.name === 'clip')).toHaveLength(2);
    expect(calls.filter((k) => k.name === 'save')).toHaveLength(calls.filter((k) => k.name === 'restore').length);
  });

  it('stripes rise to the right at 45° with a 6 px period across the stripe', () => {
    const { chart: c, calls } = chart([100]);
    plugin([4], [{ rain: 0, sleet: 1, snow: 0 }]).afterBarsDraw(c);
    const moves = calls.filter((k) => k.name === 'moveTo').map((k) => k.args);
    const lines = calls.filter((k) => k.name === 'lineTo').map((k) => k.args);
    expect(moves.length).toBeGreaterThan(2);
    // Every stripe: dx = -dy (45°, up to the right).
    moves.forEach(([x0, y0], i) => {
      const [x1, y1] = lines[i];
      expect(x1 - x0).toBeCloseTo(y0 - y1, 9);
      expect(y1).toBeLessThan(y0);
    });
    expect((moves[1][0] - moves[0][0]) / Math.SQRT2).toBeCloseTo(6, 9);
  });

  it('dots: rows 4.5 px apart, 6 px in a row, odd rows offset by 3 px, no half dots at the edges', () => {
    const { chart: c, calls } = chart([180]);
    plugin([1], [{ rain: 0, sleet: 0, snow: 1 }]).afterBarsDraw(c);
    const arcs = calls.filter((k) => k.name === 'arc').map((k) => k.args);
    expect(arcs.every((a) => a[2] === 1.5)).toBe(true);
    const rows = [...new Set(arcs.map((a) => a[1]))].sort((a, b) => b - a);
    // A 20 px bar holds four whole rows (centres 2.25 + 4.5 k above the bottom).
    expect(rows).toEqual([197.75, 193.25, 188.75, 184.25]);
    for (const y of rows) {
      expect(y - 1.5).toBeGreaterThanOrEqual(180);
      expect(y + 1.5).toBeLessThanOrEqual(BOTTOM);
    }
    const xs = (y) => arcs.filter((a) => a[1] === y).map((a) => a[0]);
    const row0 = xs(rows[0]);
    const row1 = xs(rows[1]);
    expect(row0[1] - row0[0]).toBeCloseTo(6, 9);
    expect(((row1[0] - row0[0]) % 6 + 6) % 6).toBeCloseTo(3, 9);
  });

  it('keeps the pattern fixed to the bar while the canvas pans', () => {
    const shares = [{ rain: 0.4, sleet: 0.3, snow: 0.3 }, { rain: 0, sleet: 0.5, snow: 0.5 }];
    const relative = (min) => {
      const { chart: c, calls } = chart([100, 120], { min });
      plugin([4, 3], shares).afterBarsDraw(c);
      const barLeft = (i) => (i - min + 0.5) * COL_W - 20;
      // Coordinates of the second bar's calls, relative to its left edge.
      return calls
        .filter((k) => ['rect', 'moveTo', 'lineTo', 'arc'].includes(k.name))
        .map((k) => [k.name, Math.round((k.args[0] - barLeft(1)) * 1e6) / 1e6, ...k.args.slice(1)])
        .slice(-40);
    };
    expect(relative(0.37)).toEqual(relative(0));
  });

  it('places the bar in the left half when the sunshine bar shares the column', () => {
    const { chart: c, calls } = chart([100]);
    plugin([4], [{ rain: 0, sleet: 1, snow: 0 }], { sizeFactor: 0.4, align: -1 }).afterBarsDraw(c);
    // Column centre 25, bar 20 px wide, ending at the centre.
    expect(clips(calls)).toEqual([[5, 100, 20, 100]]);
  });

  it('fills the column when the gap is under 1 px', () => {
    const { chart: c, calls } = chart([100]);
    plugin([4], [{ rain: 0, sleet: 1, snow: 0 }], { sizeFactor: 0.99 }).afterBarsDraw(c);
    expect(clips(calls)).toEqual([[0, 100, 50, 100]]);
  });

  it('skips dry columns, off-screen columns and a missing layout', () => {
    const snow = { rain: 0, sleet: 0, snow: 1 };
    const { chart: c, calls } = chart([100, 100, 100, 100, 100, 100, 100, 100, 100, 100]);
    plugin([0, null, 1, 1, 1, 1, 1, 1, 1, 1], Array(10).fill(snow)).afterBarsDraw(c);
    // Columns 0 and 1 are dry; 2..7 lie within one column of the 300 px area.
    expect(clips(calls).map((r) => r[0])).toEqual([105, 155, 205, 255, 305]);

    const empty = chart([]);
    plugin([], [snow]).afterBarsDraw(empty.chart);
    expect(empty.calls).toEqual([]);
  });
});
