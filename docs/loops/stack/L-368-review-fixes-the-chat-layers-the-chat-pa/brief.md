# L-368: the chat review's fixes

The user's standing word is "Yes, build fixes", one round. Two decisions are folded in: D170 (prose's inline code on `--neutral-a2`) and D158 (the transcript reads streamed words).
PROBES (read-only): `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/review-chat-scratch/`.
Scope: `demo/chat.html`, `demo/chat.js`, `kit/patterns/prose/prose.css` and its manifest, `kit/test/pattern-prose.test.js`, `kit/blocks/transcript/`, `kit/test/block-transcript.test.js`.

## Findings
1. **Blocking, `demo/chat.js:95-100` with `kit/blocks/composer/composer.js:383-389`.** Removing a focused chip on the chat page drops focus to the body. Every run (three engines, 390 and 1200, light and dark) gives `{"chips":0,"active":"BODY"}` after Enter on the chip's remove button. The page makes the attachments part on the first "Add files" and removes it when empty, but the block binds its observer only to a part present at connect. The reviewer's fix: write the part in the markup and keep it, since the CSS already hides it when empty.
2. **D170.** In dark, prose's inline code ground equals the page ground (`--color-under-1`). Put it on `--neutral-a2` in both schemes, and keep the code readable on it.
3. **D158.** Mid-stream the streaming turn has `aria-busy="true"`, which can make a screen reader hold its changes until the end. D158 says streamed words are read. So `busy` sets no `aria-busy`. Keep whatever else `busy` does, and say in the manifest how a page knows a reply is running.
4. **Sentence, `transcript.js:21-22` and the manifest.** In Chromium and Firefox, with focus in the composer's text, a pointer press on Jump leaves focus on the body: the press focuses the button, which then hides. Either make the behaviour match a sentence that is good for a person (a pointer press returns focus to where it was before the press, or to the control after the block), or correct the sentence. Prefer the behaviour, with a test.
5. **Sentence, `transcript.js:91` and the manifest.** `end('stopped')` while not busy marks the last turn, a person's too. Mark only the turn that was busy, and when none was, mark none. Test it.

## DONE (what a test observes)
- On `demo/chat.html`, add two chips, focus the first's remove and press Enter: focus is on the next chip's remove. Remove the last: focus is on the text. Never the body. Drive it in a test if the suite can load the page; otherwise in a check line or a scripted run, and say which.
- Prose's inline code ground is `--neutral-a2`, and its colour differs from the prose ground in both schemes.
- A busy transcript has no `aria-busy` anywhere in the feed.
- A Jump press by pointer leaves focus where finding 4 says, in three engines.
- `end('stopped')` with no busy turn adds no status.

Every new test fails on HEAD's code; show both runs.

## DO NOT
- Widen beyond these findings. The other notes are recorded: the dock growing under a following list, a lost Firefox wheel notch, the late-bound attachments observer in the block, the composer's `patterns: []`, and the model button at 390 wide.
- Run `npm ci` or `npm install` in a snapshot copy.
- Commit, or write to git by hand.
- Open, read or grep the dotfiles the settings deny.

Run `node scripts/stack.mjs test L-368 --only block-transcript,pattern-prose,pages,site` and `--static`. Write `result.md` here.
