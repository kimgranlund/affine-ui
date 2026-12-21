// The demo on a narrow screen: at 380px, with 14 and 22px text, the page never scrolls sideways (WCAG 1.4.10, reflow).
// An iframe 380px wide loads /demo/ (srcdoc with <base href="/demo/">, as agent-demo.test.js does) and sets the root's font size, as a reader's text size does.
// What no narrow line can hold (a calendar, a six-box code) scrolls inside its own box (`.wide` in demo/index.html); the page itself must not.
import { eq, test } from './harness.js';

const html = await (await fetch('/demo/')).text();
const frame = Object.assign(document.createElement('iframe'), { srcdoc: html.replace(/<head>/i, `<head><base href="${new URL('/demo/', location.href).href}">`) });
frame.style.cssText = 'position:fixed;left:0;top:0;width:380px;height:800px;border:0;opacity:0;pointer-events:none';
const loaded = new Promise((r) => frame.addEventListener('load', r, { once: true }));
document.body.append(frame);
await loaded;
const win = /** @type {any} */ (frame.contentWindow), doc = /** @type {Document} */ (frame.contentDocument);
const frames = (n = 3) => new Promise((r) => { const step = () => (--n ? win.requestAnimationFrame(step) : r()); win.requestAnimationFrame(step); });
for (const tag of ['ui-calendar', 'ui-otp', 'ui-field', 'ui-button', 'block-composer']) await win.customElements.whenDefined(tag);

/** What sticks out past the window's right edge with no ancestor that scrolls or clips it: the outermost such boxes, named by their section. */
const sticking = () => {
  const root = doc.documentElement, edge = root.clientWidth;
  const free = (e) => { for (let a = e.parentElement; a && a !== doc.body; a = a.parentElement) if (win.getComputedStyle(a).overflowX !== 'visible') return false; return true; };
  const out = [...doc.body.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > edge + 0.5 && free(e); });
  return out.filter((e) => !out.includes(e.parentElement)).map((e) => `${e.localName}${e.id ? '#' + e.id : ''} in #${e.closest('section')?.id ?? '?'} to ${Math.round(e.getBoundingClientRect().right)}px`);
};

for (const size of [14, 22]) {
  await test(`demo: at 380px with ${size}px text the page does not scroll sideways; what a line cannot hold scrolls in its own box`, async () => {
    doc.documentElement.style.fontSize = `${size}px`;
    await frames();
    const root = doc.documentElement;
    eq({ width: root.scrollWidth, out: sticking() }, { width: root.clientWidth, out: [] }, `the page at ${size}px text`);
  });
}
doc.documentElement.style.fontSize = '';
frame.remove();
