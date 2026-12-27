// The chat page: its define imports, the answer written by renderProse, a reply that streams in on a timer, Stop, the queue and the files chip. Its look is in chat.html.
import './icons.js';
import { renderProse } from '../kit/core/prose.js';
import { copyCode } from '../kit/core/copy.js';
import '../kit/components/icon/icon.define.js';
import '../kit/components/button/button.define.js';
import '../kit/components/avatar/avatar.define.js';
import '../kit/components/disclosure/disclosure.define.js';
import '../kit/components/spinner/spinner.define.js';
import '../kit/components/list/list.define.js';
import '../kit/blocks/composer/composer.define.js';
import '../kit/blocks/transcript/transcript.define.js';
import '../kit/shells/app/app.define.js';

const $ = (id) => document.getElementById(id);
const feed = $('feed'), transcript = $('transcript'), composer = $('composer'), dock = $('dock');

// ---- the answer: Markdown the page holds, written once by renderProse ----
const ANSWER = [
  'The parser keeps only the *last* unit it sees, so `1h30m` reads as 30 minutes in one place and 90 in another. Three things to know:',
  '',
  '- The loop assigns instead of adding, so one unit survives.',
  '- Your machine runs Node 22, where the units come back in order.',
  '- CI pins another engine, so the bug shows only there.',
  '',
  'The loop, as it is, with the [regex notes](https://example.com/regex) on `matchAll`:',
  '',
  '```js',
  'export function parseDuration(text) {',
  '  let total = 0;',
  '  for (const [, n, unit] of text.matchAll(/(\\d+)([hms])/g)) {',
  '    total = Number(n) * UNITS[unit];',
  '  }',
  '  return total;',
  '}',
  '```',
  '',
  '| Input | Expected | Received |',
  '| --- | ---: | ---: |',
  '| `1h30m` | 5400 | 90 |',
  '| `2h` | 7200 | 7200 |',
  '| `45s` | 45 | 45 |',
  '',
  '### What is left',
  '',
  '- [x] Reproduce it on Node 22',
  '- [ ] Add the units, and ~~pin Node~~ test on both versions',
].join('\n');
renderProse($('answer'), ANSWER, { idPrefix: 'answer' });

// The code figures written by hand (the trace's) copy as the renderer's own do.
for (const figure of document.querySelectorAll('.trace figure.code')) figure.querySelector('[data-part="action"]')?.addEventListener('click', () => copyCode(figure));

// ---- the reply: a fixed source, written a few characters at a time ----
const REPLY = [
  'Done: the loop now **adds** each unit, so `1h30m` is 5400 seconds in every engine.',
  '',
  '- The exported name and its signature are the same.',
  '- The three inputs in the table pass, and so do the other 11 tests.',
  '',
  '```js',
  'total += Number(n) * UNITS[unit];',
  '```',
].join('\n');
const STEP = 6, EVERY = 50;
let timer = 0, shown = 0, count = 0, prose = null;

const addPerson = (text) => {
  const turn = document.createElement('article'), body = document.createElement('div'), p = document.createElement('p');
  turn.className = 'turn'; turn.dataset.from = 'person'; turn.setAttribute('aria-label', 'You said');
  body.dataset.part = 'body'; p.textContent = text; body.append(p); turn.append(body); feed.append(turn);
};
const addAgent = () => {
  const turn = document.createElement('article'), avatar = document.createElement('ui-avatar'), fallback = document.createElement('span'), body = document.createElement('div'), div = document.createElement('div');
  turn.className = 'turn'; turn.dataset.from = 'agent'; turn.setAttribute('aria-label', 'Assistant said');
  avatar.dataset.part = 'avatar'; avatar.setAttribute('aria-label', 'Assistant'); fallback.dataset.part = 'fallback'; fallback.textContent = 'A'; avatar.append(fallback);
  body.dataset.part = 'body'; div.className = 'prose'; div.id = `reply-${++count}`; body.append(div); turn.append(avatar, body); feed.append(turn);
  return div;
};
const finish = (outcome) => {
  clearInterval(timer); timer = 0;
  transcript.end(outcome);
  composer.busy = false; // a text queued by Enter goes now: the composer fires `submit`
};
const stream = () => {
  prose = addAgent(); shown = 0;
  transcript.busy = true; composer.busy = true;
  timer = setInterval(() => {
    shown = Math.min(REPLY.length, shown + STEP);
    renderProse(prose, REPLY.slice(0, shown), { idPrefix: prose.id });
    if (shown >= REPLY.length) finish('done');
  }, EVERY);
};
composer.addEventListener('submit', (e) => { addPerson(e.detail.text); composer.querySelector('[data-part="attachments"]')?.replaceChildren(); stream(); });
composer.addEventListener('stop', () => { if (timer) finish('stopped'); });

// ---- the files tool: a chip in the composer's attachments, with its remove button ----
composer.addEventListener('tool', (e) => {
  if (e.detail.value !== 'files') return;
  const box = composer.querySelector('[data-part="attachments"]'); // written in the markup and kept: the block watches it, and its CSS hides it while it holds no chip
  const chip = document.createElement('span'), media = document.createElement('ui-icon'), name = document.createElement('span'), remove = document.createElement('button'), x = document.createElement('ui-icon');
  chip.className = 'chip'; media.dataset.part = 'media'; media.setAttribute('name', 'file'); name.dataset.part = 'name'; name.textContent = 'notes.txt';
  remove.type = 'button'; remove.dataset.part = 'remove'; remove.setAttribute('aria-label', 'Remove notes.txt'); x.setAttribute('name', 'x'); remove.append(x);
  remove.addEventListener('click', () => chip.remove());
  chip.append(media, name, remove); box.append(chip);
});

// ---- the dock: the jump button sits above it, by its measured height ----
new ResizeObserver(() => transcript.style.setProperty('--block-transcript-jump-offset', `calc(${dock.getBoundingClientRect().height}px + var(--control-margin))`)).observe(dock);
document.scrollingElement.scrollTo({ top: document.scrollingElement.scrollHeight, behavior: 'instant' });
