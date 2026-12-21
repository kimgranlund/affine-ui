// Tests of the trace pattern (kit/patterns/trace), the chat plan's step 10 (L-360).
// A test loads its own CSS: kit/test/index.html links components only. The disclosure's turn is set to 0s so a read of the caret's rotation is its end value.
import '../components/disclosure/disclosure.define.js';
import { eq, test, mount } from './harness.js';

for (const href of ['../components/icon/icon.css', '../components/spinner/spinner.css', '../components/disclosure/disclosure.css', '../patterns/badge/badge.css', '../patterns/trace/trace.css']) {
  await new Promise((resolve, reject) => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
    link.addEventListener('load', resolve, { once: true });
    link.addEventListener('error', () => reject(new Error(`${href} did not load`)), { once: true });
    document.head.append(link);
  });
}

const LONG = 'a_tool_name_that_is_much_too_long_for_the_row_it_sits_in_at_any_width_at_all_and_runs_on_and_on_and_on';
const icon = (id) => `<ui-icon id="${id}" data-part="icon" name="check" aria-label="Done"></ui-icon>`;
const parts = ({ name = 'read_file', outcome = '', time = '0.4s', ic = icon('i') } = {}) => `${ic}<span id="n" data-part="name">${name}</span>${outcome}<span id="t" data-part="time">${time}</span>`;
const BADGE = '<span id="o" class="badge" data-part="outcome" data-tone="critical">Failed</span>';
const step = ({ progress = 'done', open = false, detail = '<p id="d">The detail of the step.</p>', ...p } = {}) => `<li id="li" data-progress="${progress}"${progress === 'running' ? ' aria-busy="true"' : ''}>${detail
  ? `<ui-disclosure id="u"${open ? ' open' : ''}><span id="s" data-part="summary">${parts(p)}</span><div id="p" data-part="panel">${detail}</div></ui-disclosure>`
  : `<div id="s" data-part="row">${parts(p)}</div>`}</li>`;
const markup = (f, inner, { width = 360, dir = 'ltr', attrs = '' } = {}) => `<div class="scope" dir="${dir}" style="font-size:${f}px;--disclosure-duration:0s"><div id="w" style="width:${width}px"><ol id="ol" class="trace" ${attrs}>${inner}</ol></div></div>`;
const $ = (id) => document.getElementById(id);
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.01)) throw new Error(`${what}: expected ${b}, got ${a}`); };
// A text range ends on the engine's text advance, not on a box edge: WebKit lays glyphs out in 1/64px steps, so a range edge reads up to one layout unit off the exact length.
const LAYOUT_UNIT = 1 / 64;
const nearText = (a, b, what) => { if (!(Math.abs(a - b) <= LAYOUT_UNIT)) throw new Error(`${what}: expected ${b}, got ${a} (to one layout unit, 1/64px)`); };
const textLeft = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().left; };
const mid = (el) => { const b = el.getBoundingClientRect(); return b.top + b.height / 2; };
const R = (id) => $(id).getBoundingClientRect();
const caret = () => $('u').querySelector(':scope > [data-part="caret"]');
const scopeOf = () => $('w').parentElement;
const turn = (el) => { const r = getComputedStyle(el).rotate; return r === 'none' ? 0 : parseFloat(r); };
const probe = (v) => { const i = document.createElement('i'); i.style.color = v; $('w').append(i); const c = getComputedStyle(i).color; i.remove(); return c; };

for (const f of [10, 14, 22]) {
  await test(`pattern trace at ${f}px: a row is H tall; the icon, name, badge, time and caret are centred on it`, async () => {
    await mount(markup(f, step({ progress: 'failed', outcome: BADGE })));
    const H = token(scopeOf(), '--control-height'), s = R('s');
    near(s.height, H, 'summary height');
    for (const id of ['i', 'n', 'o', 't']) near(mid($(id)), s.top + H / 2, `${id} centre`);
    near(mid(caret()), s.top + H / 2, 'caret centre');
    await mount(markup(f, step({ progress: 'failed', outcome: BADGE, detail: '' })));
    near(R('s').height, H, 'a row with no detail is H tall too');
    for (const id of ['i', 'n', 'o', 't']) near(mid($(id)), R('s').top + H / 2, `row ${id} centre`);
  });
}

for (const f of [10, 14, 22]) {
  await test(`pattern trace at ${f}px: the caret is one margin from the trailing end, down closed and up open; rtl mirrors`, async () => {
    for (const dir of ['ltr', 'rtl']) {
      await mount(markup(f, step(), { dir }));
      const M = token(scopeOf(), '--control-margin'), S = token(scopeOf(), '--control-slot'), s = R('s'), c = caret().getBoundingClientRect();
      near(c.width, S, `${dir} caret slot`);
      if (dir === 'ltr') near(s.right - c.right, M, 'ltr: caret one margin from the end');
      else near(c.left - s.left, M, 'rtl: caret one margin from the end (the left)');
      const t = R('t');
      eq(dir === 'ltr' ? t.right <= c.left + 0.01 : t.left >= c.right - 0.01, true, `${dir}: the time ends before the caret`);
      eq(Math.abs(turn(caret())), 0, `${dir}: closed points down`);
      $('u').open = true;
      await $('u').settled;
      eq(Math.abs(turn(caret())), 180, `${dir}: open points up`);
    }
  });
}

for (const f of [10, 14, 22]) {
  await test(`pattern trace at ${f}px: the detail starts where the name's text starts`, async () => {
    for (const dir of ['ltr', 'rtl']) {
      await mount(markup(f, step({ open: true }), { dir }));
      const d = document.createRange(); d.selectNodeContents($('d'));
      const dr = d.getBoundingClientRect(), nr = document.createRange(); nr.selectNodeContents($('n'));
      const nb = nr.getBoundingClientRect();
      nearText(dir === 'ltr' ? dr.left : dr.right, dir === 'ltr' ? nb.left : nb.right, `${dir}: detail text start equals the name's text start`);
    }
    await mount(markup(f, step({ open: true }), {}));
    const M = token(scopeOf(), '--control-margin'), S = token(scopeOf(), '--control-slot'), G = token(scopeOf(), '--control-gutter');
    nearText(textLeft($('n')) - R('s').left, M + S + G, 'the name starts a margin, a slot and a gap in');
  });
}

for (const f of [10, 14, 22]) {
  await test(`pattern trace at ${f}px: a long name ellipsizes; the time, the badge and the caret keep their width`, async () => {
    await mount(markup(f, step({ name: 'x', outcome: BADGE, time: '12 min ago' })));
    const time = R('t').width, badge = R('o').width, caretW = caret().getBoundingClientRect().width, H = R('s').height, iconW = R('i').width;
    await mount(markup(f, step({ name: LONG, outcome: BADGE, time: '12 min ago' })));
    eq(getComputedStyle($('n')).textOverflow, 'ellipsis', 'ellipsis');
    eq($('n').scrollWidth > $('n').clientWidth, true, 'the name is cut');
    near(R('t').width, time, 'time width');
    near(R('o').width, badge, 'badge width');
    near(R('i').width, iconW, 'icon width');
    near(caret().getBoundingClientRect().width, caretW, 'caret width');
    near(R('s').height, H, 'still one row tall');
    eq(R('n').right <= R('o').left + 0.01, true, 'the name ends before the badge');
    eq(R('t').right <= caret().getBoundingClientRect().left + 0.01, true, 'the time ends before the caret');
  });
}

await test('pattern trace: each progress shows its icon, its colour; running is a spinner and aria-busy; a row with no detail has no caret', async () => {
  const sp = '<ui-spinner id="i" data-part="icon" aria-label="Running"></ui-spinner>';
  const cases = [['done', '--color-faint'], ['failed', '--color-critical'], ['stopped', '--color-muted']];
  for (const [progress, role] of cases) {
    await mount(markup(14, step({ progress })));
    eq(getComputedStyle($('i')).color, probe(`var(${role})`), `${progress} icon colour`);
    eq($('li').getAttribute('data-progress'), progress, progress);
  }
  await mount(markup(14, step({ progress: 'running', ic: sp, detail: '' })));
  eq($('li').getAttribute('aria-busy'), 'true', 'running is aria-busy');
  eq($('i').localName, 'ui-spinner', 'running shows the spinner');
  near(R('i').width, token(scopeOf(), '--control-slot'), 'the spinner is one slot');
  eq($('s').querySelector('[data-part="caret"]'), null, 'no caret without detail');
  eq(getComputedStyle($('ol')).listStyleType, 'none', 'no markers');
  // The time of a row with no caret lines up with the time of a row with one.
  await mount(markup(14, step({ progress: 'done' }).replace('id="li"', 'id="l1"').replace(/id="(i|n|t|s|u|p|d)"/g, 'id="a$1"') + step({ progress: 'running', ic: sp, detail: '' })));
  near(R('at').right, R('t').right, 'times line up');
});

await test('pattern trace: a thinking step opens to muted prose', async () => {
  await mount(markup(14, step({ open: true, detail: '<div id="d" class="prose" data-tone="muted"><p>Thinking.</p></div>' })));
  eq(getComputedStyle($('d')).color, probe('var(--color-muted)'), 'muted prose');
});

await test('pattern trace: a hidden root, step and part are display none and take no height', async () => {
  await mount(markup(14, step(), { attrs: 'hidden' }));
  eq([getComputedStyle($('ol')).display, R('ol').height], ['none', 0], 'hidden root');
  await mount(markup(14, step({ detail: '' })));
  $('li').hidden = true;
  eq([getComputedStyle($('li')).display, R('li').height], ['none', 0], 'hidden step');
  $('li').hidden = false;
  for (const id of ['i', 'n', 't']) {
    $(id).hidden = true;
    eq([getComputedStyle($(id)).display, R(id).height], ['none', 0], `hidden ${id}`);
  }
  near(R('s').height, token(scopeOf(), '--control-height'), 'the row stays H tall');
  $('s').hidden = true;
  eq([getComputedStyle($('s')).display, R('s').height], ['none', 0], 'hidden row');
});

await test('pattern trace: a public property set on an ancestor reaches it', async () => {
  await mount(`<div class="scope" style="font-size:14px;--pattern-trace-height:50px;--pattern-trace-inset:9px"><div id="w" style="width:300px"><ol id="ol" class="trace">${step({ detail: '' })}</ol></div></div>`);
  eq([R('s').height, R('i').left - R('s').left], [50, 9], 'set properties');
});
