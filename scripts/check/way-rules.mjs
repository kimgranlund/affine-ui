// The rules of the ways an entry's page writes its example (site/pickers.mjs, site/ways.mjs; D260): every state of every picker, each form held to the HTML one by what renders it. scripts/site-check.mjs runs them.
//   statesOf(picks)                 every state a picker can be put in
//   a2uiProblems(entry, texts, …)   a state A2UI's table covers gives the same element back through the kit's adapter; one it does not is refused for a reason that table bears out
//   importProblems(texts, …)         the files a form's note names register the kit's elements it holds, and no other
//   wayBundle(texts)                a script that mounts each form with the framework the repo pins and gives what differs from the HTML form, or does not hear a click
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { esbuild } from '../build/bundles.mjs';
import { createA2ui } from '../../kit/core/a2ui.js';
import { parse } from '../validate.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
export const statesOf = (picks) => picks.reduce((all, p) => all.flatMap((s) => p.values.map(([v]) => ({ ...s, [p.id]: v }))), [{}]);
/** An element read from markup, its attributes in one order. */
const shape = (markup) => { const of = (n) => (n.type === 'text' ? n.text : [n.tag, n.attrs.map((a) => `${a.name}=${a.value ?? ''}`).sort(), n.children.map(of)]); return JSON.stringify(parse(markup).nodes.map(of)); };

/** What A2UI's v1.0 basic catalog requires of a component (`required` in https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json, read 2026-12-30), and an action's event its `name` (common_types.json). */
const A2UI_NEEDS = { Button: ['component', 'child', 'action'] };
/** `texts`: `[{ state, html, a2ui, gap }]`. `table` is kit/a2ui.ts's list, `mapping` what the adapter takes. Returns `{ bad, covered }`. */
export function a2uiProblems(entry, texts, table) {
  const row = table.find((x) => x.a2ui === entry.a2ui.component), bad = [], adapter = createA2ui({ components: table, icons: {} });
  let covered = 0;
  const can = (k, v) => row.props.some((p) => p.from.startsWith(`${k}=`) && !p.none && (p.values?.[p.from.slice(k.length + 1)] ?? p.from.slice(k.length + 1)) === v);
  for (const { state, html, a2ui, gap } of texts) {
    const at = Object.values(state).join(' '), [el] = parse(html).nodes, plain = el.children.length === 1 && el.children[0].type === 'text', over = el.attrs.filter((a) => !can(a.name, a.value));
    if ((a2ui !== null) !== (plain && !over.length)) { bad.push(`${at}: ${a2ui === null ? 'refused, and the table covers it' : `written, and the table has no ${over.map((a) => a.name).join(', ') || 'icon beside a label'}`}`); continue; }
    if (a2ui === null) { for (const a of over) if (!gap.includes(`\`${a.name}`)) bad.push(`${at}: the page does not say that A2UI has no ${a.name}`); if (el.children.length > 1 && !gap.includes('icon beside the label')) bad.push(`${at}: the page does not say that A2UI has no icon there`); continue; }
    covered++;
    const list = JSON.parse(a2ui), needs = A2UI_NEEDS[list[0].component]?.filter((k) => list[0][k] === undefined) ?? ['a component of the catalog'];
    if (needs.length || !list[0].action?.event?.name) bad.push(`${at}: its ${list[0].component} has no ${needs.join(', ') || 'event with a name in its action'}, which A2UI requires`);
    const back = adapter.toMarkup(list[0].id, list).markup;
    if (shape(back) !== shape(html)) bad.push(`${at}: the kit's adapter gives ${back}, not ${html}`);
  }
  return { bad, covered };
}

/** The files a form's note names. */
export const namedIn = (note) => [...note.matchAll(/`(@affine-ui\/kit\/[\w/-]+\.define\.js)`/g)].map((m) => m[1]);
/** Every kit tag of a state's element is registered by a file the note over each form names, and each file named registers one of them. `texts` with `notes: { id: note }`; `registers(file)` gives the tags a file registers. */
export const importProblems = (texts, registers) => texts.flatMap(({ state, html, notes }) => { const tags = [...new Set([...html.matchAll(/<(ui-[\w-]+)/g)].map((m) => m[1]))].sort().join(); return Object.entries(notes).flatMap(([id, note]) => { const got = namedIn(note).flatMap(registers).sort().join(); return got === tags ? [] : [`${Object.values(state).join(' ')}: the ${id} note's imports register ${got || 'nothing'}, the element holds ${tags}`]; }); });
/** `texts`: `[{ state, html, react, vue, svelte, jsx, notes }]`. The script loads the files the notes name and no other, and sets `globalThis.waysRendered`, a promise of `{ counts, bad }`. */
export async function wayBundle(texts) {
  const { compile } = await import('svelte/compiler');
  const jsx = (from, key) => `/** @jsxImportSource ${from} */\nexport default [${texts.map((t) => `(run) => (${t[key]})`).join(',\n')}];`;
  const files = {
    react: [jsx('react', 'react'), 'jsx'], jsx: [jsx('@affine-ui/kit', 'jsx'), 'jsx'],
    svelte: [`${texts.map((_, i) => `import S${i} from 'way:svelte-${i}';`).join('\n')}\nexport default [${texts.map((_, i) => `S${i}`).join(',')}];`, 'js'],
    ...Object.fromEntries(texts.map((t, i) => [`svelte-${i}`, [compile(`<script>let { run } = $props();</script>${t.svelte}`, { generate: 'client', filename: `Way${i}.svelte`, warningFilter: () => false }).js.code, 'js']])),
  };
  const contents = `import { createRoot } from 'react-dom/client'; import { flushSync } from 'react-dom'; import { createApp } from 'vue'; import { mount as svelte } from 'svelte'; import { mount } from '@affine-ui/kit/core/jsx.js'; import { setIconSource } from '@affine-ui/kit/components/icon/icon.js';
setIconSource(null);
${[...new Set(texts.flatMap((t) => Object.values(t.notes).flatMap(namedIn)))].map((f) => `import '${f}';`).join(' ')} import react from 'way:react'; import jsx from 'way:jsx'; import sv from 'way:svelte';
const texts = ${JSON.stringify(texts.map(({ state, html, vue }) => ({ at: Object.values(state).join(' '), html, vue })))};
const put = {
  html: (host, i, run) => { host.innerHTML = texts[i].html; host.firstElementChild.addEventListener('click', run); },
  react: (host, i, run) => flushSync(() => createRoot(host).render(react[i](run))),
  vue: (host, i, run) => { const app = createApp({ template: texts[i].vue, methods: { run } }); app.config.compilerOptions.isCustomElement = (t) => t.startsWith('ui-'); app.mount(host); },
  svelte: (host, i, run) => svelte(sv[i], { target: host, props: { run } }),
  jsx: (host, i, run) => mount(jsx[i](run), host),
};
const shape = (n) => n.nodeType === 3 ? n.data.trim() : [n.localName, [...n.attributes].map((a) => a.name + '=' + a.value).sort(), [...n.childNodes].filter((c) => c.nodeType === 1 ? c.localName !== 'svg' : c.nodeType === 3 && c.data.trim()).map(shape)];
globalThis.waysRendered = (async () => {
  const bad = [], counts = {}, made = {};
  for (const [way, fn] of Object.entries(put)) for (let i = 0; i < texts.length; i++) {
    const host = document.createElement('div'); document.body.append(host); let runs = 0;
    try { fn(host, i, () => { runs++; }); } catch (e) { bad.push(way + ' ' + texts[i].at + ': ' + e.message); continue; }
    (made[way] ??= [])[i] = { host, runs: () => runs };
  }
  await Promise.all([...document.querySelectorAll('*')].map((e) => e.settled)); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  for (const way of Object.keys(put)) for (let i = 0; i < texts.length; i++) {
    const m = made[way]?.[i], el = m?.host.firstElementChild; if (!m) continue;
    if (!el || m.host.children.length !== 1) { bad.push(way + ' ' + texts[i].at + ': rendered ' + m.host.innerHTML.slice(0, 80)); continue; }
    counts[way] = (counts[way] ?? 0) + 1;
    const bare = [el, ...el.querySelectorAll('*')].find((e) => e.localName.includes('-') && !customElements.get(e.localName)); if (bare) bad.push(way + ' ' + texts[i].at + ': <' + bare.localName + '> is registered by nothing its note names');
    const got = JSON.stringify(shape(el)), want = JSON.stringify(shape(made.html[i].host.firstElementChild));
    if (got !== want) bad.push(way + ' ' + texts[i].at + ': ' + got + ', the HTML gives ' + want);
    el.click(); const heard = el.hasAttribute('disabled') ? 0 : 1;
    if (m.runs() !== heard) bad.push(way + ' ' + texts[i].at + ': a click ran the listener ' + m.runs() + ' times, not ' + heard);
  }
  return { counts, bad };
})();`;
  const es = await esbuild(), vue = createRequire(`${root}package.json`).resolve('vue/dist/vue.esm-bundler.js');
  const ways = { name: 'ways', setup: (b) => { b.onResolve({ filter: /^way:/ }, ({ path }) => ({ path: path.slice(4), namespace: 'way' })); b.onResolve({ filter: /^vue$/ }, () => ({ path: vue })); b.onLoad({ filter: /.*/, namespace: 'way' }, ({ path }) => ({ contents: files[path][0], loader: files[path][1], resolveDir: root })); } };
  const out = await es.build({ plugins: [ways], stdin: { contents, resolveDir: root, sourcefile: 'ways.js' }, bundle: true, format: 'iife', write: false, jsx: 'automatic', target: 'es2022', logLevel: 'silent', conditions: ['browser', 'production'], mainFields: ['browser', 'module', 'main'], define: { 'process.env.NODE_ENV': '"production"', __VUE_OPTIONS_API__: 'true', __VUE_PROD_DEVTOOLS__: 'false', __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false' } });
  return out.outputFiles[0].text;
}
