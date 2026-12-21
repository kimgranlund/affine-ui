// Tests of ui-tab (kit/components/tab), inside a ui-tabs (kit/test/tabs.test.js has the keys, clicks and selection). Lengths are probes of their tokens.
import '../components/tabs/tabs.define.js';
import '../components/tab/tab.define.js';
import '../components/tab-panel/tab-panel.define.js';
import { eq, test, mount, color } from './harness.js';

const set = (attrs = '') => `<ui-tabs aria-label="Settings" value="general"${attrs}><div data-part="list"><ui-tab value="general">General</ui-tab><ui-tab value="privacy">Privacy</ui-tab><ui-tab value="billing">Billing</ui-tab></div><ui-tab-panel value="general">g</ui-tab-panel><ui-tab-panel value="privacy">p</ui-tab-panel><ui-tab-panel value="billing">b</ui-tab-panel></ui-tabs>`;
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const abs = (path) => new URL(path, import.meta.url).href;

await test('ui-tab geometry at 10, 14 and 22px: H tall, its text two margins from each end, the control radius', async () => {
  for (const f of [10, 14, 22]) {
    const wrap = await mount(`<div class="scope" style="font-size:${f}px;width:40em">${set()}</div>`);
    const t = wrap.querySelector('ui-tab'), r = t.getBoundingClientRect();
    const range = document.createRange(); range.selectNodeContents(t); const text = range.getBoundingClientRect();
    const H = token(wrap, '--control-height'), E = token(wrap, '--control-text-edge');
    near(r.height, H, `${f}px: H tall`);
    near(text.left - r.left, E, `${f}px: text from the start`);
    near(r.right - text.right, E, `${f}px: text from the end`);
    near(parseFloat(getComputedStyle(t).borderTopLeftRadius), token(wrap, '--radius-control'), `${f}px: the radius`);
    near(parseFloat(getComputedStyle(t).fontSize), token(wrap, '--type-body'), `${f}px: body text`);
  }
});

await test('ui-tab: selected, it takes the tint and the ink; not selected, the muted colour; disabled, dimmed', async () => {
  const el = await mount(set());
  const [g, p] = el.querySelectorAll('ui-tab');
  eq([g.matches(':state(selected)'), p.matches(':state(selected)'), g.getAttribute('aria-selected'), p.getAttribute('aria-selected')], [true, false, 'true', 'false'], 'states and aria-selected');
  eq([getComputedStyle(g).backgroundColor, getComputedStyle(g).color, getComputedStyle(p).color], [color('var(--color-tint)'), color('var(--color-ink)'), color('var(--color-muted)')], 'the colours');
  eq(getComputedStyle(p).backgroundColor, 'rgba(0, 0, 0, 0)', 'no ground when not selected');
  p.disabled = true; await el.settled;
  eq([p.matches(':state(disabled)'), p.getAttribute('aria-disabled'), getComputedStyle(p).opacity], [true, 'true', '0.45'], 'disabled');
});

await test('ui-tab: hidden, it draws nothing', async () => {
  const el = await mount(set());
  const p = el.querySelectorAll('ui-tab')[1];
  p.hidden = true;
  eq([getComputedStyle(p).display, p.getBoundingClientRect().width], ['none', 0], 'display none');
});

await test('ui-tab: outside a ui-tabs it writes no aria-selected and is not selected', async () => {
  const t = await mount('<ui-tab value="a">A</ui-tab>');
  eq([t.internals.role, t.hasAttribute('aria-selected'), t.matches(':state(selected)')], ['tab', false, false], 'a bare tab');
});

// The text size is the tab's own: with the token files, a larger text around the tabs gives it none; without them its em fallbacks follow that text.
const frameOf = async (wrapStart, wrapEnd, tokens) => {
  const sheets = [...(tokens ? ['geometry', 'color', 'motion'].map((n) => `../../tokens/tokens.${n}.css`).concat('../../tokens/reset.css') : []), ...['tabs/tabs', 'tab/tab', 'tab-panel/tab-panel'].map((n) => `../components/${n}.css`)];
  const scripts = ['tabs/tabs', 'tab/tab', 'tab-panel/tab-panel'].map((n) => `<script type="module" src="${abs(`../components/${n}.define.js`)}"></script>`).join('');
  const f = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${sheets.map((h) => `<link rel="stylesheet" href="${abs(h)}">`).join('')}${scripts}<body style="margin:0"><div class="scope" style="font-size:16px;width:600px">${wrapStart}${set()}${wrapEnd}</div>` });
  f.style.cssText = 'width:800px;height:300px;border:0;display:block';
  await new Promise((resolve) => { f.addEventListener('load', resolve, { once: true }); document.getElementById('stage').append(f); });
  const d = f.contentDocument, w = f.contentWindow;
  await w.customElements.whenDefined('ui-tab');
  const el = d.querySelector('ui-tabs'); await el.settled;
  const t = d.querySelector('ui-tab'), r = t.getBoundingClientRect();
  const st = w.getComputedStyle(t);
  const out = { height: r.height, paddingStart: parseFloat(st.paddingLeft), paddingTop: parseFloat(st.paddingTop), radius: parseFloat(st.borderTopLeftRadius), fontSize: parseFloat(st.fontSize) };
  f.remove();
  return out;
};
await test('ui-tab: its fallbacks lay it out as the tokens do at 16px; with the tokens a larger text around it gives it no size', async () => {
  const withTokens = await frameOf('', '', true), without = await frameOf('', '', false);
  eq([withTokens.height, withTokens.fontSize], [38, 16], 'with the tokens: 38 tall in 16px type');
  eq(without, withTokens, 'without the tokens: the same box');
  const big = ['<div style="font-size:1.5em;font-weight:700">', '</div>'];
  eq(await frameOf(...big, true), withTokens, 'with the tokens: inside 24px text, the same box');
  // Without the tokens every fallback is in em, so it scales with the text around, as every headless fallback does (D23).
  const scaled = Object.fromEntries(Object.entries(withTokens).map(([k, v]) => [k, v * 1.5]));
  eq(await frameOf(...big, false), scaled, 'without the tokens: inside 24px text, every length one and a half times');
});
