// The rules of an entry's HTML page (D260), pure: held to the site's own template of the same entry, so the two never say different things (scripts/check/entry-pages.mjs runs them).

/** A page's tokens: each tag with what a reader can meet of it, and each run of text. An address (`href`, `src`, the id a part's word makes) is left out: that is what an own page changes, and `links` holds it. */
export const factsOf = (html) => [...html.matchAll(/<!--[\s\S]*?-->|<\/?[a-zA-Z](?:[^>"]|"[^"]*")*>|[^<]+/g)].map(([t]) => t).filter((t) => !t.startsWith('<!--') && t.trim())
  .map((t) => (t.startsWith('<') ? t.replace(/ (?:href|src|loading)="[^"]*"/g, '').replace(/ data-section="([a-z]+)" id="\1"/, ' data-section="$1"') : t.replace(/\s+/g, ' ')));
/** What is outside every specimen and preview: a sample's own link is no address of the page. */
export const outside = (html) => html.replace(/<div class="scope(?: scroller)?" style="font-size: [\d.]+px"(?: role="region" aria-label="[^"]*" tabindex="0")? data-specimen>[\s\S]*?<!--\/specimen--><\/div>/g, '');
const attrOf = (tag, name) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
const plain = (t) => t.replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');

/** What a reader who moves by headings or landmarks meets wrong: more than one h1, a heading before it, a level passed over, a nav with no name or with another's. */
export function outlineProblems(body) {
  const out = [], text = outside(body), levels = [...text.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
  if (levels.filter((l) => l === 1).length !== 1 || levels[0] !== 1) out.push(`its headings begin ${levels.slice(0, 3).join(', ')}, expected one h1, the first`);
  const skip = levels.findIndex((l, i) => i && l > levels[i - 1] + 1);
  if (skip > 0) out.push(`an h${levels[skip]} follows an h${levels[skip - 1]}`);
  const names = [...text.matchAll(/<(?:nav|block-nav-menu)\b[^>]*>/g)].map((m) => attrOf(m[0], 'aria-label') ?? '');
  if (names.length < 3 || names.some((n) => !n) || new Set(names).size !== names.length) out.push(`its landmarks are named ${JSON.stringify(names)}, expected three or more, each its own name`);
  return out;
}

/**
 * What is wrong with `html`, the page served at `path` (`components/button.html`).
 * `world`: `{ base, route: { path, title, html }, summary, routes: Set of paths, parts: Map of route path to its parts' words, files: Set of served paths }`, `route` the site's template, its links to its parts taken off.
 */
export function entryHtmlProblems(html, path, world) {
  const out = [], [head, body = ''] = html.split('</head>'), site = world.route.path;
  const only = (form, what, want) => { const got = [...head.matchAll(form)].map((m) => plain(m[1])); if (got.length !== 1 || got[0] !== want) out.push(`${what} is ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`); };
  only(/<title>([^<]*)<\/title>/g, 'the title', plain(world.route.title));
  only(/<meta name="description" content="([^"]*)">/g, 'the description', world.summary.replaceAll('`', ''));
  only(/<link rel="canonical" href="([^"]*)">/g, 'the canonical address', world.base + path);
  only(/<meta property="og:url" content="([^"]*)">/g, 'the shared address', world.base + path);
  only(/<meta property="og:image" content="([^"]*)">/g, 'the shared picture', `${world.base}share.png`);
  only(/<link rel="alternate" type="text\/markdown" href="([^"]*)">/g, 'the Markdown address', world.base + path.replace(/\.html$/, '.md'));
  only(/<link rel="stylesheet" href="([^"]*)">/g, 'the stylesheet', '../site.css');
  if (/<style\b/.test(html)) out.push('it holds a stylesheet of its own: the pages share site.css');
  const scripts = [...outside(body).matchAll(/<script\b[^>]*>/g)].map((m) => m[0]);
  if (scripts.length !== 1 || attrOf(scripts[0], 'src') !== '../site.js') out.push(`its scripts are ${JSON.stringify(scripts)}, expected ../site.js alone`);
  const main = /<main id="page" data-path="([^"]*)">([\s\S]*)<\/main>\s*<\/shell-app>\s*<div class="site-grid"/.exec(body);
  if (main?.[1] !== site) { out.push(`its main shows ${main?.[1] ?? 'nothing'}, expected ${site}`); return out; }
  // the same page as the site's, but for one link: here it leads to the site
  const got = factsOf(main[2]), want = factsOf(world.route.html).map((t) => (t === 'A page of its own' ? 'This page on the site' : t)), at = want.findIndex((t, i) => t !== got[i]);
  if (at >= 0 || got.length !== want.length) { const i = at >= 0 ? at : want.length; out.push(`it differs from the site's page at ${JSON.stringify((got[i] ?? 'its end').slice(0, 90))}, there ${JSON.stringify((want[i] ?? 'its end').slice(0, 90))}`); }
  out.push(...outlineProblems(body));
  const ids = [...body.matchAll(/\sid="([^"]*)"/g)].map((m) => m[1]), twice = ids.find((x, i) => ids.indexOf(x) !== i);
  if (twice) out.push(`the id ${twice} is held twice`);
  const parts = world.parts.get(site);
  for (const id of parts) if (!ids.includes(id)) out.push(`no part answers #${id}`);
  // the list and "On this page"
  const list = /<nav class="site-list[^>]*>([\s\S]*?)<\/nav>/.exec(body)?.[1] ?? '', marked = [...list.matchAll(/<a [^>]*aria-current="page"[^>]*>/g)].map((m) => attrOf(m[0], 'href'));
  if (marked.join() !== `../${path}`) out.push(`the list marks ${JSON.stringify(marked)} as the current page, expected ../${path}`);
  for (const [what, nav] of [['the list', list], ['"On this page"', /<ui-popover class="site-parts[^>]*>([\s\S]*?)<\/ui-popover>/.exec(body)?.[1] ?? '']]) { const rows = [...nav.matchAll(/href="#([^"]*)"/g)].map((m) => m[1]); if (rows.join() !== parts.join()) out.push(`${what} links the parts ${rows.join(', ') || '(none)'}, expected ${parts.join(', ')}`); }
  // every address leads somewhere, from the folder the page is in
  for (const [, , url] of outside(body).matchAll(/<(?:a|iframe|ui-option)\b[^>]*?\s(href|src|value)="([^"]*)"/g)) {
    if (url.startsWith('#')) { if (!ids.includes(url.slice(1))) out.push(`${url} is no id of the page`); continue; }
    if (!url.startsWith('../')) { if (url.startsWith(world.base)) { if (!world.files.has(url.slice(world.base.length))) out.push(`${url} is not served`); } else if (/[/#]/.test(url)) out.push(`${url} is no address of the public site`); continue; }
    const [file, hash = ''] = url.slice(3).split('#'), to = `/${file.replace(/\.html$/, '')}`;
    if (!world.files.has(file)) out.push(`${url} is not served`);
    // an entry has a page here: only "This page on the site" leads to the site's
    else if (file === '' && hash.startsWith('/') && world.parts.has(hash) && hash !== site) out.push(`${url} leads to the site, and ${hash.slice(1)}.html is here`);
    else if (hash.startsWith('/') ? file !== '' || !(world.routes.has(hash) || world.parts.get(hash.replace(/\/[^/]*$/, ''))?.includes(hash.split('/').at(-1))) : hash && !world.parts.get(to)?.includes(hash)) out.push(`${url} leads to no page or part`);
  }
  return out;
}
