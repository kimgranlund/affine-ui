# trigger: the lane's result (L0 drive keys, L6 trigger)

## Picks beyond the plan
- `drive`: `{keydown: key}` and `{keyup: key}` take Playwright key names ('Shift', 'Space'). `{release: true}` now also lets up every held key, last first. That is how "every held key let up before each test" is met without editing `harness.js`.
- `place` is the person's place. Its attribute follows it, because the kit's props reflect. While the trigger steps aside, its states name where it shows, and a new `shown` property reads that place. `place` and the store keep the person's choice.
- A script's write to `place` moves the trigger, stores nothing and fires no `placed`. `placed` fires for a person's move and for each step aside and back (source `avoid`).
- Each keyboard move is stored. Escape restores the place the trigger had at the first arrow of that Space hold, and stores it.
- After `focusout`, the trigger looks again one task later, so a Tab from one element to the next does not flicker it home and away. It does not look again on scroll or resize.
- Found by review and fixed: a drag onto the focused element, with focus kept off the handle, left the states and `shown` disagreeing. `changed()` now leaves a person's move to `#move`, and a test covers it.
- The handle has a `held` property and `:state(held)`. While Space is held, any other key makes the press a chord, so the Space release does not click. The handle does not use the shared `press`, which always clicks on Space keyup.
- Added `--block-trigger-handle-focus-offset` (2px), as the button has one.
- The handle's look properties are named `-radius`, `-border-width`, `-border-color`, `-bg`, `-fg` and `-focus-ring`.
- The panel region is hidden with `display: none !important` (inert).
- `popover="manual"` is set unless the author wrote a popover attribute. Open, the trigger is `display: flex`: as an inline box, its line box made it 6px taller than the handle at F = 10.
- During a drag the trigger follows the pointer by an inline `translate`, so no new channel was needed. The handle has `touch-action: none` and `user-select: none`.
- A drag listens on the window, without pointer capture. The click that ends a drag is swallowed by a capture listener, and the flag that does it clears after a task.

## What the plan got wrong
- **The Shift proof.** `{type: 'a'}` reads `a` with Shift held, in all three engines: Playwright's `type` sends text and ignores modifiers. The test uses `{press: 'KeyA'}`, which reads `A`.
- **The sandboxed frame.** A frame with `sandbox="allow-scripts"` has an opaque origin, so a module script would need CORS, which `serve.mjs` does not send. So `kit/test/trigger.html` loads the classic `kit.iife.js` (which already bundles every define file) and reports to its parent by `postMessage`. The test asserts its storage throws a `SecurityError` there, in all three engines.

## Proof
- Command: `node scripts/check.mjs --only drive,block-trigger` exits 0, with 268 pass lines and no FAIL or skip, in Chromium, Firefox and WebKit. The full `npm run check` was not run (the lane's brief), and nobody looked at the trigger on screen.
- WebKit's mouse drags passed, so the locked-screen gap did not bite here.
- Every assertion was broken once, 26 breaks in all, each red in all three engines: geometry, no shadow, centre snap, swallowed click, a move inside the box being a click, skipping the centre, the Space chord, Escape, a stored place winning, the storage try, avoidance, and an empty key storing nothing.
  - Also broken: H height, corner inset, manual popover, default place, tab stop, the drag's translate, each `placed` source, Space tap, Enter, a stored non-place, the return on focus leave, the store kept while avoiding, and the move flag.
  - The empty-key assertion passed while broken at first. It counted keys, and an earlier test had already written the mutant's key. It now compares every entry.
- L0's two new assertions were red first: "unknown step", then "release lets the held Shift up" with the key loop removed.

## Guide sentences
- **`scripts/CLAUDE.md`**, the drive line: "`{keydown|keyup: key}` holds a key until its keyup (`{type}` ignores a held modifier; `{press}` reads it); `{release: true}` also lets up every held key."
- **`kit/blocks/CLAUDE.md`**, Author 7: "A block in the top layer (a popover) is still measured by the headless and reach lines; give its examples `storage-key=""` or the like, so no state stored by a test leaks into a case."
- **`kit/CLAUDE.md`**: "A sandboxed frame cannot load the kit's modules from the test server (no CORS): load `kit/test/kit.iife.js` and report by `postMessage`."
