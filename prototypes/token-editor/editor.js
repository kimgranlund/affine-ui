// The token editor: reads every constant from the token groups' own stylesheets and lets a reader change them on main,
// the kit's own scope, where every example of the catalog is drawn. The sidebar, the editor itself, keeps the system's defaults.
// Nothing is written back to the repo.
const ROOT = '../../';
const $ = (id) => document.getElementById(id);
const kit = $('kit');
const text = (url) => fetch(url).then((r) => (r.ok ? r.text() : ''));

/** Items not drawn, with the reason. */
const SKIP = { 'block-jig': 'the jig is a tuning panel for a whole page, and its example throws outside one' };

/** The group ids, in load order, read from tokens/registry.ts. Colour and materials come from the theme. */
async function groupIds() {
  const src = await text(`${ROOT}tokens/registry.ts`);
  return [...src.matchAll(/[f]rom '\.\/([\w-]+)\/\1\.manifest\.ts'/g)].map((m) => m[1]).filter((id) => id !== 'color' && id !== 'materials');
}

/** A group's constants: each declaration of its first `:root {` rule whose value is a literal, with its comment as the reason. */
async function constantsOf(id) {
  const css = await text(`${ROOT}tokens/${id}/${id}.css`);
  const block = css.match(/^:root \{\n([\s\S]*?)^\}/m)?.[1] ?? '';
  const out = [];
  for (const line of block.split('\n')) {
    const m = line.match(/^\s*(--[\w-]+):\s*([^;]+);\s*(?:\/\*\s*(.*?)\s*\*\/)?/);
    if (!m || /var\(|calc\(|max\(|min\(|clamp\(/.test(m[2])) continue;
    out.push({ name: m[1], value: m[2].trim(), why: m[3] ?? '' });
  }
  return out;
}

/** A stylesheet whose root rules are moved onto main, so its tokens resolve there and not on the page. @imports go first. */
function scopedSheet(css) {
  const imports = [...css.matchAll(/@import[^;]+;/g)].map((m) => m[0]);
  let body = css.replace(/@import[^;]+;/g, '').replaceAll(':root', '#kit');
  const style = document.createElement('style');
  style.textContent = `${imports.join('\n')}\n${body}`;
  return style;
}

/** The themes, read from tokens/themes/registry.ts; each one's built stylesheet moved onto main, with its material. */
async function themes() {
  const src = await text(`${ROOT}tokens/themes/registry.ts`);
  const ids = [...src.matchAll(/[f]rom '\.\/([\w-]+)\.theme\.ts'/g)].map((m) => m[1]);
  return Promise.all(ids.map(async (id) => {
    const css = await text(`${ROOT}tokens/tokens.theme-${id}.css`);
    return { id, css, material: css.match(/data-material="([\w-]+)"/)?.[1] ?? '' };
  }));
}

const defaults = new Map(); // name -> default value
const state = { F: 14, scheme: '', theme: '', values: new Map() }; // values: name -> changed value
let themeList = [];
const fields = new Map(); // name -> { field, input, why }

function applyAll() {
  kit.style.fontSize = `${state.F}px`;
  for (const name of defaults.keys()) {
    const v = state.values.get(name);
    if (v === undefined) kit.style.removeProperty(name); else kit.style.setProperty(name, v);
  }
  if (state.scheme) kit.dataset.theme = state.scheme; else delete kit.dataset.theme;
  const t = themeList.find((x) => x.id === state.theme);
  if (t) kit.dataset.affineTheme = t.id; else delete kit.dataset.affineTheme;
  if (t?.material) kit.dataset.material = t.material; else delete kit.dataset.material;
  const only = $('ed-changed').checked;
  for (const [name, f] of fields) {
    const changed = state.values.has(name);
    f.field.hidden = only && !changed;
    f.field.setAttribute('help', changed ? `Changed from ${defaults.get(name)}. ${f.why}` : f.why);
    const want = state.values.get(name) ?? defaults.get(name);
    if (!f.input.matches(':focus-within') && f.input.value !== want) f.input.value = want;
  }
  for (const d of $('ed-groups').children) {
    const n = d.querySelectorAll('ui-field').length;
    const c = [...d.querySelectorAll('ui-field')].filter((x) => state.values.has(x.dataset.name)).length;
    d.querySelector('.count').textContent = c ? `${c} of ${n}` : `${n}`;
  }
  const json = JSON.stringify(toJson(), null, 2);
  if (!$('ed-json').matches(':focus-within')) $('ed-json').value = json;
  if (String($('ed-f').value) !== String(state.F)) $('ed-f').value = String(state.F);
  if ($('ed-scheme').value !== state.scheme) $('ed-scheme').value = state.scheme;
  if ($('ed-theme').value !== state.theme) $('ed-theme').value = state.theme;
}

function toJson() {
  const out = { F: `${state.F}px` };
  if (state.scheme) out.scheme = state.scheme;
  if (state.theme) out.theme = state.theme;
  for (const [k, v] of state.values) out[k] = v;
  return out;
}

function setValue(name, value) {
  const v = String(value ?? '').trim();
  if (!v || v === defaults.get(name)) state.values.delete(name); else state.values.set(name, v);
}

function fromJson(src) {
  const obj = JSON.parse(src);
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('expected an object of names and values');
  const skipped = [];
  state.values.clear();
  for (const [k, v] of Object.entries(obj)) {
    if (k === 'F') state.F = parseFloat(v) || 14;
    else if (k === 'scheme') state.scheme = ['light', 'dark'].includes(v) ? v : '';
    else if (k === 'theme') state.theme = themeList.some((t) => t.id === v) ? v : (skipped.push(`theme ${v}`), '');
    else if (defaults.has(k)) setValue(k, v);
    else skipped.push(k);
  }
  return skipped;
}

function say(message, tone) {
  const box = $('ed-msg');
  box.querySelector('[data-part="description"]').textContent = message;
  if (tone) box.dataset.tone = tone; else delete box.dataset.tone;
  box.hidden = false;
}

const el = (tag, attrs = {}, ...children) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  e.append(...children);
  return e;
};

async function buildEditor() {
  const ids = await groupIds();
  const groups = await Promise.all(ids.map(async (id) => ({ id, constants: await constantsOf(id) })));
  const acc = $('ed-groups');
  for (const g of groups) {
    if (!g.constants.length) continue;
    const stack = el('ui-stack', { gap: 'field' });
    for (const c of g.constants) {
      defaults.set(c.name, c.value);
      const input = el('ui-input', { value: c.value, spellcheck: 'false', 'aria-label': c.name });
      const reset = el('ui-button', { variant: 'quiet', 'aria-label': `Reset ${c.name}` }, el('ui-icon', { name: 'arrow-counter-clockwise' }));
      const field = el('ui-field', { label: c.name, help: c.why || false, 'data-name': c.name }, el('ui-join', {}, input, reset));
      input.addEventListener('input', () => { setValue(c.name, input.value); applyAll(); });
      reset.addEventListener('click', () => { state.values.delete(c.name); input.value = c.value; applyAll(); });
      fields.set(c.name, { field, input, why: c.why });
      stack.append(field);
    }
    acc.append(el('ui-disclosure', { open: g.id === 'control' },
      el('h3', {}, el('span', { 'data-part': 'summary' }, `${g.id} `, el('span', { class: 'count' }, String(g.constants.length)))),
      el('div', { 'data-part': 'panel' }, stack)));
  }
}

async function buildThemes() {
  // the colour tokens again, moved onto main, so a theme or a scheme set there resolves there alone
  document.head.append(scopedSheet(await text(`${ROOT}tokens/tokens.color.css`)));
  themeList = await themes();
  const list = $('ed-theme').querySelector('[data-part="list"]');
  for (const t of themeList) {
    document.head.append(scopedSheet(t.css));
    list.append(el('ui-option', { value: t.id }, t.id));
  }
}

/** Every example of every component, pattern and block in the catalog, with the files each one loads. */
async function buildKit() {
  const catalog = JSON.parse(await text(`${ROOT}kit/catalog.json`));
  const layers = [['Components', catalog.components, (x) => x.tag], ['Patterns', catalog.patterns, (x) => x.selector ?? x.id], ['Blocks', catalog.blocks, (x) => x.tag]];
  const css = new Set();
  const js = new Set();
  // the shells' files load too: the page is one, and a block's example may hold one
  for (const it of [...layers.flatMap(([, items]) => items), ...(catalog.shells ?? [])]) {
    for (const f of it.load?.css ?? []) css.add(f);
    if (it.load?.define) js.add(it.load.define);
    if (it.load?.script) js.add(it.load.script);
  }
  const before = document.querySelector('link[href="editor.css"]');
  for (const f of css) document.head.insertBefore(el('link', { rel: 'stylesheet', href: ROOT + f }), before);
  const failed = [];
  await Promise.all([...js].map((f) => import(ROOT + f).catch(() => failed.push(f))));
  return { layers, failed };
}

function drawKit({ layers, failed }) {
  kit.textContent = '';
  let total = 0;
  for (const [title, items, name] of layers) {
    const shown = items.filter((it) => !SKIP[name(it)]);
    total += shown.length;
    const grid = el('div', { class: 'kit-grid' });
    for (const it of shown) {
      const card = el('ui-card', { heading: name(it) });
      for (const ex of it.examples ?? []) {
        const specimen = el('div', { 'data-part': 'specimen' });
        specimen.innerHTML = ex.markup; // the catalog's own examples, from this repo
        card.append(el('div', { class: 'kit-ex' }, el('ui-text', { variant: 'caption' }, ex.title), specimen));
      }
      grid.append(card);
    }
    kit.append(el('section', { class: 'kit-layer', 'aria-label': title },
      el('header', {}, el('ui-text', { variant: 'heading' }, title), el('span', { class: 'count' }, String(shown.length))), grid));
  }
  $('kit-count').textContent = String(total);
  if (failed.length) say(`Could not load: ${failed.join(', ')}`, 'critical');
}

const kitFiles = buildKit();
await Promise.all([buildEditor(), buildThemes()]);
applyAll();

$('ed-f').addEventListener('input', (e) => { state.F = parseFloat(e.target.value) || 14; applyAll(); });
$('ed-scheme').addEventListener('input', (e) => { state.scheme = e.target.value ?? ''; applyAll(); });
$('ed-theme').addEventListener('input', (e) => { state.theme = e.target.value ?? ''; applyAll(); });
$('ed-changed').addEventListener('input', applyAll);
$('ed-reset').addEventListener('click', () => { state.values.clear(); state.F = 14; state.scheme = ''; state.theme = ''; applyAll(); });
$('ed-apply').addEventListener('click', () => {
  try {
    const skipped = fromJson($('ed-json').value);
    applyAll();
    $('ed-json').value = JSON.stringify(toJson(), null, 2);
    say(skipped.length ? `Applied; skipped ${skipped.join(', ')}.` : 'Applied.', skipped.length ? 'warning' : 'success');
  } catch (err) { say(`Not applied: ${err.message}`, 'critical'); }
});
$('ed-copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('ed-json').value); say('Copied.', 'success'); }
  catch { say('The clipboard was refused: select the text and copy it by hand.', 'warning'); }
});

drawKit(await kitFiles);
