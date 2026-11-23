import { stage, pageSheets, eq, test } from './harness.js';
import { roleSizes } from '../../scripts/token-schema.mjs';

// The type roles as the browser computes them, against the type manifest (through kit/catalog.json, built from it) and the model's size rules
// (scripts/token-schema.mjs roleSizes, worked out from docs/model.md, not from the stylesheet). Google Fonts is answered empty by the check, so this proves
// the declared stacks and weights, not the faces drawn.
const { type } = await (await fetch(new URL('../catalog.json', import.meta.url))).json();

await test('type roles: size, line height, weight and family of each role at 10, 14 and 22px, in a Brand tier, and the kicker, with and without fonts.css', async () => {
  if (!window.fontsAsked) throw new Error('needs the check to answer Google Fonts: run it through npm run check');
  const link = `<link rel="stylesheet" href="${new URL('../../tokens/fonts.css', import.meta.url).href}">`;
  const face = (id) => type.faces.find((f) => f.id === id).family.replaceAll('"', '');
  const spans = type.roles.flatMap((r) => ['sm', '', 'lg'].map((k) => `<span data-r="${r.id}" data-k="${k || 'md'}" class="${r.markup}${k ? ' ' + k : ''}">${r.name}</span>`)).join('')
    + '<span data-m="kicker" class="ty t-label t-kicker">K</span>';
  const scopes = [[10, 1], [14, 1], [22, 1], [18, 2]].map(([F, tier]) => tier === 1
    ? `<div class="scope" data-f="${F}" data-t="1" style="font-size:${F}px">${spans}</div>`
    : `<div class="scope" style="font-size:14px"><div class="scope tier-brand" data-f="${F}" data-t="${tier}">${spans}</div></div>`).join('');
  const read = async (fonts) => {
    const frame = document.createElement('iframe');
    frame.style.cssText = 'width:600px;height:200px;border:0;display:block';
    frame.srcdoc = `<!doctype html><html data-theme="light">${pageSheets()}${fonts ? link : ''}<body>${scopes}`;
    stage.append(frame);
    await new Promise((r) => frame.addEventListener('load', r, { once: true }));
    try {
      const w = frame.contentWindow;
      return [...frame.contentDocument.querySelectorAll('[data-f]')].map((s) => ({ F: +s.dataset.f, tier: +s.dataset.t, actual: s.querySelector(':scope > [data-m]') && { px: w.getComputedStyle(s).fontSize,
        roles: [...s.querySelectorAll(':scope > [data-r]')].map((el) => { const cs = w.getComputedStyle(el); return [el.dataset.r, el.dataset.k, parseFloat(cs.fontSize), parseFloat(cs.lineHeight), cs.fontWeight, cs.fontFamily.replaceAll('"', '')]; }),
        kicker: (() => { const cs = w.getComputedStyle(s.querySelector(':scope > [data-m]')); return [cs.fontWeight, cs.textTransform, cs.fontFamily.replaceAll('"', '')]; })() } }));
    } finally { frame.remove(); }
  };
  for (const fonts of [false, true]) {
    const mode = fonts ? 'fonts' : 'plain';
    for (const { F, tier, actual } of await read(fonts)) {
      eq(actual.px, `${F}px`, `the scope's text size (${F}px, tier ${tier})`);
      const want = type.roles.flatMap((r) => [['sm', F - 2], ['md', F], ['lg', F + 2]].map(([k, f]) => {
        const size = roleSizes(f, r.tierMultiplied ? tier : 1)[r.id];
        return [r.id, k, size, size + roleSizes(F).leading, r.weight[mode], face(r.face[mode])];
      }));
      eq(actual.roles, want, `${fonts ? 'with' : 'without'} fonts.css at ${F}px, tier ${tier}: [role, scale, size, line height, weight, family]`);
      const k = type.modifiers.find((m) => m.id === 'kicker');
      eq(actual.kicker, [k.sets.weight, k.sets.transform, fonts ? face(k.sets.face) : face(type.roles.find((r) => r.id === 'label').face.plain)], `the kicker ${fonts ? 'with' : 'without'} fonts.css at ${F}px`);
    }
  }
});
