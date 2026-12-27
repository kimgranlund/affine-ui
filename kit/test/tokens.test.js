import { stage, eq, test, color, mount } from './harness.js';
import { tokenValues } from '../../tokens/values.js';

// The colour source (tokens/color/source/radix/<family>.json, the user's HCT boards, D78; a pass-through, D74): the expected values are each file's own css (Display P3, the default) or srgb.css (the sRGB companion), read from it, never copied. The families are the ones
// tokens.palettes.css names (its --<family>-1), each fetched from the source folder, so a family the build drops or the folder lacks fails here.
const families = [...(await (await fetch(new URL('../../tokens/tokens.palettes.css', import.meta.url))).text()).matchAll(/^\s*--([a-z]+)-1:/gm)].map((m) => m[1]);
const src = Object.fromEntries(await Promise.all(families.map(async (f) => [f, await (await fetch(new URL(`../../tokens/color/source/radix/${f}.json`, import.meta.url))).json()])));
const step = (mode, scale, n) => src[scale].steps[n][mode].css;
const alpha = (mode, scale, n) => src[scale].alpha[n][mode].css;
const srgbStep = (mode, scale, n) => src[scale].steps[n][mode].srgb.css;

await test('tokens: each token file loads alone, at 16px: geometry, colour, motion and reset', async () => {
  const probe = async (file, read) => {
    const frame = document.createElement('iframe');
    frame.style.cssText = 'width:300px;height:100px;border:0;display:block';
    frame.srcdoc = `<!doctype html><html data-theme="light"><link rel="stylesheet" href="${new URL('../../tokens/' + file, import.meta.url).href}"><body style="margin:0"><div id="p" class="scope" style="font-size:16px;height:var(--control-height);color:var(--color-accent)"></div>`;
    stage.append(frame);
    await new Promise((r) => frame.addEventListener('load', r, { once: true }));
    try { return read(frame.contentDocument, frame.contentWindow); } finally { frame.remove(); }
  };
  const got = {
    geometry: await probe('tokens.geometry.css', (d, w) => w.getComputedStyle(d.getElementById('p')).height),
    colour: await probe('tokens.color.css', (d, w) => w.getComputedStyle(d.getElementById('p')).color),
    motion: await probe('tokens.motion.css', (d, w) => w.getComputedStyle(d.documentElement).getPropertyValue('--motion-duration').trim()),
    reset: await probe('reset.css', (d, w) => [w.getComputedStyle(d.body).lineHeight, w.getComputedStyle(d.documentElement).backgroundColor]),
  };
  eq(got, { geometry: '38px', colour: color(step('light', 'blue', 9)), motion: '0.12s', reset: ['24px', 'rgb(245, 245, 245)'] }, 'one file each');
});

await test('tokens: the roles are the confirmed steps of the source in each mode, a page remaps an alias per mode, and a dark subtree reads the dark scale', async () => {
  const names = ['under-2', 'under-1', 'mid', 'over-1', 'over-2', 'strong', 'ink', 'muted', 'faint', 'disabled', 'line', 'edge', 'accent', 'on-accent', 'tint', 'critical', 'warning', 'success', 'information', 'track'];
  const show = async (theme, head, tail = '', extra = () => null) => {
    const frame = document.createElement('iframe');
    frame.style.cssText = 'width:300px;height:100px;border:0;display:block';
    const swatches = names.map((n) => `<i data-role="${n}" style="color:var(--color-${n})"></i>`).join('') + '<i data-role="ring" style="outline:var(--color-focus-ring)"></i>';
    frame.srcdoc = `<!doctype html><html data-theme="${theme}"><link rel="stylesheet" href="${new URL('../../tokens/tokens.color.css', import.meta.url).href}">${head}<body>${swatches}${tail}`;
    stage.append(frame);
    await new Promise((r) => frame.addEventListener('load', r, { once: true }));
    try {
      const w = frame.contentWindow, d = frame.contentDocument;
      const roles = Object.fromEntries([...d.querySelectorAll('i[data-role]')].map((el) => [el.dataset.role, el.dataset.role === 'ring' ? w.getComputedStyle(el).outlineColor : w.getComputedStyle(el).color]));
      return { roles, extra: extra(d, w) };
    } finally { frame.remove(); }
  };
  // The confirmed role-to-step table (D26) over the source: neutral is slate in light and sand in dark, accent blue in both (D79), the status roles step 11 of red (critical), amber (warning), green (success) and blue (information) in each mode; on-accent is the accent's contrast, white in both (picked).
  // The surface ladder (D81): light 4, 3, 2, 1, 1 and dark 1, 1, 1, 2, 3; paper and bench, the old names of mid and over-1, went at 0.34.0 (L-066).
  const ladder = (mode, n) => Object.fromEntries(['under-2', 'under-1', 'mid', 'over-1', 'over-2'].map((r, i) => [r, step(mode, n, mode === 'light' ? [4, 3, 2, 1, 1][i] : [1, 1, 1, 2, 3][i])]));
  const roles = (mode, n, a) => Object.fromEntries(Object.entries({ ...ladder(mode, n), strong: step(mode, n, 12), ink: step(mode, n, 11), muted: step(mode, n, 10), faint: step(mode, n, 8), disabled: step(mode, n, 7), line: step(mode, n, 6), edge: step(mode, n, 7), accent: step(mode, a, 9), 'on-accent': 'white', tint: step(mode, a, 3), critical: step(mode, 'red', 11), warning: step(mode, 'amber', 11), success: step(mode, 'green', 11), information: step(mode, 'blue', 11), track: step(mode, n, 4), ring: step(mode, a, 8) }).map(([k, v]) => [k, color(v)]));
  const light = roles('light', 'slate', 'blue'), dark = roles('dark', 'sand', 'blue');
  eq((await show('light', '')).roles, light, 'the roles in light: slate and blue, from the source; the ladder\'s rungs 4, 3, 2, 1, 1');
  eq((await show('dark', '')).roles, dark, 'the roles in dark: sand and blue, from the source; the ladder\'s rungs 1, 1, 1, 2, 3');
  eq((await show('light', '', '', (d, w) => w.getComputedStyle(d.documentElement).getPropertyValue('--color-bad'))).extra, '', 'the red role is --color-critical, and no --color-bad is left beside it (D66)');
  const remap = '<style>:root { --color-accent-9: light-dark(#ff0000, #00ff00); --color-neutral-11: light-dark(#0000ff, #ffff00); }</style>';
  eq((await show('light', remap)).roles, { ...light, accent: 'rgb(255, 0, 0)', ink: 'rgb(0, 0, 255)' }, 'a remap on :root moves the accent and the ink in light and nothing else');
  eq((await show('dark', remap)).roles, { ...dark, accent: 'rgb(0, 255, 0)', ink: 'rgb(255, 255, 0)' }, 'the same rule moves them in dark');
  const pal = `<link rel="stylesheet" href="${new URL('../../tokens/tokens.palettes.css', import.meta.url).href}"><style>:root { --color-accent-9: var(--violet-9); }</style>`;
  eq((await show('light', pal)).roles, { ...light, accent: color(step('light', 'violet', 9)) }, 'with tokens.palettes.css, --color-accent-9: var(--violet-9) makes the accent violet 9 in light');
  eq((await show('dark', pal)).roles, { ...dark, accent: color(step('dark', 'violet', 9)) }, 'and in dark');
  const sub = await show('light', '', '<div id="sub" style="color-scheme:dark;background:var(--color-mid)"></div>', (d, w) => w.getComputedStyle(d.getElementById('sub')).backgroundColor);
  eq(sub.extra, dark.mid, 'a subtree with color-scheme dark in a light page reads the sand mid');
});

await test('tokens: tokens.color.srgb.css loads alone, with reset.css, and gives the same roles from the sRGB steps of the source, in place of the default or after it (D78)', async () => {
  const names = ['mid', 'ink', 'muted', 'edge', 'accent', 'tint', 'hover', 'critical', 'warning', 'success', 'information'];
  const show = async (theme, files) => {
    const frame = document.createElement('iframe');
    frame.style.cssText = 'width:300px;height:100px;border:0;display:block';
    frame.srcdoc = `<!doctype html><html data-theme="${theme}">${files.map((f) => `<link rel="stylesheet" href="${new URL('../../tokens/' + f, import.meta.url).href}">`).join('')}<body>${names.map((n) => `<i data-role="${n}" style="color:var(--color-${n})"></i>`).join('')}<i data-role="a3" style="color:var(--color-neutral-a3)"></i>`;
    stage.append(frame);
    await new Promise((r) => frame.addEventListener('load', r, { once: true }));
    try { const w = frame.contentWindow; return { body: w.getComputedStyle(frame.contentDocument.body).backgroundColor, ...Object.fromEntries([...frame.contentDocument.querySelectorAll('i')].map((el) => [el.dataset.role, w.getComputedStyle(el).color])) }; } finally { frame.remove(); }
  };
  const want = (mode, n, a, at) => ({ mid: color(at(mode, n, mode === 'light' ? 2 : 1)), ink: color(at(mode, n, 11)), muted: color(at(mode, n, 10)), edge: color(at(mode, n, 7)), accent: color(at(mode, a, 9)), tint: color(at(mode, a, 3)), hover: color(at(mode, n, 4)), critical: color(at(mode, 'red', 11)), warning: color(at(mode, 'amber', 11)), success: color(at(mode, 'green', 11)), information: color(at(mode, 'blue', 11)), a3: color(alpha(mode, n, 'a3')) });
  for (const [mode, n, a] of [['light', 'slate', 'blue'], ['dark', 'sand', 'blue']]) {
    const srgb = want(mode, n, a, srgbStep), p3 = want(mode, n, a, step);
    const alone = await show(mode, ['tokens.color.srgb.css', 'reset.css']);
    eq(alone, { body: srgb.mid, ...srgb }, `${mode}: the companion alone with reset.css: the roles are the sRGB steps, the alpha steps the default's, the page's ground its mid rung`);
    eq(await show(mode, ['tokens.color.css', 'tokens.color.srgb.css']), { body: 'rgba(0, 0, 0, 0)', ...srgb }, `${mode}: linked after tokens.color.css, the companion wins`);
    eq(await show(mode, ['tokens.color.css']), { body: 'rgba(0, 0, 0, 0)', ...p3 }, `${mode}: tokens.color.css alone is the Display P3 steps`);
  }
  eq(srgbStep('light', 'blue', 9) !== step('light', 'blue', 9) && color(srgbStep('light', 'blue', 9)) !== color(step('light', 'blue', 9)), true, 'blue 9 in light differs between the two gamuts, so the lines above tell them apart');
});

await test('tokens: tokens.palettes.css loads alone and holds every scale of the source in each mode', async () => {
  const read = async (theme) => {
    const frame = document.createElement('iframe');
    frame.style.cssText = 'width:300px;height:100px;border:0;display:block';
    const probes = families.flatMap((s) => [`${s}-9`, `${s}-a9`, `${s}-500`]);
    frame.srcdoc = `<!doctype html><html data-theme="${theme}"><link rel="stylesheet" href="${new URL('../../tokens/tokens.palettes.css', import.meta.url).href}"><body>${probes.map((p) => `<i data-p="${p}" style="color:var(--${p}, transparent)"></i>`).join('')}`;
    stage.append(frame);
    await new Promise((r) => frame.addEventListener('load', r, { once: true }));
    try { return { scheme: frame.contentWindow.getComputedStyle(frame.contentDocument.documentElement).colorScheme, ...Object.fromEntries([...frame.contentDocument.querySelectorAll('i')].map((el) => [el.dataset.p, frame.contentWindow.getComputedStyle(el).color])) }; } finally { frame.remove(); }
  };
  eq(families.length, 31, 'tokens.palettes.css names the 31 families of the source folder');
  eq((await read('')).scheme, 'light dark', 'with no data-theme the file itself sets color-scheme: light dark on the root, so the OS preference picks the mode');
  for (const mode of ['light', 'dark']) {
    const want = Object.fromEntries(families.flatMap((s) => [[`${s}-9`, color(step(mode, s, 9))], [`${s}-a9`, color(alpha(mode, s, 'a9'))], [`${s}-500`, color(src[s].tonal['500'].css)]]));
    eq(await read(mode), { scheme: mode, ...want }, `${mode}: step 9, a9 and 500 of all ${families.length} families, with this file alone`);
  }
});

await test('tokens: the shell lengths are whole at F = 10, 14 and 22', async () => {
  const names = ['sidebar-width', 'rail-width', 'header-height', 'measure', 'dock-width'];
  const at = (f) => {
    const el = stage.appendChild(document.createElement('div'));
    el.className = 'scope';
    el.style.fontSize = f + 'px';
    const probes = names.map((n) => { const i = el.appendChild(document.createElement('i')); i.style.cssText = `display:block;width:var(--layout-${n})`; return getComputedStyle(i).width; });
    el.remove();
    return probes;
  };
  eq(at(10), ['176px', '38px', '26px', '440px', '644px'], 'F = 10');
  eq(at(14), ['240px', '70px', '50px', '616px', '916px'], 'F = 14');
  eq(at(22), ['368px', '134px', '98px', '968px', '1460px'], 'F = 22');
});

await test('tokens: the grid gutter and the grid inset (half of it, M) are whole at F = 10, 14 and 22', async () => {
  const at = (f, token = '--page-gutter') => {
    const el = stage.appendChild(document.createElement('div'));
    el.className = 'scope';
    el.style.fontSize = f + 'px';
    const i = el.appendChild(document.createElement('i'));
    i.style.cssText = 'display:block;width:var(' + token + ')';
    const w = getComputedStyle(i).width;
    el.remove();
    return w;
  };
  eq([at(10), at(14), at(22)], ['2px', '10px', '26px'], 'F = 10, 14, 22');
  eq([at(10, '--page-inset'), at(14, '--page-inset'), at(22, '--page-inset')], ['1px', '5px', '13px'], 'the inset is M: half a gutter, F - 9');
});

await test('tokens: the page padding steps: regular is the slot, compact the gutter floored at half a slot, and no tier multiplies either', async () => {
  const at = (f, token, cls = 'scope') => {
    const el = stage.appendChild(document.createElement('div'));
    el.className = cls;
    el.style.fontSize = f + 'px';
    const i = el.appendChild(document.createElement('i'));
    i.style.cssText = 'display:block;width:var(' + token + ')';
    const w = getComputedStyle(i).width;
    el.remove();
    return w;
  };
  eq([10, 14, 22].map((f) => at(f, '--page-margin-regular')), ['12px', '20px', '36px'], 'regular: S = 2F - 8');
  eq([10, 14, 22].map((f) => at(f, '--page-margin-compact')), ['6px', '10px', '26px'], 'compact: 2M, not under half a slot (6px at F = 10, where 2M is 2px)');
  for (const tier of ['tier-content', 'tier-brand']) eq([at(14, '--page-margin-regular', 'scope ' + tier), at(14, '--page-margin-compact', 'scope ' + tier)], ['20px', '10px'], tier + ' leaves the page padding alone');
});

// A host may wrap a page in a document of its own whose reset paints the body (a published artifact's frame does: body { background: #fff; color: #000 }).
// The page base must win on the body too, or the page shows the host's ground and text colour under the kit's dark surfaces.
await test('tokens: the page base paints the body over a host reset that set its background and colour', async () => {
  const abs = (path) => new URL(path, import.meta.url).href;
  const links = ['geometry', 'color', 'motion'].map((n) => `../../tokens/tokens.${n}.css`).concat('../../tokens/reset.css').map((h) => `<link rel="stylesheet" href="${abs(h)}">`).join('');
  for (const theme of ['light', 'dark']) {
    const f = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html><html data-theme="${theme}"><head><style>:root{color-scheme:light}body{margin:0;background:#fff;color:#000}</style>${links}</head><body><h1 id="h">Title</h1></body></html>` });
    f.style.cssText = 'width:300px;height:100px;border:0;display:block';
    await new Promise((resolve) => { f.addEventListener('load', resolve, { once: true }); stage.append(f); });
    const w = f.contentWindow, d = f.contentDocument, cs = (e) => w.getComputedStyle(e);
    const probe = d.createElement('i'); probe.style.cssText = 'background: var(--color-mid); color: var(--color-ink)'; d.body.append(probe);
    eq([cs(d.body).backgroundColor, cs(d.body).color, cs(d.getElementById('h')).color], [cs(probe).backgroundColor, cs(probe).color, cs(probe).color], `${theme}: the body's ground is the mid rung, and its text and a heading's are the ink`);
    f.remove();
  }
});

// L-033: a scope's children take the scope's body line (reset.css, @layer base). A length line height inherits as px, so before it a 22px paragraph in a 22px scope sat on the body's 20px lines.
// The body line is the type group's --type-body + --type-leading: 12px at F = 10, 20px at 14, 36px at 22 (docs/model.md, Body).
const LINE = { 10: '12px', 14: '20px', 22: '36px' };
await test('tokens: text in a scope sits on the scope\'s body line, at 10, 14 and 22px, in a ui-tier and in a nested scope', async () => {
  const lh = (id) => getComputedStyle(stage.querySelector('#' + id)).lineHeight;
  for (const f of [10, 14, 22]) {
    await mount(`<div class="scope" style="font-size:${f}px"><p id="p">Use it for a list of more than five.</p><article><section><div><p id="deep">A paragraph three levels down.</p></div></section></article><span id="s">an inline span</span></div>`);
    eq([lh('p'), lh('deep'), lh('s')], [LINE[f], LINE[f], LINE[f]], `F = ${f}: a paragraph, a paragraph three levels down and an inline span directly in the scope`);
  }
  for (const f of [10, 22]) {
    await mount(`<ui-tier tier="content" style="font-size:${f}px"><p id="p">In a tier.</p></ui-tier>`);
    eq(lh('p'), LINE[f], `F = ${f}: a paragraph in a ui-tier`);
  }
  await mount(`<div class="scope" style="font-size:10px"><div class="scope" style="font-size:22px"><p id="a">Inner 22.</p></div><p id="b">Outer 10.</p></div><div class="scope" style="font-size:22px"><div class="scope" style="font-size:10px"><p id="c">Inner 10.</p></div></div>`);
  eq([lh('a'), lh('b'), lh('c')], [LINE[22], LINE[10], LINE[10]], 'a nested scope\'s child takes the nested scope\'s line, either way round');
});

await test('tokens: a component and a type role directly in a scope keep their own line height, and the scope\'s tokens still resolve (Firefox voids them under a token line height on a scope)', async () => {
  await mount(`<div class="scope" style="font-size:22px"><ui-button id="b">Save</ui-button><h2 id="h" class="ty t-heading">Heading</h2><div><h2 id="h2" class="ty t-heading">Heading</h2></div><i id="i" style="display:block;height:var(--control-height)"></i><p><i id="pi" style="display:block;height:var(--control-height)"></i></p></div>`);
  const cs = (id) => getComputedStyle(stage.querySelector('#' + id));
  eq(cs('b').lineHeight, cs('b').fontSize, 'ui-button\'s own line height (1, in @layer kit) beats the scope\'s line');
  eq(cs('h').lineHeight, cs('h2').lineHeight, 'a .ty heading directly in the scope has the line height it has one level down');
  eq([cs('i').height, cs('pi').height, cs('b').height], ['62px', '62px', '62px'], 'the control height in the scope and in its paragraph is 4F - 26 at F = 22, and so is the button');
  await mount(`<div class="scope" style="font-size:10px"><ui-tier style="font-size:22px"><i id="t" style="display:block;height:var(--control-height)"></i></ui-tier><div class="scope" style="font-size:22px"><i id="n" style="display:block;height:var(--control-height)"></i></div></div>`);
  eq([cs('t').height, cs('n').height], ['62px', '62px'], 'a scope or a ui-tier directly in a scope is skipped: the control height in each is 4F - 26 at its own F = 22');
});

await test('tokens: the scope\'s line loses to a later @layer and to an unlayered rule, with the page files in their order', async () => {
  const abs = (path) => new URL(path, import.meta.url).href;
  const links = ['geometry', 'color', 'motion'].map((n) => `../../tokens/tokens.${n}.css`).concat('../../tokens/reset.css').map((h) => `<link rel="stylesheet" href="${abs(h)}">`).join('');
  const f = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html><html>${links}<style>@layer site { #a { line-height: 7px } } #b { line-height: 9px }</style><body><div class="scope" style="font-size:22px"><p id="a">a</p><p id="b">b</p><p id="c">c</p></div>` });
  f.style.cssText = 'width:300px;height:200px;border:0;display:block';
  await new Promise((resolve) => { f.addEventListener('load', resolve, { once: true }); stage.append(f); });
  const lh = (id) => f.contentWindow.getComputedStyle(f.contentDocument.getElementById(id)).lineHeight;
  eq([lh('a'), lh('b'), lh('c')], ['7px', '9px', LINE[22]], 'a rule in a later layer and an unlayered one win; an untouched paragraph takes the scope\'s line');
  f.remove();
});

await test('tokens: each surface sets the fills of its level on itself, so a part inside a card or a dialog reads its host\'s rungs, not the page\'s (D80)', async () => {
  for (const scheme of ['light', 'dark']) {
    await mount(`<div class="scope" style="font-size:14px;color-scheme:${scheme}"><i id="p" style="display:block;color:var(--color-fill);background:var(--color-fill-up);border-color:var(--color-fill-down)"></i>`
      + `<ui-card><i id="c" style="display:block;color:var(--color-fill);background:var(--color-fill-up);border-color:var(--color-fill-down)"></i></ui-card>`
      + `<ui-card level="dialog"><i id="d" style="display:block;color:var(--color-fill);background:var(--color-fill-up);border-color:var(--color-fill-down)"></i></ui-card></div>`);
    const scope = document.querySelector('.scope');
    const at = (value) => { const i = document.createElement('i'); i.style.color = value; scope.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
    const read = (id) => { const st = getComputedStyle(document.getElementById(id)); return [st.color, st.backgroundColor, st.borderTopColor]; };
    const r = (...names) => names.map((n) => at(`var(--color-${n})`));
    eq(read('p'), r('mid', 'over-1', 'under-1'), `${scheme}: on the page, the fills are mid, over-1 and under-1`);
    eq(read('c'), r('over-1', 'over-2', 'mid'), `${scheme}: in a card (the surface level), over-1, over-2 and mid`);
    eq(read('d'), r('over-2', 'over-2', 'over-1'), `${scheme}: in a card at level dialog, over-2 (held at the top), over-2 and over-1`);
    eq([getComputedStyle(document.querySelector('ui-card')).backgroundColor, getComputedStyle(document.querySelector('ui-card[level="dialog"]')).backgroundColor], r('over-1', 'over-2'), `${scheme}: the card paints over-1, at level dialog over-2`);
  }
  eq(getComputedStyle(document.getElementById('c')).backgroundColor !== getComputedStyle(document.getElementById('p')).backgroundColor, true, 'dark: a card\'s --color-fill-up is not the page\'s, so the card declares its own');
});

// tokens/values.js works a length out with no browser; here the browser says what it is. A length may be negative, so each is read as a margin.
await test('tokens: tokenValues gives every length the browser computes, at 10, 14, 16 and 22px, in each space tier and with constants moved', async () => {
  const cases = [...[10, 14, 16, 22].map((F) => [F, {}]), ...[1.5, 2].map((t) => [16, { '--tiers-base': t }]), [14, { '--control-mg': 1.2, '--radius-slope': 2, '--radius-offset': '0px', '--control-slot-slope': 2.5, '--page-factor': 2, '--type-floor': '20px' }]];
  const bad = []; let read = 0;
  for (const [F, constants] of cases) {
    const values = tokenValues(F, constants);
    const box = await mount(`<div class="scope" style="font-size:${F}px;${Object.entries(constants).map(([k, v]) => `${k}:${v}`).join(';')}">${Object.keys(values).map((name) => `<i data-name="${name}" style="display:block;margin-left:var(${name})"></i>`).join('')}</div>`);
    for (const el of box.querySelectorAll('i')) {
      const got = parseFloat(getComputedStyle(el).marginLeft), want = values[el.dataset.name]; read++;
      if (!(Math.abs(got - want) < 0.02)) bad.push(`${el.dataset.name} at ${F}px ${JSON.stringify(constants)}: ${got}, tokenValues ${want}`);
    }
  }
  eq([bad, read > 700], [[], true], `${read} lengths read`);
});

await test('tokens: .visually-hidden is in the accessibility tree and not drawn, and a skip link with it shows while it, or something in it, has focus', async () => {
  await mount('<div><a id="skip" class="visually-hidden" href="#main">Skip to the content</a><p id="box" class="visually-hidden">Press <button id="in">Save</button></p>'
    + '<table style="position:relative"><caption id="cap" class="visually-hidden">Orders this week</caption><tbody><tr><td>12</td></tr></tbody></table><button id="out">Next</button><a id="plain" href="#main">Skip to the content</a></div>');
  const el = (id) => /** @type {HTMLElement} */ (stage.querySelector('#' + id)), size = (id) => { const b = el(id).getBoundingClientRect(); return [b.width, b.height]; };
  const hidden = (id) => { const s = getComputedStyle(el(id)); return [size(id), s.position, s.clipPath, s.visibility]; };
  for (const id of ['skip', 'box', 'cap']) eq(hidden(id), [[1, 1], 'absolute', 'inset(50%)', 'visible'], `${id}: one clipped pixel out of the flow, and still read`);
  el('skip').focus();
  eq([document.activeElement?.id, getComputedStyle(el('skip')).position, getComputedStyle(el('skip')).clipPath, size('skip')], ['skip', 'static', 'none', size('plain')], 'focused: drawn as the same link without the class');
  el('in').focus();
  eq([hidden('skip')[0], getComputedStyle(el('box')).position, size('in')[0] > 1], [[1, 1], 'static', true], 'focus on: the link is hidden again, and the box holding the focus shows');
  el('out').focus();
  eq(hidden('box')[0], [1, 1], 'and is hidden when focus leaves it');
});
