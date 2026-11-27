# L-066: Version 0.34.0 (D71); paper and bench retired for their rungs (D80)

Status: record.

Built by a builder in the main checkout, uncommitted.

## What changed

- **The version.** `package.json` and `package-lock.json` (both lines) read 0.34.0. The site's bar and `kit/catalog.*` take it from the build. The demo's cards keep their own dates and versions, as the brief says.
- **The aliases are retired.** `--color-paper` and `--color-bench` are gone from `tokens/color/color.css` and from the colour manifest's constants and guidance. The manifest now says paper and bench were the old names of mid and over-1. The role count in the semantic layer's `what` is twenty-three, down from twenty-five.
  - The readers that remained now read the rungs: `tokens/reset.css` (the root's and the body's ground: `var(--color-mid, whitesmoke)`, with the same fallback), `kit/test/tokens.test.js` (built its names at run time: `paper` and `bench` are dropped from the role list, and the sRGB test reads `mid`), the browser probes in `scripts/check.mjs` (the demo's page base, the jig's ground) and `scripts/site-check.mjs` (the window around a narrowed page). Comments and messages in `site/pages.mjs`, `scripts/site-check.mjs` and `scripts/check.mjs` are updated to match.
  - The look does not change. The screenshots before and after (Chromium, light and dark, the demo and Home, at 1280 and 380px; eight pairs, taken before the version bump) are byte-identical, checked with `cmp`. The before set was taken twice and was byte-identical to itself. The files are in `shots/`, with the script `shots.mjs`.
- **The check line.** `scripts/check.mjs` (tokens section) adds "no source under tokens, kit, site, demo, jig or scripts names --color-paper (now --color-mid) or --color-bench (now --color-over-1), retired at the 0.34.0 bump (D80)".
  - It reads every `.css`, `.js`, `.mjs`, `.ts`, `.html`, `.json` and `.md` file under those six folders. It skips `dist/`, the generated files (`GENERATED`), `tokens/color/source/` and `check.mjs` itself, which holds the list.
  - It decodes CSS escapes and ignores case. It counts a name in a comment as well as in code. It does not see a name built at run time.
  - Red first: on the tree before the edits it failed on `tokens/reset.css`, `tokens/color/color.css`, `tokens/color/color.manifest.ts` and `scripts/site-check.mjs` (494 files read).
  - It has 6 fixtures: a stylesheet read, a read through a CSS escape, a token-file declaration, an upper-case string in a test, a name in an HTML comment, and a quiet one for longer names (`--color-paperish`, `--color-bench-x`).
- **What replaced L-065's line.** L-065's "kit stylesheets: none reads paper or bench" line asserted that at least one alias existed. It now passes with none, and its two fixtures, and the four `aliasOf` fixtures, run on an alias each fixture adds (`--color-old`). The `aliasOf` rules in `token-schema.mjs` and the field in `tokens/manifest.ts` stay for a later rename. The fixtures that used paper as an ordinary colour token (question, decision, kind, contrast fg, on) now use `--color-mid`. The token-block fixture's `--color-bench` is now `--color-over-1`.
- **The vocabulary** (`docs/vocabulary.json`): `surface-rung` has the hidden labels "paper" and "bench". Its scope note says which rung each named and which token replaced it. `colour-role`'s definition no longer lists the two.
- **`docs/model.md`**: the ladder table reads "paper until 0.34.0" and "bench until 0.34.0".
- **The news** (`site/news.mjs`): a 0.34.0 entry, and a header line that holds it to D71, D73, D78 to D80 and the layers' records.

## The news line (0.34.0)

> Breaking, the one bump for the changes since 0.33.0 (D71): the red role --color-bad is --color-critical (L-038); a check box, radio, switch, slider and spinner with no size is md, and their --<id>-md-* properties are --<id>-lg-* (L-039, L-041, D73); the title and sentence of a card, dialog, drawer and empty sit in a head part, --pattern-empty-heading-gap is gone and the validator refuses the old markup (head-holds-title; L-035, L-046); an index row's link is its first cell and --block-index-stage-width is gone (L-036, L-037); the start and end sides of the popover, tooltip and hover card are logical, and submenus follow right to left (L-044); generated files are not in git and are built at install (L-055); the colours are the user's HCT boards, Display P3 by default with an sRGB companion, the accent Blue in both schemes (L-059, D78, D79), with new headless fallbacks (L-060) and four new roles for hover and press (L-058); surfaces take relief properties (L-062); every colour role names a family, the grounds are a ladder of five rungs with dialogs and popups on over-2, and the old ground names paper and bench are gone for the rungs --color-mid and --color-over-1 (L-065, L-066, D80); and ui-upload is new (L-050).

## Picks, not confirmed

- **Layers before L-038.** The line includes L-035 (the head part, and `--pattern-empty-heading-gap` gone) and L-036 and L-037 (`--block-index-stage-width` gone, and the link required in the first cell). The brief's list started at L-038, but `docs/STATE.md` marks these breaking too, and they come after 0.33.0 (L-009).
- **No version number on a sheet.** The manifest's prose says paper and bench were "retired (D80)". It does not say "at 0.34.0", because a site line refuses the version printed outside the bar: the first static run failed on `/tokens/color` for that reason. For the same reason the news line names the two by word rather than by token, since the retired-name line reads `site/news.mjs`.
- **One sentence.** The news line is long (about 1,150 characters) because the brief asked for every item.
- **The check names, not only reads.** A retired name is refused in any source text, comments included. Prose words like "the bench ground" in kit comments and manifests are left alone: they are words, not token names. The vocabulary now marks "paper" and "bench" as hidden labels, which new text should avoid.
- **The ladder's fallback.** The rungs keep the fallbacks the aliases had (`whitesmoke` for mid in `reset.css`).

## Now false in `docs/STATE.md` (the orchestrator's)

- "**Version 0.33.0** (`package.json`), since L-009": now 0.34.0, since L-066.
- Every sentence that says paper and bench are kept as aliases until the bump (the L-065 entry and the taxonomy lines). They are gone, and a check line refuses them.
- "the bump to 0.34.0 comes once, with the others (D71)" under "The title and its sentence": it has come.
- Lines that name `--color-paper` or "paper" as a role (Role pairing, the status roles "on paper or bench", the colour table's "paper neutral-2 and bench neutral-1"): they now read mid and over-1.
- The `check:static` pass count (see CHECK below).

## Found

- L-065's line "kit stylesheets: none reads …" now passes with nothing to read, because no alias is kept. Its fixtures run through `run()`, which the schema fixtures line holds, not through that line.
- `scripts/check.mjs` is exempt from its own retired-name line, because it holds the list and the fixtures.
- The edit to `site/pages.mjs` is a comment only, in a file that held no reader.
- `scripts/CLAUDE.md` still says the taxonomy check finds that "none reads paper or bench". That is still true, though the line that holds it is now the retired-name line. `scripts/token-schema.mjs`'s messages say "kept until the bump" for an alias in general.
- A site line refuses the package version printed anywhere outside the bar, including in a manifest's prose on a token sheet. `site/CLAUDE.md` does not say so.

## Not done

- No full `npm run check` (the brief's "How to finish").

## Check

- `npm run build`: every file built.
- `npm run check:static`: exit 0, 423 passes, 0 FAIL, 0 skip. Four `stale` lines: the site, the demo and the jig are behind what was published, and the Runs board is 2 rows behind.
- `node scripts/check.mjs --only tokens,site,pages`: exit 1, because WebKit was not run. The one FAIL is "webkit: the screen is unlocked, so its test mouse lands where it is sent", with the message "the macOS session is locked (CGSSessionScreenIsLocked): WebKit was not run". Chromium had 99 passes and 0 FAIL, Firefox 99 and 0. These include `kit/test/tokens.test.js`, the demo's page base, the jig's ground, and the site's walks and window ground.
- After the news line was folded into one sentence, the tree was rebuilt and checked again. `npm run check:static`: exit 0, 423 passes, 0 FAIL, 0 skip; the same four `stale` lines, now with the site's hash 316f171df9063e69, the demo's b5d8bdb0ec1e23a8 and the jig's ecadcf89477580fa. `node scripts/check.mjs --only site`: exit 1, the same WebKit FAIL (the screen was locked), Chromium 36 passes and Firefox 36, with 0 FAIL in each.
- Chromium equals Firefox in both `--only` runs because `--only` skips the GC line. WebKit did not run at all.
- Seen by name in both engines: the demo's page base, the jig's ground ("the kit's mid rung and ink"), and the site's Settings' Width window lines.
- Screenshots after the version bump: the demo is byte-identical to before. Home differs, by the version in the bar and the news row, as expected. At 380px the news table's What column is cut at the part's edge. The same crop from before the bump (`home-380-news-crop-before.png`) shows the 0.33.0 row and the index rows cut the same way. The page does not scroll sideways (the site's 380px line passes).
- `tokens/manifest.ts` still describes `aliasOf` as "until the 0.34.0 bump (D71)". It is outside the scope, and its words are now history: the field is kept for a later rename.
- Prose that uses "paper" or "bench" as words for the grounds (kit stylesheet comments, a dozen manifests' sentences, test names, `site/site.css` comments, `tokens/levels/levels.manifest.ts`' "today's bench") is not reworded. That would widen the layer.
- The published pages are not republished: that waits for a green batch.
