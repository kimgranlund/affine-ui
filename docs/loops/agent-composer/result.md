# The agent composer: type @ and /, and each thing where it belongs

Decision: D257 (Kim, 2026-12-29). The page was private (Agent Composer, round 1); its source and the answer are in `.worktrees/composer-variants-draft/` on Kim's Mac until this lands.

## The spec

The two options Kim marked are built as one. Where they overlap, each thing is in one place.

**The block (`block-composer`), for any page.**

- A list of matches, an optional part the author writes, opens over the box when the person types a trigger character (`@` or `/`, set by the page) at the start of the text or after white space. It narrows with each letter. Focus never leaves the text.
- Down and Up move and wrap; Enter and Tab pick; Escape closes it and keeps the text. With nothing matching the list is closed and Enter sends. A composition is never interrupted, and its Enter never picks.
- A pick takes the typed `@…` or `/…` out of the text, so that Undo still works, and fires an event with the trigger and the value. The page decides what the pick does.
- A button in the bar can open the same list, for a person who points or is on a phone.
- The list is as wide as the box, stays inside the chat and the window, and scrolls when it is taller than the room.
- A composer with no voice button shows Send always, disabled while the text is empty, so the row never shifts. One with a voice button is unchanged.
- The model and effort parts stay as they are for pages that keep them in the bar (D124, D189).

**Chat and Canvas, the page that uses it.**

- The chat's header names the model and thinking in words, "Sonnet 5.6 · Medium", and opens one panel with both.
- "You could ask" follows the last answer in the conversation, is gone while an answer runs, and puts its words in the box.
- The box holds the context chips (D160, D216), the text, two quiet buttons ("@ Context", "/ Commands") and Send. `@` adds context; `/` sets the model or thinking, or picks a suggestion.

## The record

- **Question:** "How should the message box hold context, ideas, the model and thinking in a narrow chat?"
- **Kim's words:** none on the page: no notes and no aspects. The ask before it (2026-12-28): "use /design:explore-variants for a proper agent-composer UI. this has an insane amount of bugs and sloppy design".
- **Chosen:** "Type @ for context and / for the rest" and "Each thing where it belongs". Next: build.
- **Not judged:** two buttons; the drawer; every choice in view.
- **Decided alone, not confirmed:** the two are merged, not offered as a choice; context stays as chips, not `@` words; the model is named in the header only, not again under the box; the two hints are buttons in the box's row; suggestions are in the conversation and under `/`; the other chats (the token editor, the agent chat, the demo) keep their bars; the list stays inside the area that clips the box only while at least three rows fit there (`LEAST = 3` in `kit/blocks/composer/matches.js`), else it takes the window's room.
- **Confirmed (Kim, 2026-12-30):** with letters typed, every composer's list lights the first match with a word that begins with them ("Keep it").
- **Depends on:** a chat with a header of its own that stays in view.
- **Reopen when:** someone changes the model for nearly every message, or the suggestions are often scrolled away when wanted.

## The cases

Every case at a chat 280, 340 and 480px wide unless it says otherwise.

A quoted name is a test in `kit/test/block-composer.test.js` (three engines). "Seen" is a look and a scripted drive of the page, 2026-12-29, not a check that runs again.

| # | Kind | Case | Expected | Held by |
|---|---|---|---|---|
| 1 | Ordinary, 340px (the page's start) | Two chips and a two-line draft | The model and thinking in words in the header; Send in view; nothing cut or past the chat's edge | seen in Chromium, Firefox and WebKit at 340px |
| 2 | Lowest, 280px, and highest, 480px | The same | The same | seen in Chromium, Firefox and WebKit, light and dark |
| 3 | Crowded | Every context chip, a long draft, `/` open | The list stays inside the chat and scrolls; the text being typed is not covered | "the list is as wide as the box, over it with a gap"; seen in Chromium, Firefox and WebKit at 280px |
| 4 | `@` | Type `@sp`, Enter | "Space between groups" is a chip; `@sp` is gone from the text; Undo then works | "Enter picks at the caret"; the chip seen in Chromium, Firefox and WebKit. In WebKit one Undo takes the typing and the pick back together, as it does on a plain editable element |
| 5 | `/` | Open it with another model in use | The model and thinking in use are marked; picking another changes the header | "the row in use is marked"; the header seen in Chromium, Firefox and WebKit, `/hi` and Enter setting High among it |
| 6 | Not a trigger | `and/or`, an address, `a@b.c` | No list | "a character inside a word opens nothing" |
| 7 | Nothing matches | `@zzz`, Enter | No list; the text is sent as written | "with nothing matching the list is closed"; rows but none to pick (every context added): "with rows but none that may be picked", seen in Chromium, Firefox and WebKit |
| 8 | Composition | Enter while composing, list open | Neither picks nor sends | "a composition is left alone", with synthetic composition events: no driver has an input method, so a real one is not tried |
| 9 | Pointer | Press "@ Context", pick with a press | As case 4; focus is on the text | "a bar button opens the list at the caret"; seen in Chromium, Firefox and WebKit |
| 10 | Ending | Send, then the answer ends; send, then Stop | Suggestions go while it runs and come back after it; Send becomes Stop in the same place | "with no voice part Send is always shown"; the suggestions seen in Chromium, Firefox and WebKit |
| 11 | Empty text | Nothing typed | Send is in view and disabled; the row does not move when a letter is typed | "with no voice part Send is always shown" |
| 12 | Fault on the page today | Open the header's panel by keyboard | Focus starts on the model in use; the thinking steps are named and none is cut off | seen in Chromium, Firefox and WebKit |
| 13 | Queue | Enter during an answer | The message is queued as D159 says, and sent when the answer ends | "while busy a pick is not queued"; seen in Chromium, Firefox and WebKit |

## Settled while building

- The characters are not a prop: each group in the list says its own (`data-trigger`), so the list and what opens it cannot disagree.
- A bar button opens the list with nothing written in the text; the letters typed next narrow it.
- The list opens on the row in use when it opens whole. With letters typed it lights the first match with a word that begins with them, else the first match: `/hi` is High, not the "hi" inside "Think".
- Escape is remembered for one word of one text: a send, a text the page writes, or typing over the selected mark ends it ("Escape is remembered for one word of one text"; "Escape holds through a composition").
- A composer, or its list alone, moved in the page while the list is open closes it ("moved to another place in one task").
- The list is as wide as the box as drawn, under a transform or a zoom too ("under an ancestor's transform and zoom"). Firefox's `anchor-size()` leaves the transform out (320px for a box drawn 400px wide at `scale(1.25)`), so the script writes the width there.
- With rows but none that can be picked, Enter closes the list and sends, as with no match.
- Only typing and erasing open it: a paste, an Undo or a moved caret does not, though each narrows or closes an open one.
- On the page, thinking is a column of radios, since four in a row do not fit a 280px chat; context already added is listed as "Added" and cannot be picked twice; a suggestion is added to the draft, at the caret or after the text, so it never replaces one; a draft past 40% of the window's height scrolls in the box, so Send stays in view.
- The token editor's chat has no voice button either, so its Send is now always shown too; the other two chats have one and are unchanged.

## Answers

- answer: 2026-12-30, asked "Release the new message box (type @ and /, model in the header) to npm and the public site?", said "Try it first", for 49d88833
- answer: 2026-12-30, asked "Should the other chats (token editor, agent chat, demo) move to the new layout, with the model in the header and @ and / in the box?", said "After I've tried it", for 49d88833
- answer: 2026-12-30, asked "In the @ and / list, typing letters now first lights a row with a word that starts with them, in every message box in the kit. Keep that rule?", said "Keep it", for 49d88833
