# L-307 result

Built, in `scripts/check/kit.mjs` only: the gate's throwaway-repo block (its TMPDIR is its own `-bin` folder, so no real copy is in reach) gains four groups, all in the existing "the gate" check line:
1. `snapshot --remove` refuses a plain folder, the repo itself, a worktree of the repo outside the temp folder, one in the temp folder under another name, and a copy of another repo (each by its tree and its folder): exit 1, "not a snapshot copy", folder and record still there; a missing path exits 1.
2. A real copy is removed by its tree and by its folder, folder and record gone.
3. `--sweep` keeps the active layer's copy, removes a done layer's and an unknown id's ("2 copies removed"); `--sweep --all` removes the active one's.
4. `done` leaves no copy of the layer it finished.

Proof: `node scripts/stack.mjs test L-307 --static` green (554 passes). Mutations of `stack.mjs` in a `snapshot L-307` copy, static check each:
- path test loosened (`&& dirname(c.m[1]) === tmp` dropped in `copies()`): red, "snapshot --remove of a worktree of this repo outside the temp folder: exit 0".
- active-layer test dropped in `sweep()`: red, "snapshot --sweep: the active one's copy kept false".
- `done`'s final `sweep()` dropped: red, "done does not sweep the copies of the layer it finished".
- `git worktree remove` dropped from `dropSnapshot`: stays green, since the following `git worktree prune` removes the record once the folder is gone; the remove is redundant, not a hole in the line.
Not run: the full check (browser), a real `batch` sweep (the batch's own sweep has no fixture).
