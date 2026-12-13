# Architecture Decision Records

This directory captures the **why** behind non-obvious architectural choices in
this card. Code shows *what* the implementation does; ADRs explain *why* a
particular path was chosen and what alternatives were rejected.

## When to write one

Write an ADR only when **all three** of these are true:

1. **Hard to reverse** — the cost of changing the decision later is meaningful (package upgrades, bundler swaps, public-API shape, data-source contracts).
2. **Surprising without context** — a future reader (or future Claude) would otherwise undo it by accident, wondering "why on earth did they do it this way?".
3. **Result of a real trade-off** — there were genuine alternatives and you picked one for specific reasons.

If any one is missing, skip the ADR:

- Easy to reverse → just reverse it later.
- Not surprising → nobody will wonder why.
- No real alternative → "we did the obvious thing" isn't worth recording.

Skip the ADR for routine bug fixes, refactors that don't change a contract, or
decisions whose rationale already lives in the commit message.

This restrictive AND-of-three test is enforced by the `documentation-guardian` skill and aligns with the user-level `grill-with-docs` skill.

## How to add one

1. Copy [`template.md`](./template.md) to a new file.
2. Number it with the next free four-digit prefix and a `kebab-case` slug:
   `0001-some-decision.md`, `0002-another-one.md`, …
3. Fill in **Status**, **Date** (YYYY-MM-DD), **Context**, **Decision**, **Consequences**, **Related**.
4. Land it via the normal PR flow — ADRs are versioned with the code they describe.

## Status lifecycle

- **Proposed** — under discussion; not yet acted on.
- **Accepted** — in force; the codebase reflects this decision.
- **Deprecated** — no longer applies, but kept for historical context.
- **Superseded by NNNN** — replaced by a later ADR; link forward.

ADRs are append-only — once accepted, don't rewrite history. If a decision
changes, write a new ADR that supersedes the old one and update the old one's
status line.

## Changing an accepted ADR

Do not rewrite it. A refinement that keeps the decision (a new exception, a
moved threshold, a renamed path or workflow) is appended as a section at the
end, and the original text stays:

```
## Amendment YYYY-MM-DD (#issue)

What changed and why. Decided by: <owner | ADR-NNNN>.
```

A decision that reverses the ADR gets a new ADR, and the old one's status
becomes `Superseded by NNNN`.

## Index

- [0001 — Commit `dist/weather-station-card.js` alongside source](./0001-dist-committed-for-hacs.md) (Superseded by 0032)
- [0002 — Sunshine duration: tiered data-source policy](./0002-sunshine-duration-tier-policy.md) (Accepted)
- [0003 — E2E visual-regression baselines pinned to the GHA Ubuntu runner](./0003-e2e-baselines-pinned-to-gha.md) (Accepted)
- [0004 — TypeScript: strict for leaf modules, `any` allowed at the HA boundary](./0004-typescript-strict-with-boundary-relaxations.md) (Accepted)
- [0005 — Editor partial reorganisation around user intent](./0005-editor-partial-reorg.md) (Accepted)
- [0006 — Build-time `__CARD_VERSION__` injection via Rollup](./0006-build-time-version-injection.md) (Accepted)
- [0007 — `set hass` decomposed into three phase methods](./0007-set-hass-three-phase.md) (Accepted)
- [0008 — DEFAULTS as the single source of truth (`src/defaults.ts`)](./0008-defaults-single-source-of-truth.md) (Accepted)
- [0009 — Lookup-table pattern for unit conversions](./0009-lookup-table-pattern-for-unit-conversions.md) (Superseded by 0035)
- [0010 — Group-renderer pattern for conditional template blocks](./0010-group-renderer-pattern.md) (Accepted)
- [0011 — Track `package-lock.json` for reproducible builds](./0011-track-package-lock.md) (Accepted)
- [0012 — Chart library: uPlot](./0012-chart-library-uplot.md) (Accepted)
- [0013 — ESM output with content-hashed chunks for lazy editor](./0013-esm-code-split-for-lazy-editor.md) (Accepted)
- [0014 — Cold-mount perf regression gate in CI](./0014-perf-regression-gate.md) (Accepted)
- [0015 — Open-Meteo as a no-station data source](./0015-openmeteo-no-station-data-source.md) (Accepted)
- [0016 — Two-phase forecast render — defer the per-column DOM rows past first paint](./0016-progressive-chart-render.md) (Accepted)
- [0017 — Entity-delta gate in `set hass` + non-reactive `_hass`](./0017-entity-delta-gate-in-set-hass.md) (Accepted)
- [0018 — In-bundle SVG sprite for the per-column forecast rows](./0018-inline-svg-sprite-for-forecast-rows.md) (Accepted)
- [0019 — Virtualized chart canvas with viewport panning and low-DPR supersampling](./0019-virtualized-chart-canvas.md) (Accepted)
- [0020 — Cross-card request dedup and persistent stale-while-revalidate caches](./0020-cross-card-request-dedup-and-persistent-caches.md) (Accepted)
- [0021 — 'today' mode is a day pager over calendar-aligned 3-hour blocks](./0021-today-mode-day-pager.md) (Accepted)
- [0022 — Computed moon line: in-card astronomy instead of the Moon integration](./0022-computed-moon-line.md) (Accepted)
- [0023 — Editor collapses into expansion panels with state summaries](./0023-editor-expansion-panels.md) (Accepted)
- [0024 — Toggle pills replace `ha-form` multi-selects in the editor](./0024-toggle-pills-for-editor-multi-selects.md) (Accepted)
- [0025 — Attribute row layout as a list of columns](./0025-attribute-row-layout.md) (Accepted)
- [0026 — Calendar math and displayed times follow the HA server's time zone](./0026-server-time-zone.md) (Superseded by 0030)
- [0027 — Chance of rain: weather entity first, Open-Meteo as fallback](./0027-precip-probability-entity-first.md) (Accepted)
- [0028 — Sunshine bar: weather entity first, Open-Meteo as fallback](./0028-sunshine-entity-first.md) (Accepted)
- [0029 — Agent guardrails and CI conventions from repo-standard](./0029-repo-standard-agent-guardrails.md) (Accepted)
- [0030 — Per-card calendar replaces the page-wide time zone](./0030-per-card-calendar.md) (Accepted)
- [0031 — Record and show the provenance of live values](./0031-live-value-provenance.md) (Accepted)
- [0032 — Build dist/ only in the release job](./0032-dist-built-in-release-job.md) (Accepted)
- [0033 — Data-source lifecycle as a Lit ReactiveController, pure chart builder](./0033-data-source-reactive-controller.md) (Accepted)
- [0034 — Render path as module functions, precip-rate derivation as a controller](./0034-render-path-modules-and-precip-rate-controller.md) (Accepted)
- [0035 — Canonical units inside, display units at the edge](./0035-canonical-units-inside-display-units-at-the-edge.md) (Accepted)
- [0036 — Sunshine from an illuminance sensor: calibrate the sensor, estimate the beam, cross-check with Open-Meteo](./0036-sunshine-from-illuminance-calibrated-beam.md) (Accepted)
