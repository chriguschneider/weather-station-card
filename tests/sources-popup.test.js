// @vitest-environment jsdom
// Data-sources popup DOM (#431): lines, legend, more-info, keyboard,
// focus return.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SourcesPopup, formatSourceLine } from '../src/sources-popup.js';
import { isSensorProblem } from '../src/live-source.js';

const STRINGS = { title: 'Data sources', close: 'Close', liveTitle: 'Live values', chartTitle: 'Chart' };

const LINES = [
  { label: 'Temperature', value: '0.2°C', kind: 'station', sourceText: 'Station', entityId: 'sensor.russisprung_temperature' },
  { label: 'Wind speed', value: '17 km/h', kind: 'weather', sourceText: 'Weather service', entityId: 'weather.kleine_scheidegg' },
  { label: 'Humidity', value: '40.5 %', kind: 'stale', sourceText: 'Station', entityId: 'sensor.hum', problem: true, note: 'last value, unavailable since 09:12' },
  { label: 'Sun', value: '07:18 17:02', kind: 'computed', sourceText: 'Calculated from the location' },
];

const LEGEND = [
  { swatch: 'line', colors: ['#f00', '#00f'], text: 'High / Low' },
  { swatch: 'dash', colors: [], text: 'Forecast: Weather service' },
  { swatch: 'bar', colors: ['#0af'], text: 'Precipitation' },
];

let root;
beforeEach(() => {
  document.body.innerHTML = '';
  root = document.createElement('div');
  document.body.append(root);
});

function open(extra = {}) {
  const popup = new SourcesPopup();
  popup.open({ root, lines: LINES, legend: LEGEND, strings: STRINGS, ...extra });
  return popup;
}

describe('formatSourceLine', () => {
  it('joins label, value, source, entity and note', () => {
    expect(formatSourceLine(LINES[0])).toBe('Temperature 0.2°C · Station · sensor.russisprung_temperature');
    expect(formatSourceLine(LINES[2])).toBe('Humidity 40.5 % · Station · sensor.hum · last value, unavailable since 09:12');
    expect(formatSourceLine(LINES[3])).toBe('Sun 07:18 17:02 · Calculated from the location');
  });

  it('flags only sensor problems, not by-design weather values', () => {
    const cases = [
      { kind: 'station', entityId: 'sensor.a' },
      { kind: 'stale', entityId: 'sensor.a' },
      { kind: 'weather', entityId: 'weather.home' },
      { kind: 'weather', entityId: 'weather.home', sensorId: 'sensor.a' },
      { kind: 'computed' },
    ];
    const overdue = new Set(['sensor.a']);
    expect(cases.map((c) => isSensorProblem(c, overdue))).toEqual([false, true, false, true, false]);
    // In grace (sensor not overdue yet) nothing is a problem.
    expect(cases.map((c) => isSensorProblem(c, new Set()))).toEqual([false, false, false, false, false]);
  });
});

describe('SourcesPopup', () => {
  it('renders both sections with one line per value and the legend', () => {
    open();
    const sections = [...root.querySelectorAll('.wsc-src-section')].map((n) => n.textContent);
    expect(sections).toEqual(['Live values', 'Chart']);
    const lines = [...root.querySelectorAll('.wsc-src-line:not(.wsc-src-legend)')];
    expect(lines.map((l) => l.dataset.kind)).toEqual(['station', 'weather', 'stale', 'computed']);
    expect(lines[1].classList.contains('wsc-src-problem')).toBe(false);
    expect(lines[2].classList.contains('wsc-src-problem')).toBe(true);
    expect(lines[0].classList.contains('wsc-src-problem')).toBe(false);
    expect(lines[0].textContent.replace(/\s+/g, ' ')).toBe('Temperature 0.2°C · Station · sensor.russisprung_temperature');
    // Computed values have no entity, so no button role.
    expect(lines[3].getAttribute('role')).toBeNull();
    expect(root.querySelectorAll('.wsc-src-legend')).toHaveLength(3);
    expect(root.querySelectorAll('.wsc-src-swatch-line.dashed')).toHaveLength(1);
  });

  it('omits the chart section when the legend is empty', () => {
    open({ legend: [] });
    expect([...root.querySelectorAll('.wsc-src-section')].map((n) => n.textContent)).toEqual(['Live values']);
  });

  it('opens more-info from a line by click and by Enter, closing first', () => {
    const onMoreInfo = vi.fn();
    const popup = open({ onMoreInfo });
    root.querySelector('[data-kind="weather"]').click();
    expect(onMoreInfo).toHaveBeenCalledWith('weather.kleine_scheidegg');
    expect(popup.isOpen).toBe(false);

    open({ onMoreInfo });
    root.querySelector('[data-kind="station"]')
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(onMoreInfo).toHaveBeenLastCalledWith('sensor.russisprung_temperature');
  });

  it('closes on Escape and returns focus to the opener', () => {
    const opener = document.createElement('button');
    document.body.append(opener);
    const popup = open({ returnFocus: opener });
    expect(document.activeElement?.className).toBe('wsc-src-close');
    root.querySelector('.wsc-src-backdrop')
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(popup.isOpen).toBe(false);
    expect(root.querySelector('.wsc-src-backdrop')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('closes on a backdrop click and on ×, not on a panel click', () => {
    const popup = open();
    root.querySelector('.wsc-src-panel').click();
    expect(popup.isOpen).toBe(true);
    root.querySelector('.wsc-src-backdrop').click();
    expect(popup.isOpen).toBe(false);
    open().close();
    const p2 = open();
    root.querySelector('.wsc-src-close').click();
    expect(p2.isOpen).toBe(false);
  });

  it('wraps Tab focus inside the panel', () => {
    open({ onMoreInfo: () => {} });
    const close = root.querySelector('.wsc-src-close');
    const last = root.querySelector('[data-kind="stale"]');
    last.focus();
    root.querySelector('.wsc-src-backdrop')
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    expect(document.activeElement).toBe(close);
  });

  it('close is idempotent', () => {
    const popup = open();
    popup.close();
    expect(() => popup.close()).not.toThrow();
  });
});

describe('SourcesPopup diagnostics (#586)', () => {
  const DIAG_STRINGS = {
    copy: 'Copy diagnostics',
    download: 'Download',
    copied: 'Diagnostics copied',
    downloaded: 'Diagnostics downloaded',
    hint: 'Contains your card settings and entity ids, the location rounded to about 10 km. Read it before you post it.',
  };
  let clicks;
  let originalClipboard;

  beforeEach(() => {
    clicks = [];
    originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    URL.createObjectURL = vi.fn(() => 'blob:diag');
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
      clicks.push({ href: this.href, download: this.download });
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalClipboard) Object.defineProperty(navigator, 'clipboard', originalClipboard);
    else delete navigator.clipboard;
  });

  function setClipboard(writeText) {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: writeText ? { writeText } : undefined });
  }

  function openDiag() {
    const diag = {
      strings: DIAG_STRINGS,
      markdown: vi.fn(() => '<details>md</details>'),
      json: vi.fn(() => '{"a":1}'),
      filename: vi.fn(() => 'weather-station-card-diagnostics-20261231-1005.json'),
    };
    open({ diagnostics: diag });
    return diag;
  }

  const button = (action) => root.querySelector(`.wsc-src-diag-button[data-action="${action}"]`);
  const status = () => root.querySelector('.wsc-src-diag-status');
  const flush = () => new Promise((r) => setTimeout(r, 0));

  it('has no buttons without diagnostics', () => {
    open();
    expect(root.querySelector('.wsc-src-diag')).toBeNull();
  });

  it('renders two named buttons, a live status and the privacy hint', () => {
    openDiag();
    expect(button('copy').tagName).toBe('BUTTON');
    expect(button('copy').textContent).toBe('Copy diagnostics');
    expect(button('download').textContent).toBe('Download');
    expect(button('copy').type).toBe('button');
    expect(status().getAttribute('role')).toBe('status');
    expect(root.querySelector('.wsc-src-diag-hint').textContent).toBe(DIAG_STRINGS.hint);
  });

  it('reaches both buttons with Tab', () => {
    openDiag();
    const backdrop = root.querySelector('.wsc-src-backdrop');
    const tab = () => backdrop.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    const visited = [];
    for (let i = 0; i < 10; i++) {
      tab();
      visited.push(document.activeElement);
    }
    expect(visited).toContain(button('copy'));
    expect(visited).toContain(button('download'));
  });

  it('copies the markdown to the clipboard and confirms', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    setClipboard(writeText);
    const diag = openDiag();
    button('copy').click();
    await flush();
    expect(writeText).toHaveBeenCalledWith('<details>md</details>');
    expect(status().textContent).toBe('Diagnostics copied');
    expect(clicks).toEqual([]);
    expect(diag.json).not.toHaveBeenCalled();
  });

  it('falls back to the download when the clipboard rejects', async () => {
    setClipboard(vi.fn(() => Promise.reject(new Error('NotAllowedError'))));
    openDiag();
    button('copy').click();
    await flush();
    expect(clicks).toEqual([{ href: 'blob:diag', download: 'weather-station-card-diagnostics-20261231-1005.json' }]);
    expect(status().textContent).toBe('Diagnostics downloaded');
  });

  it('falls back to the download when there is no clipboard', async () => {
    setClipboard(undefined);
    openDiag();
    button('copy').click();
    await flush();
    expect(clicks).toHaveLength(1);
    expect(status().textContent).toBe('Diagnostics downloaded');
  });

  it('downloads the json as a file and frees the blob url', async () => {
    const diag = openDiag();
    button('download').click();
    expect(diag.json).toHaveBeenCalled();
    const blob = URL.createObjectURL.mock.calls[0][0];
    expect(blob.type).toBe('application/json');
    expect(clicks).toEqual([{ href: 'blob:diag', download: 'weather-station-card-diagnostics-20261231-1005.json' }]);
    expect(status().textContent).toBe('Diagnostics downloaded');
    await flush();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:diag');
  });
});
