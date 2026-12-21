# L-370: the local code review's fixes (origin/main..HEAD, before the 0.42.0 push)

The user's standing word is "Yes, build fixes". Scope: `kit/core/prose.js` and `kit/test/prose-render.test.js`; `kit/blocks/composer/` and `kit/test/block-composer.test.js`; `kit/blocks/transcript/` and `kit/test/block-transcript.test.js`.
PROBES (read-only): `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/code-review/` (`probe2.mjs` holds finding 1).

## Findings
1. **`prose.js:441-472`, written by `emit` at 515-523.** An image is drawn as a link whose text is its alt, and a link may hold an image, so an image inside a link becomes an `<a>` inside an `<a>`. `createElement` never splits them. `[![build](https://ci/badge.svg)](https://ci/run)` gives `<a href="https://ci/run"><a href="https://ci/badge.svg">build</a></a>`.
   - Wanted: inside a link, an image is its alt text only, so the outer link stays and no `a` is ever inside an `a`.
   - Assert it in the every-prefix test over the whole corpus.
2. **`composer.js:310` → `#flush()` at 171 → `#submit()` → `input.focus()` at 279.** When `busy` ends, the queued text is sent through the typed-Enter path, which always focuses the text area. A person who queued a message, then moved to another field and is typing there, has focus pulled away when the reply ends.
   - Wanted: a send from the queue moves no focus; a send by Enter or the Send button keeps today's focus.
3. **`transcript.js:115`, with `end()` at 89-105.** The status nodes `end()` mounts are kept in `#stops` and disposed on disconnect, and nothing remounts them. A transcript removed and appended again in a later task loses every "Stopped" and "Failed".
   - Wanted: the statuses survive a disconnect and reconnect, either by keeping them in the turn's DOM as plain nodes or by remounting on connect.
4. **Nit, `prose.js:472`.** After a link is made, `![` openers below it become inactive too; CommonMark deactivates only `[` openers. `![a [b](u)](v)` renders as text plus a link `b`.
   - Wanted: one image-link to `v` with the text `a b`, which, with finding 1's rule, is a link to `v` whose text is "a b".
   - Check that this keeps the linear bound of L-367 (its PATHOLOGICAL tests).

## DONE
Each fix has a test that fails on HEAD's code and passes on yours; show both runs. Keep every existing test green, the L-367 timings especially.

## DO NOT
- Widen: the menu group's `aria-labelledby` and `stack.mjs undo` are recorded, not yours.
- Run `npm ci` or `npm install` in a snapshot copy.
- Commit, or write to git by hand.
- Open, read or grep the dotfiles the settings deny.

The screen is locked, so WebKit is owed. Run `node scripts/stack.mjs test L-370 --only prose-render,block-composer,block-transcript,pages,site` and `--static`. Write `result.md` here.
