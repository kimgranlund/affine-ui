// The design system's own address (D264), site/dist/design-system/: an overview that says what is where (index.html), how every size is worked out (geometry.html, from docs/model.md) and which element to use (choosing.html, from kit/choices.ts).
// Every name, sentence, count and link comes from the registries, the manifests and those two files, so a page cannot drift from them; only the sentences of GUIDE are written here. scripts/public-pages.mjs serves the three, each with the kit's own stylesheets and no script.
import { read } from '../fs.mjs';
import { inline, markdown } from './record-pages.mjs';
import { catalogEntries } from './package-schemas.mjs';
import { shareHead } from '../public-pages.mjs';

/** The pages: where each is served, its name and what it is, for the folder's list, the site's search and the page itself. */
export const DESIGN_PAGES = [
  { file: 'index.html', path: 'design-system/', title: 'Design system', what: 'What the design system holds and where each part is.' },
  { file: 'geometry.html', path: 'design-system/geometry.html', title: 'Geometry', what: 'How every size follows from one text size: controls, corners, spacing, surfaces and type.' },
  { file: 'choosing.html', path: 'design-system/choosing.html', title: 'Choosing an element', what: 'Which element to use, by what the person does with it.' },
];
/** The last part of docs/model.md the geometry page prints is the one before this: what follows is for whoever builds a component. */
export const MODEL_END = 'Fallbacks without the tokens';
const GUIDE = {
  foundations: 'The rules and values everything else is made from.',
  parts: 'What a page is built from. Each has a page with examples, settings, keyboard and accessibility.',
  icons: 'The icons are Phosphor\'s, drawn in the weight that fits their size.',
  agents: 'The same design system as files a program reads.',
};
const LAYERS = [['component', 'Components', '#/components'], ['pattern', 'Patterns', '#/patterns'], ['block', 'Blocks', '#/blocks'], ['shell', 'Shells', '#/blocks']];
const FOLDER = { component: 'components', pattern: 'patterns', block: 'blocks', shell: 'shells' };

const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** A Markdown table's lines as the table pattern in a box that scrolls: a column whose every cell is a number is a figure column. @param {string[]} lines @param {string} label */
function tableHtml(lines, label) {
  const cells = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
  const [head, , ...rows] = lines.map(cells);
  if (rows.some((r) => r.length !== head.length)) throw new Error(`docs/model.md: a row of a table under "${label}" has more or fewer cells than its head`);
  const figure = head.map((_, i) => rows.every((r) => /^[\d.,−×\s]+$/.test(r[i])) ? ' data-figure' : '');
  return `<div class="scroller" role="region" aria-label="${esc(label)}" tabindex="0"><table class="table"><thead><tr>${head.map((h, i) => `<th scope="col"${figure[i]}>${inline(h)}</th>`).join('')}</tr></thead>\n<tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td${figure[i]}>${inline(c)}</td>`).join('')}</tr>`).join('\n')}</tbody></table></div>`;
}
/** docs/model.md as parts, `{ title, html }`, the first with no title: its comments, where the ids and the history stand (D259), its heading and its status line are left out. @param {string} text */
export function modelParts(text) {
  const shown = text.replace(/<!--[\s\S]*?-->/g, '').replace(/^# .*\n+Status: .*\n/, ''), end = shown.indexOf(`\n## ${MODEL_END}`);
  if (end < 0) throw new Error(`docs/model.md has no "## ${MODEL_END}": the geometry page ends before it`);
  return shown.slice(0, end).split(/^## /m).map((part, i) => {
    const [title, body] = i ? [part.slice(0, part.indexOf('\n')).trim(), part.slice(part.indexOf('\n'))] : ['', part];
    let n = 0;
    return { title, html: body.split(/\n\s*\n/).filter((b) => b.trim()).map((b) => (b.trim().startsWith('|') ? tableHtml(b.trim().split('\n'), `${title}${n++ ? `, ${n}` : ''}`) : markdown(b))).join('\n') };
  });
}
/** What a choice names, as `{ key, rest }`: the catalog entry it is and what else the words say; null for a native element with no entry. @param {string} use @param {Map<string, { href: string }>} entries by tag or selector */
export function entryOf(use, entries) {
  const word = use.split(' ')[0], native = /^a native <([a-z0-9]+)(?: class="([\w-]+)[^"]*")?/.exec(use);
  const key = native ? `${native[1]}.${native[2]}` : word;
  return entries.has(key) ? key : null;
}

/** One page: the kit's stylesheets from the folder it is served in, its head, and what it is the next step to. */
function page({ path, title, what }, version, body) {
  const css = ['tokens/reset.css', 'tokens/tokens.geometry.css', 'tokens/tokens.color.css', 'tokens/fonts.css', 'kit/patterns/table/table.css', 'kit/patterns/scroller/scroller.css', 'kit/patterns/prose/prose.css', 'kit/patterns/item/item.css'];
  const nav = DESIGN_PAGES.map((p) => `<a href="${p.file === 'index.html' ? './' : p.file}"${p.path === path ? ' aria-current="page"' : ''}>${esc(p.title)}</a>`).join('\n');
  return `<!doctype html>
<html lang="en">
<!-- GENERATED by scripts/build.mjs (scripts/build/design-pages.mjs). Do not edit. -->
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · Affine UI</title>
${shareHead({ title: `${title} · Affine UI`, summary: what, path })}
${css.map((f) => `<link rel="stylesheet" href="../${f}">`).join('\n')}
<style>
  body { margin: 0; }
  body > :is(nav, main, footer) { box-sizing: border-box; max-inline-size: var(--layout-measure); margin-inline: auto; padding: var(--page-margin-compact); }
  nav { display: flex; flex-wrap: wrap; gap: var(--control-margin) var(--control-height); }
  nav a[aria-current] { color: var(--color-strong); font-weight: 600; text-decoration: none; }
  main { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--page-margin-regular); }
  header, section { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--levels-group-gap); }
  :is(header, section, footer) > :is(h1, h2, h3, p, ul) { margin: 0; }
  a { color: var(--color-link); }
  ul.names { display: flex; flex-wrap: wrap; gap: var(--control-margin) var(--control-height); padding: 0; list-style: none; }
  section[id] { scroll-margin-block-start: var(--control-height); }
  div.prose td { vertical-align: top; }
  td > :is(a, code) { white-space: nowrap; }
</style>
</head>
<body>
<nav aria-label="Design system">
<a href="../">Affine UI</a>
${nav}
</nav>
<main>
<header>
<h1 class="ty t-heading">${esc(title)}</h1>
<p>${esc(what)}</p>
</header>
${body}
</main>
<footer><p class="ty t-label">Written from the source at version ${esc(version)}.</p></footer>
</body>
</html>
`;
}
const item = (href, title, what) => `<div class="item"><div data-part="content"><a data-part="title" href="${esc(href)}">${esc(title)}</a><p data-part="description">${inline(what)}</p></div></div>`;
const part = (title, inner) => `<section id="${slug(title)}" aria-label="${esc(title)}">\n<h2 class="ty t-title">${esc(title)}</h2>\n${inner}\n</section>`;

/** The three pages by file name, from the site's data (`siteData()`) and the text of docs/model.md. */
export function designPagesFrom({ data, model }) {
  const { version } = data, choices = data.catalog.choices, [home, geometry, choosing] = DESIGN_PAGES;
  const entries = catalogEntries(data.catalog).map(({ kind, entry, key }) => ({ kind, name: entry.tag ?? entry.selector, href: `../${FOLDER[kind]}/${key.replace(/^[a-z]+-/, '')}.html` })), byName = new Map(entries.map((e) => [e.name, e]));
  const names = ([kind, title, route]) => { const of = entries.filter((e) => e.kind === kind); return `<h3 class="ty t-label"><a href="../${route}">${title}</a>, ${of.length}</h3>\n<ul class="names">${of.map((e) => `<li><a href="${e.href}">${esc(e.name)}</a></li>`).join('\n')}</ul>`; };
  const cdn = (pkg, file) => `https://cdn.jsdelivr.net/npm/@affine-ui/${pkg}@${version}/${file}`;
  const overview = [
    part('Foundations', [`<p>${GUIDE.foundations}</p>`, item(geometry.file, geometry.title, geometry.what),
      item('../#/materials', 'Surface materials', `What a surface is made of: ${data.materials.join(', ')}.`), item('../#/themes', 'Themes', `${data.themes.length} sets of the system's inputs, each a stylesheet: ${data.themes.map((t) => t.name).join(', ')}.`),
      `<h3 class="ty t-label"><a href="../#/tokens">Tokens</a>, ${data.tokens.length} groups</h3>`, ...data.tokens.map((t) => item(`../#/tokens/${t.id}`, t.title, t.summary))].join('\n')),
    part('Parts', [`<p>${GUIDE.parts}</p>`, item(choosing.file, choosing.title, choosing.what), ...LAYERS.map(names)].join('\n')),
    part('Icons', [`<p>${GUIDE.icons}</p>`, item(byName.get('ui-icon').href, 'ui-icon', data.catalog.components.find((c) => c.tag === 'ui-icon').summary), item('https://www.npmjs.com/package/@affine-ui/icons', '@affine-ui/icons', 'The icons as modules, for a page that loads none from another host.')].join('\n')),
    part('For agents', [`<p>${GUIDE.agents}</p>`, item('../llms.txt', 'llms.txt', 'Where an agent starts: how to load the kit, its rules, and every part\'s page as Markdown.'), item(cdn('catalog', 'index.json'), 'The catalog', 'Every component, pattern, block and shell with its use, settings, parts and an example, as JSON.'), item('../#/compose', 'Compose', 'A design as a document, changed one command at a time.'), item('../#/functions', 'Functions', 'The commands and functions of the packages, and the shapes data travels in.')].join('\n')),
  ].join('\n');
  const model_ = modelParts(model).map(({ title, html }) => (title ? `<section id="${slug(title)}" aria-label="${esc(title)}">\n<h2 class="ty t-title">${esc(title)}</h2>\n<div class="prose">\n${html}\n</div>\n</section>` : `<div class="prose">\n${html}\n</div>`)).join('\n');
  const asks = choices.map((c) => `<section id="${esc(c.id)}" aria-label="${esc(c.question)}">\n<h2 class="ty t-title">${esc(c.question)}</h2>\n<div class="scroller" role="region" aria-label="${esc(c.question)}" tabindex="0"><table class="table"><thead><tr><th scope="col">When</th><th scope="col">Use</th></tr></thead>\n<tbody>${c.options.map((o) => { const key = entryOf(o.use, byName), code = `<code class="ty t-code">${esc(o.use.replace(/^a native /, ''))}</code>`; return `<tr><td>${esc(o.when)}</td><td>${key ? `<a href="${byName.get(key).href}">${code}</a>` : code}</td></tr>`; }).join('\n')}</tbody></table></div>\n</section>`).join('\n');
  return new Map([[home.file, page(home, version, overview)], [geometry.file, page(geometry, version, model_)], [choosing.file, page(choosing, version, asks)]]);
}
/** The rows of `outputs()`: the three made once from `data()`. */
export function designRows(data) {
  let made;
  const all = () => (made ??= Promise.all([data(), read('docs/model.md')]).then(([d, model]) => designPagesFrom({ data: d, model })));
  return DESIGN_PAGES.map(({ file }) => [`site/dist/design-system/${file}`, async () => (await all()).get(file)]);
}
