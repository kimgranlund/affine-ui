// The token editor: reads every constant from the token groups' own stylesheets, lets a reader change them on the root,
// and draws every example of the catalog below, so the whole kit follows. Nothing is written back to the repo.
const ROOT = '../../';
const root = document.documentElement;
const $ = (id) => document.getElementById(id);

/** The group ids, in load order, read from tokens/registry.ts. Colour and materials are left to the theme. */
async function groupIds() {
  const text = await (await fetch(`${ROOT}tokens/registry.ts`)).text();
  return [...text.matchAll(/[f]rom '\.\/([\w-]+)\/\1\.manifest\.ts'/g)].map((m) => m[1]).filter((id) => id !== 'color' && id !== 'materials');
}

/** A group's constants: each declaration of its first `:root {` rule whose value is a literal, with its comment as the reason. */
async function constantsOf(id) {
  const css = await (await fetch(`${ROOT}tokens/${id}/${id}.css`)).text();
  const block = css.match(/^:root \{\n([\s\S]*?)^\}/m)?.[1] ?? '';
  const out = [];
  for (const line of block.split('\n')) {
    const m = line.match(/^\s*(--[\w-]+):\s*([^;]+);\s*(?:\/\*\s*(.*?)\s*\*\/)?/);
    if (!m || /var\(|calc\(|max\(|min\(|clamp\(/.test(m[2])) continue;
    out.push({ name: m[1], value: m[2].trim(), why: m[3] ?? '' });
  }
  return out;
}

/** The themes, read from tokens/themes/registry.ts; each one's material from its built stylesheet's header. */
async function themes() {
  const text = await (await fetch(`${ROOT}tokens/themes/registry.ts`)).text();
  const ids = [...text.matchAll(/[f]rom '\.\/([\w-]+)\.theme\.ts'/g)].map((m) => m[1]);
  return Promise.all(ids.map(async (id) => {
    const href = `${ROOT}tokens/tokens.theme-${id}.css`;
    const css = await fetch(href).then((r) => (r.ok ? r.text() : ''));
    return { id, href, material: css.match(/data-material="([\w-]+)"/)?.[1] ?? '' };
  }));
}

/** Items not drawn, with the reason. */
const SKIP = { 'block-jig': 'the jig is a tuning panel for a whole page, and its example throws outside one' };

const defaults = new Map(); // name -> default value
const state = { F: 14, scheme: '', theme: '', values: new Map() }; // values: name -> changed value
let themeList = [];

function applyAll() {
  root.style.fontSize = `${state.F}px`;
  for (const name of defaults.keys()) {
    const v = state.values.get(name);
    if (v === undefined) root.style.removeProperty(name); else root.style.setProperty(name, v);
  }
  if (state.scheme) root.dataset.theme = state.scheme; else delete root.dataset.theme;
  const t = themeList.find((x) => x.id === state.theme);
  if (t) root.dataset.affineTheme = t.id; else delete root.dataset.affineTheme;
  if (t?.material) root.dataset.material = t.material; else delete root.dataset.material;
  for (const row of document.querySelectorAll('.ed-c')) {
    const changed = state.values.has(row.dataset.name);
    row.classList.toggle('changed', changed);
    row.hidden = $('ed-changed').checked && !changed;
    const input = row.querySelector('input');
    if (document.activeElement !== input) input.value = state.values.get(row.dataset.name) ?? defaults.get(row.dataset.name);
  }
  $('ed-json').value = JSON.stringify(toJson(), null, 2);
  $('ed-f').value = state.F;
  $('ed-scheme').value = state.scheme;
  $('ed-theme').value = state.theme;
}

function toJson() {
  const out = { F: `${state.F}px` };
  if (state.scheme) out.scheme = state.scheme;
  if (state.theme) out.theme = state.theme;
  for (const [k, v] of state.values) out[k] = v;
  return out;
}

function setValue(name, value) {
  const v = String(value).trim();
  if (!v || v === defaults.get(name)) state.values.delete(name); else state.values.set(name, v);
}

function fromJson(text) {
  const obj = JSON.parse(text);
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

async function buildEditor() {
  const ids = await groupIds();
  const groups = await Promise.all(ids.map(async (id) => ({ id, constants: await constantsOf(id) })));
  const host = $('ed-groups');
  host.textContent = '';
  for (const g of groups) {
    if (!g.constants.length) continue;
    const d = document.createElement('details');
    d.className = 'ed-group';
    d.open = g.id === 'control';
    const s = document.createElement('summary');
    s.innerHTML = `${g.id} <span class="n">${g.constants.length}</span>`;
    d.append(s);
    for (const c of g.constants) {
      defaults.set(c.name, c.value);
      const row = document.createElement('div');
      row.className = 'ed-c';
      row.dataset.name = c.name;
      const inputId = `c${c.name}`;
      row.innerHTML = `<label for="${inputId}"></label><input id="${inputId}"><button type="button" title="Reset to the default">↺</button>`;
      row.querySelector('label').textContent = c.name;
      const input = row.querySelector('input');
      input.value = c.value;
      input.title = `default ${c.value}`;
      input.addEventListener('input', () => { setValue(c.name, input.value); applyAll(); });
      row.querySelector('button').addEventListener('click', () => { state.values.delete(c.name); applyAll(); });
      if (c.why) { const w = document.createElement('div'); w.className = 'why'; w.textContent = c.why; row.append(w); }
      d.append(row);
    }
    host.append(d);
  }
}

async function buildThemes() {
  themeList = await themes();
  const sel = $('ed-theme');
  for (const t of themeList) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = t.href;
    document.head.append(link);
    sel.append(new Option(t.id, t.id));
  }
}

/** Every example of every component, pattern and block in the catalog, with the files each one loads. */
async function buildKit() {
  const catalog = await (await fetch(`${ROOT}kit/catalog.json`)).json();
  const layers = [['Components', catalog.components, (x) => x.tag], ['Patterns', catalog.patterns, (x) => x.selector ?? x.id], ['Blocks', catalog.blocks, (x) => x.tag]];
  const css = new Set();
  const js = new Set();
  // the shells' files load too, since a block's example may hold one; the shells themselves are whole pages and are not drawn
  for (const it of [...layers.flatMap(([, items]) => items), ...(catalog.shells ?? [])]) {
    for (const f of it.load?.css ?? []) css.add(f);
    if (it.load?.define) js.add(it.load.define);
    if (it.load?.script) js.add(it.load.script);
  }
  for (const f of css) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = ROOT + f;
    document.head.insertBefore(link, document.querySelector('link[href="editor.css"]'));
  }
  const failed = [];
  await Promise.all([...js].map((f) => import(ROOT + f).catch(() => failed.push(f))));

  const kit = $('kit');
  kit.textContent = '';
  for (const [title, items, name] of layers) {
    const sec = document.createElement('section');
    sec.className = 'kit-layer';
    const shown = items.filter((it) => !SKIP[name(it)]);
    sec.innerHTML = `<h2>${title} <small>${shown.length}</small></h2><div class="kit-grid"></div>`;
    const grid = sec.querySelector('.kit-grid');
    for (const it of items) {
      if (SKIP[name(it)]) continue;
      const card = document.createElement('article');
      card.className = 'kit-item';
      const h = document.createElement('h3');
      h.textContent = name(it);
      card.append(h);
      for (const ex of it.examples ?? []) {
        const box = document.createElement('div');
        box.className = 'kit-ex';
        const t = document.createElement('div');
        t.className = 't';
        t.textContent = ex.title;
        const m = document.createElement('div');
        m.className = 'm';
        m.innerHTML = ex.markup; // the catalog's own examples, from this repo
        box.append(t, m);
        card.append(box);
      }
      grid.append(card);
    }
    kit.append(sec);
  }
  if (failed.length) $('ed-msg').textContent = `Could not load: ${failed.join(', ')}`;
}

$('ed-f').addEventListener('input', (e) => { state.F = parseFloat(e.target.value) || 14; applyAll(); });
$('ed-scheme').addEventListener('change', (e) => { state.scheme = e.target.value; applyAll(); });
$('ed-theme').addEventListener('change', (e) => { state.theme = e.target.value; applyAll(); });
$('ed-changed').addEventListener('change', applyAll);
$('ed-reset').addEventListener('click', () => { state.values.clear(); state.F = 14; state.scheme = ''; state.theme = ''; applyAll(); });
$('ed-apply').addEventListener('click', () => {
  try {
    const skipped = fromJson($('ed-json').value);
    applyAll();
    $('ed-msg').textContent = skipped.length ? `Applied; skipped ${skipped.join(', ')}` : 'Applied.';
  } catch (err) { $('ed-msg').textContent = `Not applied: ${err.message}`; }
});
$('ed-copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('ed-json').value); $('ed-msg').textContent = 'Copied.'; }
  catch { $('ed-json').select(); $('ed-msg').textContent = 'Selected: copy it by hand.'; }
});

await Promise.all([buildEditor(), buildThemes()]);
applyAll();
await buildKit();
