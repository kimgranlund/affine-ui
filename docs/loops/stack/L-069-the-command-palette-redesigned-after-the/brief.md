# L-069: The command palette, redesigned after the Claude and ChatGPT palettes

Status: record.

Why: the user, 2026-11-27, with screenshots of the site's `block-command` open next to the Claude app's and ChatGPT's search palettes. In their words: "Our Command UI block needs some serious review. it should be more like Claude Code or Chat GPT version".

## What is wrong today

These are read from the user's screenshot of the Blocks sheet, in dark at 22px text.

- **The field reads as a form control.** It is a boxed combo box, with its own border, a focus ring and an up and down chevron.
- **The list is a second box.** It is the combo box's own bordered popover, inset in the dialog, so the dialog shows a box inside a box inside a box.
- **Group headings look like commands.** "File" and "View" are as large as the commands and nearly as strong.
- **Rows carry nothing but text.** There is no icon, no shortcut and no trailing note.
- **Empty space has no reason.** With four commands, half the set height is blank. A filter with no match leaves a tall empty panel and no line that says so (a gap L-040 recorded).
- **The dialog's corner is large** for what it holds.
- **There is no footer with the keys** and no close button.

## The shape both references share

This is the target. Build it with the kit's tokens, every length a line in F.

1. **The field is a bare line across the top of the dialog**: no border, no chevron, no box ring. It holds the placeholder ("Search" or the author's) at a larger size than a command, with an optional leading search icon and an optional close button (an icon-only `ui-button` that closes) at the end.
   - Focus must still be drawn: the conformance gate reads a drawn focus after each keymap row. Decide how, say so, and keep the gate's rows.
   - A full-width rule in the line role separates the field from what follows.
2. **Optional filter chips under the field** (the Claude reference: All, Artifacts, Sessions, …).
   - The author writes them as a `ui-toggle-group` (single) in a `filters` part.
   - Each value names a group by a `data-filter` (or similar) on the group; "all" or no value shows every group.
   - Pick the keys to change the filter (the reference uses Left and Right only when the text is empty, or a modifier). Say which.
3. **The list is flush in the dialog, not a popover box.**
   - It has no border of its own. Rows inset one margin from the dialog's edges.
   - The active row is a filled row with the kit's control radius. Decide whether its fill is neutral (as both references, `--color-hover` or `--color-press`) or the accent tint the option uses today; pick neutral unless that breaks a pair the colour manifest lists.
   - Hover moves the active row, as now.
4. **Group headings are quiet labels**: the label role in muted or quiet colour, with more space above a group than between rows. They are not uppercase.
5. **A row is an optional leading icon, the label, and an optional trailing part** (a shortcut as the `kbd` pattern, or a quiet note such as a project name).
   - `ui-option` has no trailing part today. Add one (`data-part="end"` or a name you justify) that sits at the row's end, is not matched by the filter or typeahead, and is not in the option's accessible name unless you can show it should be.
   - Change the option's manifest, class, stylesheet and validator rules together.
6. **An empty result shows one quiet line** ("No results", or the author's text in an `empty` part) where the list was.
7. **An optional footer part**: a rule above and key hints in quiet text with the `kbd` pattern (Close Esc, Move ↑↓, Run ↵), written by the author. The block styles it.
8. **Height.** The user asked for a set height (D69: "use a set height on command palette"); keep a set height. Recompute it for the new parts so the field, the chips, the list and the footer fit it, the list scrolling inside. With few commands the space below the last row is the list's own ground, with no inner box edge.
9. **The dialog keeps the dialog pattern's surface and material** (Flat: an edge and the ground, no shadow; casts under a material that casts). Its corner may stay the pattern's; if the reference's tighter look needs a block property for it, add one and give its reason.
10. **Optional global opener**: an attribute such as `shortcut="Mod+K"` that opens the palette from anywhere on the page (Mod is Cmd on macOS, Ctrl elsewhere), unless the author's own key handling stops it. If this adds more risk than it is worth, leave it out and say so.

Keep the behaviour of today's palette, and keep each `keys` line and its keymap row true:
- Enter runs the active command, the first match once typed.
- Escape clears, then closes.
- A held Enter runs one command.
- Read-only runs nothing.
- Focus goes back after a close.
- `command` and its detail are unchanged.

Rows may be added. The palette may stop using the combo box's popover list if a list owned by the block is simpler. If so, keep the listbox and combobox roles, `aria-activedescendant` and the filter rule, and say what changed for a page.

Update these:
- The manifest's example and examples, with groups, icons, shortcuts, chips and a footer, using realistic commands.
- The demo's palette.
- The site's Blocks sheet, where a specimen draws live.
- `kit/choices.ts`, if it names the palette.

A change to the required markup is breaking: list it for the next version's news (`site/news.mjs`).

Before and after screenshots of the open palette:
- in light and dark, at 14 and 22px;
- with all commands, with a filter that leaves two, and with no match;
- at 380px wide;
- in Chromium, with one each in Firefox and WebKit.

Read the screenshots yourself, and say in `result.md` what you saw.

Scope:
- `kit/blocks/command`
- `kit/components/option`, `kit/components/combobox` (only what the palette needs)
- `kit/patterns/kbd`, `kit/patterns/dialog` (only if needed)
- `kit/test/block-command.test.js`, `option.test.js`, `combobox.test.js`, `kit/test/index.html`
- `demo/index.html`
- `site/` (copy, pages, news)
- `kit/choices.ts`

A file outside this scope is a plan defect: stop and report it. The table's test belongs to L-071, which runs beside you.

## How to finish

Do not run the full `npm run check`. Run:
- `npm run build`
- `npm run check:static`
- `node scripts/check.mjs --only block-command,option,combobox,site,pages`

If WebKit fails at once saying the macOS session is locked, report it.

## Rules

- Follow the root `CLAUDE.md`, `kit/CLAUDE.md` and `kit/blocks/CLAUDE.md`.
- Never edit a generated file.
- Never open, read or grep `.env` or `.env.example`.
- Do not commit.
- Any server you start uses neither port 3000 nor 8080.
- Wait for a long check by its notification, never an `until … pgrep -f` loop.

Write `result.md` beside this brief, with:
- what changed;
- every pick not confirmed (the field's focus, the active row's fill, the filter keys, the trailing part's name, the height, the shortcut);
- what you saw on screen;
- what is now false in `docs/STATE.md`;
- what was not done.
