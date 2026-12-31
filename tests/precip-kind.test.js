// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { precipKind, precipBarColors, SNOW_COLOR } from '../src/chart/precip-kind.js';
import { sleetPattern, STRIPE_COLOR } from '../src/chart/sleet-pattern.js';

describe('precipKind', () => {
  it('maps the condition the icon shows', () => {
    expect(precipKind('snowy')).toBe('snow');
    expect(precipKind('snowy-rainy')).toBe('sleet');
    expect(precipKind('rainy')).toBe('rain');
    expect(precipKind('cloudy')).toBe('rain');
    expect(precipKind(undefined)).toBe('rain');
  });
});

describe('precipBarColors', () => {
  const conds = ['rainy', 'snowy-rainy', 'snowy', 'cloudy'];
  it('gives rain, sleet, snow and rain', () => {
    const r = precipBarColors(4, conds, 'R', 'r', SNOW_COLOR, 's', () => false);
    expect(r.base).toEqual(['R', 'R', SNOW_COLOR, 'R']);
    expect(r.sleet).toEqual([false, true, false, false]);
  });
  it('uses the lighter variants on forecast columns', () => {
    const r = precipBarColors(4, conds, 'R', 'r', SNOW_COLOR, 's', (i) => i >= 2);
    expect(r.base).toEqual(['R', 'R', 's', 'r']);
  });
  it('without conditions is all rain', () => {
    const r = precipBarColors(2, undefined, 'R', 'r', SNOW_COLOR, 's', () => false);
    expect(r.base).toEqual(['R', 'R']);
    expect(r.sleet).toEqual([false, false]);
  });
});

describe('sleetPattern', () => {
  function fakeCanvas() {
    const calls = [];
    const pattern = { setTransform: vi.fn() };
    const ctx = new Proxy({}, {
      get: (_t, k) => (k === 'createPattern' ? () => pattern : (...a) => calls.push([k, ...a])),
      set: (_t, k, v) => { calls.push(['set', k, v]); return true; },
    });
    return { calls, pattern, ctx };
  }

  it('draws 2 px white stripes in a 6 px period, scaled by the pixel ratio', () => {
    const { calls, pattern, ctx } = fakeCanvas();
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = () => ctx;
    try {
      expect(sleetPattern('blue', 2)).toBe(pattern);
      expect(calls).toContainEqual(['set', 'strokeStyle', STRIPE_COLOR]);
      expect(calls).toContainEqual(['set', 'lineWidth', 4]);
      // 6 * sqrt(2) * 2 = 16.97 -> 17 device px tile
      expect(calls).toContainEqual(['fillRect', 0, 0, 17, 17]);
      expect(calls).toContainEqual(['set', 'fillStyle', 'blue']);
    } finally {
      HTMLCanvasElement.prototype.getContext = orig;
    }
  });

  it('falls back to null without a 2D context', () => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = () => null;
    try {
      expect(sleetPattern('green', 1)).toBeNull();
    } finally {
      HTMLCanvasElement.prototype.getContext = orig;
    }
  });
});
