// L-075: under Physical in the dark scheme a lifted or floating part carries a sheen under its top edge (--materials-paint-bevel-sheen, tokens/materials), since a black cast on the dark rung
// does not carry it off its ground. The sheen is an inset white layer that drops q (0.75 M) and fades over 2q; in light it is transparent, and its cast stays the last layer.
import { eq, test, mount } from './harness.js';

/** A computed box-shadow's top-level layers. */
const layers = (v) => { const out = []; let depth = 0, cur = ''; for (const ch of v) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && !depth) { out.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return v === 'none' ? [] : out; };
/** A layer's colour as [r, g, b, a], or null. */
const rgba = (l) => { const m = /rgba?\(([^)]*)\)/.exec(l); if (!m) return null; const n = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return [n[0], n[1], n[2], n[3] ?? 1]; };
/** A layer's lengths in px: x, y, blur, spread. */
const lengths = (l) => [...l.replace(/rgba?\([^)]*\)/g, '').matchAll(/(-?[\d.]+)px/g)].map((m) => Number(m[1]));
/** The sheen: the inset layer whose y drop is q, blur 2q and spread -q, q being 0.75 M (in light its colour computes as transparent black). */
const sheenOf = (shadow, M) => layers(shadow).find((l) => {
  if (!/inset/.test(l)) return false;
  const c = rgba(l), [, y, blur, spread] = lengths(l), q = 0.75 * M;
  return c && Math.abs(y - q) < 0.02 && Math.abs(blur - 2 * q) < 0.02 && Math.abs(spread + q) < 0.02;
});

await test('materials: under Physical in dark a lifted button and a floating card carry a white sheen under the top edge, q deep, and in light none shows; the cast stays last', async () => {
  for (const F of [10, 14, 22]) {
    await mount(['light', 'dark'].map((s) => `<div data-material="physical" class="scope" data-s="${s}" style="font-size:${F}px;color-scheme:${s}"><ui-button>Go</ui-button><ui-card level="dialog"><p>Card</p></ui-card><i style="display:block;width:var(--control-margin)"></i></div>`).join('')
      + `<div class="scope" data-material="flat" style="font-size:${F}px;color-scheme:dark"><ui-button>Go</ui-button><ui-card level="dialog"><p>Card</p></ui-card></div>`);
    const at = (s) => document.querySelector(`[data-s="${s}"]`);
    const M = at('dark').querySelector('i').getBoundingClientRect().width;
    for (const tag of ['ui-button', 'ui-card']) {
      const dark = getComputedStyle(at('dark').querySelector(tag)).boxShadow, light = getComputedStyle(at('light').querySelector(tag)).boxShadow;
      const d = sheenOf(dark, M), l = sheenOf(light, M);
      eq([Boolean(d), rgba(d ?? '')], [true, [255, 255, 255, 0.1]], `${F}px, dark: a Physical ${tag} has a white sheen at 0.1, q (${0.75 * M}px) deep (${dark})`);
      eq([Boolean(l), rgba(l ?? '')?.[3]], [true, 0], `${F}px, light: its sheen is transparent (${light})`);
      eq([/inset/.test(layers(dark).at(-1)), /inset/.test(layers(light).at(-1))], [false, false], `${F}px: the cast is still the last layer in both schemes`);
      eq(getComputedStyle(document.querySelector(`[data-material="flat"] ${tag}`)).boxShadow, 'none', `${F}px, dark: Flat draws no sheen on a ${tag}`);
    }
  }
});
