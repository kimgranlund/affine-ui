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
- **Decided alone, not confirmed:** the two are merged, not offered as a choice; context stays as chips, not `@` words; the model is named in the header only, not again under the box; the two hints are buttons in the box's row; suggestions are in the conversation and under `/`; the other chats (the token editor, the agent chat, the demo) keep their bars.
- **Depends on:** a chat with a header of its own that stays in view.
- **Reopen when:** someone changes the model for nearly every message, or the suggestions are often scrolled away when wanted.

## The cases

Every case at a chat 280, 340 and 480px wide unless it says otherwise.

| # | Kind | Case | Expected | Held by |
|---|---|---|---|---|
| 1 | Ordinary, 340px (the page's start) | Two chips and a two-line draft | The model and thinking in words in the header; Send in view; nothing cut or past the chat's edge | |
| 2 | Lowest, 280px, and highest, 480px | The same | The same | |
| 3 | Crowded | Every context chip, a long draft, `/` open | The list stays inside the chat and scrolls; the text being typed is not covered | |
| 4 | `@` | Type `@sp`, Enter | "Space between groups" is a chip; `@sp` is gone from the text; Undo then works | |
| 5 | `/` | Open it with another model in use | The model and thinking in use are marked; picking another changes the header | |
| 6 | Not a trigger | `and/or`, an address, `a@b.c` | No list | |
| 7 | Nothing matches | `@zzz`, Enter | No list; the text is sent as written | |
| 8 | Composition | Enter while composing, list open | Neither picks nor sends | |
| 9 | Pointer | Press "@ Context", pick with a press | As case 4; focus is on the text | |
| 10 | Ending | Send, then the answer ends; send, then Stop | Suggestions go while it runs and come back after it; Send becomes Stop in the same place | |
| 11 | Empty text | Nothing typed | Send is in view and disabled; the row does not move when a letter is typed | |
| 12 | Fault on the page today | Open the header's panel by keyboard | Focus starts on the model in use; the thinking steps are named and none is cut off | |
| 13 | Queue | Enter during an answer | The message is queued as D159 says, and sent when the answer ends | |
