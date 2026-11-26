// Tests of the status pattern (kit/patterns/status). Lane L4 of the pages plan. A test loads its own CSS; every expected colour is a probe of its token.
import { eq, test, mount } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/status/status.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('status.css did not load')), { once: true });
  document.head.append(link);
});

const $ = (id) => document.getElementById(id);
const markup = (f, extra = '') => `<div class="scope" id="w" style="font-size:${f}px;${extra}"><span class="status" id="a" data-status="stable">stable</span> <span class="status" id="b" data-status="experimental">experimental</span> <span class="status" id="c">none</span> <span class="status" id="d" data-status="other">other</span></div>`;
const role = (at, name) => { const i = document.createElement('i'); i.style.color = `var(${name})`; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
const mark = (id) => getComputedStyle($(id), '::before');

for (const f of [10, 14, 22]) {
  await test(`pattern status at ${f}px: a circle and a no-break space before the word, no length of its own, in the text's own size`, async () => {
    await mount(`<div class="scope" id="w" style="font-size:${f}px"><p id="p" style="margin:0">Name <span class="status" id="a" data-status="experimental">experimental</span></p><p id="q" style="margin:0">Name <span id="plain">experimental</span></p></div>`);
    const s = getComputedStyle($('a')), m = mark('a');
    eq([m.content.replace(/ \/ ""$/, ''), s.fontSize === getComputedStyle($('plain')).fontSize, s.paddingLeft + s.paddingRight + s.marginLeft + s.marginRight + s.borderLeftWidth + s.borderRightWidth, m.paddingLeft + m.marginLeft + m.marginRight + m.paddingRight], ['"● "', true, '0px0px0px0px0px0px', '0px0px0px0px'], 'content, size, no padding, margin or border on the word or the circle');
    eq($('p').getBoundingClientRect().height, $('q').getBoundingClientRect().height, 'a line with a status is as tall as a plain line');
    eq([s.boxShadow, s.display], ['none', 'inline'], 'no shadow, inline');
  });
}

for (const scheme of ['light', 'dark']) {
  await test(`pattern status in ${scheme}: stable is muted in word and circle, experimental an accent circle and an ink word, an unknown value is stable`, async () => {
    await mount(markup(14, `color-scheme:${scheme}`));
    const w = $('w'), c = (id) => [getComputedStyle($(id)).color, mark(id).color];
    const muted = role(w, '--color-muted');
    eq([c('a'), c('b'), c('c'), c('d')], [[muted, muted], [role(w, '--color-ink'), role(w, '--color-accent')], [muted, muted], [muted, muted]], 'word and circle colours');
    eq(role(w, '--color-accent') !== muted, true, 'the experimental circle differs from the stable one');
    const own = getComputedStyle($('b')).color;
    w.style.colorScheme = scheme === 'dark' ? 'light' : 'dark';
    eq(role(w, '--color-ink') !== own, true, 'the other scheme has another ink, so the word was read in its own scheme (the accent is Blue 9 in both, D79)');
  });
}

await test('pattern status: the word does not wrap from its circle, and hidden takes no space', async () => {
  await mount(markup(14));
  eq(getComputedStyle($('b')).whiteSpace, 'nowrap', 'no wrap');
  $('b').hidden = true;
  eq([getComputedStyle($('b')).display, $('b').getBoundingClientRect().height], ['none', 0], 'hidden');
});

await test('pattern status: a public --pattern-status-* property on an ancestor reaches it', async () => {
  await mount(markup(14, '--pattern-status-fg:rgb(1, 2, 3);--pattern-status-mark-fg:rgb(4, 5, 6);--pattern-status-experimental-fg:rgb(7, 8, 9);--pattern-status-experimental-mark-fg:rgb(10, 11, 12)'));
  eq([getComputedStyle($('a')).color, mark('a').color, getComputedStyle($('b')).color, mark('b').color], ['rgb(1, 2, 3)', 'rgb(4, 5, 6)', 'rgb(7, 8, 9)', 'rgb(10, 11, 12)'], 'properties');
});
