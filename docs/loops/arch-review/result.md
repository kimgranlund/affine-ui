# The architecture review of 2026-12-12

Five read-only passes, at the user's request ("a code-review that analyzes repo for abstractions, asymmetry, consistency, patterns, composability, pure functions"); the user chose rubric documents with rules only where a finding backs them, and the whole repo in one pass. Each pass's findings, as returned, compressed to one line each; the rubrics are `docs/code-rubric.md` and `docs/language-rubric.md`.

## core

CORE review: 1 high "drawn" 8 ways; listbox.js:79 tabs.js:99 tree.js:107 hidden attr only vs kit/CLAUDE.md -> refactor M core drawn(); check no local #drawn.
2 high reveal x6 (tabs.js:72 tree.js:69 grid.js:63 listbox.js:219 combobox.js:257 select.js:315), all mix rect with client* vs fit.js header -> refactor M core reveal(); rule.
3 high top modal 3 ways; live.js:34 toast.js:63 identical; tooltip.js:193 hover-card.js:176 trigger.js:216,230,274 querySelector('dialog:modal') = first not top -> refactor S topModal; check line.
4 high select places popup with shared.js place/anchored (scroll w/o rAF, layout thrash shared.js:66-69) vs 9 anchorPopup users -> QUESTION move select to anchorPopup.
5 med tooltip/hover-card twins inZone x2 -> refactor M hoverIntent.
6 med 27 hand MutationObservers, 3 teardown shapes -> refactor S this.observe; rule.
7 med pointer modality 4 ways (dialog.js:38 global, change.js:92, tooltip/hover-card #pressed, listbox.js:263) -> refactor S.
8 med CustomEvent raw x6 (composer.js:339-352, transcript.js:104, command.js:216) vs this.emit x3 -> check line.
9 med headers misstate imports (popup.js "imports nothing" vs :84; toast.js:40; agent.js:92) -> check line.
10 low page starters' shapes differ (lens.js:243, loader.js:22, specimens.js:68, live.js:57); specimens.js measures own boxes vs measured-states rule -> QUESTION.
Criteria passing today: this.state() only (101); proposeChange only (40). listen vs raw addEventListener 200/26 (date-picker.js:680).

## layers

LAYERS+TOKENS review (2026-12-12), 10 findings:
1 high composability: upper-layer CSS sets component parts' box props (34 `ui-* > [data-part]` selectors; trace.css:28 vs --disclosure-summary-padding-inline; command.css:88-89 display:none on element parts; composer.css:47) -> check line; breaks kit/CLAUDE.md:56.
2 high tokens share --<component id>- prefix (small.css:17-22 --switch-width-md; levels.css:13 --field-gap; shell.css --shell-sidebar-width) -> QUESTION rename/prefix, then check.
3 med-high block scripts wired 3 ways: disconnected() in dialog.js:148, command.js:389, block-index.js:278, trigger.js:294 vs kit/CLAUDE.md:57; raw addEventListener trigger.js:135-149; bare setTimeout block-index.js:237,286 trigger.js:145,166,242 transcript.js:67 -> rule (kit/blocks/**, kit/shells/**): use this.listen/this.effect and hold().
4 med block-index draws with createElement (block-index.js:324,331,350) vs kit/blocks/CLAUDE.md:33 -> check.
5 med five pattern scripts in kit/core (dialog, toast, copy, prose, specimens); a2ui.js:135 names block-dialog -> refactor M or check components import none of them.
6 med PatternManifest has no uses (kit/manifest.ts:183-220) while 6 patterns style components -> manifest field + check.
7 med no rule loads for kit/patterns/** kit/shells/** -> widen measured-states.md paths.
8 med-low token groups two naming styles; popup tokens in shell group; elevation has 0 derived -> QUESTION + check.
9 low color.manifest.ts:209-220 fields not in TokenGroup -> check.
10 low vocabulary.json:597 evidence line stale -> tighten vocabulary check.
Criteria: parts through public properties; one owner per prefix; one wiring style in blocks; declared dependencies; script in own layer; rules reach layers they mention.

## scripts

SCRIPTS review: 1 high eff: ~11 catalog() + >=6 siteAssets esbuild per full check (check/build.mjs:17-20 build twice; lib.mjs:822,994; schema.mjs:256; site-check.mjs:615,995,1012) -> refactor M one cached snapshot via S.
2 high eff: npm pack+install x3 (packages.mjs:615,649; examples.mjs:230), browser launched twice per engine (examples.mjs:551; browser.mjs:378,413,2056) -> refactor M.
3 high unfalsifiable: vocabulary.mjs:30 check(true,...); records.mjs:89-90 only bites on branch main, batch runs detached -> check line no check(true; QUESTION branch source.
4 high dup: comment strip regex x18, preupgrade-check.mjs:14 replaces with space; 3 // patterns (lib.mjs:2060, conformance.mjs:38, prototypes.mjs:17); squash x3 -> refactor S + rule scripts/**.
5 med cohesion: lib.mjs 188 exports ~13 concerns; 26 *Problems used only by checks vs scripts/CLAUDE.md (helpers.mjs) -> refactor L.
6 med purity: import-time work lib.mjs:141,1011; schema.mjs:256; tokens.mjs:21; helpers.mjs:37; xFrom/x split exists (lib.mjs:255/268,509/583) but siteHtml:958, groupCss:30, buildPackages:1865 mix -> rule.
7 med-high fixtures 4 ways; packages.mjs:33-39 plants symlinks in dist/packages; read() 45x in site-check, readFile 33 packages -> rule: memoryFs or mkdtemp, never at().
8 med 4 printers; 16 direct console.log stale/note/time -> check line.
9 med negative control combined with rule on one line (tokens.mjs:72, build.mjs:51, >=11) -> rule.
10 low locked-screen detection x2; kit/test list x3; package.json read 12x -> refactor S.

## lang

LANGUAGE review: 1 bare "layer" = popup stack meaning (dismiss.js 33, manifests 63 in 23 files, pkg READMEs 3) missing from vocabulary; bareLayerProblems reads only entry files + stack.mjs -> QUESTION label, vocab concept, widen check texts.
2 "rule level" breaks D80 (site/CLAUDE.md:55, sheet.manifest.ts:32, index.manifest.ts:24,25, index.css:92, site/pages.mjs:268,270 parser) -> QUESTION word, WORD_RULES entry.
3 "text role" no vocab entry (color.manifest.ts:197,419; calendar.manifest.ts:73-75,125) -> vocab concept narrower than colour-role.
4 decisions.md: 38/172 rows break 4-cell header (19 short rows D107-110,D139-146 3 cells,D131-137 2 cells; D28,D152 unescaped pipes; 17 rows status in Cost); D170 Cost "queued" but built L-368 -> fix D170 now; check 4 cells.
5 rules: 5 of 17 lines lack "When..., because" (own-writes.md:12, typed-text-readers.md:13, measured-states.md:12,14, editable-parts.md:14) -> check in ruleProblems; reasons from review records.
6 choices.ts:19-22,70-71 vague boundaries "A few"/"Many" -> QUESTION number.
7 "should" x15: README.md:80,116,146,189,228 "You should see"; pkg READMEs; tokens/CLAUDE.md:75; listbox.manifest.ts:30; index.manifest.ts:9; choices.ts:21+select.manifest.ts:22 -> rewrite.
Rubric table: rule When/do/because; instruction imperative/present, no should, no doer-less duty; manifest use/avoid noun phrase, number not "a few"; note "The <thing>: <fact>"; decision 4 cells; core header "<file>.js: <what>. It imports ..."; README second person present "You see".
Probes: scratchpad/arch/lang.mjs, layer.mjs.

