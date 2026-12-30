# Code rubric

Status: maintained.

What a change to Affine UI's code is held to, beyond what `npm run check` already holds. Each criterion names its probe and a case that must fail; "held by" says where it is enforced today: a check line, a review, or a queued stack layer that will make it a check line. A criterion held by review only is one a reviewer reads by hand until its check lands.

The criteria come from the architecture review of 2026-12-12 (five read-only passes: kit/core, components, the layers above with the tokens, scripts and checks, and language; the findings with their file:line evidence are in `docs/loops/arch-review/result.md`). A criterion is added only from a finding, as a rule is (root `CLAUDE.md`, Learning).

## How a review runs

Compare siblings, never one file alone: asymmetry is a difference between like things. Six angles, one pass each, per area (`kit/core`, `kit/components`, `kit/patterns` with `kit/blocks` and `kit/shells`, `tokens`, `scripts`):

1. **Abstractions**: a helper core has or should have, written again by hand.
2. **Asymmetry**: like items (manifests, APIs, stylesheets) that differ in shape for no stated reason.
3. **Consistency**: one job done two or more ways; count each way with a grep.
4. **Composability**: a layer that reaches into another's internals, or a dependency pointing down the wrong way.
5. **Purity**: logic that could be a pure function, mixed with files, the DOM or printing.
6. **Efficiency**: work repeated per instance, per frame or per check run that could be done once.

A finding is a claim with file:line for both sides, a severity, and one home, in this order: a check line, a `.claude/rules/` line, a queued refactor stack layer, a question in the register. A review changes no code.

Score each criterion 0 (breached), 1 (breached with a recorded reason) or 2 (holds). A change may not lower a score.

## Kit: core and components

| Id | Criterion | Probe | Must fail | Held by |
|---|---|---|---|---|
| K1 | A custom state is written only through `this.state()` | `grep -rnE "states\.(add\|delete)" kit/components kit/blocks` gives 0 | any hit | review (holds today: 101 calls) |
| K2 | A value changes only through `proposeChange`; no component dispatches its own `input` or `change` | `grep -rnE "dispatchEvent\(new (Input)?Event\('(input\|change)'" kit/components kit/blocks` gives 0 | any hit | review (holds today: 40 calls) |
| K3 | A custom event goes through `this.emit` | `grep -rn "dispatchEvent(new CustomEvent" kit/components kit/blocks` gives 0 | `command.js:216` | queued check |
| K4 | A listener goes through `this.listen`, or carries an abort signal the element owns | raw `addEventListener` in `kit/components`, `kit/blocks`, read each | `date-picker.js:680` (removed by a timer) | review |
| K5 | No local copy of a core primitive: whether an item is drawn, revealing an item, the top modal, a children observer | no `#drawn`, `#reveal`, `inZone`, `querySelector('dialog:modal')` outside `kit/core` | `select.js:315`, `trigger.js:216` | refactor L-372; check queued (L-373) |
| K6 | A container's items are the ones it owns and that are drawn (a style, a class or `visibility`, not only `hidden`) | each container's item list through one core helper | `radio-group.js:80` | refactor L-372 |
| K7 | Every popup positions through `kit/core/popup.js` and closes through `dismissable`; the exception is the list of a select, a combobox and `block-composer` (D257), placed by `kit/components/select/side.js` (D194) and closed through `dismissable` too | no import of `place` or `anchored`; `side.js` imported by those three only (`select.js`, `combobox.js`, `matches.js`) | `select.js:451` | refactor L-383 (select); D174 |
| K8 | Components on one base declare the same inherited contract in their manifests | per base chain, events and states a superset of the base's, a conditional state read from the class (affix states with `static ends`, `invalid` unless `problem()` is null) | `combobox.manifest.ts` without `beforeinput` | check, L-371, L-404 |
| K9 | A stylesheet that paints a part with a gradient, mask or image has a `forced-colors` block | per stylesheet | `slider.css:36`, `progress.css:20` | check, L-371 |
| K10 | No per-instance work that can be shared: an observer, an `Intl` formatter | no `new MutationObserver` or `new Intl.` in a class body outside core helpers or a module cache | `calendar.js:177` | refactor L-382 |
| K11 | A core module's header names exactly what it imports | its "It imports" sentence against its `import` lines | `popup.js` | check, L-371 |
| K12 | A component on the exemption list of the keymap gate has no keymap | `test/cases.js` exemptions against manifests | select, radio-group | check, L-371 |

## Kit: patterns, blocks, shells

| Id | Criterion | Probe | Must fail | Held by |
|---|---|---|---|---|
| L1 | A layer above components sets a component part's box only through the component's public custom properties | no box property under `ui-<x> > [data-part]` in a pattern, block or shell stylesheet | `trace.css:28` | queued check |
| L2 | A block or shell wires listeners, timers and frames through `this.listen`, `this.effect` and `hold()`, with no hand-written `disconnected()` | count per block class | `trigger.js:135`, `block-index.js:237` | rule `blocks-wiring.md`, queued check |
| L3 | A block draws its markup through a view, not `createElement` in its class | per block class | `block-index.js:324` | queued check |
| L4 | A pattern declares the components its stylesheet styles | manifest `uses.components` against the `ui-` tags in its CSS | trace | check line (`patternUsesProblems`, L-402) |
| L5 | A script lives in its own layer's folder; a component imports no pattern's script | manifest `script:` path, component imports | `toast.manifest.ts:15` | queued refactor |

## Tokens

| Id | Criterion | Probe | Must fail | Held by |
|---|---|---|---|---|
| T1 | A token name never starts with a component's or a shell's public prefix | token names against `--<component id>-`, `--shell-` | `small.css:17` (`--small-switch-width-md`) | register question, then check |
| T2 | A token group's manifest holds only `TokenGroup`'s fields | per manifest | `color.manifest.ts:209` | check, L-371 |

## Scripts and checks

| Id | Criterion | Probe | Must fail | Held by |
|---|---|---|---|---|
| S1 | No check line can pass by construction or only on one branch | no `check(true`; no condition on the branch or platform | `check/vocabulary.mjs:30`, `check/records.mjs:90` | check, L-375 |
| S2 | A rule's negative control prints as its own line ending "on fixtures" | no `!real… && !missed…` in one line | `check/tokens.mjs:72` | rule `checks.md` |
| S3 | A fixture is built in `memoryFs` or `mkdtemp`, never in the tree | no write or link under `at(` or `PACKAGES_DIR` in `scripts/check` | `check/packages.mjs:35` | rule `checks.md` |
| S4 | A function that computes from files is a pure `xFrom(data)` and a thin loader `x()` | read each export that reads a file | `siteHtml`, `groupCss`, `buildPackages` | rule `scripts.md` |
| S5 | Comments are stripped by one shared helper | the comment pattern outside it gives 0 | 18 copies; `preupgrade-check.mjs:14` differs | refactor L-375 (`scripts/strip.mjs`) |
| S6 | Each expensive derivation runs once per check run | a counter on `catalog()`, `siteAssets()`, `npm pack` | about 11 catalogs, 3 packs | refactor L-375 |
| S7 | One printer per line kind | no direct `console.log` of `stale`, `note` or `time` in a section | `check/vocabulary.mjs:29` | check, L-375 |
| S8 | A module has one concern | exports clustered by concern | `scripts/lib.mjs`: 188 exports, about 13 concerns | refactor L-376 (lib.mjs into `scripts/fs.mjs` and `scripts/build/`); its layering by check, one concern at review |
