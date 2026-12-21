# L-362: block-transcript (the chat plan's step 13)

Built, not committed. `node scripts/stack.mjs test L-362 --only block-transcript,site,pages` and `--static`: the only red line in both is `.claude/skills/build-loop/briefs.md: 60 of 60 lines, 1 line over 70 words` (outside this scope, in HEAD). Every block-transcript line passes: 9 per engine (7 tests, props and phrases, headless), Chromium, Firefox and WebKit; no `skip`.

## What it is
- `block-transcript`, `experimental`, level region. The page writes `data-part="feed"` (a `ui-list follow` of `article.turn`) and `data-part="jump"` (a hidden `ui-button`, outside the feed). The block writes no region but the status (an `h()` view, `transcript.view.js`).
- Feed: the block gives it `role="log"`, `aria-live="polite"`, `aria-relevant="additions text"` and `follow`, each only where the page wrote none. The name is the page's `aria-label` on the feed (the log is the feed). Text written into a turn is read by `aria-relevant="additions text"`, proven as the attribute only.
- `busy`: `aria-busy` on the feed's last direct child only (never the log, a busy log is not read), moved to a turn added meanwhile; only the block's own write is taken back (a trace step's own `aria-busy` stays).
- `end(outcome)`: "done", "stopped", "failed" (else TypeError). Clears busy, writes one visually hidden status ("Stopped"/"Failed", a phrase) at the end of the busy turn's body, replacing an earlier one, fires `end` (bubbles, `{ outcome }`) once per call.
- Jump: shown only while the feed's `:state(following)` is false and the box the feed follows has scroll room after the view; out of flow (one grid cell with the feed), sticky at the bottom, `--block-transcript-jump-offset` above it (default M; a page with a dock sets it). Press: scrolls that box to its end (instant); the list then follows again.

## Picks for the user
1. Focus after the jump: a press by pointer moves none. A press by key (a click with detail 0) hides the button that holds focus, so focus moves to the first control after the block a Tab reaches (the page's composer), never into the feed (focus there stops following). The first try, leaving it to the browser, put WebKit's focus on the body, so Tab did not go on.
2. The jump's offset is a listed property the page sets (the block cannot know the dock); its default is one margin.
3. The block reads the followed box by the list's own rule (duplicated, since the list exposes none): `ui-list` could expose its box and the verdict; not changed (out of scope).
4. The jump is read in the frame after a scroll or focus move, and `settled` waits for it. Counted from mount, its `hidden` attribute is never written in the first test, in all three engines (no flash).

## Tension to decide (D158 against the contract's aria-busy)
The brief wants `aria-busy` on the streaming turn. A screen reader that honours `aria-busy` on a descendant of a live region holds back that turn's changes until it clears, so the streamed words D158 wants read as written may be read once, at the end. Built as the contract says; no screen reader was run. Dropping `aria-busy` (or putting it on nothing) would read the words as they come.

## Measurements
Geometry at 10, 14 and 22px, three engines: the button's bottom edge is M above the bottom of the view (within 0.02px), its centre is the block's centre, showing it changes `scrollHeight` by none, and a page's own offset (5F) lifts it by 5F. Screenshots (`shots/`, 390 and 900 wide, three engines, at the end and scrolled up) show the button 5em above a fixed dock, centred, over the feed's end; read in WebKit at 390 and Firefox at 900.

## Mutations (each in a `snapshot` copy; red tests, per engine C/F/W failing lines)
| Mutation | C/F/W | Red test |
|---|---|---|
| no role default | 1/1/1 | live region (log) |
| no aria-live default | 1/1/1 | same |
| no aria-relevant default | 1/1/1 | same |
| no follow default | 1/1/1 | page's attributes kept |
| author's aria-live overwritten | 1/1/1 | page's attributes kept |
| busy on the log | 1/1/1 | live region |
| busy not moved to an added turn | 1/1/1 | live region |
| busy left on the earlier turn | 1/1/1 | live region |
| end does not clear busy | 2/2/2 | live region, hidden (headless end) |
| status on done too | 1/1/1 | live region |
| no status on stopped or failed | 1/1/1 | live region |
| status not replaced | 1/1/1 | live region |
| end fires twice | 1/1/1 | live region |
| outcome unchecked | 1/1/1 | live region |
| jump press does not scroll | 2/2/2 | jump, focus |
| key press leaves focus | 1/1/1 | jump |
| read at once, not in the next frame | 2/3/2 | jump, geometry (Firefox also hidden) |
| jump shown with no room after the view | 1/1/1 | focus (focus inside at the end) |
| css: hidden root not hidden | 1/1/1 | hidden |
| css: jump in the flow | 1/2/1 | geometry (Firefox also focus) |
| css: not sticky | 3/3/3 | jump, focus, geometry |
| css: offset ignored | 2/1/2 | geometry (and a first-run test later reworked) |
| css: status not clipped | 2/1/2 | live region |

Not red, three rows, green in all three engines against the final test file: **jump shown while following** (the `!following` clause), **neutral not waiting for the feed to be defined**, **neutral not waiting for the feed to settle**, and both the clause and the wait removed together. The block reads in the frame after a scroll or a focus move (`#later`), by when the list has settled and scrolled, so in every state I could reach (a page grown below the feed, then a one-pixel nudge; a turn added; mount) the list had already left no room while following, and neither guard ever decides. The test asserts the observable: the button's `hidden` attribute is never written from mount on while turns are added or the page below grows (`f.flips` is empty). The two guards stay because the contract says "only while not following" and because a read at once (a child mutation) would otherwise depend on the order of two observers; no test can show them. The earlier first runs of these rows (green with the first test file, and red with an assertion that was wrong for the correct code too) are not evidence either way.

"Jump shown with nothing after the view" (no room clause) is red against the final file in all three engines: the focus test (focus inside, back at the end by hand) and the following test.

The table's other rows ran against the first and second test files; the later edits only added assertions (the mount flips, the focus-inside-at-the-end line, the pointer-press and `#next` filter lines) and changed the fixture to wait for nothing at mount. Rows were not rerun against the final file.

## Found, outside this layer
- `ui-list`'s `:state(following)` is not refreshed on `focusin` (it listens to `focusout` only): with focus moved into a child at the end, Chromium keeps `following` true until the next trigger. The jump reads that state, so a key press into a control inside the feed shows the button only after the next scroll or turn. Left as is; a `ui-list` change.
- The first read at mount (before the list scrolls to the end) is not a flash: the fixture does not wait and `flips` is empty from mount in all three engines.
- Space on the jump button was not driven (Enter was); no keymap row, the button being hidden at rest.
