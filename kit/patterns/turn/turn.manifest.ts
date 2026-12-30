import { definePattern } from '../../manifest.ts';

const AGENT = '<article class="turn" data-from="agent" aria-label="Assistant said"><ui-avatar data-part="avatar" aria-label="Assistant"><span data-part="fallback">A</span></ui-avatar><div data-part="body"><p>The build is green: every check passed in three engines.</p></div></article>';
const PERSON = '<article class="turn" data-from="person" aria-label="You said"><div data-part="body"><p>Is the build green?</p></div></article>';
const ACTIONS = '<div data-part="actions"><ui-button variant="quiet" size="sm" aria-label="Copy"><ui-icon name="copy"></ui-icon></ui-button><ui-button variant="quiet" size="sm" aria-label="Edit"><ui-icon name="pencil-simple"></ui-icon></ui-button></div>';

/** <article class="turn">. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "turn",
  summary: "One message of a chat: an agent's turn is its avatar and a column of the message at most one measure wide, with no surface, the avatar centred on the body's first line; a person's turn is a lifted surface at the inline end, as wide as its text, never past the measure.",
  use: "For a message in a conversation, one article per turn, with data-from person or agent. The body holds whatever the message is (prose, a code block, a trace) and the pattern styles none of it; the transcript block spaces the turns.",
  avoid: [
    { when: "A record or a group of fields set on a surface", instead: "ui-card", why: "A card is a titled surface on a page; a turn is one message in a sequence." },
    { when: "A reply in a comment thread", instead: "div.item", why: "The listing patterns hold no comment thread; a row of an avatar, a name and text is an item. A turn has no name or time of its own." },
  ],
  status: "experimental",
  element: "article",
  selector: "article.turn",
  css: "turn.css",
  script: null,
  exports: [],
  children: [
    { part: "avatar", by: "author", what: "A ui-avatar marked data-part=\"avatar\", first. An agent's turn shows it, at the default size, one control tall; a person's has none by default. Its centre is the centre of the body's first line." },
    { part: "body", by: "author", what: "A div marked data-part=\"body\": a column holding the message (a div.prose, a figure.code, an ol.trace, or plain text), which this pattern does not style but for its block margins, which it sets to 0 (but a popover's or a dialog's, which place it) so the body's gap alone spaces its parts and a p's first line stays on the avatar. A person's body is the lifted surface." },
    { part: "actions", by: "author", what: "Optional, after the body: a div marked data-part=\"actions\" holding quiet icon buttons (copy, retry), each with an aria-label. The page wires them. It sits under the body, at its start for an agent and its end for a person." },
  ],
  tokens: ["--control-border", "--control-height", "--levels-group-gap", "--type-line-body", "--control-margin", "--control-row-gap", "--layout-measure", "--levels-surface-padding", "--radius-surface", "--materials-relief-lifted-edge", "--materials-relief-lifted-ground"],
  colors: ["--color-ink", "--color-line", "--color-over-1"],
  properties: [
    { name: "--pattern-turn-measure", default: "var(--layout-measure, 44em)", note: "The widest a body is: 44F, the shell's measure." },
    { name: "--pattern-turn-gap", default: "var(--control-row-gap, 0.875em)", note: "Between the avatar and the body: 2M, the gap of things side by side, the same as the text edge." },
    { name: "--pattern-turn-body-gap", default: "var(--levels-group-gap, 1.1875em)", note: "Between the parts of a body: the group gap." },
    { name: "--pattern-turn-actions-gap", default: "var(--control-margin, 0.4375em)", note: "Between the action buttons." },
    { name: "--pattern-turn-avatar-height", default: "var(--control-height, 2.375em)", note: "The avatar's side, which the body's first line is centred on. Set it with the avatar's own size." },
    { name: "--pattern-turn-line-height", default: "var(--type-line-body, 1.5em)", note: "The body's line, one --type-line-body step." },
    { name: "--pattern-turn-padding", default: "calc(var(--levels-surface-padding, 1.5em) - var(--control-border, 1px))", note: "A person's body, inside its border." },
    { name: "--pattern-turn-border-width", default: "var(--control-border, 1px)" },
    { name: "--pattern-turn-border-color", default: "var(--materials-relief-lifted-edge, var(--color-line, gainsboro))" },
    { name: "--pattern-turn-radius", default: "var(--radius-surface, 1.1875em)" },
    { name: "--pattern-turn-bg", default: "var(--materials-relief-lifted-ground, var(--color-over-1, white))", note: "A person's body: the lifted ground, a card's." },
    { name: "--pattern-turn-fg", default: "var(--color-ink, black)" },
  ],
  a11y: { role: "article (the native element)", name: "The page names each turn: aria-label \"You said\", or aria-labelledby a visually hidden author. The avatar names itself; each action button has an aria-label.", keys: ["Tab reaches the action buttons in order (the browser's)"] },
  example: AGENT,
  examples: [
    { title: "A person's turn", markup: PERSON },
    { title: "An agent's turn with actions", markup: AGENT.replace('</div></article>', `</div>${ACTIONS}</article>`) },
    { title: "A long word wraps inside the body", markup: PERSON.replace('Is the build green?', 'Is https://example.com/a/very/long/address/that/has/no/break/at/all/and/runs/on/and/on/and/on/and/on/and/on/and/on/and/on green?') },
  ],
  notes: [
    "The avatar's centre is on the first line of the body: the avatar is one control tall (H), the line is one --type-line-body step, so an agent's body is padded (H − line) / 2 at its start and its first line then centres on H / 2. At 10, 14 and 22px text that is 1, 5 and 13px. The body sets its own line height, so a prose part that sets another moves the first line off the avatar. Each part's block margins are 0 (a flex column does not collapse them), so a p's browser margins neither push the first line down nor add to the gap.",
    "A person's turn sits at the inline end in both directions; an agent's starts at the inline start. The turn never spaces itself from the next: the transcript does.",
  ],
  decisions: {
    "properties.--pattern-turn-measure": ["D157"],
    "properties.--pattern-turn-gap": ["D7", "D112"],
  },
});
