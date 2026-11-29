// Tests of the materials (tokens/materials, L-062, D77): a region's data-material repaints the relief roles its surfaces read, the nearest wins, and Flat draws as no material.
// Each surface here reads its relief's roles: ui-button lifted, ui-input flush, ui-card at level dialog floating. Expected colours are probes of their roles, not literals.
import { eq, test, mount } from './harness.js';

const MATERIALS = ['flat', 'physical', 'frosted-glass', 'liquid-glass', 'outline'];
const PARTS = '<ui-button>Go</ui-button><ui-input aria-label="x"></ui-input><ui-card level="dialog"><p>Card</p></ui-card><ui-button variant="quiet" class="quiet">Q</ui-button>';
const CLEAR = 'rgba(0, 0, 0, 0)';
/** The alpha of a computed colour: the number after its slash, or 1. */
const alphaOf = (c) => (c === CLEAR || c === 'transparent' ? 0 : Number(/\/\s*([\d.]+)\s*\)$/.exec(c)?.[1] ?? /rgba\([^)]*,\s*([\d.]+)\)$/.exec(c)?.[1] ?? 1));
/** A computed box-shadow's top-level layers. */
const layers = (v) => { const out = []; let depth = 0, cur = ''; for (const ch of v) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && !depth) { out.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return v === 'none' ? [] : out; };

await test('materials: under each material a lifted button, a flush text box and a floating card paint their relief\'s roles, and Flat paints as no material, in both schemes', async () => {
  for (const scheme of ['light', 'dark']) {
    await mount(`<div class="scope" style="font-size:14px;color-scheme:${scheme}"><div id="none">${PARTS}</div>${MATERIALS.map((m) => `<div data-material="${m}">${PARTS}</div>`).join('')}</div>`);
    const scope = document.querySelector('.scope');
    const at = (value) => { const i = document.createElement('i'); i.style.color = value; scope.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
    const paint = (region) => Object.fromEntries(['ui-button', 'ui-input', 'ui-card'].map((t) => {
      const st = getComputedStyle((region === 'none' ? document.getElementById('none') : document.querySelector(`[data-material="${region}"]`)).querySelector(t));
      return [t, { bg: st.backgroundColor, edge: st.borderTopColor, shadow: st.boxShadow, filter: st.backdropFilter }];
    }));
    const none = paint('none'), flat = paint('flat'), phys = paint('physical'), frost = paint('frosted-glass'), liquid = paint('liquid-glass'), outline = paint('outline');
    const at0 = `${scheme}:`;
    eq([none['ui-button'].bg, none['ui-input'].bg, none['ui-card'].bg], [at('var(--color-over-1)'), at('var(--color-mid)'), at('var(--color-over-2)')], `${at0} with no material each surface paints its own rung`);
    eq([none['ui-button'].shadow, none['ui-card'].shadow, none['ui-button'].filter, none['ui-card'].filter], ['none', 'none', 'none', 'none'], `${at0} with no material nothing casts and nothing is blurred`);
    eq(flat, none, `${at0} Flat paints every surface exactly as no material`);
    // Physical: lit and opaque, the grounds and edges unchanged
    eq([phys['ui-button'].bg, phys['ui-card'].bg], [none['ui-button'].bg, none['ui-card'].bg], `${at0} Physical keeps every ground`);
    eq([phys['ui-button'].edge, phys['ui-card'].edge], [CLEAR, CLEAR], `${at0} Physical's lifted and floating border is clear: the bevel is the one edge (L-099)`);
    eq([layers(phys['ui-button'].shadow).some((l) => /inset/.test(l)), layers(phys['ui-button'].shadow).length > 4], [true, true], `${at0} Physical bevels a lifted button and casts under it (${phys['ui-button'].shadow})`);
    eq([layers(phys['ui-input'].shadow).some((l) => /inset/.test(l)), layers(phys['ui-card'].shadow).length > 4], [true, true], `${at0} Physical sinks a flush text box into a well and casts a floating card`);
    eq([phys['ui-button'].filter, phys['ui-card'].filter], ['none', 'none'], `${at0} Physical blurs nothing`);
    // The glass materials: a translucent face over a blur, a rim for an edge, a cast; the text box stays solid
    for (const [name, g] of [['Frosted glass', frost], ['Liquid glass', liquid]]) {
      eq([alphaOf(g['ui-button'].bg) < 1, alphaOf(g['ui-card'].bg) < 1, g['ui-button'].edge, g['ui-card'].edge], [true, true, CLEAR, CLEAR], `${at0} ${name} gives a lifted and a floating surface a translucent face and a clear border (${g['ui-button'].bg})`);
      eq([/blur\(/.test(g['ui-button'].filter), /blur\(/.test(g['ui-card'].filter), layers(g['ui-card'].shadow).length > 6], [true, true, true], `${at0} ${name} blurs the backdrop and draws a rim and a cast (${g['ui-card'].filter})`);
      eq([g['ui-input'].bg, g['ui-input'].filter], [none['ui-input'].bg, 'none'], `${at0} ${name} leaves a flush text box solid`);
    }
    // L-099: one border. No lit material's lifted or floating shadow has an outer ring (a zero-offset, zero-blur spread outside the border box) or an inset half-border ring.
    for (const [name, g] of [['Physical', phys], ['Frosted glass', frost], ['Liquid glass', liquid]]) for (const t of ['ui-button', 'ui-card']) {
      const ring = layers(g[t].shadow).filter((l) => { const n = [...l.replace(/rgba?\([^)]*\)|color\([^)]*\)|oklab\([^)]*\)/g, '').matchAll(/(-?[\d.]+)px/g)].map((m) => Number(m[1])); return n.length >= 4 && n[0] === 0 && n[1] === 0 && n[2] === 0 && n[3] > 0; });
      eq(ring, [], `${at0} ${name} ${t}: no ring layer (zero offset, zero blur, a spread) in the shadow (${g[t].shadow})`);
    }
    eq(alphaOf(liquid['ui-card'].bg) < alphaOf(frost['ui-card'].bg), true, `${at0} liquid glass is clearer than frosted`);
    const quiet = (m) => { const st = getComputedStyle(document.querySelector(`[data-material="${m}"] > ui-button.quiet`)); return [st.boxShadow, st.backdropFilter]; };
    eq(MATERIALS.map(quiet), MATERIALS.map(() => ['none', 'none']), `${at0} a quiet button casts nothing and blurs nothing under any material`);
    // Outline: no ground and no cast on a lifted or flush surface, one line in the outline role; a floating surface keeps its ground
    const line = at('var(--color-muted)');
    eq([outline['ui-button'].bg, outline['ui-input'].bg, outline['ui-button'].edge, outline['ui-input'].edge], [CLEAR, CLEAR, line, line], `${at0} Outline clears a lifted and a flush ground and draws their edge in the muted line`);
    eq([outline['ui-card'].bg, outline['ui-card'].edge, outline['ui-button'].shadow, outline['ui-card'].shadow], [none['ui-card'].bg, line, 'none', 'none'], `${at0} Outline keeps a floating card's ground, lines it, and casts nothing`);
  }
});

await test('materials: the nearest data-material wins, a region naming flat inside another draws as no material, and a material inside another takes none of its host\'s roles', async () => {
  await mount(`<div class="scope" style="font-size:14px"><div id="ref"><ui-button>A</ui-button></div>`
    + `<div data-material="physical"><div data-material="flat"><ui-button id="a">A</ui-button></div></div>`
    + `<div data-material="outline"><div data-material="physical"><ui-button id="b">B</ui-button></div></div>`
    + `<div data-material="frosted-glass"><div class="scope" style="font-size:22px"><div data-material="outline"><ui-button id="c">C</ui-button></div></div></div></div>`);
  const st = (sel) => getComputedStyle(document.querySelector(sel));
  const ref = st('#ref > ui-button');
  eq([st('#a').boxShadow, st('#a').backgroundColor], ['none', ref.backgroundColor], 'flat inside physical: no cast, its own ground');
  eq([st('#b').backgroundColor, st('#b').borderTopColor, st('#b').boxShadow !== 'none'], [ref.backgroundColor, CLEAR, true], 'physical inside outline: its own ground, a clear edge (the bevel is its edge, L-099) and a cast');
  eq([st('#c').backdropFilter, st('#c').backgroundColor], ['none', 'rgba(0, 0, 0, 0)'], 'outline inside a scope inside frosted glass: no blur, no ground');
});

await test('materials: a relief role holding a cast resolves at its own scope\'s size, so a button\'s far layer under Physical drops 0.75 M at 10, 14 and 22px', async () => {
  await mount(`<div data-material="physical">${[10, 14, 22].map((F) => `<div class="scope" style="font-size:${F}px"><ui-button>${F}</ui-button><i style="display:block;width:var(--margin)"></i></div>`).join('')}</div>`);
  const got = [...document.querySelectorAll('[data-material] > .scope')].map((s) => {
    const far = layers(getComputedStyle(s.querySelector('ui-button')).boxShadow).at(-1);
    const nums = [...far.replace(/(rgba?|color|oklab|oklch)\([^)]*\)/g, '').matchAll(/(-?[\d.]+)px/g)].map((m) => Number(m[1]));
    const M = s.querySelector('i').getBoundingClientRect().width;
    return Math.abs(nums[1] - 0.75 * M) < 0.02;
  });
  eq(got, [true, true, true], 'the far layer of the h2 cast drops 0.75 M of each scope (a cast declared only on the region would drop the region\'s M at every size)');
});
