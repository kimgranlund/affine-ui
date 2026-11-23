# site-fix-2: result

Zoom was REMOVED from the panel (control, storage key `zoom`, the `.specimens` rule, check clauses, sentences). Why: CSS `zoom` on a scope makes Firefox substitute the kit's registered `--F: 1em` already zoomed into the token formulas and then zoom the result again (a 30px button is 172px at 200%, 4px at 50%; Chromium and WebKit give 60 and 15), and a ui-select's list lands off its box under zoom in all three engines. Nothing replaces it. For the user.

Fixed, each line red once on today's code (a break put back, three engines), then green:
- F2 Escape: `kit/blocks/jig/jig.js` menu handler calls preventDefault; site.js's frame listener already skips a handled key. Break: preventDefault removed; the Tune line fails.
- F4: the modal clears a left query on open (value set, `input` dispatched, since a write fires none). Break: clause off; the modal line fails.
- F5: a pick of the page shown focuses its h1. Break: the focus removed; the modal line fails.
- F6: the Tune iframe is `box-sizing: border-box`. Break: removed; the Tune line (dialog scroll width at 1280 and 380px) fails.
- F7: `--slider-width: 100%` on the panel's slider; new line "the panel at 380px" (14 and 22px, all eight places; each control within the panel's content, no sideways scroll of panel or page). Break: rule removed; fails.
- F12: line d measures the dialog's and the index's scroll extents at 380px. Break: `overflow: auto` removed; fails.
Sentences: scripts/CLAUDE.md line 37 and "The site:" line, site/CLAUDE.md, site.js Escape comment.

Check: build ok; `npm run check:static` exit 0; `node scripts/check.mjs --only site,block-jig` exit 0, no FAIL or skip, 33 site passes (11 per engine). Not the full check.

RECORD (not fixed): each jig tab change inside Tune adds a history entry, so Back after Tune does nothing visible for that many presses; opening Tune writes `jig-collapsed=0` into the page's storage; Firefox's 0 changes after a digit typed in a jig number field inside Tune (others 1) not followed up.
