// check.mjs's section "ids": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { readdir } from 'node:fs/promises';
import { transform } from 'esbuild';
import { at, read } from '../fs.mjs';
import { section, check } from './shared.mjs';
import { CREDIT, idsIn, manifestIdProblems, textIdProblems, siteIdProblems, wordsOf, embeddedIn, scriptsOf } from './id-rules.mjs'; // the rules, pure

export default async function run(S) {
// ---- ids: a decision's or a stack layer's id is kept in a manifest's `decisions`, never in a sentence a reader sees (D259) ----
section('ids');
const { list, layerData, groups } = S;
const some = (l) => `${l.slice(0, 12).join('; ')}${l.length > 12 ? `; and ${l.length - 12} more` : ''}`;
/** A script as it runs, its comments gone: what is left of an id is in a string it can show. One with no id at all is not parsed. */
const codeIdProblems = async (where, code) => (idsIn(code).length || code.match(CREDIT) ? textIdProblems(where, (await transform(code, { minifyWhitespace: true, legalComments: 'none' })).code) : []);
/** A whole page: its words, its scripts' strings, and the same of each document it embeds. */
const pageIdProblems = async (where, html) => [
  ...textIdProblems(where, wordsOf(html)), ...(await Promise.all(scriptsOf(html).map((c) => codeIdProblems(`${where}, a script,`, c)))).flat(),
  ...(await Promise.all(embeddedIn(html).map((d) => pageIdProblems(`${where}, an embedded document,`, d)))).flat(),
];
const known = new Set([
  ...[...(await read('docs/decisions.md')).matchAll(/^\| (D\d+) \|/gm)].map((m) => m[1]),
  ...JSON.parse(await read('docs/loops/stack/queue.json')).layers.map((l) => l.id),
]);
{
  const manifests = [
    ...list.map((m) => [m.tag, m]), ...layerData.patterns.map((m) => [m.selector, m]), ...[...layerData.blocks, ...layerData.shells].map((m) => [m.tag, m]),
    ...layerData.private.flatMap((x) => x.list ?? []).map((m) => [m.tag, m]), ...groups.map((g) => [`tokens/${g.id}`, g]),
  ];
  const bad = manifests.flatMap(([name, m]) => manifestIdProblems(m, known).map((p) => `${name}: ${p}`));
  const kept = manifests.reduce((n, [, m]) => n + Object.keys(m.decisions ?? {}).length, 0);
  check(!bad.length && kept > 0, `manifests: no sentence of the ${manifests.length} holds an id or credits who decided it, and each of the ${kept} places their \`decisions\` name is one thing of the manifest, its ids rows of docs/decisions.md or stack layers of the queue`, some(bad) || 'no manifest has a decisions field: the registries were not read');
}
{
  const good = {
    id: 'x', use: 'For a D-pad, an L-shaped corner, #D50 and --x-D5.', props: [{ name: 'size', note: 'How tall.', valueNotes: { md: 'The default.' } }], children: [{ part: '', what: 'Text.' }, { part: 'label', what: 'A name.' }],
    behaviour: ['Its ends are cells: a square each.', 'Its ends are round under a theme.'], guidance: [{ tokens: ['--a', '--b'], what: 'One.' }], requires: { network: [{ host: 'cdn.example.com', what: 'Icons.' }] },
    decisions: { use: ['D1'], 'props.size': ['D1', 'L-001: a pick, not confirmed'], 'props.size.valueNotes.md': ['D1'], 'children.unmarked': ['D1'], 'children.label': ['D1'], 'behaviour.Its ends are cells': ['D1'], 'guidance.--b.what': ['D1'], 'requires.network.cdn.example.com': ['D1'] },
  };
  const got = (edit) => { const m = structuredClone(good); edit(m); return manifestIdProblems(m, new Set(['D1', 'L-001'])); };
  const cases = [
    ['an id in brackets in a use', (m) => { m.use = 'For text (D1).'; }, 'use holds D1'],
    ['a stack layer\'s id with no brackets in a prop\'s note', (m) => { m.props[0].note = 'A pick of L-001.'; }, 'props.size.note holds L-001'],
    ['an id deep in a value\'s note', (m) => { m.props[0].valueNotes.md = 'The default, by D1.'; }, 'props.size.valueNotes.md holds D1'],
    ['an id in a list of sentences', (m) => { m.behaviour[1] += ' See D1.'; }, 'behaviour.1 holds D1'],
    ['who asked, and when', (m) => { m.behaviour[1] += ' (Kim, 2026-12-29, over H / 2)'; }, 'behaviour.1 credits "Kim"'], ['the user\'s word in a prop\'s note', (m) => { m.props[0].note = 'Tall, by the user\'s word.'; }, 'props.size.note credits "the user\'s word"'],
    ['a place whose prop is gone', (m) => { m.props = []; }, 'decisions["props.size"] names nothing'],
    ['a place by index', (m) => { m.decisions = { 'behaviour.0': ['D1'] }; }, 'decisions["behaviour.0"] names nothing'],
    ['a sentence that was rewritten', (m) => { m.behaviour[0] = 'Both ends are cells.'; }, 'decisions["behaviour.Its ends are cells"] names nothing'],
    ['opening words that end inside a word', (m) => { m.decisions = { 'behaviour.Its ends are cel': ['D1'] }; }, 'names nothing'],
    ['opening words two sentences share', (m) => { m.decisions = { 'behaviour.Its ends are': ['D1'] }; }, 'names 2 things'],
    ['two entries of one name', (m) => { m.children.push({ part: 'label', what: 'Another.' }); }, 'decisions["children.label"] names 2 things'],
    ['a decision with no row', (m) => { m.decisions.use = ['D999']; }, 'D999, which is no row of docs/decisions.md'],
    ['a stack layer not in the queue', (m) => { m.decisions.use = ['L-999']; }, 'L-999, which is no stack layer'],
    ['an unknown id in the words after an id', (m) => { m.decisions.use = ['D1: over D998']; }, 'D998, which is no row'],
    ['an entry that is no id', (m) => { m.decisions.use = ['the user']; }, 'which is not an id'],
    ['an id not in a list', (m) => { m.decisions.use = 'D1'; }, 'is not a list of ids'],
    ['a list for the map', (m) => { m.decisions = ['D1']; }, 'decisions is not a map'],
  ];
  const miss = cases.filter(([, edit, want]) => !got(edit).some((p) => p.includes(want))).map(([name, edit]) => `${name}: ${got(edit).join(', ') || 'passed'}`);
  if (got(() => {}).length) miss.push(`the sound manifest failed: ${got(() => {}).join(', ')}`);
  check(!miss.length, `manifests: an id in a sentence, a place that names nothing or two things, and an id with no record are each caught, and words that only look like an id pass, on fixtures (${cases.length} and a sound one)`, miss.join('; '));
}
{
  const bad = [...textIdProblems('kit/catalog.json', await read('kit/catalog.json')), ...textIdProblems('kit/catalog.md', await read('kit/catalog.md'))];
  check(!bad.length, 'kit/catalog.json and kit/catalog.md hold no id and no credit', `${some(bad)}: take it out of the manifest's sentence and keep it in its \`decisions\``);
  const site = await read('site/dist/site.html'), shown = siteIdProblems(site), pages = site.split('<template data-route="').length - 1;
  check(!shown.length && pages > 100, `site: no page of the ${pages}, nor the bar and the dialogs' own markup, shows an id or a credit in its text or a label`, shown.length ? `${some(shown)}: a manifest's goes in its \`decisions\`; one of site/, prototypes/registry.ts or tokens/themes/ in a comment beside the sentence` : `only ${pages} pages were read`);
  // The packages' data and documents: what a reader opens. Their scripts are read below; their stylesheets are the kit's own source, whose comments keep their ids.
  const files = (await readdir(at('dist/packages'), { recursive: true })).filter((f) => /\.(?:json|md|txt|d\.ts)$/.test(f)).sort(), held = [];
  for (const f of files) held.push(...textIdProblems(`dist/packages/${f}`, await read(`dist/packages/${f}`)));
  check(!held.length && files.length > 100, `packages: none of the ${files.length} data files, types and documents holds an id or a credit`, held.length ? `${some(held)}: it comes from a manifest, site/news.mjs, kit/a2ui.ts or a generator in scripts/build/` : `only ${files.length} files were read`);
  // The Markdown files of the entries and the served llms.txt (D258); the repo's own llms.txt is a file of the packages too.
  const md = (await readdir(at('site/dist'), { recursive: true })).filter((f) => /\.(?:md|txt)$/.test(f)).sort(), told = [];
  for (const f of md) told.push(...textIdProblems(`site/dist/${f}`, await read(`site/dist/${f}`)));
  // and the entries' HTML pages (D260), whose text is the site's under a head of their own
  const own = (await readdir(at('site/dist'), { recursive: true })).filter((f) => f.endsWith('.html') && f.includes('/')).sort(), drawnIds = [];
  for (const f of own) drawnIds.push(...await pageIdProblems(`site/dist/${f}`, await read(`site/dist/${f}`)));
  // the stylesheet they share is served, and built without the source's comments
  const css = await read('site/dist/site.css');
  check(!css.includes('/*') && !textIdProblems('site/dist/site.css', css).length, 'entry pages: the stylesheet they share holds no comment, no id and no credit', css.includes('/*') ? `a comment: ${css.slice(css.indexOf('/*'), css.indexOf('/*') + 90)}` : some(textIdProblems('site/dist/site.css', css)));
  const bitten = await pageIdProblems('a planted page', (await read(`site/dist/${own.find((f) => f.startsWith('components/'))}`)).replace('</h1>', '</h1><p>As D258 says.</p>'));
  check(bitten.length === 1, 'entry pages: a decision\'s id planted in an HTML page is caught', JSON.stringify(bitten).slice(0, 200));
  check(!drawnIds.length && own.length > list.length, `entry pages: none of the ${own.length} HTML pages beside the site, their frame's document among them, holds an id or a credit`, drawnIds.length ? some(drawnIds) : `only ${own.length} files were read`);
  check(!told.length && md.includes('llms.txt') && md.length > list.length, `entry pages: none of the ${md.length} Markdown and text files beside the site holds an id or a credit`, told.length ? `${some(told)}: it comes from a manifest, kit/choices.ts, llms.txt or site/markdown.mjs` : `only ${md.length} files were read`);
  const all = await readdir(at('dist/packages'), { recursive: true }), scripts = all.filter((f) => /\.m?js$/.test(f)), drawn = all.filter((f) => f.endsWith('.html')), said = [];
  for (const f of scripts) said.push(...await codeIdProblems(`dist/packages/${f}`, await read(`dist/packages/${f}`)));
  for (const f of [...drawn.map((x) => `dist/packages/${x}`), 'jig/dist/jig.html', 'demo/dist/demo.html', 'site/dist/site.html']) said.push(...await pageIdProblems(f, await read(f)));
  check(!said.length && scripts.length > 100 && embeddedIn(site).length > 0, `scripts and embedded pages: none of the packages' ${scripts.length} scripts and ${drawn.length} pages, the jig, the demo, the site's script and the ${embeddedIn(site).length} documents it embeds holds an id or a credit outside a comment`, said.length ? `${some(said)}: keep it in a comment beside the string` : `only ${scripts.length} scripts and ${embeddedIn(site).length} embedded documents were read`);
}
{
  const frame = '<nav>Affine</nav>', page = (body) => `${frame}<template data-route="/a" data-title="A"><p>One.</p></template><!--/route--><template data-route="/b" data-title="B">${body}</template><!--/route-->`;
  const caught = [
    ['an id in a cell', page('<td>Between them (D165).</td>'), '#/b shows D165'], ['an id in code', page('<code>L-100</code>'), '#/b shows L-100'],
    ['an id in a label', page('<button aria-label="Copy D165"></button>'), '#/b shows D165'], ['an id in the raw source Copy takes', page('<div data-source="a (L-100)"></div>'), '#/b shows L-100'],
    ['an id after a > in an attribute', page('<p data-x="a > b">By D165</p>'), '#/b shows D165'], ['an id outside every page', page('').replace('Affine', 'Affine D165'), 'the frame shows D165'],
    ['an id in a heading the kit draws', page('<ui-card heading="Invite (D165)"></ui-card>'), '#/b shows D165'],
    ['an id in a JSON script', page('<script type="application/json">{"a":"by D165"}</script>'), '#/b shows D165'],
  ];
  const passes = [
    ['a comment', '<!-- D165 --><p>x</p>'], ['a path', '<path d="M4 4 L-5 6 D10"/>'], ['a hex colour', '<p>#D50 and #d165aa</p>'], ['a stylesheet and a script', '<STYLE>/* D165 */</STYLE><script type="module">// L-100</script>'],
    ['a longer code', '<p>3D5, GLL-12, D3E, --x-D5</p>'], ['words', '<p>L-shaped, D-pad, H6, 4F</p>'],
  ];
  const miss = [
    ...caught.filter(([, html, want]) => !siteIdProblems(html).some((p) => p.startsWith(want))).map(([n]) => `${n} was not caught`),
    ...passes.filter(([, body]) => siteIdProblems(page(body)).length).map(([n, body]) => `${n} was refused: ${siteIdProblems(page(body)).join(', ')}`),
    ...(textIdProblems('x.md', '| `size` | How tall (D22). |\n- `open` (state): By L-100.').length === 2 ? [] : ['an id in a Markdown file was not caught']),
    ...(textIdProblems('x', '{"use":"A code (a loss D22 accepts)."}').length === 1 ? [] : ['an id in the catalog was not caught']),
  ];
  const credits = ['(Kim, 2026-12-29, over the earlier H / 2)', 'None (the user, 2026-11-28: "square")', 'As the user\'s word of 2026-11-24', 'an input, the user\'s', 'The user\'s pick', 'the user\'s "Float over the rows"', 'white (the user\'s, 2026-11-22)', '(the user: "too much")', 'as the user asked', 'The user asked for a slower turn', 'confirmed by the user', 'left for the user', 'A width is the user\'s to choose', 'picks review, trigger-rtl', 'the builder\'s pick', 'Picked by the builder', 'the orchestrator\'s call'];
  const people = ['when the user picks a radio', 'what the user typed', 'The user, once signed in, sees it', 'the user\'s own text', 'the user\'s language', 'the user\'s last choice', 'asks the user', 'opened by the user', 'Kim Ba', 'Copyright (c) 2026 Kim Granlund', 'github.com/kimgranlund', 'a review of picks', 'Since 2026-11-24'];
  const wrong = [];
  for (const c of credits) if (!textIdProblems('x', `A thing. ${c}.`).length) wrong.push(`"${c}" was not caught`);
  for (const c of people) if (textIdProblems('x', `A thing. ${c}.`).length) wrong.push(`"${c}" was refused`);
  if ((await pageIdProblems('x', '<p>x</p><script>// the user\'s pick\nsay("by the user\'s pick")</script>')).length !== 1) wrong.push('a credit in a script was not caught once');
  check(!wrong.length, `a sentence that says who decided a thing is caught in ${credits.length} forms, and ${people.length} about the person at a control, an example's name or the licence pass, on fixtures`, wrong.join('; '));
  const inner = (body) => `<iframe data-srcdoc="${body.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}"></iframe>`;
  for (const [name, html, n] of [
    ['an id in an embedded page\'s text', inner('<h1 class="a">Jig (D165)</h1>'), 1], ['an id in an embedded page\'s script', inner('<script>say("x (D165)")</script>'), 1], ['an id in a string of a script', '<script>say(`x (L-100)`)</script>', 1],
    ['an id in the comments of a script and of an embedded page', `<script>// D165\nsay("x"); /* L-100 */</script>${inner('<!-- D165 --><script>/* D165 */ say("x")</script>')}`, 0],
  ]) { const got = await pageIdProblems('x', html); if (got.length !== n) miss.push(`${name}: ${got.length} found, not ${n}`); }
  check(!miss.length, `an id in a page's text, label, code or frame, in a script's string, in an embedded page in a Markdown file and in the catalog's text is caught, and a comment, a path, a hex colour, a stylesheet and a longer code pass, on fixtures (${caught.length + 7 + passes.length})`, miss.join('; '));
}
}
