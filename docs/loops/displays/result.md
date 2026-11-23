# displays: the lane's result

F6 of `docs/loops/parity/plan.md`: `ui-avatar`, `ui-progress`, `ui-splitter`, all `experimental`, no shadow. `ui-spinner` not built (it waits for the timing answer).

## Built
- **avatar.** `UIElement`, role `img`, kinds `part`. Author parts `image` (an img) and `fallback` (text). `:state(fallback)` while there is no image, it has not loaded, or it failed. md is `--control-height` square, sm is `--nested-height`; rule `needs-name`. Tests: both sizes with an image, no image and a broken one; a src that fails and then loads; an image already loaded before connect; `[hidden]` on the root and on the image; the same at 16px with and without the token files.
- **progress.** Role `progressbar`, kinds `part`, a created `fill`. `value` (text) and `max` (100). aria-valuenow, -min, -max and -valuetext come through internals. With no value it is `:state(indeterminate)`: still dashes, with no animation or transition, and a test asserts both.
- **splitter.** Author parts `start` and `end`, and a created `handle` with role separator and a tab stop. `value` is a change key with reasons `step-key` and `drag`. Props `min`, `max`, `step`, `orientation`. The hit area is `--gutter`, the line `--border`. The APG keys are mirrored in RTL. A drag keeps the grab offset; a cancelled pointer restores the value. Tests: mouse drags in LTR, RTL and vertical; synthetic touch drags and cancels; refused keys and moves; 9 keymap rows; 17 beforechange rows.
- Every assertion group was made red once by a break in the code, in three engines, then restored.

## Picks beyond the plan (not confirmed by the user)
- **Progress track:** `--range-track` (the lg track, fallback `calc(1em / 3)`), `--color-track` and `--color-accent`, with no sizes; corner half the thickness. The dash is `--range-thumb-width`. It is a block that fills its container.
- **Progress value:** `value` is a string, as the slider's is, so "no value" can be told from 0 and a drive can reach indeterminate. `max` 0 or less reads as 100. aria-valuetext is a whole percent ("38%"). Rule `needs-name`.
- **Avatar:** a circle (`--avatar-radius: 50%`). Fallback on `--color-track` in `--color-ink`, a new contrast pair for the colour manifest. Body size at md, label size at sm, set on the fallback part so the box's `em` stays on the root. Sizes are `sm` and `md`, default `md`.
- **Splitter naming:** the root is role `group`, named by aria-label (`needs-name`). The handle takes the root's aria-labelledby, or else the root's id (made if missing), so assistive technology and the agent read the same name. aria-controls points at the start pane, whose id is made if missing.
- **Splitter `orientation`:** horizontal (the default) is panes side by side, so the handle's aria-orientation is vertical. Arrows that do not match the orientation do nothing. Home goes to min, End to max.
- **Splitter `value`:** reflects to its attribute (a Number prop) and reads snapped and clamped. An agent's `setValue`, `increment` and `decrement` use reason `imperative`, a third reason. Kinds `group`, so native controls may sit in a pane (checked with the validator).
- **Splitter panes:** the kit sets no overflow on them, because a scrolling pane is a Tab stop in Firefox and took the reach lines' Tab. They only get `min-width` and `min-height` 0. Enter-to-collapse (optional in APG) is not built. `touch-action` is pan-y, or pan-x when vertical.
- **Splitter drag details:** a press moves nothing. A move follows only the pressed pointer's id. The ring's offset is −2px, inside the handle.

## What core or the gate got wrong, or made hard
- `ensurePart` places a part only at the start or the end. The splitter moves its own created handle to right after `start`.
- The layout follows the value one effect later. Reading the handle's place from layout in the same task as a change (a press or a key during a drag) gave the old place, so the splitter computes the place from the value.
- Firefox can deliver a cached image's `load` before the element connects, or deliver an old src's load after the src has changed. The avatar also awaits `img.decode()` and counts a load only if `naturalWidth > 0`.
- A state's `drive.attrs` can only add attributes, so a Number prop cannot reach "absent". That is why progress `value` is a string.
- `drive` has no touch step, so touch is synthetic everywhere and no real touch ran.
