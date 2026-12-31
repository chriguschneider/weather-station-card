// Data-sources popup (`show_sources`, #431, ADR-0031): one info button
// opens an overlay that names the source of every live value and
// explains the chart's encodings. Overlay mechanics: popup-shell.ts.

import { PopupShell, el } from './popup-shell.js';
import type { LiveSourceKind } from './live-source.js';
import type { LegendItem } from './chart-legend.js';

// `info`: a row whose source text comes from the row itself (next rain).
export type SourceLineKind = LiveSourceKind | 'info';

export interface SourceLine {
  label: string;
  value: string;
  kind: SourceLineKind;
  /** "Station", "Weather service", "Calculated from the location", … */
  sourceText: string;
  entityId?: string;
  /** Display name shown instead of the id; the id goes in the tooltip. */
  entityName?: string;
  /** Stale station value: "last value, unavailable since 09:12". */
  note?: string;
  /** Configured sensor is down (stale value or weather fallback). */
  problem?: boolean;
}

/** `Temperature 0.2 °C · Station · sensor.x · last value, …`. */
export function formatSourceLine(line: SourceLine): string {
  const head = line.value ? `${line.label} ${line.value}` : line.label;
  return [head, line.sourceText, line.entityName || line.entityId, line.note].filter(Boolean).join(' · ');
}

const STYLES = `
  .wsc-src-panel { overflow-x: hidden; }
  .wsc-src-header { margin-bottom: 4px; }
  .wsc-src-heading { font-size: 18px; }
  .wsc-src-section {
    margin: 12px 0 4px;
    font-size: 13px;
    font-weight: 500;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--secondary-text-color, #727272);
  }
  .wsc-src-list { list-style: none; margin: 0; padding: 0; }
  .wsc-src-line {
    padding: 4px 0;
    font-size: 14px;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }
  .wsc-src-line[role="button"] { cursor: pointer; border-radius: 4px; }
  .wsc-src-line[role="button"]:hover .wsc-src-label { color: var(--primary-color, #03a9f4); }
  .wsc-src-label { font-weight: 500; }
  .wsc-src-meta { color: var(--secondary-text-color, #727272); }
  .wsc-src-problem .wsc-src-meta { color: var(--warning-color, #ff9800); }
  .wsc-src-legend.wsc-src-problem { color: var(--warning-color, #ff9800); }
  .wsc-src-line:focus-visible {
    outline: 2px solid var(--primary-color, #03a9f4);
    outline-offset: 2px;
  }
  .wsc-src-legend { display: flex; align-items: center; gap: 8px; }
  .wsc-src-swatch {
    flex: none;
    display: inline-flex;
    flex-direction: column;
    justify-content: center;
    gap: 3px;
    width: 22px;
    height: 14px;
  }
  .wsc-src-swatch-line { display: block; width: 100%; border-top: 2px solid currentColor; }
  .wsc-src-swatch-line.dashed { border-top-style: dashed; }
  .wsc-src-swatch-bar { display: block; width: 10px; height: 12px; margin: 0 auto; border-radius: 2px; }
  .wsc-src-diag { margin-top: 16px; }
  .wsc-src-diag-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .wsc-src-diag-button {
    font: inherit;
    font-size: 14px;
    padding: 6px 12px;
    border: 1px solid var(--divider-color, #ccc);
    border-radius: 4px;
    background: transparent;
    color: var(--primary-color, #03a9f4);
    cursor: pointer;
  }
  .wsc-src-diag-button:focus-visible {
    outline: 2px solid var(--primary-color, #03a9f4);
    outline-offset: 2px;
  }
  .wsc-src-diag-status { font-size: 13px; }
  .wsc-src-diag-hint {
    margin: 6px 0 0;
    font-size: 12px;
    color: var(--secondary-text-color, #727272);
  }
`;

export interface SourcesPopupStrings {
  title: string;
  close: string;
  liveTitle: string;
  chartTitle: string;
}

export interface DiagnosticsStrings {
  copy: string;
  download: string;
  copied: string;
  downloaded: string;
  hint: string;
}

/** Support export (#586); built only when a button is pressed. */
export interface PopupDiagnostics {
  strings: DiagnosticsStrings;
  /** Markdown for the clipboard. */
  markdown(): string;
  /** JSON for the download. */
  json(): string;
  filename(): string;
}

export interface SourcesPopupOpts {
  /** Where the overlay mounts — the card's shadow root. */
  root: ShadowRoot | HTMLElement;
  lines: readonly SourceLine[];
  /** Chart encodings; empty hides the chart section. */
  legend: readonly LegendItem[];
  strings: SourcesPopupStrings;
  /** Focus goes back here on close. */
  returnFocus?: HTMLElement | null;
  /** A line with an entity was activated; the popup is already closed. */
  onMoreInfo?(entityId: string): void;
  /** Copy / download buttons; absent hides them. */
  diagnostics?: PopupDiagnostics;
}

function swatch(item: LegendItem): HTMLElement {
  const box = el('span', 'wsc-src-swatch');
  box.setAttribute('aria-hidden', 'true');
  if (item.swatch === 'bar') {
    const bar = el('span', 'wsc-src-swatch-bar');
    bar.style.background = item.colors[0] ?? 'currentColor';
    box.append(bar);
    return box;
  }
  const colors = item.colors.length > 0 ? item.colors : ['currentColor'];
  for (const c of colors) {
    const line = el('span', item.swatch === 'dash' ? 'wsc-src-swatch-line dashed' : 'wsc-src-swatch-line');
    line.style.borderTopColor = c;
    box.append(line);
  }
  return box;
}

/** One instance per card. `open` while open rebuilds; `close` is
 *  idempotent and the card's teardown calls it. */
export class SourcesPopup {
  private readonly _shell = new PopupShell('wsc-src');

  get isOpen(): boolean {
    return this._shell.isOpen;
  }

  open(opts: SourcesPopupOpts): void {
    const { strings } = opts;
    const body: HTMLElement[] = [];
    const focusables: HTMLElement[] = [];
    if (opts.lines.length > 0) {
      body.push(el('div', 'wsc-src-section', strings.liveTitle));
      const list = el('ul', 'wsc-src-list');
      for (const line of opts.lines) list.append(this._lineItem(line, opts, focusables));
      body.push(list);
    }
    if (opts.legend.length > 0) {
      body.push(el('div', 'wsc-src-section', strings.chartTitle));
      const list = el('ul', 'wsc-src-list');
      for (const item of opts.legend) {
        const li = el('li', item.problem ? 'wsc-src-line wsc-src-legend wsc-src-problem' : 'wsc-src-line wsc-src-legend');
        if (item.title) li.title = item.title;
        li.append(swatch(item), el('span', '', item.text));
        list.append(li);
      }
      body.push(list);
    }
    if (opts.diagnostics) body.push(this._diagnosticsBlock(opts.diagnostics, focusables));
    this._shell.open({
      root: opts.root,
      heading: el('span', 'wsc-src-heading', strings.title),
      closeLabel: strings.close,
      body,
      focusables,
      css: STYLES,
      returnFocus: opts.returnFocus,
    });
  }

  /** `restoreFocus` false is the rebuild path of `open` and the hand-off
   *  to HA's more-info dialog. */
  close(restoreFocus = true): void {
    this._shell.close(restoreFocus);
  }

  private _lineItem(line: SourceLine, opts: SourcesPopupOpts, focusables: HTMLElement[]): HTMLElement {
    const li = el('li', line.problem ? 'wsc-src-line wsc-src-problem' : 'wsc-src-line');
    li.dataset.kind = line.kind;
    li.append(el('span', 'wsc-src-label', line.label));
    if (line.value) li.append(document.createTextNode(` ${line.value}`));
    const meta = [line.sourceText, line.entityName || line.entityId, line.note].filter(Boolean).join(' · ');
    if (meta) li.append(el('span', 'wsc-src-meta', ` · ${meta}`));
    const eid = line.entityId;
    if (eid) li.title = eid;
    const onMoreInfo = opts.onMoreInfo;
    if (eid && onMoreInfo) {
      li.setAttribute('role', 'button');
      li.tabIndex = 0;
      li.setAttribute('aria-label', formatSourceLine(line));
      const activate = () => {
        this.close(false);
        onMoreInfo(eid);
      };
      li.addEventListener('click', activate);
      li.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          ev.stopPropagation();
          activate();
        }
      });
      focusables.push(li);
    }
    return li;
  }

  private _diagnosticsBlock(diag: PopupDiagnostics, focusables: HTMLElement[]): HTMLElement {
    const { strings } = diag;
    const status = el('span', 'wsc-src-diag-status');
    status.setAttribute('role', 'status');
    const button = (text: string, action: string, run: () => void): HTMLButtonElement => {
      const b = el('button', 'wsc-src-diag-button', text);
      b.type = 'button';
      b.dataset.action = action;
      b.addEventListener('click', run);
      focusables.push(b);
      return b;
    };
    const download = (): void => {
      saveFile(diag.json(), diag.filename());
      status.textContent = strings.downloaded;
    };
    const copy = async (): Promise<void> => {
      try {
        // Missing outside a secure context (HA over plain http).
        const clip = navigator.clipboard as Clipboard | undefined;
        if (!clip?.writeText) throw new Error('clipboard unavailable');
        await clip.writeText(diag.markdown());
        status.textContent = strings.copied;
      } catch {
        download();
      }
    };
    const actions = el('div', 'wsc-src-diag-actions');
    actions.append(
      button(strings.copy, 'copy', () => { void copy(); }),
      button(strings.download, 'download', download),
      status,
    );
    const block = el('div', 'wsc-src-diag');
    block.append(actions, el('p', 'wsc-src-diag-hint', strings.hint));
    return block;
  }
}

function saveFile(text: string, filename: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  // The click hands the URL to the download synchronously.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
