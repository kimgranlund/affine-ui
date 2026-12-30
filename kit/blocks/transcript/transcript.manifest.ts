import { defineBlock } from '../../manifest.ts';

const PERSON = '<article class="turn" data-from="person" aria-label="You said"><div data-part="body"><p>Why does parseDuration fail on CI?</p></div></article>';
const TRACE = '<ol class="trace" aria-label="Steps"><li data-progress="done"><div data-part="row"><ui-icon data-part="icon" name="check" aria-label="Done"></ui-icon><span data-part="name">read_file</span><span data-part="time">0.4s</span></div></li>'
  + '<li data-progress="running" aria-busy="true"><div data-part="row"><ui-spinner data-part="icon" size="sm" aria-label="Running"></ui-spinner><span data-part="name">run_tests</span><span data-part="time">2s</span></div></li></ol>';
const AGENT = `<article class="turn" data-from="agent" aria-label="Assistant said"><ui-avatar data-part="avatar" aria-label="Assistant"><span data-part="fallback">A</span></ui-avatar><div data-part="body"><div class="prose"><p>The parser keeps only the last unit, so 1h30m reads as 30.</p></div>${TRACE}</div></article>`;
const JUMP = '<ui-button data-part="jump" hidden><ui-icon name="arrow-down"></ui-icon>Jump to latest</ui-button>';
const TRANSCRIPT = (feed = PERSON + AGENT, attrs = '') => `<block-transcript${attrs}><ui-list data-part="feed" follow aria-label="Conversation">${feed}</ui-list>${JUMP}</block-transcript>`;

const KEYS = [
  "Tab reaches the jump button, shown only while the feed is not following and has content after the view; Enter or Space on it scrolls to the end and follows again (the button's own keys)",
];

/** <block-transcript>, the conversation of a chat: a following live log of turns and a jump to the latest. Consuming and authoring rules: ../CONTEXT.md */
export default defineBlock({
  id: "transcript",
  tag: "block-transcript",
  class: "BlockTranscript",
  base: "UIElement",
  file: "transcript.js",
  css: "transcript.css",
  view: "transcript.view.js",
  level: "region",
  summary: "The conversation of a chat: a feed, a ui-list that follows the end, of article.turns, read by a screen reader as it is written (a polite log, streamed words included); a jump button the block shows only while the reader has left the end and there is content after the view; busy, which says a reply is being written and which turn; and end(outcome), which clears it and adds a hidden status to the turn that was being written when it stopped or failed.",
  use: "For the turns of a conversation with an assistant, above a composer: it keeps the page at the latest turn while a reply is written, says what a reader of the screen is told, and gives the way back to the end.",
  avoid: [
    { when: "A list of rows that follows its end and has no turns, outcomes or jump button", instead: "ui-list", why: "`ui-list follow` alone keeps a list at its end; the transcript adds the log's live region, the busy turn, the outcome and the jump button for a chat." },
    { when: "A single message to announce, not a conversation", instead: "section.toasts", why: "A toast is a short message that goes away; a transcript is a record that stays and grows." },
  ],
  status: "experimental",
  props: [
    { name: "busy", type: "boolean", default: false, note: "A reply is being written: the block remembers the last turn of the feed as the one being written (it moves to a turn added meanwhile) and writes no aria-busy, on the turn or the feed, so the streamed words are read. A page knows a reply is running by this attribute, `:state(busy)` or the `end` event. Cleared by `end()` or by the page.", purpose: "state" },
  ],
  children: [
    { part: "feed", by: "author", what: "A ui-list, `follow` (the block adds it where the page wrote none), holding the article.turns, with an aria-label that names the conversation. The block gives it role=\"log\", aria-live=\"polite\" and aria-relevant=\"additions text\" where the page wrote none: a turn added is read, and so is text written into one. The page scrolls, not the feed: the list follows the nearest scrolling box, the page by default. Required." },
    { part: "jump", by: "author", what: "A ui-button, outside the feed and written `hidden`, with a label (\"Jump to latest\") and optionally an arrow-down icon. The block shows it while the feed is not following and the box it follows has content past its view, sticky at the block's bottom edge; a press scrolls to the end and the feed follows again." },
    { part: "status", by: "element", what: "Inside the last turn's body: a visually hidden span the block writes on `end('stopped')` or `end('failed')`, with the phrase \"Stopped\" or \"Failed\"." },
  ],
  regions: [
    { part: "feed", required: true, what: "The ui-list of the turns." },
    { part: "jump", required: false, what: "The jump to latest button." },
    { part: "status", required: false, what: "The hidden outcome the block writes in a stopped or failed turn." },
  ],
  uses: { components: ["list", "button", "icon", "avatar", "disclosure", "spinner"], patterns: ["turn", "trace", "prose"] },
  private: [],
  events: [
    { name: "end", when: "`end(outcome)` was called. Bubbles, is not cancelable. `detail: { outcome }`: \"done\", \"stopped\" or \"failed\". Fires once per call, after busy is cleared and the status written.", detail: "{ outcome }" },
  ],
  states: [
    { name: "busy", means: "A reply is being written; the last turn is the one being written. No aria-busy is written.", reach: "the busy attribute", drive: { attrs: { busy: "" } } },
    { name: "away", means: "The jump button is shown: the feed is not following and the box it follows has content after the view.", reach: "a scroll up, or focus on a control inside the feed, while a turn is added" },
  ],
  provides: [],
  consumes: ["LocaleContext"],
  tokens: ["--control-margin"],
  phrases: [
    { key: "stopped", default: "Stopped" },
    { key: "failed", default: "Failed" },
  ],
  colors: [],
  properties: [
    { name: "--block-transcript-jump-offset", default: "var(--control-margin, 0.4375em)", note: "How far the jump button sits above the bottom of the view: one margin. A page with a dock (a composer fixed to the bottom) sets it to the dock's height plus a margin, since the block cannot know it." },
  ],
  a11y: {
    role: null,
    name: "The feed is the log, named by the page's aria-label on it (the block has no role of its own); each turn by its own aria-label; the jump button by its text.",
    keys: KEYS,
  },
  example: TRANSCRIPT(),
  examples: [
    { title: "A person's turn and an agent's turn holding prose and a trace, with the jump button the block shows when the reader scrolls up", markup: TRANSCRIPT() },
    { title: "A reply being written (busy): no aria-busy, the words are read as they come", markup: TRANSCRIPT(PERSON + AGENT, ' busy') },
  ],
  counterExamples: [],
  notes: [
    "Method `end(outcome)`, outcome \"done\", \"stopped\" or \"failed\" (anything else throws a TypeError): it clears `busy`, writes the status (\"Stopped\" or \"Failed\", visually hidden, once per turn: a second call replaces it) at the end of the turn that was busy, and fires `end`. \"done\" writes none. A turn that was busy and whose `busy` the page cleared before `end` is still the one marked; with no turn busy since the last `end`, a \"stopped\" or \"failed\" marks none (the event still fires).",
    "Live region: the feed is a polite log that reads each turn as it is added and, with aria-relevant \"additions text\", the words written into it. `busy` writes no aria-busy, on the log or on a turn: a busy log is not read at all, and a reader may hold a busy turn's changes until it ends, which would read the streamed words only at the end. A page that wants to say a reply runs uses `busy`, `:state(busy)` or the `end` event. This is proven in the DOM only: no screen reader was run.",
    "Following and focus: a turn added never moves focus. With focus on a control inside the feed the list does not follow (list.manifest.ts), so the jump button shows while a turn is added past the view. The button is outside the feed, so pressing it takes focus out of the feed and the list follows again. A press by key hides the button that holds focus, so focus moves to the first control after the block that a Tab reaches (the page's composer), never into the feed; a press by pointer returns focus to the control that had it before the press (a control in the block, the feed's, does not count: focus goes after the block, as for a key; with none focused before, none is), because a press focuses the button in Chromium and Firefox, which then hides.",
    "The page scrolls, not the feed. The block reads the box the list follows by the list's own rule (its own box, else the nearest ancestor that scrolls, else the page), so a feed in a scrolling box follows and offers the jump there.",
    "The jump button sits over the end of the feed (one grid cell), sticky at the bottom of the view, so showing it moves nothing and cannot change the scroll it reads. A page with a fixed dock sets `--block-transcript-jump-offset`.",
  ],
  decisions: {
    "props.busy": ["D158"],
    "children.feed": ["D164"],
    "notes.Live region: the": ["D158"],
    "notes.The page scrolls": ["D164"],
  },
});
