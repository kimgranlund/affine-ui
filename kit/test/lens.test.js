// Tests of Liquid Glass (tokens/materials, L-097): its portable rim, lit from the top left in every engine, and its lens (kit/core/lens.js), which bends the backdrop at the rim in Chromium only.
// The engine is told by the user agent string here, not by the module's own lensSupported(), so a wrong support test fails a line.
import { eq, test, mount, until } from './harness.js';
import { startLens } from '../core/lens.js';
import '../components/card/card.define.js';
import '../components/button/button.define.js';
import '../components/input/input.define.js';

const CHROMIUM = /Chrome\//.test(navigator.userAgent) && !/Firefox\//.test(navigator.userAgent);
/** A computed box-shadow's top-level layers. */
const layers = (v) => { const out = []; let depth = 0, cur = ''; for (const ch of v) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && !depth) { out.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return v === 'none' ? [] : out; };
const alpha = (l) => { const m = /rgba?\(([^)]*)\)/.exec(l); if (!m) return 1; const n = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return n[3] ?? 1; };
const lengths = (l) => [...l.replace(/rgba?\([^)]*\)/g, '').matchAll(/(-?[\d.]+)px/g)].map((m) => Number(m[1]));
const frames = (n = 2) => new Promise((r) => { const step = () => (n-- <= 0 ? r() : requestAnimationFrame(step)); step(); });
/** The filter an inline backdrop-filter names, or null. @param {HTMLElement} el */
const filterOf = (el) => { const id = /url\("?#([^")]+)"?\)/.exec(el.style.backdropFilter)?.[1]; return id ? document.getElementById(id) : null; };
/** The decoded displacement map of a lens filter: a reader of [r, g] at a point given in CSS px of the box. */
async function mapOf(filter) {
  const image = filter.querySelector('feImage'), img = new Image();
  img.src = image.getAttribute('href');
  await img.decode();
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
  const w = Number(image.getAttribute('width')), h = Number(image.getAttribute('height'));
  return (x, y) => { const d = ctx.getImageData(Math.min(c.width - 1, Math.floor((x / w) * c.width)), Math.min(c.height - 1, Math.floor((y / h) * c.height)), 1, 1).data; return [d[0], d[1]]; };
}

await test('materials: liquid glass draws its border as a rim lit along the top and left and weaker along the bottom and right, with a light falloff inside each, on a lifted button and a floating card, in both schemes', async () => {
  for (const scheme of ['light', 'dark']) {
    await mount(`<div class="scope" data-material="liquid-glass" style="font-size:14px;color-scheme:${scheme}"><ui-button>Go</ui-button><ui-card level="dialog"><p>Card</p></ui-card></div>`
      + `<div class="scope" data-material="frosted-glass" style="font-size:14px;color-scheme:${scheme}"><ui-card level="dialog"><p>Card</p></ui-card></div>`);
    for (const tag of ['ui-button', 'ui-card']) {
      const ls = layers(getComputedStyle(document.querySelector(`[data-material="liquid-glass"] ${tag}`)).boxShadow).filter((l) => /inset/.test(l));
      // The rim is the border (D90): one layer in its area, or the border's two tones; the first stop is the lit one, brighter than the last, and no inset layer is a line.
      const st = getComputedStyle(document.querySelector(`[data-material="liquid-glass"] ${tag}`)), area = CSS.supports('background-clip', 'border-area');
      const tones = area ? st.backgroundImage.match(/rgba?\([^)]*\)/g) ?? [] : [st.borderTopColor, st.borderRightColor, st.borderBottomColor, st.borderLeftColor];
      eq([tones.length, alpha(tones[0] ?? '') > alpha(tones[1] ?? '')], [area ? 2 : 4, true], `${scheme}: a liquid glass ${tag}'s rim is brighter along the top and left than along the bottom and right (${tones.join(' | ')})`);
      if (!area) eq([tones[3], tones[2]], [tones[0], tones[1]], `${scheme}: its left is lit as its top, its bottom shaded as its right`);
      eq(ls.filter((l) => !lengths(l)[2]), [], `${scheme}: no inset line inside the rim`);
      const falloff = ls.filter((l) => { const [x, y, blur] = lengths(l); return blur > 0 && Math.sign(x) === Math.sign(y) && x !== 0; }).map((l) => Math.sign(lengths(l)[0]));
      eq([falloff.includes(1), falloff.includes(-1)], [true, true], `${scheme}: a light falloff inside the top-left edges and a weaker one inside the bottom-right`);
    }
    const frost = layers(getComputedStyle(document.querySelector('[data-material="frosted-glass"] ui-card')).boxShadow);
    eq(frost.every((l) => lengths(l)[0] === 0 || !/inset/.test(l)), true, `${scheme}: frosted glass keeps its sheen straight above`);
  }
});

await test('lens: in Chromium a liquid glass surface\'s backdrop filter names an SVG filter whose displacement map is its own size and radius and bends toward the inside at the rim; elsewhere it keeps the blur', async () => {
  await mount(`<div class="scope" data-material="liquid-glass" style="font-size:14px">`
    + `<ui-card level="dialog" id="a" style="width:320px;height:200px"><p>A</p></ui-card>`
    + `<ui-card level="dialog" id="b" style="width:320px;height:200px;--card-dialog-radius:40px"><p>B</p></ui-card>`
    + `<ui-card level="dialog" id="c" style="width:320px;height:200px"><p>C</p></ui-card>`
    + `<ui-button variant="quiet" id="q">Q</ui-button><ui-input aria-label="x" id="t"></ui-input></div>`
    + `<div class="scope" data-material="frosted-glass" style="font-size:14px"><ui-card level="dialog" id="f"><p>F</p></ui-card></div>`);
  const a = document.getElementById('a'), b = document.getElementById('b');
  const before = getComputedStyle(a).backdropFilter;
  const { stop } = startLens({ attribute: 'data-material', value: 'liquid-glass' });
  try {
    await frames(3);
    if (!CHROMIUM) {
      eq([a.style.backdropFilter, getComputedStyle(a).backdropFilter, document.querySelector('svg[data-kit-lens]')], ['', before, null], 'no lens outside Chromium: the card keeps its stylesheet\'s blur and no filter is made');
      eq(/blur\(/.test(before), true, `the portable glass still blurs (${before})`);
      return;
    }
    const fa = filterOf(a), fb = filterOf(b), fc = filterOf(document.getElementById('c'));
    eq([Boolean(fa), Boolean(fb)], [true, true], `a liquid glass card's backdrop filter names a filter (${a.style.backdropFilter})`);
    eq(a.style.backdropFilter.endsWith(before), true, `the lens comes before the material's own blur and saturation (${a.style.backdropFilter}; ${before})`);
    eq(fc, fa, 'two cards of one size and radius share one filter');
    eq(fb === fa, false, 'a card of another radius has a filter of its own');
    const box = a.getBoundingClientRect();
    eq([fa.querySelector('feImage').getAttribute('width'), fa.querySelector('feImage').getAttribute('height')], [String(box.width), String(box.height)], 'the map is drawn at the card\'s border box');
    eq(fa.getAttribute('data-radii').split(' ').map(Number)[0], parseFloat(getComputedStyle(a).borderTopLeftRadius), 'the map is drawn for the card\'s corner radius');
    eq(Number(fa.querySelector('feDisplacementMap').getAttribute('scale')) > 0, true, 'the displacement moves something');
    const map = await mapOf(fa), W = box.width, H = box.height;
    const [cr, cg] = map(W / 2, H / 2), [lr, lg] = map(1, H / 2), [rr] = map(W - 1, H / 2), [, tg] = map(W / 2, 1), [, bg] = map(W / 2, H - 1);
    eq([Math.abs(cr - 128) <= 1, Math.abs(cg - 128) <= 1], [true, true], `the middle is not moved (${cr}, ${cg})`);
    eq([lr > 160, Math.abs(lg - 128) <= 1, rr < 96, tg > 160, bg < 96], [true, true, true, true, true], `the rim moves the backdrop inward: left ${lr}, right ${rr}, top ${tg}, bottom ${bg}`);
    const mapB = await mapOf(fb), r = parseFloat(getComputedStyle(a).borderTopLeftRadius);
    eq([map(r + 1, H / 2)[0] <= 129, mapB(r + 1, H / 2)[0] > 129], [true, true], `the band is as wide as the radius: past the card's own radius nothing moves, inside the larger one it does (${map(r + 1, H / 2)[0]}, ${mapB(r + 1, H / 2)[0]})`);
    eq(mapB(2, H / 2)[0] > mapB(30, H / 2)[0] + 40, true, `the shift fades across the band, largest near the rim (${mapB(2, H / 2)[0]} two pixels in, ${mapB(30, H / 2)[0]} thirty in)`);
    for (const id of ['q', 't', 'f']) eq(document.getElementById(id).style.backdropFilter, '', `#${id} (a quiet button, a text box, frosted glass) is not lensed`);

    // a resize draws the map again at the new size (two frames passed since mount, so the first ResizeObserver delivery is behind us)
    a.style.width = '360px';
    eq(await until(() => filterOf(a)?.querySelector('feImage').getAttribute('width') === String(a.getBoundingClientRect().width)), true, 'a resized card gets a map of its new width');
    eq(filterOf(a) === fa, false, 'its filter is a new one');
    eq(fa.isConnected, true, 'the old filter stays while the other card of that size uses it');

    // a change of material takes the lens back
    a.closest('[data-material]').setAttribute('data-material', 'flat');
    eq(await until(() => a.style.backdropFilter === ''), true, 'a region turned Flat loses the lens');
    eq([getComputedStyle(a).backdropFilter, fa.isConnected], ['none', false], 'and draws as Flat, its filters removed');
  } finally { stop(); }
  eq(document.querySelector('svg[data-kit-lens]'), null, 'stop removes the filters');
});
