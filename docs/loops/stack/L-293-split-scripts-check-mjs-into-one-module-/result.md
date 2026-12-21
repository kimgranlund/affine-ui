# L-293 result: scripts/check.mjs split by section

Status: maintained.

## Module map

`scripts/check.mjs` (41 lines) is the entry: the header, the `--only` name check (exit 2), then one `await (await import('./check/<section>.mjs')).default(S)` per section in print order, then the unchanged last statement `await exitDrained(..., endText(...))`. `scripts/check/shared.mjs` holds `fails`, `notRun`, `onlyArg`, `section`, `checkLine`, `check`, `same`, `diff` (moved byte for byte, `export` added) and `checkSources()`.

| Module | Lines | From |
|---|---|---|
| `build.mjs` | 53 | `section('build')` |
| `tokens.mjs` | 1,608 | tokens |
| `kit.mjs` | 416 | kit |
| `packages.mjs` | 714 | packages |
| `examples.mjs` | 276 | examples (with `let exampleJsx`) |
| `layers.mjs` | 130 | layers |
| `schema.mjs` | 1,194 | schema |
| `before-the-script.mjs` | 10 | before the script |
| `conformance.mjs` | 82 | conformance |
| `generated.mjs` | 402 | generated |
| `site.mjs` | 10 | site |
| `prototypes.mjs` | 132 | prototypes |
| `agents.mjs` | 72 | agents |
| `records.mjs` | 188 | records |
| `vocabulary.mjs` | 141 | vocabulary |
| `entry-files.mjs` | 15 | entry files |
| `browser.mjs` | 1,983 | everything from `// ---- browser:` (its helpers, the `--only` partial setup, the browser section) |

A module is `export default async function run(S)`. Its body is the section's text unmoved (not re-indented). Cross-section top-level names (`list`, `groups`, `layerData`, `diskFs`, `esb`, `stripComments`, `FROZEN`, ...) are read from `S` in a destructure at the top and assigned to `S` in one `Object.assign` at the end; each name was found by `tsc --checkJs` ("Cannot find name" per module, 0 left) and checked to be declared in exactly one earlier section. `browser.mjs` hands `partial`, `only`, `onlyFiles` to the entry's last statement. Imports are the original ones, filtered to what each module uses, with `./` made `../`.

Two small departures from "unmoved": `let emptyDir` was assigned by both `tokens` and `kit` (a lazy temp folder, removed at exit by each); `kit.mjs` now declares its own `let emptyDir = null;`, so each section makes and removes its own. The two relative `import('./lib.mjs')` / `import('./validate.mjs')` in examples and schema became `../`.

## Lines that read the check as text

| Where (module) | Before | Now | Red under |
|---|---|---|---|
| `tokens.mjs`, retired-name scan | exempted `path === 'scripts/check.mjs'` | also `path.startsWith('scripts/check/')` | exemption removed: FAIL "tokens: no source under ... names --color-paper ..." naming `scripts/check/tokens.mjs` |
| `prototypes.mjs`, reverse rule | `EXEMPT = ['scripts/check.mjs', 'scripts/lib.mjs']` | adds `'scripts/check/'` (a name ending in `/` is a folder); the line prints it | entry removed: FAIL "nothing in kit, tokens, ... names a file of prototypes/" naming `scripts/check/packages.mjs` and `tokens.mjs` |
| `kit.mjs`, the gate line (OWED mark and flag not held as text) | read `scripts/check.mjs` and `stack.mjs` | reads `checkSources()` (the entry and every module) and `stack.mjs` | `const x = '--webkit-owed';` added to `scripts/check/site.mjs`: FAIL "scripts/check/site.mjs holds ... itself" |
| `kit.mjs`, the end of the check | reads `scripts/check.mjs` | unchanged: the entry still holds the last `await exitDrained(` | `console.log('end');` appended to `check.mjs`: FAIL "scripts/check.mjs: after its last `await exitDrained(`..." |
| `generated.mjs`, no source names `docs/loops/type-roles` | read `scripts/check.mjs` | for that name reads the joined text of `checkSources()` (same file count and text) | the literal added to `scripts/check/records.mjs`: FAIL "kit/catalog.json reads: no generator or check names ..." |

Every mutation was made in a `stack.mjs snapshot L-293` copy with the static check and restored. Failure-detail sentences that named `scripts/check.mjs` for `ROLE_KINDS`, `KIND_ROLES`, `UNNAMED_CHOICES`, `SURFACES`, the colour lists, `jigColours`, `screenLocked`, `exposeDrive`, `pointerNote` and the suite split now name the module that holds them (they print only on a FAIL).

## Proof

- Static, before (HEAD in a snapshot) and after (a second snapshot), times masked: the same 581 lines and `all checks passed`, exit 0, with one line different: the prototypes line, "(650 files; ... scripts/check.mjs and scripts/lib.mjs aside)" now "(668 files; ... scripts/check.mjs and scripts/check/ and scripts/lib.mjs aside)", the count being the 18 new files and the wording the exemption. No other count moved (the retired-name scan skips `scripts/check/`).
- Full check in the second snapshot (WebKit ran, not owed): exit 0, 9,381 passes, Chromium 2,945, Firefox 2,944, WebKit 2,942, equal to green-124's. Its output against `.green/green-124/check.log` with times masked: no difference but the one line above and the `npm` header (run as `node scripts/check.mjs`). `node scripts/stack.mjs test L-293`: green, 9,381 passes, 356 s.

## Left, not done

- `browser.mjs` is one 1,983-line module (the browser part is one section); a later layer can split it by part (kit suite, reach, conformance, site) if two layers collide there.
- `scripts/CLAUDE.md`: the `check.mjs` line now says where a new check line goes; "(none since L-009)" after `rename-counts.mjs` was dropped to stay under 70 words. The "What `check` covers" list is by section and still true.
- Picks, not confirmed: the module names, `S` as the carrier, `checkSources()` in `shared.mjs`.

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-293 (2026-12-10, at 8cd4fcb9)** passed it: the move is byte for byte but for 33 read lines (the `S` hand-offs, two relative imports, module names in FAIL details, two exemptions, two `checkSources()` reads); no binding lost; every `S` name set earlier, from one declaration; ten early-exit flag paths and `--static --only` print the same; six planted offences give the same six FAIL lines before and after; a planted FAIL still lets later sections run; a throw stops the run in both; temp folders clean; a full check 9,381 passes, equal to green-124 line for line (a first run under load 45 had one Firefox `block-index` hover line red, not reproduced in five runs). Notes: twelve helpers only other sections use still live in `scripts/check/tokens.mjs` (`layerLines`, `budgetLines`, `entryFiles`, `linkPages`, `linkProblems` and seven more), so a layer changing a layers, entry-files, records or packages rule still edits it; the type-roles FAIL names the entry whatever module offends; the two exemptions cover the whole folder; no line ties the entry to the folder (a dropped `await import` drops a section, seen only by `batch`'s fewer-passes refusal); an unknown argument is ignored (old); sentences in `scripts/CLAUDE.md` (item 6), `kit/CLAUDE.md` (68), `kit/patterns/CLAUDE.md` (37) and `kit/manifest.ts` (19) still name `scripts/check.mjs`; the queue's commit id (760bd785; 8cd4fcb9, corrected). Its learning, for the briefs: tell check runs apart by working directory, not `pgrep -f scripts/check.mjs`, since another project on this machine runs a script of that name. The sentences go into L-308.
