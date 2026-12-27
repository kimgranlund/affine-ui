// Tests of the audio pattern (kit/patterns/audio), L-084. A test loads its own CSS: kit/test/index.html links components only.
import { eq, test, mount, near, token } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/audio/audio.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('audio.css did not load')), { once: true });
  document.head.append(link);
});

const markup = (f, wrap = '') => `<div class="scope" style="font-size:${f}px;${wrap}"><audio id="a" class="audio" controls preload="none" aria-label="Clip"></audio></div>`;
const $ = (id) => document.getElementById(id);

for (const f of [10, 14, 22]) {
  await test(`pattern audio at ${f}px: as wide as its scope, radius --radius-control, no outline offset`, async () => {
    await mount(markup(f));
    const scope = $('a').parentElement, cs = getComputedStyle($('a'));
    near($('a').getBoundingClientRect().width, scope.getBoundingClientRect().width, 'width');
    near(parseFloat(cs.borderTopLeftRadius), token(scope, '--radius-control'), 'radius');
    eq(cs.outlineOffset, '0px', 'outline offset');
  });
}

await test('pattern audio: a public property set on an ancestor reaches it', async () => {
  await mount(markup(14, '--pattern-audio-radius: 5px'));
  eq(getComputedStyle($('a')).borderTopLeftRadius, '5px', 'radius');
});

await test('pattern audio: a hidden one is not displayed', async () => {
  await mount(markup(14));
  $('a').hidden = true;
  eq([getComputedStyle($('a')).display, $('a').getBoundingClientRect().height], ['none', 0], 'hidden');
});
