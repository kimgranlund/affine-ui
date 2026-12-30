import { definePattern } from '../../manifest.ts';

const code = (id: string) => `<figure class="code" data-language="json"><figcaption data-part="bar"><span data-part="label" id="${id}">JSON</span></figcaption><pre data-part="pre" tabindex="0" aria-labelledby="${id}"><code>{ "path": "src/duration.js" }</code></pre></figure>`;
const thinking = '<div class="prose" data-tone="muted"><p>The log says 90 where 5400 was expected, so the parser keeps only the last unit.</p></div>';
const step = (progress: string, icon: string, label: string, name: string, time: string, outcome = '', detail = '', open = false) =>
  `<li data-progress="${progress}"${progress === 'running' ? ' aria-busy="true"' : ''}>${detail
    ? `<ui-disclosure${open ? ' open' : ''}><span data-part="summary">${icon}<span data-part="name">${name}</span>${outcome}<span data-part="time">${time}</span></span><div data-part="panel">${detail}</div></ui-disclosure>`
    : `<div data-part="row">${icon}<span data-part="name">${name}</span>${outcome}<span data-part="time">${time}</span></div>`}</li>`;
const icon = (name: string, label: string) => `<ui-icon data-part="icon" name="${name}" aria-label="${label}"></ui-icon>`;
const spinner = '<ui-spinner data-part="icon" size="sm" aria-label="Running"></ui-spinner>';
const FAILED = '<span class="badge" data-part="outcome" data-tone="critical">Failed</span>';
const STOPPED = '<span class="badge" data-part="outcome">Stopped</span>';
const list = (inner: string) => `<ol class="trace" aria-label="Steps">${inner}</ol>`;
const ALL = list(
  step('done', icon('lightbulb', 'Done'), 'Done', 'Thought for 6 seconds', '6s', '', thinking, true)
  + step('done', icon('check', 'Done'), 'Done', 'read_file', '0.4s', '', code('trace-read'))
  + step('failed', icon('warning-circle', 'Failed'), 'Failed', 'apply_patch', '1.1s', FAILED, code('trace-patch'))
  + step('stopped', icon('stop-circle', 'Stopped'), 'Stopped', 'run_tests', '3s', STOPPED)
  + step('running', spinner, 'Running', 'search_files', '2s'),
);

/** <ol class="trace">. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "trace",
  summary: "The steps an agent took, one row each, one control height tall: a status icon or a spinner, the name, an outcome badge on a failed or stopped step, the time. A step with detail is a disclosure whose summary is the row, its caret at the trailing end; a step with none is a row with no caret.",
  use: "For the work an agent shows in a chat turn: thinking, tool calls, searches, each a step with a progress (running, done, failed, stopped) and, where it has any, the input, output or thinking text under its name.",
  avoid: [
    { when: "The steps are a process the person moves through, one at a time", instead: "ui-tabs", why: "The kit has no stepper: a trace is a record of what an agent did, with no current step for the person to move; tabs switch panes the person chooses." },
    { when: "One section of content the person may open, not a record of steps", instead: "ui-disclosure", why: "A lone disclosure keeps its leading caret; the trace's trailing caret and row are for a list of steps." },
  ],
  status: "experimental",
  element: "ol",
  selector: "ol.trace",
  css: "trace.css",
  script: null,
  exports: [],
  children: [
    { part: "row", by: "author", what: "A div marked data-part=\"row\" directly in an li, for a step with no detail: the same row as a summary, with no disclosure and no caret. A step that has detail is a ui-disclosure in the li instead." },
    { part: "icon", by: "author", what: "In the row or the summary, first: a ui-icon (a check, a warning-circle, a stop-circle, or the step's own) or, while it runs, a ui-spinner, marked data-part=\"icon\", with an aria-label that says the progress (\"Done\", \"Failed\", \"Stopped\", \"Running\"). The sheet sets its colour by the li's data-progress." },
    { part: "name", by: "author", what: "In the row or the summary: a span marked data-part=\"name\", one line; it ellipsizes when the row is too narrow." },
    { part: "outcome", by: "author", what: "Optional, after the name: a span.badge marked data-part=\"outcome\" with the word, \"Failed\" (data-tone=\"critical\") or \"Stopped\". Never shrinks." },
    { part: "time", by: "author", what: "In the row or the summary, last: a span marked data-part=\"time\", muted, never shrinking." },
    { part: "panel", by: "author", what: "In the ui-disclosure, after the summary: the detail, a figure.code or a div.prose with data-tone=\"muted\" for a thinking step. Its content starts under the name's text." },
  ],
  uses: { components: ["disclosure"] },
  tokens: ["--control-height", "--control-gutter", "--control-margin", "--control-slot"],
  colors: ["--color-critical", "--color-faint", "--color-ink", "--color-muted"],
  properties: [
    { name: "--pattern-trace-height", default: "var(--control-height, 2.375em)", note: "A row's height: H." },
    { name: "--pattern-trace-inset", default: "var(--control-margin, 0.4375em)", note: "From a row's start edge to its icon, and from the caret to the end edge: one margin." },
    { name: "--pattern-trace-icon-size", default: "var(--control-slot, 1.5em)", note: "The icon's cell, a slot square; the detail starts after it and one gap." },
    { name: "--pattern-trace-gap", default: "var(--control-gutter, 0.4375em)", note: "Between the parts of a row, and between the parts of a panel." },
    { name: "--pattern-trace-end", default: "calc(var(--control-margin, 0.4375em) + var(--control-slot, 1.5em) + var(--control-gutter, 0.4375em))", note: "A row's end padding: the caret's margin, its slot and a gutter, kept in a row with no caret too, so the times line up." },
    { name: "--pattern-trace-name-fg", default: "var(--color-ink, black)", note: "A row with no disclosure; the summary's own colour is the disclosure's." },
    { name: "--pattern-trace-time-fg", default: "var(--color-muted, dimgray)" },
    { name: "--pattern-trace-done-fg", default: "var(--color-faint, darkgray)", note: "The check of a done step: quiet." },
    { name: "--pattern-trace-failed-fg", default: "var(--color-critical, indianred)" },
    { name: "--pattern-trace-stopped-fg", default: "var(--color-muted, dimgray)" },
    { name: "--pattern-trace-thinking-fg", default: "var(--color-muted, dimgray)", note: "The prose of a thinking step's panel." },
  ],
  a11y: {
    role: "list (the native ol; its markers are off)",
    name: "The page names the list (aria-label, as \"Steps\"). Each step's disclosure is named by its row: the summary's text, which holds the icon's label, the name, the outcome and the time. A running step is aria-busy=\"true\" on its li. The outcome is in the text (the icon's label and the badge's word), never the colour alone.",
    keys: ["Tab reaches each step's summary; Enter and Space open and close it (the disclosure's)"],
  },
  example: ALL,
  examples: [
    { title: "A step with no detail, running", markup: list(step('running', spinner, 'Running', 'search_files', '2s')) },
    { title: "A long name ellipsizes", markup: list(step('done', icon('check', 'Done'), 'Done', 'read_file_with_a_name_much_too_long_for_the_row_it_sits_in_at_any_width', '0.4s', '', code('trace-long'))) },
  ],
  notes: [
    "The caret is at the trailing end by the disclosure's own public properties, set on the disclosure (a pattern sets a listed public name on that component's tag and reaches into no part, L1): its caret-margin-inline is `auto` then one inset, and an auto margin beats the grid's justify-self; it rotates 0deg (down) closed and 180deg (up) open. ui-disclosure keeps its leading caret anywhere else.",
    "The rows touch (no gap): they are controls with a ground of their own under the pointer. A step with no detail takes the same height and ends as a summary, so the times line up.",
    "The kit has no stepper, so the avoid names tabs only to say that a person-driven process is not this pattern.",
  ],
  decisions: {
    'properties.--pattern-trace-thinking-fg': ['D156'],
    'notes.The caret is': ['D163'],
  },
});
