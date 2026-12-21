# L-391: the transcript names prose for its CSS alone (D188); the model button drops to its caret when its label does not fit (D189)

Built in the worktree `.claude/worktrees/stack-L-391`; `--only block-composer,block-transcript` 883 passes and `--static` 654 passes, three engines.

- D188: `scripts/check/helpers.mjs` asks for a named pattern's script only where the block's class or view calls one of its exports (`callsOf`); a pattern whose script is bundled must still be named. Fixtures in `scripts/check/layers.mjs`: names it and calls it unbundled (red, the old fixture), names it for CSS only and names none (green). `block-transcript` names `prose`; the catalog is generated from it.
- D189: the composer's fit drops the label whenever `scrollWidth > clientWidth + 0.5` (`#read`); no one-H test. Manifest and the class header say so.
- New test (red first in Chromium, Firefox, WebKit: clipped at 31.5em at 10px): never clipped from 40 to 12em at 10, 14, 22px; 390 wide the caret alone, named by the model; 1280 wide the label shows.
- Older D124 tests moved to the new rule: widths 30 to 40em (50 with a leading icon), a short label written or picked while dropped is shown at once, the drop-point bisection is to two pixels (scrollWidth is whole pixels), the zoom bound 0.4 to 1.5 em (WebKit zoom .75 drops 1.1em later).
