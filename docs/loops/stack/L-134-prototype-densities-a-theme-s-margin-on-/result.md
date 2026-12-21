# L-134 result

Status: record.


## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **Theme inputs for a button's ends and label (L-134, L-135, L-137, D94, 2026-12-02).** The prototype `prototypes/densities/` (a trial) showed the user's picture drawn by a theme's margin alone (`--mg`, `--margin-offset`): the height and both ends move together, whole at 10, 14 and 22px; at 10px the margin is already at its floor, so a theme can make small controls roomier, never tighter. Built from it: `--end-cell-share` and `--end-empty-share` (control group, shares of H, steps of 0.5, held by the theme wholeness line with a 0.25 fixture) and `--label-case`, `--label-tracking` (type group), read by `ui-button` at md and sm under its own properties; the jig dials the shares. Defaults change no box. The button alone reads them, and Editorial uses them since L-138 (capitals tracked 0.12em, an empty end a whole H), both confirmed by the user (D95); the names are picks, in L-135's `result.md`. The prototype is promoted (L-139). Not looked at in Firefox or WebKit on screen.
