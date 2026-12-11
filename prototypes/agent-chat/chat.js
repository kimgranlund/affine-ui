// The page's script. Sections: imports, scroll (pinning), stream, strip (states, look), turn actions, composer.
// ---- imports: icons first (nothing is fetched), then each define file the page uses ----
import './icons.js';
import { announce } from '../../kit/core/live.js';
import '../../kit/components/icon/icon.define.js';
import '../../kit/components/button/button.define.js';
import '../../kit/components/input/input.define.js';
import '../../kit/components/textarea/textarea.define.js';
import '../../kit/components/slider/slider.define.js';
import '../../kit/components/popover/popover.define.js';
import '../../kit/components/menu/menu.define.js';
import '../../kit/components/menu-item/menu-item.define.js';
import '../../kit/components/tooltip/tooltip.define.js';
import '../../kit/components/hover-card/hover-card.define.js';
import '../../kit/components/disclosure/disclosure.define.js';
import '../../kit/components/toggle-group/toggle-group.define.js';
import '../../kit/components/avatar/avatar.define.js';
import '../../kit/components/image/image.define.js';
import '../../kit/components/list/list.define.js';
import '../../kit/blocks/composer/composer.define.js';
import '../../kit/shells/app/app.define.js';

const $ = (id) => document.getElementById(id);
const feed = $('feed'), jump = $('jump'), stop = $('stop'), composer = $('composer'), chips = $('chips');
const root = document.documentElement;

// ---- scroll: keep the bottom in view unless the reader scrolled up, then offer Jump to latest ----
let pinned = true;
// The page scrolls (D164), so the end is the document's.
const page = document.scrollingElement;
const atEnd = () => page.scrollHeight - page.scrollTop - page.clientHeight < 24;
const toEnd = () => { page.scrollTo({ top: page.scrollHeight, behavior: 'instant' }); };
const follow = () => { if (pinned) toEnd(); else jump.hidden = false; };
addEventListener('scroll', () => { pinned = atEnd(); if (pinned) jump.hidden = true; });
jump.addEventListener('click', () => { pinned = true; jump.hidden = true; toEnd(); });

// ---- stream: an assistant turn that grows a word at a time, with Stop ----
const REPLY = 'Here is the fix in full. The loop now adds each unit to the total instead of replacing it, so one hour thirty minutes is 5400 seconds in every engine. I also added a test for the three inputs in the table above and ran the suite again: 15 of 15 pass. Nothing outside src/duration.js changed.'.split(' ');
let timer = 0, streaming = false;
const turn = (role) => {
  const a = document.createElement('article');
  a.className = `turn ${role}`; a.setAttribute('aria-label', role === 'user' ? 'You' : 'Assistant');
  if (role === 'agent') a.innerHTML = '<ui-avatar size="sm" aria-label="Assistant"><span data-part="fallback">C</span></ui-avatar><div class="body"><p></p></div>';
  else a.innerHTML = '<div class="bubble"><p></p></div>';
  feed.append(a);
  return a;
};
const addUser = (text) => { const a = turn('user'); a.querySelector('p').textContent = text; follow(); };
const endStream = (why) => {
  clearInterval(timer); streaming = false; stop.hidden = true; feed.removeAttribute('aria-busy');
  const body = feed.lastElementChild.querySelector('.body');
  body.append($('tpl-actions').content.cloneNode(true));
  follow(); announce(why === 'stopped' ? 'Reply stopped' : 'Reply finished');
};
const stream = () => {
  if (streaming) return;
  if (feed.dataset.state && feed.dataset.state !== 'chat') setState('chat');
  streaming = true; stop.hidden = false; feed.setAttribute('aria-busy', 'true');
  const p = turn('agent').querySelector('p'); let i = 0;
  timer = setInterval(() => {
    p.textContent += (i ? ' ' : '') + REPLY[i++]; follow();
    if (i >= REPLY.length) endStream('done');
  }, 60);
  follow();
};
stop.addEventListener('click', () => endStream('stopped'));
$('stream').addEventListener('click', stream);

// ---- strip: conversation state, dark, material and width ----
const holders = [...feed.children];
function setState(s) {
  feed.querySelectorAll('.placeholder').forEach((n) => n.remove());
  $('offline').hidden = s !== 'offline';
  feed.dataset.state = s === 'offline' ? 'chat' : s;
  if (s === 'empty' || s === 'loading') { const d = document.createElement('div'); d.className = 'placeholder'; d.append($(`tpl-${s}`).content.cloneNode(true)); feed.append(d); }
  $('state').value = s; pinned = true;
}
$('state').addEventListener('change', (e) => setState(e.target.value));
$('new-chat').addEventListener('click', () => setState('empty'));
$('look').addEventListener('change', (e) => {
  const on = new Set(e.target.values ?? []);
  root.dataset.theme = on.has('dark') ? 'dark' : 'light';
  if (on.has('physical')) root.dataset.material = 'physical'; else delete root.dataset.material;
  $('stage').classList.toggle('narrow', on.has('narrow'));
});

// ---- turn actions: copy a code block, vote, retry ----
document.addEventListener('click', (e) => {
  const copy = e.target.closest('[data-copy]');
  if (copy) navigator.clipboard?.writeText(copy.closest('figure').querySelector('[data-part="code"]').textContent);
  const vote = e.target.closest('[data-vote]');
  if (vote) { const pair = [...vote.parentElement.querySelectorAll('[data-vote]')]; for (const b of pair) b.setAttribute('aria-pressed', String(b === vote && b.getAttribute('aria-pressed') !== 'true')); }
  if (e.target.closest('#retry-patch')) stream();
});

// ---- composer: submit adds a user turn and starts a stream; the files tool adds a chip ----
composer.addEventListener('submit', (e) => { addUser(e.detail.text); chips.replaceChildren(); stream(); });
composer.addEventListener('tool', (e) => {
  if (e.detail.value !== 'files') return;
  const c = document.createElement('span'); c.className = 'tag chip-file';
  c.innerHTML = '<ui-icon name="file" size="sm"></ui-icon>notes.txt<ui-button variant="quiet" size="sm" aria-label="Remove notes.txt"><ui-icon name="x" size="sm"></ui-icon></ui-button>';
  c.querySelector('ui-button').addEventListener('click', () => c.remove());
  chips.append(c);
});
toEnd();
