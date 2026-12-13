// Tests of the materials (tokens/materials, L-062, D77): a region's data-material repaints the relief roles its surfaces read, the nearest wins, and Flat draws as no material.
// Each surface here reads its relief's roles: ui-button lifted, ui-input flush, ui-card at level dialog floating. Expected colours are probes of their roles, not literals.
import { eq, test, mount } from './harness.js';

const MATERIALS = ['flat', 'physical', 'frosted-glass', 'liquid-glass', 'outline'];
const PARTS = '<ui-button>Go</ui-button><ui-input aria-label="x"></ui-input><ui-card level="dialog"><p>Card</p></ui-card><ui-button variant="quiet" class="quiet">Q</ui-button>';
const CLEAR = 'rgba(0, 0, 0, 0)';
/** Whether the engine paints a rim as a layer in the border's area (D90); where it does not (Firefox), the border takes the two tones itself. */
const AREA = CSS.supports('background-clip', 'border-area');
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
    eq([none['ui-button'].bg, none['ui-input'].bg, none['ui-card'].bg], [at('var(--color-over-1)'), at('var(--color-field)'), at('var(--color-over-2)')], `${at0} with no material each surface paints its own ground (a field its --color-field, D146)`);
    eq([none['ui-button'].shadow, none['ui-card'].shadow, none['ui-button'].filter, none['ui-card'].filter], ['none', 'none', 'none', 'none'], `${at0} with no material nothing casts and nothing is blurred`);
    eq(flat, none, `${at0} Flat paints every surface exactly as no material`);
    // Physical: lit and opaque, the grounds and edges unchanged
    eq([phys['ui-button'].bg, phys['ui-card'].bg], [at('color-mix(in oklab, var(--color-over-1) 100%, transparent)'), none['ui-card'].bg], `${at0} Physical keeps every ground, opaque: a button on the page is one rung over it`);
    eq([phys['ui-button'].edge, phys['ui-card'].edge], AREA ? [CLEAR, CLEAR] : [at('var(--materials-paint-bevel-top)'), at('var(--materials-paint-bevel-top)')], `${at0} Physical's lifted and floating border is clear under its rim, or the rim's lit tone (D90)`);
    eq([layers(phys['ui-button'].shadow).some((l) => /inset/.test(l)), layers(phys['ui-button'].shadow).length > 4], [true, true], `${at0} Physical lights a lifted button's inside and casts under it (${phys['ui-button'].shadow})`);
    eq([layers(phys['ui-input'].shadow).some((l) => /inset/.test(l)), layers(phys['ui-card'].shadow).length > 4], [true, true], `${at0} Physical sinks a flush text box into a well and casts a floating card`);
    eq([phys['ui-button'].filter, phys['ui-card'].filter], ['none', 'none'], `${at0} Physical blurs nothing`);
    // The glass materials: a translucent face over a blur, a rim for an edge, a cast; the text box stays solid
    for (const [name, g] of [['Frosted glass', frost], ['Liquid glass', liquid]]) {
      const rimTop = AREA ? CLEAR : at(`var(--materials-paint-rim-${name === 'Frosted glass' ? 'frosted' : 'clear'}-top)`);
      eq([alphaOf(g['ui-button'].bg) < 1, alphaOf(g['ui-card'].bg) < 1, g['ui-button'].edge, g['ui-card'].edge], [true, true, rimTop, rimTop], `${at0} ${name} gives a lifted and a floating surface a translucent face and a clear border, or its rim's lit tone (${g['ui-button'].bg})`);
      eq([/blur\(/.test(g['ui-button'].filter), /blur\(/.test(g['ui-card'].filter), layers(g['ui-card'].shadow).length > 6], [true, true, true], `${at0} ${name} blurs the backdrop and draws a glow and a cast (${g['ui-card'].filter})`);
      eq([g['ui-input'].bg, g['ui-input'].filter], [at('var(--color-mid)'), 'none'], `${at0} ${name} leaves a flush text box solid, on its old ground (D146 is Flat's)`);
    }
    // One border (L-099, L-118): no lit material's shadow has a line, an inset layer with no blur, or a ring (a zero-offset, zero-blur spread), on a lifted, a floating or a flush part.
    for (const [name, g] of [['Physical', phys], ['Frosted glass', frost], ['Liquid glass', liquid]]) for (const t of ['ui-button', 'ui-card', 'ui-input']) {
      const ring = layers(g[t].shadow).filter((l) => { const n = [...l.replace(/rgba?\([^)]*\)|color\([^)]*\)|oklab\([^)]*\)/g, '').matchAll(/(-?[\d.]+)px/g)].map((m) => Number(m[1])); return n.length >= 4 && n[2] === 0 && (/inset/.test(l) || (n[0] === 0 && n[1] === 0 && n[3] > 0)); });
      eq(ring, [], `${at0} ${name} ${t}: no line and no ring in the shadow (${g[t].shadow})`);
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
  eq([st('#b').backgroundColor, st('#b').borderTopColor, st('#b').boxShadow !== 'none'], [getComputedStyle(Object.assign(document.querySelector('#b').appendChild(document.createElement('i')), { style: 'color: color-mix(in oklab, var(--color-over-1) 100%, transparent)' })).color, AREA ? CLEAR : getComputedStyle(Object.assign(document.querySelector('#b').appendChild(document.createElement('i')), { style: 'color: var(--materials-paint-bevel-top)' })).color, true], 'physical inside outline: its own ground, its rim for an edge (D90) and a cast');
  eq([st('#c').backdropFilter, st('#c').backgroundColor], ['none', 'rgba(0, 0, 0, 0)'], 'outline inside a scope inside frosted glass: no blur, no ground');
});

await test('materials: a relief role holding a cast resolves at its own scope\'s size, so a button\'s far layer under Physical drops 0.75 M at 10, 14 and 22px', async () => {
  await mount(`<div data-material="physical">${[10, 14, 22].map((F) => `<div class="scope" style="font-size:${F}px"><ui-button>${F}</ui-button><i style="display:block;width:var(--control-margin)"></i></div>`).join('')}</div>`);
  const got = [...document.querySelectorAll('[data-material] > .scope')].map((s) => {
    const far = layers(getComputedStyle(s.querySelector('ui-button')).boxShadow).at(-1);
    const nums = [...far.replace(/(rgba?|color|oklab|oklch)\([^)]*\)/g, '').matchAll(/(-?[\d.]+)px/g)].map((m) => Number(m[1]));
    const M = s.querySelector('i').getBoundingClientRect().width;
    return Math.abs(nums[1] - 0.75 * M) < 0.02;
  });
  eq(got, [true, true, true], 'the far layer of the h2 cast drops 0.75 M of each scope (a cast declared only on the region would drop the region\'s M at every size)');
});

await test('materials: a lit surface\'s rim is one layer in its border\'s area, from the lit stop to the shade stop, or the border in those two tones where the engine has no border-area; Flat and Outline have none (D90)', async () => {
  const RIM = { physical: ['--materials-paint-bevel-top', '--materials-paint-bevel-bottom'], 'frosted-glass': ['--materials-paint-rim-frosted-top', '--materials-paint-rim-frosted-bottom'], 'liquid-glass': ['--materials-paint-rim-clear-top', '--materials-paint-rim-clear-bottom'] };
  const parts = '<ui-button>Go</ui-button><ui-button size="sm">Go</ui-button><ui-card><p>Card</p></ui-card><ui-card level="dialog"><p>Card</p></ui-card><ui-button variant="primary">Go</ui-button><ui-button variant="primary" size="sm">Go</ui-button>';
  for (const scheme of ['light', 'dark']) {
    await mount(`<div class="scope" style="font-size:14px;color-scheme:${scheme}">${MATERIALS.map((m) => `<div data-material="${m}">${parts}</div>`).join('')}</div>`);
    const scope = document.querySelector('.scope');
    const at = (value) => { const i = document.createElement('i'); i.style.color = value; scope.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
    for (const m of MATERIALS) [...document.querySelectorAll(`[data-material="${m}"] > *`)].forEach((el, n) => {
      const st = getComputedStyle(el), what = `${scheme}, ${m}, ${el.outerHTML.slice(0, 44)}`;
      if (!RIM[m]) { eq([st.backgroundImage, st.backgroundClip], ['none', 'border-box'], `${what}: one layer, no rim`); return; }
      const [lit, shade] = (n > 3 ? ['--materials-paint-solid-lit', '--materials-paint-solid-shade'] : RIM[m]).map((v) => at(`var(${v})`));
      if (!AREA) { eq([st.backgroundImage, st.borderTopColor, st.borderRightColor, st.borderBottomColor, st.borderLeftColor], ['none', lit, shade, shade, lit], `${what}: the border is lit on the top and left, shaded on the bottom and right`); return; }
      const k = n % 4 === 1 && n > 3 ? null : parseFloat(st.borderTopLeftRadius) / 3;
      const stops = [...st.backgroundImage.matchAll(/calc\(50% ([-+]) ([\d.]+)px\)/g)].map((x) => [x[1], Number(x[2])]);
      eq([st.backgroundClip, st.backgroundOrigin.split(',')[0], st.backgroundImage.startsWith('linear-gradient(to right bottom') || st.backgroundImage.startsWith('linear-gradient(to bottom right'), st.backgroundImage.indexOf(lit) > 0, st.backgroundImage.indexOf(shade) > st.backgroundImage.indexOf(lit), st.borderTopColor, st.borderBottomColor],
        ['border-area, border-box', 'border-box', true, true, true, CLEAR, CLEAR], `${what}: a clear border under one layer in its area, lit to shade (${st.backgroundImage})`);
      eq([stops.length, stops.map((x) => x[0]).join(''), k === null || stops.every((x) => Math.abs(x[1] - k) < 0.02)], [2, '-+', true], `${what}: the two blend over a third of the radius either side of the corners (${st.backgroundImage})`);
    });
  }
});

await test('materials: a state never drops or covers the wrong part of the rim: hover and press set the ground under it, a pressed toggle\'s ground too; an invalid field and a toned alert draw their own edge, a quiet button has none, a joined button does not fade along its joint', async () => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/kit/patterns/alert/alert.css' });
  await new Promise((done) => { link.onload = done; link.onerror = done; document.head.append(link); });
  for (const m of ['physical', 'frosted-glass', 'liquid-glass']) {
    await mount(`<div class="scope" data-material="${m}" style="font-size:14px"><ui-button id="d">Go</ui-button><ui-button id="p" variant="primary">Go</ui-button><ui-button id="q" variant="quiet">Go</ui-button><ui-button id="t" aria-pressed="true">Go</ui-button>`
      + '<ui-button id="x" variant="primary" disabled>Go</ui-button><ui-button id="pt" variant="primary" size="sm" aria-pressed="true">Go</ui-button><ui-join><ui-button id="j1">A</ui-button><ui-button id="j2">B</ui-button></ui-join><div class="alert" id="a" data-tone="critical">No</div><form><ui-input id="i" required aria-label="x"></ui-input></form></div>');
    const $ = (id) => document.getElementById(id), st = (id) => getComputedStyle($(id));
    const at = (value) => { const i = document.createElement('i'); i.style.color = value; document.querySelector('.scope').append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
    const rimOf = (id) => { const s = st(id); return AREA ? [s.backgroundImage, s.backgroundClip, s.borderTopColor] : [s.borderTopColor, s.borderRightColor, s.borderBottomColor, s.borderLeftColor]; };
    if (matchMedia('(hover: hover)').matches) for (const [id, hover, press] of [['d', '--color-hover', '--color-press'], ['p', '--color-accent-hover', '--color-accent-hover']]) {
      const rest = rimOf(id), b = $(id).getBoundingClientRect(), c = [b.left + b.width / 2, b.top + b.height / 2], ground = st(id).backgroundColor;
      await window.drive([{ move: c }]);
      eq([$(id).matches(':hover'), st(id).backgroundColor, ground !== st(id).backgroundColor, rimOf(id)], [true, at(`var(${hover})`), true, rest], `${m}: ${id} under the pointer changes its ground and keeps its rim`);
      await window.drive([{ down: c }]);
      eq([$(id).matches(':active'), st(id).backgroundColor, rimOf(id)], [true, at(`var(${press})`), rest], `${m}: ${id} held changes its ground and keeps its rim`);
      await window.drive([{ up: c }, { move: [0, 0] }]);
    }
    eq([st('q').backgroundImage, st('q').backgroundClip, st('q').borderTopColor], ['none', 'border-box', CLEAR], `${m}: a quiet button has no rim`);
    eq([rimOf('t').join(), st('t').backgroundColor], [rimOf('d').join(), at('var(--color-tint)')], `${m}: a pressed toggle keeps its rim and its ground is the tint (L-119)`);
    eq([st('pt').backgroundColor], [at('var(--color-tint)')], `${m}: a small primary toggle that is on takes the tint too`);
    eq([rimOf('x').join(), st('x').opacity], [rimOf('p').join(), '0.45'], `${m}: a disabled primary keeps its rim, faded with it`);
    eq([st('a').borderTopColor, st('a').borderLeftColor], [at('var(--color-critical)'), at('var(--color-critical)')], `${m}: a critical alert draws its tone for an edge`);
    $('i').reportValidity(); await $('i').settled;
    eq([st('i').borderTopColor, st('i').borderBottomColor, st('i').backgroundImage], [at('var(--color-critical)'), at('var(--color-critical)'), 'none'], `${m}: an invalid field shows its critical edge`);
    if (AREA) eq(['j1', 'j2'].map((id) => [...st(id).backgroundImage.matchAll(/([\d.]+)px\)/g)].every((x) => Number(x[1]) === 0)), [true, true], `${m}: a joined button's lit top runs to its joint (${st('j1').backgroundImage})`);
  }
  link.remove();
});

await test('materials: under a lit material a default button stands one rung above what it sits on, through its host\'s --color-fill-up; under Flat, Outline and no material it keeps its own rung (L-110)', async () => {
  const button = '<ui-button>Cancel</ui-button>';
  const hosts = `<div class="page">${button}</div><ui-card class="card"><div data-part="actions">${button}</div></ui-card><ui-card class="dialog" level="dialog"><div data-part="actions">${button}</div></ui-card><div class="own" style="--color-fill-up: rgb(1, 2, 3)">${button}</div><div class="scoped"><ui-card><div class="scope" style="font-size:22px">${button}</div></ui-card></div>`;
  const UP = { page: 'var(--color-over-1)', card: 'var(--color-over-2)', dialog: 'var(--color-over-2)', own: 'rgb(1, 2, 3)', scoped: 'var(--color-over-2)' };
  const FACE = { physical: ['100%', '100%'], 'frosted-glass': ['56%', '56%'], 'liquid-glass': ['18%', '50%'] };
  for (const scheme of ['light', 'dark']) {
    await mount(`<div id="w" class="scope" style="font-size:14px;color-scheme:${scheme}"><div data-m="none">${hosts}</div>${MATERIALS.map((m) => `<div data-m="${m}" data-material="${m}">${hosts}</div>`).join('')}</div>`);
    const at = (value) => { const i = document.createElement('i'); i.style.color = value; document.getElementById('w').append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
    for (const m of ['none', ...MATERIALS]) for (const [host, rung] of Object.entries(UP)) {
      const got = getComputedStyle(document.querySelector(`[data-m="${m}"] > .${host} ui-button`)).backgroundColor;
      const want = FACE[m] ? at(`color-mix(in oklab, ${rung} ${FACE[m][scheme === 'dark' ? 1 : 0]}, transparent)`) : m === 'outline' ? CLEAR : at('var(--color-over-1)');
      eq(got, want, `${scheme}, ${m}: a button in ${host}`);
    }
    // A primary, a quiet and a pressed button keep their own ground.
    await mount(`<div id="w" class="scope" data-material="physical" style="font-size:14px;color-scheme:${scheme}"><ui-card level="dialog"><div data-part="actions"><ui-button id="p" variant="primary">Go</ui-button><ui-button id="q" variant="quiet">Go</ui-button><ui-button id="t" aria-pressed="true">Go</ui-button></div></ui-card></div>`);
    const at2 = (value) => { const i = document.createElement('i'); i.style.color = value; document.getElementById('w').append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
    eq(['p', 'q', 't'].map((id) => getComputedStyle(document.getElementById(id)).backgroundColor), [at2('var(--color-accent)'), CLEAR, at2('var(--color-tint)')], `${scheme}: a primary, a quiet and a pressed button keep their own ground`);
  }
});

// L-141: a rim's blend is its relief's blend times the surface's radius (L-128); at radius 0 that is none, and the light and the shade met in two hard halves. A square surface blends as a
// surface of radius H / 2 would, the card's own corner, so its blend is H / 6 either side; every surface with a radius keeps the blend it had.
await test('materials: a rim blends at radius 0 over H / 6 either side of its corners, and at a radius above 0 it blends over a third of the radius, as before (L-141)', async () => {
  if (!AREA) return; // the border takes the two tones itself where the engine has no border-area: no blend to read
  const SQUARE = '--radius-slope:0;--radius-offset:0px;--radius-surface-factor:0;--radius-corner-factor:0';
  const blendOf = (el) => { const m = [...getComputedStyle(el).backgroundImage.matchAll(/calc\(50% ([-+]) ([\d.]+)px\)/g)]; return m.length === 2 ? [Number(m[0][2]), Number(m[1][2])] : getComputedStyle(el).backgroundImage; };
  const near = (a, b) => Math.abs(a - b) < 0.01;
  for (const size of [10, 14, 22]) for (const m of ['physical', 'frosted-glass', 'liquid-glass']) {
    const parts = '<ui-button id="b">Go</ui-button><ui-button id="p" variant="primary">Go</ui-button><ui-button id="s" size="sm">Go</ui-button><ui-card id="c"><p>Card</p></ui-card><ui-card id="d" level="dialog"><p>Card</p></ui-card><i id="h" style="display:block;height:var(--control-height)"></i>';
    await mount(`<div data-material="${m}" class="scope" style="font-size:${size}px"><div id="round" class="scope" style="font-size:${size}px">${parts.replace(/ id="/g, ' id="r')}</div><div id="square" class="scope" style="font-size:${size}px;${SQUARE}">${parts}</div></div>`);
    const $ = (id) => document.getElementById(id), H = $('h').getBoundingClientRect().height, what = `${m} at ${size}px`;
    // radius 0: H / 6, the small button's own half height at most
    const sm = $('s').getBoundingClientRect().height;
    for (const [id, want] of [['b', H / 6], ['p', H / 6], ['s', Math.min(H / 2, sm / 2) / 3], ['c', H / 6], ['d', H / 6]]) {
      const got = blendOf($(id));
      eq([Array.isArray(got) && near(got[0], want), Array.isArray(got) && near(got[1], want), getComputedStyle($(id)).borderTopLeftRadius], [true, true, '0px'], `${what}: #${id} with no corner still blends, over ${want}px either side (${Array.isArray(got) ? got.join(', ') : got})`);
    }
    // a radius above 0: a third of the corner, the button's smaller than half its height
    for (const [id, wantOf] of [['rb', (st, h) => Math.min(parseFloat(st.borderTopLeftRadius), h / 2) / 3], ['rp', (st, h) => Math.min(parseFloat(st.borderTopLeftRadius), h / 2) / 3], ['rc', (st) => parseFloat(st.borderTopLeftRadius) / 3], ['rd', (st) => parseFloat(st.borderTopLeftRadius) / 3]]) {
      const el = $(id), st = getComputedStyle(el), got = blendOf(el), want = wantOf(st, el.getBoundingClientRect().height);
      eq([Array.isArray(got) && near(got[0], want), Array.isArray(got) && near(got[1], want), parseFloat(st.borderTopLeftRadius) > 0], [true, true, true], `${what}: #${id} blends over a third of its corner, ${want}px (${Array.isArray(got) ? got.join(', ') : got})`);
    }
  }
});

// L-145: the three popups' rims blend at radius 0 as the others do (L-141): H / 6 either side; at a radius above 0 a third of it, as before.
await test('materials: a popover, a select list and a combobox list blend their rim at radius 0 over H / 6 either side, and over a third of the radius above 0 (L-145)', async () => {
  if (!AREA) return;
  const blendOf = (el) => { const m = [...getComputedStyle(el).backgroundImage.matchAll(/calc\(50% ([-+]) ([\d.]+)px\)/g)]; return m.length === 2 ? [Number(m[0][2]), Number(m[1][2])] : getComputedStyle(el).backgroundImage; };
  const near = (a, b) => Math.abs(a - b) < 0.01;
  for (const size of [10, 14, 22]) for (const m of ['physical', 'frosted-glass', 'liquid-glass']) {
    const set = (r) => `--popover-radius:${r};--select-list-radius:${r};--combobox-list-radius:${r}`;
    const hosts = (p) => `<ui-popover id="${p}p"></ui-popover><ui-select id="${p}s" aria-label="s"><div data-part="list"><ui-option value="a">A</ui-option></div></ui-select><ui-combobox id="${p}c" aria-label="c"><div data-part="list"><ui-option value="a">A</ui-option></div></ui-combobox><i id="${p}h" style="display:block;height:var(--control-height)"></i>`;
    await mount(`<div data-material="${m}" class="scope" style="font-size:${size}px"><div class="scope" style="font-size:${size}px;${set('0px')}">${hosts('z')}</div><div class="scope" style="font-size:${size}px;${set('12px')}">${hosts('r')}</div></div>`);
    const $ = (id) => document.getElementById(id), H = $('zh').getBoundingClientRect().height, what = `${m} at ${size}px`;
    const rim = (id) => id.endsWith('p') ? $(id) : $(id).querySelector('[data-part="list"]');
    for (const [id, want] of [['zp', H / 6], ['zs', H / 6], ['zc', H / 6], ['rp', 4], ['rs', 4], ['rc', 4]]) {
      const el = rim(id), got = blendOf(el);
      eq([Array.isArray(got) && near(got[0], want), Array.isArray(got) && near(got[1], want)], [true, true], `${what}: #${id} blends over ${want}px either side (${Array.isArray(got) ? got.join(', ') : got})`);
    }
  }
});

// L-141: in a join each button's diagonal leaves a tick of the other tone, border by the aspect, at the end of its top or bottom strip where the corner is a joint. A button with a joint side lets
// its rim layer run past that side by the button's private overrun, the corner of the other side fixed, so the diagonal leaves the box there; the outer corners keep their pivot.
await test('materials: a joined button\'s rim runs past its joints, so the diagonal meets no strip there, and keeps the pivot of its outer corner; a button outside a join is drawn as before (L-141)', async () => {
  if (!AREA) return;
  const num = (v) => parseFloat(v);
  for (const dir of ['ltr', 'rtl']) for (const size of [10, 14, 22]) {
    await mount(`<div dir="${dir}" data-material="physical" class="scope" style="font-size:${size}px"><ui-join><ui-button id="a">One</ui-button><ui-button id="m">Two</ui-button><ui-button id="z" variant="primary">Three</ui-button></ui-join><ui-button id="o">Solo</ui-button><ui-join><ui-button id="x" size="sm">Sm</ui-button><ui-button id="y" size="sm">Sm</ui-button></ui-join></div>`);
    const $ = (id) => document.getElementById(id), what = `${dir}, ${size}px`;
    // the rim layer's box in the button's own coordinates, from its computed size and position (shares, in every engine)
    const layer = (el) => {
      const st = getComputedStyle(el), r = el.getBoundingClientRect(), [sw] = st.backgroundSize.split(' '), px = st.backgroundPositionX;
      const w = sw.endsWith('%') ? r.width * num(sw) / 100 : num(sw), x0 = px.endsWith('%') ? (r.width - w) * num(px) / 100 : num(px);
      return { w, x0, W: r.width, h: r.height, b: num(st.borderTopWidth), end: x0 + w };
    };
    // the diagonal of the layer: from (x0, h) at its bottom-left to (end, 0) at its top-right. Where it crosses the top strip's inner edge and the bottom strip's:
    const topX = (L) => L.x0 + L.w * (1 - L.b / L.h), botX = (L) => L.x0 + L.w * (L.b / L.h);
    // a joint on the right and on the left, as the join's direction puts them: the first drawn child's start is the physical left in ltr
    const left = (el) => num(getComputedStyle(el).borderTopLeftRadius) === 0, right = (el) => num(getComputedStyle(el).borderTopRightRadius) === 0;
    for (const id of ['a', 'm', 'z']) {
      const el = $(id), L = layer(el), tag = `${what}: #${id}`;
      if (right(el)) eq(topX(L) >= L.W - 0.001, true, `${tag} has a joint on its right, and its diagonal crosses the top strip at ${topX(L)}px, at or past the box's end ${L.W}px`);
      else eq(Math.abs(L.end - L.W) < 0.001, true, `${tag} has a round corner on its right: its top-right pivot stays at the box's corner (${L.end} of ${L.W}px)`);
      if (left(el)) eq(botX(L) <= 0.001, true, `${tag} has a joint on its left, and its diagonal crosses the bottom strip at ${botX(L)}px, at or before the box's start`);
      else eq(Math.abs(L.x0) < 0.001, true, `${tag} has a round corner on its left: its bottom-left pivot stays at the box's corner (${L.x0}px)`);
    }
    // a button outside a join, and a small one in it, keep the layer as the box
    eq([getComputedStyle($('o')).backgroundSize, getComputedStyle($('o')).backgroundPositionX], ['100% 100%', '50%'], `${what}: a button outside a join keeps its layer as its box`);
    for (const id of ['x', 'y']) eq(getComputedStyle($(id)).backgroundSize.startsWith('auto'), true, `${what}: a small button in a join keeps its own size (${getComputedStyle($(id)).backgroundSize})`);
  }
});
