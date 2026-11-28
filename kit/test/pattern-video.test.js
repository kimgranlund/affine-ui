// Tests of the video pattern (kit/patterns/video), L-084. A test loads its own CSS: kit/test/index.html links components only.
import { eq, test, mount } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/video/video.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('video.css did not load')), { once: true });
  document.head.append(link);
});

const markup = (f, wrap = '') => `<div class="scope" style="font-size:${f}px;${wrap}"><video id="v" class="video" controls preload="none" aria-label="Clip"></video></div>`;
const $ = (id) => document.getElementById(id);
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };

for (const f of [10, 14, 22]) {
  await test(`pattern video at ${f}px: as wide as its scope, 16 to 9, radius --surface-radius, no outline offset`, async () => {
    await mount(markup(f));
    const scope = $('v').parentElement, v = $('v'), r = v.getBoundingClientRect(), cs = getComputedStyle(v);
    near(r.width, scope.getBoundingClientRect().width, 'width');
    near(r.height, r.width * 9 / 16, 'height by aspect ratio');
    near(parseFloat(cs.borderTopLeftRadius), token(scope, '--surface-radius'), 'radius');
    eq(cs.outlineOffset, '0px', 'outline offset');
  });
}

await test('pattern video: the track ground, and a public property set on an ancestor reaches it', async () => {
  await mount(markup(14));
  const scope = $('v').parentElement, i = document.createElement('i');
  i.style.color = 'var(--color-track)'; scope.append(i);
  eq(getComputedStyle($('v')).backgroundColor, getComputedStyle(i).color, 'track');
  await mount(markup(14, '--pattern-video-bg: rgb(1, 2, 3); --pattern-video-radius: 5px; --pattern-video-aspect-ratio: 2 / 1'));
  const cs = getComputedStyle($('v')), r = $('v').getBoundingClientRect();
  eq([cs.backgroundColor, cs.borderTopLeftRadius], ['rgb(1, 2, 3)', '5px'], 'bg, radius');
  near(r.height, r.width / 2, 'aspect ratio 2 / 1');
});

await test('pattern video: a focused video draws the ring at no offset; a hidden one is not displayed', async () => {
  await mount(markup(14));
  $('v').focus();
  eq(getComputedStyle($('v')).outlineOffset, '0px', 'offset');
  $('v').hidden = true;
  eq([getComputedStyle($('v')).display, $('v').getBoundingClientRect().height], ['none', 0], 'hidden');
});
