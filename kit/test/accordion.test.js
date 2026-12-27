// Tests of ui-accordion (kit/components/accordion), a sibling of the disclosure views (docs/loops/parity/plan.md, F3).
// Three members, so a wrong close lands on a member the right one leaves alone. Keys and the pointer are trusted, through drive.
import '../components/disclosure/disclosure.define.js';
import '../components/accordion/accordion.define.js';
import { BEFORECHANGE } from '../core/change.js';
import { eq, test, mount, drive, mid, press, near, token, until } from './harness.js';

const member = (t, open = false, inner = '') => `<ui-disclosure${open ? ' open' : ''}><h3><span data-part="summary">${t}</span></h3><div data-part="panel"><p>${t} text.</p>${inner}</div></ui-disclosure>`;
const three = (attrs = '', opens = [true, false, false]) => `<ui-accordion${attrs}>${['One', 'Two', 'Three'].map((t, i) => member(t, opens[i])).join('')}</ui-accordion>`;
const members = (el) => [...el.querySelectorAll(':scope > ui-disclosure')];
const opens = (el) => members(el).map((m) => m.open);
const summaryOf = (m) => m.querySelector('[data-part="summary"]');
/** Every beforechange, input and change heard on each member, as [index, type]. */
const hear = (el) => { const log = []; members(el).forEach((m, i) => { for (const t of [BEFORECHANGE, 'input', 'change']) m.addEventListener(t, (e) => { if (e.target === m) log.push([i, t]); }); }); return log; };

await test('ui-accordion geometry at 10, 14 and 22px: the members fill its width and touch, each summary H tall', async () => {
  for (const f of [10, 14, 22]) {
    const wrap = await mount(`<div class="scope" style="font-size:${f}px;width:30em">${three('', [false, false, false])}</div>`);
    const el = wrap.firstElementChild, H = token(wrap, '--control-height');
    const w = wrap.getBoundingClientRect(), rows = members(el).map((m) => m.getBoundingClientRect());
    near(el.getBoundingClientRect().width, w.width, `${f}px: as wide as its container`);
    rows.forEach((r, i) => {
      near(r.width, w.width, `${f}px: member ${i + 1} fills the width`);
      near(r.height, H, `${f}px: member ${i + 1}, closed, is one summary row`);
      if (i) near(r.top, rows[i - 1].bottom, `${f}px: member ${i + 1} starts where member ${i} ends`);
    });
  }
});

await test('ui-accordion: a click opens one member and closes the open one; the closed member fires nothing', async () => {
  const el = await mount(three());
  const log = hear(el), atInput = [];
  members(el)[2].addEventListener('input', () => atInput.push(opens(el)));
  eq(opens(el), [true, false, false], 'the first open at mount');
  await drive([{ click: mid(summaryOf(members(el)[2])) }]); await el.settled;
  eq(opens(el), [false, false, true], 'the third open, the first closed, the second left closed');
  eq(atInput, [[false, false, true]], 'at the third one\'s input the first is already closed');
  eq(log, [[2, BEFORECHANGE], [2, 'input'], [2, 'change']], 'only the third fired, once each');
});

await test('ui-accordion: Enter and Space on a summary close the others too', async () => {
  const el = await mount(three());
  summaryOf(members(el)[1]).focus();
  await press('Enter'); await el.settled;
  eq(opens(el), [false, true, false], 'Enter on the second');
  summaryOf(members(el)[2]).focus();
  await press('Space'); await el.settled;
  eq(opens(el), [false, false, true], 'Space on the third');
  await press('Space'); await el.settled;
  eq(opens(el), [false, false, false], 'Space again closes it; closing opens nothing');
});

await test('ui-accordion: with multiple, opening one closes nothing; turning multiple off keeps the first open one', async () => {
  const el = await mount(three(' multiple'));
  await drive([{ click: mid(summaryOf(members(el)[2])) }]); await el.settled;
  eq(opens(el), [true, false, true], 'multiple: the first stays open beside the third');
  members(el)[1].setOpen(true); await el.settled;
  eq(opens(el), [true, true, true], 'multiple: an action opens the second beside them');
  el.multiple = false; await el.settled;
  eq(opens(el), [true, false, false], 'multiple off: the first open one stays, the others close');
  members(el)[2].open = true; await el.settled;
  eq(opens(el), [false, false, true], 'after that, a property write on the third opens it and closes the first');
});

await test('ui-accordion: members already defined when it connects, and a reconnect, behave the same', async () => {
  const el = await mount(three());
  const host = el.parentElement;
  el.remove(); host.append(el); await el.settled;
  eq(opens(el), [true, false, false], 'reconnected: as it was');
  members(el)[2].open = true; await el.settled;
  eq(opens(el), [false, false, true], 'a property write on the third opens it and closes the first');
  await drive([{ click: mid(summaryOf(members(el)[1])) }]); await el.settled;
  eq(opens(el), [false, true, false], 'a click on the second');
  // Built by script: the members are upgraded before the accordion connects.
  const made = document.createElement('ui-accordion');
  made.innerHTML = ['One', 'Two', 'Three'].map((t, i) => member(t, i > 0)).join('');
  host.replaceChildren(made); await made.settled;
  eq(opens(made), [false, true, false], 'two open when it connects: the first of them stays');
  members(made)[0].setOpen(true); await made.settled;
  eq(opens(made), [true, false, false], 'an action on the first closes the second');
  // A caret of the author's: no member inserts one, so no childList record arrives at connect.
  const own = (t, o) => `<ui-disclosure${o ? ' open' : ''}><span data-part="caret">›</span><span data-part="summary">${t}</span><div data-part="panel"><p>${t}.</p></div></ui-disclosure>`;
  const carets = await mount(`<ui-accordion>${own('One', false)}${own('Two', true)}${own('Three', true)}</ui-accordion>`);
  eq(opens(carets), [false, true, false], 'parsed with two open, and nothing inserted: the first of them stays');
});

await test('ui-accordion: a refused beforechange opens nothing and closes nothing', async () => {
  const el = await mount(three());
  members(el)[2].addEventListener(BEFORECHANGE, (e) => e.preventDefault());
  await drive([{ click: mid(summaryOf(members(el)[2])) }]); await el.settled;
  eq(opens(el), [true, false, false], 'after a refused click');
  eq(members(el)[2].setOpen(true), false, 'a refused action returns false');
  await el.settled;
  eq(opens(el), [true, false, false], 'after a refused action');
});

await test('ui-accordion: a property write, an attribute, two open in the markup and a member added open', async () => {
  const el = await mount(three());
  const log = hear(el);
  members(el)[1].open = true; await el.settled;
  eq(opens(el), [false, true, false], 'a property write on the second closes the first');
  members(el)[2].setAttribute('open', ''); await el.settled;
  eq(opens(el), [false, false, true], 'the attribute on the third closes the second');
  eq(log, [], 'none of it fired an event on a member');
  const two = await mount(three('', [false, true, true]));
  eq(opens(two), [false, true, false], 'two open in the markup: the first of them stays open');
  two.insertAdjacentHTML('beforeend', member('Four', true)); await two.settled;
  eq(opens(two), [false, true, false, false], 'a member added open: the one already open stays');
});

await test('ui-accordion: a disclosure inside a member\'s panel is not a member', async () => {
  const el = await mount(`<ui-accordion>${member('One', true, member('Inner'))}${member('Two')}${member('Three')}</ui-accordion>`);
  const inner = members(el)[0].querySelector('[data-part="panel"] ui-disclosure');
  eq([members(el).length, opens(el), inner.open], [3, [true, false, false], false], 'three members; the inner one closed');
  await drive([{ click: mid(summaryOf(inner)) }]); await el.settled;
  eq([opens(el), inner.open], [[true, false, false], true], 'opening the inner one leaves its member open');
  await drive([{ click: mid(summaryOf(members(el)[1])) }]); await el.settled;
  eq([opens(el), inner.open], [[false, true, false], true], 'opening a member does not touch the inner one');
});

await test('ui-accordion: hidden, it draws nothing', async () => {
  const el = await mount(three());
  eq(el.getBoundingClientRect().height > 0, true, 'drawn');
  el.hidden = true;
  eq([el.getBoundingClientRect().height, getComputedStyle(el).display], [0, 'none'], 'hidden: display none');
});

await test('ui-accordion: Down, Up, Home and End move the focus between its own enabled, drawn summaries, stop at the ends, open nothing and scroll nothing; each summary stays a Tab stop', async () => {
  const el = await mount('<div><ui-accordion id="acc">' + member('One') + member('Two').replace('<ui-disclosure>', '<ui-disclosure disabled>') + member('Three', true, `<input id="in" aria-label="In"><ui-accordion>${member('Inner A')}${member('Inner B')}</ui-accordion>`) + member('Four').replace('<ui-disclosure>', '<ui-disclosure hidden>')
    + '<ui-disclosure><button data-part="summary">Five</button><div data-part="panel">Five</div></ui-disclosure></ui-accordion><div style="height:3000px"></div></div>');
  const acc = el.querySelector('#acc'), m = members(acc), s = m.map(summaryOf), log = hear(acc), at = () => { const t = document.activeElement; return t?.matches('[data-part="summary"]') ? t.textContent : t?.id; };
  // Each key alone, since a walk that comes back to the top ends at 0 whatever the page did on the way.
  scrollTo(0, 0); s[0].focus(); const moved = async (key) => { const y = scrollY; await press(key); await until(() => scrollY !== y, 250); return scrollY - y; };
  eq([await moved('ArrowDown'), at()], [0, 'Three'], 'the first Down moves the focus and not the page');
  await press('End'); eq([at(), await moved('ArrowDown'), at()], ['Five', 0, 'Five'], 'nor does a Down at the end'); eq(await moved('End'), 0, 'nor End there');
  s[0].focus(); scrollTo(0, 40); eq([await moved('ArrowUp'), at()], [0, 'One'], 'nor an Up at the start, the page scrolled a little'); scrollTo(0, 0);
  const walk = []; for (const key of ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'End', 'Home']) { await press(key); walk.push(at()); }
  eq(walk, ['Three', 'Five', 'Five', 'Three', 'One', 'One', 'Five', 'One'], 'past the disabled and the hidden, stopping at the ends');
  eq([opens(acc), log, scrollY], [[false, false, true, false, false], [], 0], 'nothing opened, no event, no scroll');
  eq([0, 2, 4].map((i) => s[i].tabIndex), [0, 0, 0], 'Tab stops');
  await press('Shift+ArrowDown'); eq(at(), 'One', 'a modifier: not its key');
  const inner = members(m[2].querySelector('ui-accordion')).map(summaryOf);
  inner[0].focus(); await press('ArrowDown'); eq(at(), 'Inner B', 'the accordion in a panel moves its own'); await press('ArrowDown'); eq(at(), 'Inner B', 'and stops at its end, not going on to the outer one\'s'); await press('Home'); eq(at(), 'Inner A', 'its own first');
  el.querySelector('#in').focus(); await press('ArrowDown', 'End'); eq(at(), 'in', 'a key in a panel is the panel\'s');
  s[2].addEventListener('keydown', (e) => e.preventDefault(), { once: true }); s[2].focus(); await press('ArrowDown'); eq(at(), 'Three', 'a key the page took');
  scrollTo(0, 0);
});
