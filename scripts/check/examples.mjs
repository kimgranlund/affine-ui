// check.mjs's section "examples": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { readFile, readdir, mkdtemp } from 'node:fs/promises';
import { rmSync, existsSync, symlinkSync, readFileSync, mkdirSync, cpSync, writeFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { join, posix, dirname, extname } from 'node:path';
import { at, read, root } from '../fs.mjs';
import { components, patterns, blocks, index } from '../build/registries.mjs';
import { esbuild } from '../build/bundles.mjs';
import { catalog } from '../build/catalog.mjs';
import { tokenGroups } from '../build/tokens.mjs';
import { THEMES } from '../build/themes.mjs';
import { packageName, PACKAGES, COPIED_PACKAGES, PACKAGES_DIR } from '../build/package-paths.mjs';
import { resolveExport } from './package-rules.mjs';
import { packageReadmeProblems, packageLlmsProblems } from './readme-rules.mjs';
import { packageTemplate } from '../build/packages.mjs';
import { build, GENERATED } from '../build/outputs.mjs'; // the generated files, not in git (D63)
import { validate, FLAGS } from '../validate.mjs';
import { section, check, onlyArg, launchShared } from './shared.mjs';
import { OWED_FLAG, owedLine, astroLine } from '../gate.mjs'; // WebKit owed, as browser.mjs says it

export default async function run(S) {
// ---- examples: the README, examples/ and llms.txt (L-277). Each example is a real file; the README's block equals it, and the file works against the built packages ----
let exampleJsx = null; // the JSX example's bundled page, built in the examples section for the browser part's line (L-297)
section('examples');
{
  const { writeFile, mkdir, cp, readdir: readdirAll } = await import('node:fs/promises');
  const { markdownBlocks, agentSection, llmsFromReadme, RAW_PREFIX, fromCdnText } = await import('../build/readme.mjs');
  const { examplePageProblems, exampleProblems, readmeShapeProblems, readmeLinkProblems, cdnProblems, themingProblems, snippetProblems, toolCommands, styleCoverageProblems, EXAMPLE_LOCAL } = await import('./readme-rules.mjs');
  const { resolveExport: resolveExp } = await import('./package-rules.mjs');
  const rootPkg = JSON.parse(await read('package.json')), version = rootPkg.version;
  const readme = (await read('README.md')) ?? '', llms = (await read('llms.txt')) ?? '';
  const list = async (dir) => (await readdirAll(at(dir), { recursive: true, withFileTypes: true }).catch(() => [])).filter((e) => e.isFile()).map((e) => posix.join(dir, posix.relative(at(dir), e.parentPath.split('\\').join('/')), e.name)).sort();
  const exampleFiles = await list('examples'), files = {};
  for (const f of exampleFiles) files[f] = await read(f);
  const folders = [...new Set(exampleFiles.map((f) => f.split('/')[1]))];
  const builtPk = {};
  for (const name of PACKAGES) {
    const dir = at(PACKAGES_DIR, name);
    const disk = (await readdirAll(dir, { recursive: true, withFileTypes: true }).catch(() => [])).filter((e) => e.isFile()).map((e) => posix.join(posix.relative(dir, e.parentPath.split('\\').join('/')), e.name)).sort();
    builtPk[name] = { dir, disk, pkg: JSON.parse(await readFile(join(dir, 'package.json'), 'utf8').catch(() => '{}')) };
  }
  const validator = at(PACKAGES_DIR, 'catalog/bin/validate.mjs');
  // what the built validator prints, and exits, for each example of the agent folder (a fragment, as the README runs it)
  const ran = {}, exits = {};
  for (const f of exampleFiles.filter((p) => p.startsWith('examples/agent/') && p.endsWith('.html'))) {
    const r = spawnSync(process.execPath, [validator, '--fragment', f], { cwd: root, encoding: 'utf8' });
    ran[f] = r.stdout; exits[f] = r.status;
  }
  const tokenText = (await Promise.all(['tokens/tokens.geometry.css', 'tokens/tokens.color.css'].map((f) => read(f).catch(() => '')))).join('\n');
  const themeIds = THEMES.map((t) => t.id), themeFileFor = (id) => `${EXAMPLE_LOCAL}tokens/themes/${id}.css`;

  // 1. the README's blocks equal their files; each marker, folder and address is accounted for
  const input = { files, ran, folders, version };
  const real = exampleProblems(readme, input);
  const flip = (text, from, to) => text.replace(from, to);
  const fixtures = [
    ['a block edited by one word', exampleProblems(flip(readme, 'Save</ui-button>\n</body>', 'Send</ui-button>\n</body>'), input), /differs from the file/],
    ['a README that names no examples/pages/report.html (the folder has no block; each file is named in the prose)', exampleProblems(flip(readme, '`examples/pages/report.html`', '`examples/pages/reports.html`'), input), /examples\/pages\/report\.html is in no block/],
    ['a file the marker names that does not exist', exampleProblems(flip(readme, 'examples/plain-html/index.html cdn', 'examples/plain-html/gone.html cdn'), input), /no such example file/],
    ['an example folder no block names', exampleProblems(readme, { ...input, folders: [...folders, 'orphan'] }), /examples\/orphan\/ has no block/],
    ['a CDN version that is not the package\'s', exampleProblems(readme, { ...input, version: '0.38.0' }), /differs from the file/],
    ['a cdn marker on a file with no local address', exampleProblems(flip(readme, 'examples/bundler/main.js -->', 'examples/bundler/main.js cdn -->'), input), /no .* address to replace/],
    ['a validator block that is not its output', exampleProblems(flip(readme, '2 errors, 0 advice', '1 error, 0 advice'), input), /validator's output/],
    ['a marker with no fence after it', exampleProblems(readme.replace('<!-- file: examples/agent/broken.html -->\n```html', '<!-- file: examples/agent/broken.html -->\n\n```html'), input), /not followed by a code fence/],
    ['a file only named in prose, its path misspelt there (the JSX tsconfig)', exampleProblems(flip(readme, '`examples/jsx/tsconfig.json`', '`examples/jsx/tsconfig.js`'), input), /examples\/jsx\/tsconfig\.json is in no block/],
    ['a Vue example file only named in prose, its path misspelt there', exampleProblems(flip(readme, '`examples/vue/vite.config.mjs`', '`examples/vue/vite.config.js`'), input), /examples\/vue\/vite\.config\.mjs is in no block/],
    ['a framework example whose marker is dropped (its folder then has no block)', exampleProblems(flip(readme, '<!-- file: examples/svelte/App.svelte -->\n', ''), input), /examples\/svelte\/ has no block/],
    ['a marker in upper case and spaced, which still counts', exampleProblems(flip(readme, '<!-- file: examples/bundler/main.js -->', '<!--   FILE:   examples/bundler/main.js   -->').replace('import \'@affine-ui/tokens/reset.css\';', 'import \'@affine-ui/tokens/reset.css\'; //'), input), /differs from the file/],
    ['a marker inside a fence, which counts for nothing', markdownBlocks('```md\n<!-- file: x -->\n```\n```js\n1\n```\n').blocks.filter((b) => b.marker).length ? ['a marker inside a fence was read'] : [], null],
    ['a fence that never closes', exampleProblems(`${readme}\n\`\`\`js\nx`, input), /never closes/],
  ];
  const fixtureBad = fixtures.filter(([what, got, re]) => (re ? !got.some((p) => re.test(p)) : got.length)).map(([w]) => w);
  check(!real.length && !fixtureBad.length && exits['examples/agent/page.html'] === 0 && exits['examples/agent/broken.html'] === 1, `examples: each README block equals its file under examples/ (the CDN form with the built package's address replaced), the agent output equals what the built validator prints (exit 0 for page.html, 1 for broken.html), each marker has its fence and each folder a block; ${fixtures.length} fixtures each red`, `${real.join(' | ')}${fixtureBad.length ? `; the line does not catch: ${fixtureBad.join(', ')}` : ''}${exits['examples/agent/page.html'] !== 0 || exits['examples/agent/broken.html'] !== 1 ? `; exits ${JSON.stringify(exits)}` : ''}`);

  // 2. the README's shape, its links, its addresses
  const description = rootPkg.description;
  const shapeReal = readmeShapeProblems(readme, description);
  const lines = readme.split('\n');
  const shapeFixtures = [
    ['too short', readmeShapeProblems(lines.slice(0, 120).join('\n'), description), /250 to \d+/],
    ['a heading added', readmeShapeProblems(flip(readme, '## Credits', '## Extra\n\n## Credits'), description), /H2 headings/],
    ['a count written by hand', readmeShapeProblems(flip(readme, 'Each way in has a folder', 'Forty-six components, 12 patterns.'), description), /hand-written count/],
    ['no line about AGENTS.md', readmeShapeProblems(flip(readme, 'is for changing Affine itself', 'is for something'), description), /changing Affine itself/],
    ['no raw prefix', readmeShapeProblems(flip(readme, RAW_PREFIX, 'https://example.com/'), description), /raw prefix/],
    ['a description the README does not hold', readmeShapeProblems(readme, 'Something else.'), /description/],
  ];
  const shapeBad = shapeFixtures.filter(([, got, re]) => !got.some((p) => re.test(p))).map(([w]) => w);
  const generatedPath = (p) => GENERATED.includes(p.replace(/\/$/, '')) || /^(dist|\.green)(\/|$)/.test(p);
  const linkOpts = { exists: (p) => existsSync(at(p)), generated: generatedPath };
  const linkReal = readmeLinkProblems(readme, linkOpts);
  const linkFixtures = [
    ['a link to a file that is not there', readmeLinkProblems('[x](kit/nothing.md)\n', linkOpts), /names no file/],
    ['a link to a generated file', readmeLinkProblems('[x](kit/catalog.json)\n', linkOpts), /generated file/],
    ['a link to a built folder', readmeLinkProblems('[x](dist/packages/kit/README.md)\n', linkOpts), /names no file|generated file/],
    ['a link inside a fence, which counts for nothing', readmeLinkProblems('```md\n[x](kit/nothing.md)\n```\n', linkOpts), null],
  ];
  const linkBad = linkFixtures.filter(([, got, re]) => (re ? !got.some((p) => re.test(p)) : got.length)).map(([w]) => w);
  const cdnReal = cdnProblems(readme, version, builtPk);
  const cdnFixtures = [
    ['a renamed CDN path', cdnProblems(flip(readme, 'components/button/button.css', 'components/button/button-x.css'), version, builtPk), /no file or export/],
    ['a CDN version that is not the package\'s', cdnProblems(readme, '0.1.0', builtPk), /the version is/],
    ['a specifier the exports do not reach', cdnProblems(`${readme}\n\`@affine-ui/kit/nothing/here.js\`\n`, version, builtPk), /no file or export/],
    ['a package that is not built (@affine-ui/nope, as a specifier)', cdnProblems(`${readme}\n\`@affine-ui/nope/x.js\`\n`, version, builtPk), /no built package nope/],
    ['a package that is not built (@affine-ui/nope, as a CDN address)', cdnProblems(`${readme}\nhttps://cdn.jsdelivr.net/npm/@affine-ui/nope@${version}/x.js\n`, version, builtPk), /no built package nope/],
    ['a catalog file that is not in the package', cdnProblems(flip(readme, `catalog@${version}/index.json`, `catalog@${version}/indexes.json`), version, builtPk), /no file or export/],
  ];
  const cdnBad = cdnFixtures.filter(([, got, re]) => !got.some((p) => re.test(p))).map(([w]) => w);
  check(!shapeReal.length && !shapeBad.length, `README: its length within the bound readmeShapeProblems holds (check/readme-rules.mjs), one H1, the H2s in order, no hand-written count, the AGENTS.md line first in "For coding agents", the raw prefix, package.json's description; ${shapeFixtures.length} fixtures each red`, `${shapeReal.join(' | ')}${shapeBad.length ? `; not caught: ${shapeBad.join(', ')}` : ''}`);
  check(!linkReal.length && !linkBad.length, `README: each relative link names a file in git (never a generated one); ${linkFixtures.length} fixtures`, `${linkReal.join(' | ')}${linkBad.length ? `; not caught: ${linkBad.join(', ')}` : ''}`);
  check(Object.values(builtPk).every((b) => b.disk.length) && !cdnReal.length && !cdnBad.length && /^0\.\d+\.\d+/.test(version), `README: each CDN address and each @affine-ui/kit specifier it names is a file or an export of the built package, at package.json's version (${version}); ${cdnFixtures.length} fixtures`, `${cdnReal.join(' | ') || (Object.values(builtPk).every((b) => b.disk.length) ? '' : 'dist/packages is not built: npm run build')}${cdnBad.length ? `; not caught: ${cdnBad.join(', ')}` : ''}`);

  {
    // "on npm at X" in the README, and the version package-lock.json carries (twice), are package.json's version (L-347).
    const lock = JSON.parse((await read('package-lock.json')) ?? '{}');
    const versionProblems = (text, lockFile, want) => [
      ...[...text.matchAll(/on npm at (\d+\.\d+\.\d+\S*?)[ .,]/g)].filter((m) => m[1] !== want).map((m) => `README says on npm at ${m[1]}, package.json says ${want}`),
      ...(/on npm at \d/.test(text) ? [] : ['README has no "on npm at <version>"']),
      ...[['version', lockFile.version], ['packages[""].version', lockFile.packages?.['']?.version]].filter(([, v]) => v !== want).map(([k, v]) => `package-lock.json ${k} is ${v}, package.json says ${want}`),
    ];
    const verReal = versionProblems(readme, lock, version);
    const verFix = [
      ['a README one version behind', versionProblems(flip(readme, `on npm at ${version}`, 'on npm at 0.0.1'), lock, version), /on npm at 0\.0\.1/],
      ['a README with the sentence gone', versionProblems(flip(readme, `on npm at ${version}`, 'on npm'), lock, version), /no "on npm at/],
      ['a lock file behind', versionProblems(readme, { ...lock, version: '0.0.1' }, version), /lock.*version is 0\.0\.1/],
      ['a lock package entry behind', versionProblems(readme, { ...lock, packages: { '': { version: '0.0.1' } } }, version), /packages\[""\]/],
    ];
    const verBad = verFix.filter(([, got, re]) => !got.some((p) => re.test(p))).map(([w]) => w);
    check(!verReal.length && !verBad.length, `README: "on npm at" and package-lock.json's two versions equal package.json's (${version}); ${verFix.length} fixtures`, `${verReal.join(' | ')}${verBad.length ? `; not caught: ${verBad.join(', ')}` : ''}`);
  }
  // 3. llms.txt is the README's agent section, as a file with absolute addresses
  const wantLlms = llmsFromReadme(readme);
  const llmsFixtures = [
    ['a link changed', flip(llms, 'kit/choices.ts', 'kit/choice.ts')],
    ['a line dropped', llms.split('\n').filter((l) => !l.startsWith('5. ')).join('\n')],
    ['the prefix changed', llms.replaceAll(RAW_PREFIX, 'https://example.com/')],
    ['the README moved on', ''],
  ].map(([w, t]) => [w, w === 'the README moved on' ? llmsFromReadme(flip(readme, 'kit/choices.ts', 'kit/choice.ts')) === llms : t === wantLlms]);
  const llmsLinks = [...llms.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]).filter((u) => u.startsWith(RAW_PREFIX));
  const llmsGone = llmsLinks.filter((u) => !existsSync(at(u.slice(RAW_PREFIX.length).split('#')[0])));
  check(llms === wantLlms && !llmsGone.length && llmsLinks.length > 5 && llmsFixtures.every(([, equal]) => !equal), `llms.txt equals the README's "For coding agents" with each relative link made a raw address (${llmsFixtures.length} drifted copies each differ), and each address names a file`, llms === wantLlms ? `${llmsGone.join(', ') || 'a fixture still equals it'}` : 'llms.txt differs from what the README gives: regenerate it by hand from the section (node -e "import(\'./scripts/build/readme.mjs\').then(m=>process.stdout.write(m.llmsFromReadme(require(\'fs\').readFileSync(\'README.md\',\'utf8\'))))")');

  // 4. each page validates, and each local address lands in the built package
  const cat = JSON.parse((await read('kit/catalog.json')) ?? '{}');
  const pages = exampleFiles.filter((f) => f.endsWith('.html') && !f.startsWith('examples/agent/'));
  const pageFaults = [];
  for (const f of pages) {
    const r = validate(files[f], cat);
    for (const e of r.errors) pageFaults.push(`${f}: ${e.id} ${e.message}`);
    for (const m of files[f].matchAll(/(?:href|import(?:\s[^'"]*)?|"@affine-ui\/kit\/":)\s*=?\s*["']((?:\.\.\/){2}dist\/packages\/[^"']+)["']/g)) {
      const rel = m[1].slice(`../../${PACKAGES_DIR}/`.length), name = rel.split('/')[0], path = rel.slice(name.length + 1);
      if (path && !builtPk[name]?.disk.includes(path)) pageFaults.push(`${f}: ${m[1]} is not a file of the built package`);
    }
    if (files[f].includes('importmap') && !files[f].includes(EXAMPLE_LOCAL)) pageFaults.push(`${f}: no address into ${EXAMPLE_LOCAL}`);
    for (const p of cdnProblems(files[f], version, builtPk)) pageFaults.push(`${f}: ${p}`); // a bare @affine-ui/kit/... import a page's module script names
    if (/data-affine-theme/.test(files[f]) && !/<html\b[^>]*\sdata-affine-theme=/i.test(files[f])) pageFaults.push(`${f}: data-affine-theme is not on <html>: a theme goes on the root only`);
  }
  const pageMutations = [
    ['a bare import that is not a file of the package', files['examples/theming/theme.html'].replace('button.define.js', 'button.defin.js')],
    ['the theme on <body>', files['examples/plain-html/index.html'].replace('<html lang="en" data-affine-theme="affine">', '<html lang="en">').replace('<body>', '<body data-affine-theme="affine">')],
  ].filter(([, html]) => !(cdnProblems(html, version, builtPk).length || (/data-affine-theme/.test(html) && !/<html\b[^>]*\sdata-affine-theme=/i.test(html)))).map(([w]) => w);
  if (pageMutations.length) pageFaults.push(`the page lines do not catch: ${pageMutations.join(', ')}`);
  const brokenPage = validate('<!doctype html><html lang="en"><head><title>x</title></head><body><ui-buttn></ui-buttn></body></html>', cat).errors.length;
  check(pages.length >= 3 && !pageFaults.length && brokenPage > 0, `examples: each of the ${pages.length} pages under examples/ passes the validator and each stylesheet and module it names is a file of the built package (a fixture with an unknown tag does not)`, pageFaults.join(' | ') || (brokenPage ? 'fewer than three pages' : 'the validator passed the fixture'));

  // 4b. the whole example pages by kind (L-442): the folder holds only <kind>.html; each is a document that loads the kit as examples/plain-html/loader.html does, reads lengths from tokens alone and draws no advice but the three parse lines and one experimental line for each experimental component it uses
  {
    const pageFiles = Object.fromEntries(exampleFiles.filter((f) => f.startsWith('examples/pages/')).map((f) => [f.slice('examples/pages/'.length), files[f]]));
    const loaderText = files['examples/plain-html/loader.html'] ?? '';
    const adviceOf = (html) => { const r = validate(html, cat); return { errors: r.errors.map((e) => `${e.id} ${e.message}`), advice: r.advice }; };
    const experimental = new Set(cat.components.filter((c) => c.status === 'experimental').map((c) => c.tag));
    const problems = (changes, advice = adviceOf, set = experimental) => examplePageProblems({ ...pageFiles, ...changes }, loaderText, advice, set);
    const withAdvice = (id, message) => (html) => { const r = adviceOf(html); return { ...r, advice: [...r.advice, { id, message }] }; };
    const some = 'form.html', text = pageFiles[some] ?? '';
    const real = problems({});
    const css = (rule) => text.replace('  </style>', `    ${rule}\n  </style>`);
    const fxAll = [
      ['a page with no <title>', problems({ [some]: text.replace(/<title>[\s\S]*?<\/title>/, '') }), /no <title>/],
      ['an empty <title>', problems({ [some]: text.replace(/<title>[\s\S]*?<\/title>/, '<title> </title>') }), /no <title>/],
      ['a stylesheet link dropped from the head', problems({ [some]: text.replace(/ *<link rel="stylesheet" href="[^"]*geometry\.css">\n/, '') }), /not examples\/plain-html\/loader\.html's/],
      ['the loader script changed', problems({ [some]: text.replace('startLoader(table, { patterns: true });', '') }), /not examples\/plain-html\/loader\.html's/],
      ['the import map dropped', problems({ [some]: text.replace(/ *<script type="importmap">[\s\S]*?<\/script>\n/, '') }), /not examples\/plain-html\/loader\.html's/],
      ['a length in px', problems({ [some]: css('main { padding: 24px; }') }), /writes `24px`/],
      ['a length in upper case', problems({ [some]: css('main { PADDING: 2REM; }') }), /writes `2REM`/],
      ['a length spaced from its unit', problems({ [some]: css('main { padding: 2 rem; }') }), /writes `2 rem`/],
      ['a percentage', problems({ [some]: css('main { inline-size: 50%; }') }), /writes `50%`/],
      ['a multiplier on a token', problems({ [some]: css('main { gap: calc(var(--page-margin) * 2); }') }), /writes/],
      ['a media query', problems({ [some]: css('@media (min-width: 40em) { main { display: block; } }') }), /writes/],
      ['a length in a style attribute', problems({ [some]: text.replace('<main>', '<main style="margin: 1em">') }), /writes `1em`/],
      ['a ui-icon on a page that is not the app', problems({ [some]: text.replace('<main>', '<main><ui-icon name="info"></ui-icon>') }), /holds a ui-icon/],
      ['an advice for an accepts rule (a p in a ui-field)', problems({ [some]: text.replace('<main>', '<main><ui-field label="a"><ui-input name="a"></ui-input><p>x</p></ui-field>') }), /not exactly the parse lines/],
      ['an advice for a part outside its element (stray-part)', problems({ [some]: text.replace('<main>', '<main><div data-part="head">x</div>') }), /not exactly the parse lines/],
      ['an order advice', problems({ [some]: text }, withAdvice('order', 'in ui-tabs, part goes first')), /not exactly the parse lines/],
      ['an experimental tag the catalog does not hold as experimental', problems({ [some]: text.replace('<main>', '<main><ui-progress value="3" aria-label="a"></ui-progress>') }, adviceOf, new Set()), /not exactly the parse lines/],
      ['an unknown tag', problems({ [some]: text.replace('<main>', '<main><ui-buton>x</ui-buton>') }), /validator error unknown-tag/],
      ['a stray notes.txt in the folder', problems({ 'notes.txt': 'x' }), /notes\.txt: a page of the folder is <kind>\.html/],
      ['a kind in upper case (Form.html)', problems({ 'Form.html': text }), /Form\.html: a page of the folder/],
    ];
    const fx = fxAll.filter(([, got, re]) => !got.some((p) => re.test(p))).map(([w]) => w);
    const greenAll = [['an experimental component with its one line', problems({ [some]: text.replace('<main>', '<main><ui-progress value="3" aria-label="a"></ui-progress>') })], ['a length only in a comment', problems({ [some]: css('/* padding: 2rem; */') })], ['a custom property named like a unit', problems({ [some]: css('main { gap: var(--page-margin); }') })]];
    const greens = greenAll.filter(([, got]) => got.length).map(([w, got]) => `${w}: ${got[0]}`);
    const nFx = fxAll.length, nGreen = greenAll.length;
    check(Object.keys(pageFiles).length >= 5 && !real.length && !fx.length && !greens.length, `examples/pages: each of the ${Object.keys(pageFiles).length} whole pages by kind holds the loader page's import map, links and loader script byte for byte, a title, no length, multiplier or media query in its CSS, no ui-icon but on the app page, and as a document no error and only the parse lines for html, head and body and one experimental line for each experimental component it uses; ${nFx - fx.length} of ${nFx} fixtures red, ${nGreen} green (an experimental component, a comment, a token)`, [...real.slice(0, 6), ...fx.map((w) => `fixture not caught: ${w}`), ...greens.map((g) => `fixture refused: ${g}`)].join(' | '));
  }

  // 5. the theming page's overrides and the theme page
  const themePage = files['examples/theming/theme.html'] ?? '', tokenPage = files['examples/theming/index.html'] ?? '';
  const thOpts = { tokenText, themeIds, themeFileFor };
  const thReal = themingProblems(tokenPage, themePage, thOpts);
  const thFixtures = [
    ['an override of a token that does not exist', themingProblems(flip(tokenPage, '--radius-offset', '--radius-offsett'), themePage, thOpts), /no built token stylesheet declares/],
    ['a theme that is not registered', themingProblems(tokenPage, flip(themePage, 'data-affine-theme="mauve-violet"', 'data-affine-theme="nope"'), thOpts), /not a registered theme/],
    ['a theme page that does not link its file', themingProblems(tokenPage, flip(themePage, 'themes/mauve-violet.css', 'themes/sage-teal.css'), thOpts), /does not link/],
    ['no overrides', themingProblems(flip(tokenPage, /:root\s*\{[^}]*\}/.exec(tokenPage)?.[0] ?? 'x', ''), themePage, thOpts), /no `:root/],
  ];
  const thBad = thFixtures.filter(([, got, re]) => !got.some((p) => re.test(p))).map(([w]) => w);
  check(!thReal.length && !thBad.length && !!tokenText, `examples/theming: each name its :root block overrides is declared by the built token files, its theme page names a registered theme, links its file and sets its attribute; ${thFixtures.length} fixtures`, `${thReal.join(' | ')}${thBad.length ? `; not caught: ${thBad.join(', ')}` : ''}${tokenText ? '' : '; the token files are not built: npm run build'}`);

  // 6. the bundler and the JSX example, in a scratch project holding the built packages (the way an installed copy does)
  {
    const scratch = async (patchModules, work) => {
      const tmp = await mkdtemp(join(tmpdir(), 'affine-example-'));
      try {
        for (const name of COPIED_PACKAGES) await cp(builtPk[name].dir, join(tmp, 'node_modules', packageName(name)), { recursive: true });
        if (patchModules) await patchModules(join(tmp, 'node_modules'));
        return await work(tmp);
      } finally { rmSync(tmp, { recursive: true, force: true }); }
    };
    const bundle = (entry, extra = {}) => async (tmp) => (await (await esbuild()).build({ entryPoints: [join(tmp, entry)], bundle: true, write: false, outdir: join(tmp, 'out'), absWorkingDir: tmp, logLevel: 'silent', metafile: true, ...extra }).catch((e) => ({ errors: e.errors ?? [{ text: String(e.message) }], outputFiles: [] })));
    const outOf = (r) => ({ errors: (r.errors ?? []).map((e) => e.text), js: (r.outputFiles ?? []).filter((o) => o.path.endsWith('.js')).map((o) => o.text).join(''), css: (r.outputFiles ?? []).filter((o) => o.path.endsWith('.css')).map((o) => o.text).join('') });
    const bundler = async (main, patch) => scratch(patch, async (tmp) => { await writeFile(join(tmp, 'main.js'), main); return outOf(await bundle('main.js')(tmp)); });
    const main = files['examples/bundler/main.js'] ?? '';
    const sound = (o) => !o.errors.length && o.js.includes('ui-button') && o.css.length > 1000;
    const okMain = await bundler(main), noDefine = await bundler(main.replace(/^import '@affine-ui\/kit\/components\/button\/button\.define\.js';\n?/m, '')), noFile = await bundler(main, async (nm) => rmSync(join(nm, '@affine-ui/kit/components/button/button.define.js')));
    const noCss = await bundler(main.replace(/^import '@affine-ui\/tokens\/reset\.css';\n?/m, "import '@affine-ui/tokens/gone.css';\n"));
    check(sound(okMain) && !sound(noDefine) && !sound(noFile) && !sound(noCss), 'examples/bundler: main.js bundles through the built package.json (esbuild, as the README runs it) into a script that registers ui-button and a stylesheet; one without the define import, with the define file gone, or with a stylesheet that is not there does not (fixtures)', `real: ${okMain.errors.join('; ') || (sound(okMain) ? 'ok' : 'no ui-button in the script or no stylesheet')}; fixtures sound: ${[noDefine, noFile, noCss].map(sound).join(', ')}`);

    const tscPath = at('node_modules/.bin/tsc');
    const jsxRun = (app, patch) => scratch(patch, async (tmp) => {
      for (const f of ['tsconfig.json']) await writeFile(join(tmp, f), files[`examples/jsx/${f}`] ?? '{}');
      await writeFile(join(tmp, 'app.tsx'), app);
      const r = spawnSync(tscPath, ['-p', 'tsconfig.json', '--pretty', 'false'], { cwd: tmp, encoding: 'utf8', timeout: 120000 });
      const b = outOf(await bundle('app.tsx', { jsx: 'automatic', jsxImportSource: '@affine-ui/kit' })(tmp));
      return { status: r.status, error: r.error?.message, out: (r.stdout + r.stderr).split('\n').find((l) => /error TS/.test(l)) ?? '', bundle: b };
    });
    const app = files['examples/jsx/app.tsx'] ?? '';
    if (existsSync(tscPath)) {
      const good = await jsxRun(app), badTag = await jsxRun(app.replace('<ui-button', '<ui-buton').replace('</ui-button>', '</ui-buton>')), badValue = await jsxRun(app.replace('variant="primary"', 'variant="loud"')), noTypes = await jsxRun(app, async (nm) => rmSync(join(nm, '@affine-ui/catalog/jsx.d.ts')));
      check(good.status === 0 && !good.error && !good.bundle.errors.length && good.bundle.js.includes('ui-button') && badTag.status !== 0 && /ui-buton/.test(badTag.out) && badValue.status !== 0 && /loud/.test(badValue.out) && noTypes.status !== 0, 'examples/jsx: app.tsx type-checks under its tsconfig.json against the built packages (TypeScript, strict) and bundles with esbuild\'s automatic JSX through @affine-ui/kit; a misspelt tag, a variant a manifest does not list and a package without its type file each fail (fixtures)', `real: ${good.error || good.out || good.bundle.errors.join('; ') || 'ok'}; misspelt tag: ${badTag.status}/${badTag.out.slice(0, 80)}; variant: ${badValue.status}/${badValue.out.slice(0, 80)}; no types: ${noTypes.status}`);
    } else check(false, 'examples/jsx: app.tsx type-checks', 'node_modules/.bin/tsc is missing: run npm ci');
    // react.d.ts gives a files prop its value (L-313, D144): `<ui-upload value={input.files} />` compiles, `value="x"` is the one error; the old generator (no value key) fails the good file
    {
      const reactTypes0 = at('node_modules/@types/react'), csstype = at('node_modules/csstype');
      const reactRun = (source, patch) => scratch(async (nm) => { await cp(reactTypes0, join(nm, '@types/react'), { recursive: true }); await cp(csstype, join(nm, 'csstype'), { recursive: true }); if (patch) await patch(join(nm, '@affine-ui/kit')); }, async (tmp) => {
        await writeFile(join(tmp, 'a.tsx'), source);
        await writeFile(join(tmp, 'tsconfig.json'), JSON.stringify({ compilerOptions: { strict: true, noEmit: true, moduleResolution: 'bundler', module: 'esnext', target: 'es2022', lib: ['es2022', 'dom'], types: ['@affine-ui/kit/elements.d.ts', '@affine-ui/kit/react.d.ts'], jsx: 'react-jsx', jsxImportSource: 'react', skipLibCheck: false }, files: ['a.tsx'] }));
        const r = spawnSync(tscPath, ['-p', 'tsconfig.json', '--pretty', 'false'], { cwd: tmp, encoding: 'utf8', timeout: 120000 });
        return { error: r.error?.message, errors: (r.stdout + r.stderr).split('\n').filter((l) => /error TS\d+/.test(l)) };
      });
      const goodSrc = "declare const input: HTMLInputElement;\nexport const a = <><ui-upload multiple value={input.files} /><ui-upload value={[new File([], 'a')]} /><ui-upload value={null} /><ui-upload value=\"\" /></>;\n";
      const oldGen = async (kit) => { const f = join(kit, 'react.d.ts'); await writeFile(f, (await readFile(f, 'utf8')).replace(/\n {8}value\?: readonly File\[\][^\n]*;/, '')); };
      if (existsSync(tscPath) && existsSync(reactTypes0) && existsSync(csstype)) {
        const good = await reactRun(goodSrc), badValue = await reactRun("export const x = <ui-upload value=\"x\" />;\n"), old = await reactRun(goodSrc, oldGen);
        check(!good.error && !good.errors.length && badValue.errors.length === 1 && /TS2322/.test(badValue.errors[0]) && old.errors.length > 0, 'examples/jsx: react.d.ts types a ui-upload\'s value as the element\'s setter takes it (a File list, a FileList, null, the empty string): `value={input.files}` compiles, `value="x"` is the one TS2322, and a react.d.ts without the key fails the good file', `good: ${good.error ?? (good.errors[0] || 'ok')}; value="x": ${badValue.errors.length} errors ${badValue.errors[0]?.slice(0, 120) ?? ''}; without the key: ${old.errors.length} errors`);
      } else check(false, 'examples/jsx: react.d.ts types a ui-upload\'s value', 'tsc, @types/react or csstype is missing: run npm ci');
    }
  }

  // 7. the commands the README shows, run as written from where it leaves the reader (L-297): in a project holding the packed tarballs (offline), and from a clone
  {
    let npmCache; // set under tmp below, empty: a command may not pass by what this machine's npm cache holds (CI has none)
    const sh = (cmd, cwd) => spawnSync('bash', ['-c', `set -o pipefail; ${cmd}`], { cwd, encoding: 'utf8', timeout: 120000, env: { ...process.env, npm_config_cache: npmCache, npm_config_offline: 'true', npm_config_update_notifier: 'false', PATH: `${at('node_modules/.bin')}:${process.env.PATH}` } });
    const readOf = (f) => files[f] ?? '';
    const tmp = await mkdtemp(join(tmpdir(), 'affine-readme-'));
    npmCache = join(tmp, 'npm-cache');
    try {
      // the project: the packed tarballs of every package installed offline, with the example files an adopter has copied in
      // the install the packages section made (S.installed: a tarball of each package packed and installed once), copied into this project; its dependencies name the tarballs by absolute path
      const proj = join(tmp, 'project'); await mkdir(proj, { recursive: true });
      const from = S.installed?.dir;
      let inst;
      if (from) {
        const deps = Object.fromEntries(Object.entries(JSON.parse(readFileSync(join(from, 'package.json'), 'utf8')).dependencies ?? {}).map(([k, v]) => [k, v.replace(/^file:(.*)$/, (_, rel) => `file:${join(from, rel)}`)]));
        writeFileSync(join(proj, 'package.json'), JSON.stringify({ name: 'p', version: '1.0.0', private: true, dependencies: deps }));
        cpSync(join(from, 'node_modules'), join(proj, 'node_modules'), { recursive: true, verbatimSymlinks: true });
        inst = { status: 0 };
      } else inst = { status: 1, stderr: S.installed?.error ?? 'the packages section made no install' };
      // a reader's project has esbuild once `npx esbuild` has fetched it: link the repo's (its platform binary resolves from the real path)
      if (inst.status === 0) { mkdirSync(join(proj, 'node_modules', '.bin'), { recursive: true }); symlinkSync(at('node_modules/esbuild'), join(proj, 'node_modules', 'esbuild')); symlinkSync(join('..', 'esbuild', 'bin', 'esbuild'), join(proj, 'node_modules', '.bin', 'esbuild')); }
      const put = async (dir, from, to = from.split('/').pop()) => { await mkdir(dirname(join(dir, to)), { recursive: true }); await writeFile(join(dir, to), readOf(from)); };
      for (const f of ['examples/bundler/main.js', 'examples/jsx/app.tsx', 'examples/jsx/styles.css', 'examples/jsx/tsconfig.json', 'examples/agent/page.html']) await put(proj, f);
      for (const f of ['examples/agent/page.html', 'examples/agent/broken.html']) await put(proj, f, f);
      // the clone: the repo's layout, its built packages and tools linked in
      const clone = join(tmp, 'clone'); await mkdir(join(clone, 'examples'), { recursive: true });
      symlinkSync(at('dist'), join(clone, 'dist')); symlinkSync(at('node_modules'), join(clone, 'node_modules'));
      for (const f of ['examples/bundler/main.js', 'examples/jsx/app.tsx', 'examples/jsx/styles.css', 'examples/jsx/tsconfig.json']) await put(clone, f, f);
      const brokenBlock = markdownBlocks(readme).blocks.find((b) => b.marker?.kind === 'run' && b.marker.path === 'examples/agent/broken.html')?.body.trim() ?? '';
      const soundOut = (dir, js, css, needs) => { const rd = (f) => { try { return readFileSync(join(dir, 'dist', f), 'utf8'); } catch { return ''; } }; return needs.every((n) => rd(`${js}.js`).includes(n) && rd(`${css}.css`).includes(n)) && rd(`${css}.css`).length > 1000; }; // each tag the script registers is also styled: its stylesheet's rules name it (the tokens alone are over 1000 bytes)
      const require_ = (f) => readFileSync(f, 'utf8');
      /** Run every command of `text` as written; what is wrong. */
      const runAll = (text, { modes = ['project', 'fetch', 'alias', 'clone'], main, says = false } = {}) => {
        const cmds = toolCommands(text), problems = [];
        if (main !== undefined) { writeFileSync(join(proj, 'main.js'), main); rmSync(join(proj, 'dist'), { recursive: true, force: true }); }
        if (inst.status !== 0) return [`npm install of the packed packages failed: ${(inst.stderr || '').split('\n')[0]}`];
        for (const mode of modes) if (!cmds.some((c) => c.mode === mode)) problems.push(`the README shows no ${mode} command`);
        if (!cmds.length) problems.push('the README shows no command that runs a tool');
        for (const { cmd, tool, mode } of cmds) {
          const file = /(page|broken)\.html|main\.js|app\.tsx/.exec(cmd)?.[0] ?? '';
          const cwd = mode === 'clone' ? root : mode === 'alias' ? join(clone, 'examples', file === 'main.js' ? 'bundler' : 'jsx') : proj;
          if (mode === 'alias') { for (const d of ['bundler', 'jsx']) mkdirSync(join(clone, 'examples', d), { recursive: true }); for (const [f, d] of [['main.js', 'bundler'], ['app.tsx', 'jsx'], ['styles.css', 'jsx']]) cpSync(join(proj, f), join(clone, 'examples', d, f)); }
          const where = `\`${cmd.slice(0, 90)}\``;
          // The preview door serves until stopped (on a free port, `--port=0`, so two checks at once do not meet on its default 4180): its bin is run (exec'd, so the stop reaches it, as npx's child would not be) for a few seconds, and passes when it said where it serves and was still serving when stopped.
          if (tool === 'compose' && / preview\b/.test(cmd)) { const p = spawnSync('bash', ['-c', `exec ${cmd.replace(/^npx /, './node_modules/.bin/')}${/--port=/.test(cmd) ? '' : ' --port=0'}`], { cwd, encoding: 'utf8', timeout: 6000, env: { ...process.env, PATH: `${at('node_modules/.bin')}:${process.env.PATH}` } }); if (p.status !== null || !/^preview of .*: http:\/\/127\.0\.0\.1:\d+\//m.test(p.stdout)) problems.push(`${where} did not keep serving: exit ${p.status}, ${(p.stderr || p.stdout).split('\n')[0]}`); continue; }
          const r = sh(cmd, cwd);
          if (tool === 'compose') { if (r.status !== 0) problems.push(`${where} exits ${r.status}: ${(r.stderr || r.stdout).split('\n')[0]}`); else if (/ describe\b/.test(cmd) && !r.stdout.trim()) problems.push(`${where} prints nothing`); continue; } // D225: each compose line, in order, in the project
          if (tool === 'validate') {
            const want = /broken\.html/.test(cmd) ? 1 : 0;
            if (r.status !== want) { problems.push(`${where} exits ${r.status}, not ${want}: ${(r.stderr || r.stdout).split('\n')[0]}`); continue; }
            // npm run prints its own two header lines first, which the filter drops
            if (want === 1) { const got = r.stdout.split('\n').filter((l) => !l.startsWith('> ')).join('\n').trim().replace('kit/catalog.json', 'catalog.json'); if (got !== brokenBlock) problems.push(`${where} prints other than the README's block`); }
            else if (/ --json /.test(cmd)) { let ok = false; try { ok = JSON.parse(r.stdout).ok; } catch { /* no JSON */ } if (ok !== true) problems.push(`${where} prints no JSON object with ok: true`); }
            else if (!/^0 errors/m.test(r.stdout)) problems.push(`${where} prints ${JSON.stringify(r.stdout.split('\n').filter((l) => l && !l.startsWith('> '))[0])}, not "0 errors"`);
            else if (says) { const printed = (r.stdout.split('\n').find((l) => /^\d+ errors?, \d+ advice/.test(l)) ?? '').trim(); if (!printed || !text.includes(`\`${printed}\``)) problems.push(`${where} prints \`${printed}\` and the README quotes no such line`); }
          } else {
            if (r.status !== 0) { problems.push(`${where} exits ${r.status}: ${(r.stderr || r.stdout).split('\n').find((l) => /error|ERROR/i.test(l)) ?? ''}`); continue; }
            const dir = mode === 'alias' ? cwd : proj, name = file === 'main.js' ? 'main' : 'app', css = file === 'main.js' ? 'main' : 'styles';
            const needs = file === 'main.js' ? [...(main ?? readOf('examples/bundler/main.js')).matchAll(/components\/([\w-]+)\/[\w-]+\.define\.js/g)].map((x) => `ui-${x[1]}`) : ['ui-button', 'ui-input', 'ui-field'];
            if (!soundOut(dir, name, css, needs)) problems.push(`${where}: dist/${name}.js does not register ${needs.join(', ') || 'anything'} or dist/${css}.css is missing`);
            else if (file === 'main.js' && (main ?? '').includes('tokens/all.css') && !readFileSync(join(dir, 'dist', 'main.css'), 'utf8').includes('--control-height')) problems.push(`${where}: dist/main.css does not hold the tokens (no --control-height)`);
          }
        }
        return problems;
      };
      const realRun = runAll(readme);
      const mutated = [
        ['the validator named wrongly in a command', readme.replace('`npx affine-ui-validate --fragment page.html`', '`npx affine-ui-validat --fragment page.html`')],
        ['the clone command without its script', readme.replace('npm run validate -- --fragment examples/agent/broken.html', 'npm run validat -- --fragment examples/agent/broken.html')],
        ['a bundle command naming a missing file', readme.replace('npx esbuild main.js --bundle --outdir=dist\n', 'npx esbuild mian.js --bundle --outdir=dist\n')],
      ].map(([w, text]) => [w, text !== readme && runAll(text).length > 0]);
      const notRed = mutated.filter(([, red]) => !red).map(([w]) => w);
      check(!realRun.length && !notRed.length, `README: each command it shows (${toolCommands(readme).length}: the validator in a project, fetched by npx -p, from a clone, and esbuild in a project and by alias from a clone) runs as written offline, in a project holding the packed packages or in the clone, with the exit and output the README prints; ${mutated.length} mutated commands each fail`, `${realRun.join(' | ')}${notRed.length ? `; not red: ${notRed.join(', ')}` : ''}`);
      // the validator refuses a flag it does not know (L-313): a usage line and exit 2 (its own FLAGS list); the commands are run under bash's pipefail, so a failed `cat` in a pipe is red (a mutant of the packages' READMEs below)
      {
        const sample = '<ui-button>Save</ui-button>', run = (args) => spawnSync(process.execPath, [validator, ...args], { input: sample, encoding: 'utf8' }), bad = run(['--fragmant', '-']), good = run(['--fragment', '-']), dash = run(['-x', '-']);
        check(FLAGS.includes('--fragment') && good.status === 0 && bad.status === 2 && /unknown flag --fragmant/.test(bad.stdout) && /usage: /.test(bad.stdout) && dash.status === 2 && /unknown flag -x/.test(dash.stdout) && /usage: /.test(dash.stdout), `README: the validator refuses an unknown flag (--fragmant and a bare single-dash -x, L-339: exit 2, "unknown flag", its usage line; --fragment still runs)`, `exits ${good.status}, ${bad.status}; ${bad.stdout.split('\n')[0]}`);
      }

      // the loader snippet and any other block that imports from the kit: each name it imports is exported, each name it calls is imported
      const exportsOf = (spec) => { const m = /^@affine-ui\/([\w-]+)\/(.+)$/.exec(spec); if (!m || !builtPk[m[1]]) return null; const b = builtPk[m[1]], to = b.disk.includes(m[2]) ? m[2] : resolveExp(b.pkg, `./${m[2]}`); if (!to || !b.disk.includes(to)) return null; const src = readFileSync(join(b.dir, to), 'utf8'); return [...src.matchAll(/export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([\w$]+)/g)].map((x) => x[1]).concat([...src.matchAll(/export\s*\{([^}]*)\}/g)].flatMap((x) => x[1].split(',').map((s) => s.trim().split(/\s+as\s+/).pop()))).concat(/export\s+default\b/.test(src) ? ['default'] : []); };
      const snipReal = snippetProblems(readme, exportsOf);
      const snipFixtures = [
        ['a misspelt call', snippetProblems(flip(readme, 'startLoader(table,', 'startLoder(table,'), exportsOf), /calls startLoder\(\)/],
        ['an import the file does not export', snippetProblems(flip(readme, '{ startLoader }', '{ startLoadr }'), exportsOf), /does not export startLoadr/],
        ['an import of a file that is not there', snippetProblems(flip(readme, 'core/loader.data.js', 'core/loader.datas.js'), exportsOf), /not a file of the built package/],
      ];
      const snipBad = snipFixtures.filter(([, got, re]) => !got.some((p) => re.test(p))).map(([w]) => w);
      const hasSnippet = markdownBlocks(readme).blocks.some((b) => !b.marker && /startLoader/.test(b.body));
      check(!snipReal.length && !snipBad.length && hasSnippet, `README: the loader snippet imports names the built core/loader.js and loader.data.js export and calls only what it imports; ${snipFixtures.length} fixtures each red`, `${snipReal.join(' | ')}${snipBad.length ? `; not caught: ${snipBad.join(', ')}` : ''}${hasSnippet ? '' : '; no unmarked block holds startLoader'}`);

      // the JSX example's page: its stylesheets cover every tag app.tsx uses, and the bundled page is kept for the browser part
      const catalogJson_ = JSON.parse(readFileSync(join(builtPk.catalog.dir, 'catalog.json'), 'utf8'));
      const styles = readOf('examples/jsx/styles.css'), appSrc = readOf('examples/jsx/app.tsx');
      const covReal = styleCoverageProblems(styles, appSrc, catalogJson_);
      const covFixtures = [
        ['the input stylesheet removed', styleCoverageProblems(styles.replace(/@import '@affine-ui\/kit\/components\/input\/input\.css';\n?/, ''), appSrc, catalogJson_), /input\.css, which ui-input needs/],
        ['the base stylesheet of the text controls removed', styleCoverageProblems(styles.replace(/@import '@affine-ui\/kit\/components\/text-field\/text-field\.css';\n?/, ''), appSrc, catalogJson_), /text-field\.css/],
        ['the geometry tokens removed', styleCoverageProblems(styles.replace(/@import '@affine-ui\/tokens\/geometry\.css';\n?/, ''), appSrc, catalogJson_), /geometry\.css/],
        ['a tag the app uses that styles.css does not cover', styleCoverageProblems(styles, `${appSrc}\n<ui-select />`, catalogJson_), /select\.css/],
      ];
      const covBad = covFixtures.filter(([, got, re]) => !got.some((p) => re.test(p))).map(([w]) => w);
      check(!covReal.length && !covBad.length, `examples/jsx: styles.css imports the three token files and each stylesheet the catalog's load lists ask of every tag app.tsx uses; ${covFixtures.length} fixtures each red`, `${covReal.join(' | ')}${covBad.length ? `; not caught: ${covBad.join(', ')}` : ''}`);
      // the page for the browser: the bundle the README's project command made, and a variant with the input's stylesheet left out
      const indexHtml = readOf('examples/jsx/index.html');
      const less = sh(`printf '%s\\n' "$(grep -v 'input/input.css' styles.css)" > less.css && npx esbuild less.css --bundle --outdir=dist-less`, proj);
      const rd = (f) => { try { return readFileSync(join(proj, f), 'utf8'); } catch { return ''; } };
      exampleJsx = { index: indexHtml, js: rd('dist/app.js'), css: rd('dist/styles.css'), lessCss: less.status === 0 ? rd('dist-less/less.css') : '' };
      check(!!exampleJsx.js && exampleJsx.css.length > 1000 && /\.\/dist\/app\.js/.test(indexHtml) && /\.\/dist\/styles\.css/.test(indexHtml) && !!exampleJsx.lessCss && exampleJsx.lessCss.length < exampleJsx.css.length, 'examples/jsx: index.html links the dist/app.js and dist/styles.css the README\'s command writes, and a variant bundle without the input stylesheet is smaller (the browser line loads both)', `app.js ${exampleJsx.js.length} bytes, styles.css ${exampleJsx.css.length}, variant ${exampleJsx.lessCss.length}`);

      // the package READMEs (L-304, D141): what npm shows. Held as the root README is: each named file is in the built package, each version is the package's, each command runs as written (offline, in the project above), no stale wording.
      {
        const catJson = JSON.parse(readFileSync(join(builtPk.catalog.dir, 'catalog.json'), 'utf8'));
        const loadPackages = [...new Set(JSON.stringify([catJson.components, catJson.patterns, catJson.blocks, catJson.shells].flat().map((e) => e?.load ?? null)).match(/@affine-ui\/(\w+)\//g)?.map((x) => x.slice('@affine-ui/'.length, -1)) ?? [])];
        const fontFamilies = [...(readFileSync(join(builtPk.tokens.dir, 'fonts.css'), 'utf8').match(/family=([A-Za-z+]+)/g) ?? [])].map((x) => x.slice(7).replaceAll('+', ' '));
        const templates = {}, texts = {};
        for (const name of PACKAGES) { templates[name] = (await readFile(at('packages', name, 'README.md'), 'utf8').catch(() => '')); texts[name] = await readFile(join(builtPk[name].dir, 'README.md'), 'utf8').catch(() => ''); }
        const groupIds = (await tokenGroups()).map((g) => g.id);
        const ctx = (name, over = {}) => ({ name, version, template: templates[name], built: builtPk, catalogKeys: Object.keys(catJson), loadPackages, fontFamilies, themeIds, groupIds, ...over });
        const problemsOf = (name, text = texts[name], over = {}) => packageReadmeProblems(text, ctx(name, over));
        const real = PACKAGES.flatMap((name) => problemsOf(name).map((p) => `${name}: ${p}`));
        const dropRow = (text, file) => text.split('\n').filter((l) => !l.startsWith(`| \`${file}\``)).join('\n');
        // each rule has a fixture of its own: the problems it gives are exactly the rule's messages (a fixture that two rules answer, or one of two, would stay green with one rule deleted)
        const exact = (got, res) => got.length === res.length && res.every((re) => got.some((p) => re.test(p))) && got.every((p) => res.some((re) => re.test(p)));
        const T = texts, V = version;
        const fixtures = [
          ['a literal version in a template', problemsOf('kit', T.kit, { template: `${templates.kit}\nnpm@0.40.1` }), [/literal version/]],
          ['a version in the prose that is not the package\'s', problemsOf('kit', T.kit.replace(`Version ${V}`, 'Version 0.1.2')), [/the version 0\.1\.2 is not package\.json's/]],
          ['a version in a CDN address that is not the package\'s', problemsOf('tokens', T.tokens.replace(`tokens@${V}`, 'tokens@0.1.2')), [/the version is 0\.1\.2/]],
          ['a CDN path that is not a file', problemsOf('kit', T.kit.replace(`kit@${V}/components/button/button.css`, `kit@${V}/components/button/button-x.css`)), [/no file or export/]],
          ['a node_modules path in a page (the CDN address put back to the old local one)', problemsOf('tokens', T.tokens.replace(`https://cdn.jsdelivr.net/npm/@affine-ui/tokens@${V}/all.css">`, 'node_modules/@affine-ui/tokens/all.css">')), [/writes the path node_modules\/@affine-ui\/tokens\/all\.css/]],
          ['a package name that is not one of the packages (jsxImportSource)', problemsOf('catalog', T.catalog.replace('jsxImportSource: "@affine-ui/kit"', 'jsxImportSource: "@affine-ui/kitt"')), [/names @affine-ui\/kitt, which is not one of the packages/]],
          ['a table row for a file the package lacks', problemsOf('tokens', T.tokens.replace('| `reset.css` |', '| `ghost.css` | x |\n| `reset.css` |')), [/table names `ghost\.css`/]],
          ['a table cell cut to a prefix of the file name (motion.cs)', problemsOf('tokens', T.tokens.replace('| `motion.css` |', '| `motion.cs` |')), [/table names `motion\.cs`/]],
          ['a file of the package no row names', problemsOf('kit', dropRow(T.kit, 'react.d.ts')), [/react\.d\.ts and its README does not name/]],
          ['a folder named only inside a specifier (the core/ row dropped)', problemsOf('kit', dropRow(T.kit, 'core/')), [/holds core\/ and its README does not name/]],
          ['an install line for another package', problemsOf('kit', `${T.kit}\nnpm install @affine-ui/nope\n`), [/an install line names @affine-ui\/nope, which is not one of the packages/]],
          ['no install line for the package\'s own', problemsOf('kit', T.kit.replace('npm install @affine-ui/kit', 'npm install')), [/no install line names @affine-ui\/kit/]],
          ['no repository link', problemsOf('tokens', T.tokens.replace('[the repository](https://github.com/kimgranlund/affine-ui)', '[the repository](https://example.com)')), [/does not link the repository/]],
          ['no root README link', problemsOf('tokens', T.tokens.replace('(https://github.com/kimgranlund/affine-ui#readme)', '(https://example.com/readme)')), [/does not link the root README/]],
          ['stale wording: the old package name', problemsOf('catalog', `${T.catalog}\nSee affine-ui-catalog.`), [/stale wording: the old package name/]],
          ['stale wording: a path of the old unscoped package', problemsOf('catalog', `${T.catalog}\nSee affine-ui/kit/x.`), [/stale wording: a path of the old unscoped package/]],
          ['stale wording: an old token file name', problemsOf('catalog', `${T.catalog}\nSee tokens.geometry.css.`), [/stale wording: an old token file name/]],
          ['stale wording: a count of packages', problemsOf('catalog', `${T.catalog}\nBoth packages.`), [/stale wording: a spelled count of packages/]],
          ['stale wording: "three packages" (the count changes when one is added)', problemsOf('kit', `${T.kit}\nThe three packages.\n`), [/stale wording: a spelled count of packages/]],
          ['stale wording: "four packages"', problemsOf('kit', `${T.kit}\nThe four packages.\n`), [/stale wording: a spelled count of packages/]],
          ['stale wording: "two npm packages"', problemsOf('kit', `${T.kit}\nThe two npm packages.\n`), [/stale wording: a spelled count of packages/]],
          ['stale wording: the "From 0.39.0" list (and its version)', problemsOf('kit', `${T.kit}\n## From 0.39.0\n`), [/stale wording: the "From 0\.39\.0" list/, /the version 0\.39\.0 is not/]],
          ['a catalog key not named', problemsOf('catalog', T.catalog.replaceAll('`choices`', 'choices')), [/key choices/]],
          ['a load sentence naming the tokens', problemsOf('catalog', T.catalog.replace('as specifiers of `@affine-ui/kit`', 'as specifiers of `@affine-ui/kit` and `@affine-ui/tokens`')), [/says a `load` names/]],
          ['a face of fonts.css left out', problemsOf('tokens', T.tokens.replace('Inter, Inter Tight and IBM Plex Mono', 'Inter Tight and IBM Plex Mono')), [/imports Inter and/]],
          ['a misspelt theme id', problemsOf('tokens', T.tokens.replace('`glass`', '`glas`')), [/themes\/<id>\.css row lists the themes/]],
          ['a quick start that imports a component stylesheet and not geometry.css', problemsOf('kit', T.kit.replace("import '@affine-ui/tokens/geometry.css';\n", '')), [/imports a component stylesheet and not @affine-ui\/tokens\/geometry\.css/]],
          ['a real package that is the wrong jsxImportSource (the catalog)', problemsOf('kit', T.kit.replace('jsxImportSource: "@affine-ui/kit"', 'jsxImportSource: "@affine-ui/catalog"')), [/jsxImportSource names @affine-ui\/catalog, which has no jsx-runtime export/]],
          ['a real package that is the wrong jsxImportSource (the tokens)', problemsOf('catalog', T.catalog.replace('jsxImportSource: "@affine-ui/kit"', 'jsxImportSource: "@affine-ui/tokens"')), [/jsxImportSource names @affine-ui\/tokens, which has no jsx-runtime export/]],
          ['an export the kit\'s prose gives a2ui.js that it does not have', problemsOf('kit', T.kit.replace('`createA2ui`', '`makeA2ui`')), [/says a2ui\.js exports makeA2ui/]],
          ['an export the kit\'s prose gives jsx.js that it does not have', problemsOf('kit', T.kit.replace('`For`, `mount`', '`For`, `render`')), [/says jsx\.js exports render/]],
          ['an export the catalog\'s row gives its validator that it does not have', problemsOf('catalog', T.catalog.replace('(`parse`, `validate`, `findings`, `report`)', '(`parse`, `check`, `findings`, `report`)')), [/says bin\/validate\.mjs exports check/]],
          ['a file in a table\'s second cell that the package lacks', problemsOf('catalog', T.catalog.replace('`entries/ui-button.json`', '`entries/ui-buton.json`')), [/a table cell after the first names `entries\/ui-buton\.json`/]],
          ['a version written with a v that is not the package\'s', problemsOf('kit', `${T.kit}\nSince v0.39.0.\n`), [/the version v0\.39\.0 is not package\.json's/]],
          ['a count of "2 packages"', problemsOf('kit', `${T.kit}\nThe 2 packages.\n`), [/stale wording: a spelled count of packages/]],
          ['a count of "4 packages"', problemsOf('kit', `${T.kit}\nThe 4 packages.\n`), [/stale wording: a spelled count of packages/]],
          ['an install line for the old unscoped package', problemsOf('kit', `${T.kit}\nnpm install affine-ui\n`), [/an install line names affine-ui, the old unscoped package/]],
          ['a misspelt token group id', problemsOf('tokens', T.tokens.replace('`materials`', '`material`')), [/groups\/<id>\.css row lists the token groups/]],
        ];
        const notCaught = fixtures.filter(([, got, res]) => !exact(got, res)).map(([w, got]) => `${w} (${got.length ? got.map((p) => p.slice(0, 60)).join(' / ') : 'nothing'})`);
        // the blocks that import from the kit: each name imported is exported by the built file, each name called is imported
        const snipOf = (text) => snippetProblems(text, exportsOf);
        const snipReal = PACKAGES.flatMap((n) => snipOf(T[n]).map((p) => `${n}: ${p}`));
        const snipFixtures = [
          ['a renamed startLoader (import and call)', snipOf(T.kit.replaceAll('startLoader', 'startLoaders')), [/does not export startLoaders/]],
          ['a loader data file that is not there', snipOf(T.kit.replace('core/loader.data.js', 'core/loader.datas.js')), [/not a file of the built package/]],
        ];
        const snipBad = snipFixtures.filter(([, got, res]) => !exact(got, res)).map(([w]) => w);
        // the kit's loader page, as the README gives it: its import map takes the loader's specifiers to the package's files, the loader finds its table's files against its own address (`../`), and each of them is in the built package
        // its CDN addresses at the package's version are served offline from the built packages, as ./node_modules/@affine-ui/<package>/ (fromCdnText); an address at another version stays and fails
        const kitHtml = fromCdnText(markdownBlocks(T.kit).blocks.find((b) => !b.marker && b.lang === 'html' && /startLoader/.test(b.body))?.body ?? '', version);
        const loaderTable = (await import(`${pathToFileURL(join(builtPk.kit.dir, 'core/loader.data.js')).href}?${Date.now()}`)).default;
        const loaderPageProblems = (html, table = loaderTable) => {
          const out = [], pageUrl = 'http://page.test/index.html';
          let map = {}; try { map = JSON.parse(/<script type="importmap">([\s\S]*?)<\/script>/.exec(html)?.[1] ?? '{}').imports ?? {}; } catch { out.push('the import map is not JSON'); }
          const spec = [...html.matchAll(/from\s+['"](@affine-ui\/kit\/core\/loader\.js)['"]/g)][0]?.[1];
          if (!spec) return [...out, 'no module imports @affine-ui/kit/core/loader.js'];
          const key = Object.keys(map).filter((k) => spec.startsWith(k)).sort((x, y) => y.length - x.length)[0], target = key === undefined ? undefined : map[key];
          if (typeof target !== 'string') return [...out, `no import map entry takes ${spec}`];
          const loaderUrl = new URL(target + spec.slice(key.length), pageUrl), base = new URL('../', loaderUrl), kitRoot = new URL('./node_modules/@affine-ui/kit/', pageUrl);
          if (!builtPk.kit.disk.includes(posix.relative(kitRoot.pathname, loaderUrl.pathname)) || loaderUrl.pathname.startsWith(kitRoot.pathname) === false) out.push(`the import map takes ${spec} to ${loaderUrl.pathname}, not a file of node_modules/@affine-ui/kit/`);
          for (const [tag, e] of Object.entries(table)) for (const f of [...e.css, ...(e.define ? [e.define] : [])]) { const rel = posix.relative(kitRoot.pathname, new URL(f, base).pathname); if (rel.startsWith('..') || !builtPk.kit.disk.includes(rel)) { out.push(`${tag}: the loader would look for ${new URL(f, base).pathname}, not a file of the package`); break; } }
          for (const m of html.matchAll(/<link[^>]*href="([^"]+)"/g)) { const rel = posix.relative('/node_modules/@affine-ui/tokens/', new URL(m[1], pageUrl).pathname); if (rel.startsWith('..') || !builtPk.tokens.disk.includes(rel)) out.push(`the page links ${m[1]}, not a file of node_modules/@affine-ui/tokens/`); }
          if (!/<ui-button\b/.test(html)) out.push('the page holds no ui-button');
          return out;
        };
        const loaderReal = loaderPageProblems(kitHtml);
        const loaderFixtures = [
          ['no import map', loaderPageProblems(kitHtml.replace(/<script type="importmap">[\s\S]*?<\/script>\n?/, '')), /no import map entry/],
          ['an import map to a folder that is not the package', loaderPageProblems(kitHtml.replace('./node_modules/@affine-ui/kit/"', './node_modules/@affine-ui/kitt/"')), /not a file of node_modules\/@affine-ui\/kit\//],
          ['a token stylesheet that is not there', loaderPageProblems(kitHtml.replace('all.css', 'al.css')), /page links .* not a file/],
          ['an import map entry that is not a string', loaderPageProblems(kitHtml.replace(/"@affine-ui\/kit\/": "[^"]*"/, '"@affine-ui/kit/": 3')), /no import map entry/],
          ['a table file the package lacks (the per-tag loop)', loaderPageProblems(kitHtml, { ...loaderTable, 'ui-bogus': { css: ['components/bogus/bogus.css'], define: 'components/bogus/bogus.define.js' } }), /ui-bogus: the loader would look for .*bogus\.css, not a file of the package/],
          ['a page that holds no ui-button', loaderPageProblems(kitHtml.replace(/<ui-button[^>]*>.*?<\/ui-button>\n?/, '')), /holds no ui-button/],
        ];
        const loaderBad = loaderFixtures.filter(([, got, re]) => !got.some((p) => re.test(p))).map(([w]) => w);
        S.kitLoaderPage = { html: kitHtml, problems: loaderReal }; // for a browser line: the page as the README gives it, to be served with node_modules/@affine-ui/<package>/ from dist/packages/<package>/
        const firstOf = (text, lang) => markdownBlocks(text).blocks.find((b) => b.lang === lang && !b.marker)?.body ?? '';
        const runOf = (name, text = T[name]) => runAll(text, { modes: [], says: true, main: name === 'catalog' ? readOf('examples/bundler/main.js') : firstOf(text, 'js').replace(/^\/\/ main\.js\n/, '') });
        const asHtml = (text) => { const h = firstOf(text, 'html'); if (h) writeFileSync(join(proj, 'page.html'), h); };
        const ran = {};
        for (const name of PACKAGES) { asHtml(T[name]); ran[name] = runOf(name); }
        const mutantsRan = [
          ['a validator command with a name that is not there', 'catalog', T.catalog.replace('npx affine-ui-validate --fragment page.html', 'npx affine-ui-validat --fragment page.html')],
          ['an inline command with a flag that is not there (cat page.html | … --fragmant -)', 'catalog', T.catalog.replace('cat page.html | npx affine-ui-validate --fragment -', 'cat page.html | npx affine-ui-validate --fragmant -'), /unknown flag --fragmant/],
          ['a pipe whose cat fails (cat pag.html | …)', 'catalog', T.catalog.replace('cat page.html | npx affine-ui-validate', 'cat pag.html | npx affine-ui-validate'), /cat: pag\.html/],
          ['the result the validator prints, quoted wrongly', 'catalog', T.catalog.replace('`0 errors, 0 advice`', '`no errors found`')],
          ['a bundle command naming a missing file', 'kit', T.kit.replace('npx esbuild main.js', 'npx esbuild mian.js')],
          ['a quick start that does not import the button\'s stylesheet', 'kit', T.kit.replace("import '@affine-ui/kit/components/button/button.css';\n", '')],
          ['a compose describe that prints nothing', 'compose', T.compose.replace('npx affine-ui-compose describe\n', 'npx affine-ui-compose describe > /dev/null\n'), /prints nothing/],
          ['a quick start importing a stylesheet that is not there', 'tokens', T.tokens.replace("'@affine-ui/tokens/all.css'", "'@affine-ui/tokens/all.cs'")],
        ].map(([w, name, text, why = /./]) => { asHtml(text); return [w, text !== T[name] && runOf(name, text).some((p) => why.test(p))]; });
        for (const f of ['examples/bundler/main.js', 'examples/agent/page.html']) await put(proj, f); // the example files back, for the lines after
        const notRed = mutantsRan.filter(([, red]) => !red).map(([w]) => w);
        const ranBad = PACKAGES.flatMap((name) => ran[name].map((p) => `${name}: ${p}`));
        check(PACKAGES.every((n) => T[n].length > 800) && !real.length && !notCaught.length && !snipReal.length && !snipBad.length && !loaderReal.length && !loaderBad.length && !!kitHtml && !ranBad.length && !notRed.length, `package READMEs: each (what npm shows) has no literal version in its template and the built one only the package's, names each file and folder its package holds (in a code span that is no specifier) and no file it lacks, resolves each specifier, CDN address and node_modules path, names only the packages, installs only them, links the repository and the root README each, uses no stale name, and the catalog's names every key of catalog.json and the packages its \`load\` lists, the tokens' the faces fonts.css imports and exactly the themes and token groups registered (${fixtures.length} fixtures, each the one rule's messages alone); each name its blocks import is exported by the built file and each name they call is imported (${snipFixtures.length} fixtures); the kit's loader page takes the loader through its import map to a file of the package, where the loader's \`../\` finds every file of its table (${loaderFixtures.length} fixtures); each command shown (${PACKAGES.reduce((n, k) => n + toolCommands(T[k]).length, 0)}, inline ones too) runs as written offline in the project of the packed packages, the bundles register and style each tag the quick start imports, a validator result the README quotes is the line it prints, and ${mutantsRan.length} mutated commands each fail`, `${real.slice(0, 4).join(' | ')}${notCaught.length ? `; not caught: ${notCaught.join(', ')}` : ''}${snipReal.length ? `; ${snipReal.slice(0, 2).join(' | ')}` : ''}${snipBad.length ? `; snippet not caught: ${snipBad.join(', ')}` : ''}${loaderReal.length ? `; loader page: ${loaderReal.join(' | ')}` : ''}${loaderBad.length ? `; loader page not caught: ${loaderBad.join(', ')}` : ''}${kitHtml ? '' : '; the kit README has no html block with startLoader'}${ranBad.length ? `; ${ranBad.slice(0, 3).join(' | ')}` : ''}${notRed.length ? `; not red: ${notRed.join(', ')}` : ''}`);
        // each package's llms.txt (L-463): what a reader of its CDN root finds first; a fixture per rule, each red with exactly its own message
        {
          const llms = Object.fromEntries(PACKAGES.map((n) => { try { return [n, readFileSync(join(builtPk[n].dir, 'llms.txt'), 'utf8')]; } catch { return [n, '']; } }));
          const lp = (name, text = llms[name]) => packageLlmsProblems(text, { name, version, built: builtPk });
          const lReal = PACKAGES.flatMap((n) => lp(n).map((p) => `${n}: ${p}`));
          const idx = `https://cdn.jsdelivr.net/npm/@affine-ui/catalog@${version}/index.json`;
          const lFix = [
            ['no llms.txt', lp('kit', ''), [/has no llms\.txt/]],
            ['another heading', lp('kit', llms.kit.replace('# @affine-ui/kit', '# Affine UI')), [/first line is not/]],
            ['no summary line', lp('tokens', llms.tokens.split('\n').filter((l) => !l.startsWith('> ')).join('\n')), [/no "> " line/]],
            ['the start at index.json dropped', lp('kit', llms.kit.replaceAll(`(${idx})`, '(https://example.com/)')), [/does not link .*index\.json/]],
            ['a link to another package dropped', lp('catalog', llms.catalog.replaceAll(`kit@${version}/llms.txt`, `kit@${version}/README.md`)), [/does not link .*kit@.*llms\.txt/]],
            ['a link to a file the package lacks', lp('tokens', `${llms.tokens}\n- [x](https://cdn.jsdelivr.net/npm/@affine-ui/tokens@${version}/ghost.css)\n`), [/no file or export ghost\.css/]],
            ['a link at another version', lp('kit', `${llms.kit}\n- [x](https://cdn.jsdelivr.net/npm/@affine-ui/kit@0.1.2/README.md)\n`), [/the version is 0\.1\.2/]],
            ['a node_modules path', lp('kit', `${llms.kit}\nnode_modules/@affine-ui/kit/core/loader.js\n`), [/writes the path node_modules/]],
          ];
          const lBad = lFix.filter(([, got, res]) => !exact(got, res)).map(([w, got]) => `${w}: ${got.join(' | ') || 'nothing'}`);
          check(!lReal.length, `package llms.txt: each package holds one at its root that names ${idx.replace(version, '<version>')} as the start, links every other package's llms.txt, and names only files of the built packages at the version`, lReal.join(' | '));
          check(!lBad.length, `package llms.txt: a missing llms.txt, another heading, no summary, the start dropped, a link to another package dropped, a link to a file the package lacks, another version and a node_modules path are each red for their rule alone, ${lFix.length} on fixtures`, `not caught: ${lBad.join('; ')}`);
        }
      }
    } finally { rmSync(tmp, { recursive: true, force: true }); }
  }
  // 8. each tool the README names (L-286): Vite, React, Vue, Svelte, Rollup and Astro build in a scratch project that holds the built packages, as an installed copy does, and the pages and the test they make run in the browser engines
  {
    const { execFile } = await import('node:child_process');
    const TOOLS = { vite: ['vite', 'build'], react: ['vite', 'build'], vue: ['vite', 'build'], svelte: ['vite', 'build'], rollup: ['rollup', '-c'], astro: ['astro', 'build'] };
    // D195: `astro build` exits 1 at once on Linux (CI, cloud sessions); there the Astro example is a stated skip, never a pass, and macOS builds and drives it.
    const ASTRO_OFF = process.platform === 'linux';
    const TAGS = { vite: ['ui-button'], rollup: ['ui-button'], react: ['ui-button', 'ui-field', 'ui-input'], vue: ['ui-button', 'ui-field', 'ui-input'], svelte: ['ui-button', 'ui-field', 'ui-input'], astro: ['ui-button', 'ui-field', 'ui-input'] };
    const proj = await mkdtemp(join(tmpdir(), 'affine-tools-'));
    try {
      // the project's node_modules: the repo's tools linked (one copy of each), each built package copied
      const nm = join(proj, 'node_modules'), repoNm = at('node_modules');
      mkdirSync(join(nm, '@affine-ui'), { recursive: true });
      for (const e of existsSync(repoNm) ? readdirSync(repoNm, { withFileTypes: true }) : []) {
        if (e.name === '@affine-ui') continue;
        if (e.name.startsWith('@')) { mkdirSync(join(nm, e.name)); for (const c of readdirSync(join(repoNm, e.name))) symlinkSync(join(repoNm, e.name, c), join(nm, e.name, c)); } else symlinkSync(join(repoNm, e.name), join(nm, e.name));
      }
      for (const name of COPIED_PACKAGES) cpSync(builtPk[name].dir, join(nm, packageName(name)), { recursive: true });
      const tool = (bin) => at('node_modules/.bin', bin);
      const env = { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', CI: '1', NO_COLOR: '1', FORCE_COLOR: '0', VITE_CONFIG_NATIVE_IGNORE_WARNING: 'true' };
      const place = (name, variant, patch) => {
        const dir = join(proj, variant ? `${name}~${variant}` : name);
        for (const [f, text] of Object.entries(files)) {
          if (!f.startsWith(`examples/${name}/`)) continue;
          const rel = f.slice(`examples/${name}/`.length);
          mkdirSync(dirname(join(dir, rel)), { recursive: true }); writeFileSync(join(dir, rel), patch ? patch(rel, text) : text);
        }
        return dir;
      };
      const tree = (dir) => (existsSync(dir) ? readdirSync(dir, { recursive: true, withFileTypes: true }) : []).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name));
      /** Build one example (a variant is the same files with `patch(relativePath, text)` applied); what it wrote. */
      const buildExample = (name, variant = '', patch = null) => {
        const dir = place(name, variant, patch), [bin, ...args] = TOOLS[name], t = Date.now();
        const r = spawnSync(tool(bin), args, { cwd: dir, encoding: 'utf8', timeout: 120000, env });
        const out = tree(join(dir, 'dist')), text = (re) => out.filter((f) => re.test(f)).map((f) => readFileSync(f, 'utf8')).join('\n');
        return { dir, dist: join(dir, 'dist'), status: r.status, error: r.error?.message, log: `${r.stdout}\n${r.stderr}`, seconds: (Date.now() - t) / 1000, js: text(/\.js$/), css: text(/\.css$/), html: text(/\.html$/), count: out.length };
      };
      // the bundle registers a tag when its code calls define("ui-x", Class): a tag only named in a template or a JSX element, which has props after it, is not that
      const defines = (js, tag) => new RegExp(`["'\`]${tag}["'\`]\\s*,\\s*(?:class\\b|[A-Za-z_$][\\w$]*\\s*\\))`).test(js);
      const missingTools = ['vite', 'react', 'react-dom', 'vue', '@vitejs/plugin-vue', 'svelte', '@sveltejs/vite-plugin-svelte', 'rollup', '@rollup/plugin-node-resolve', 'rollup-plugin-import-css', 'astro', 'vitest', '@vitest/browser-playwright'].filter((t) => !existsSync(at('node_modules', t)));
      const T = {}, R = {};
      if (missingTools.length) check(false, 'examples: the framework and tool examples build', `${missingTools.join(', ')} not installed: run npm ci`);
      else {
        for (const name of Object.keys(TOOLS)) {
          if (name === 'astro' && ASTRO_OFF) { console.log(astroLine()); continue; }
          const plainTool = name === 'vite' || name === 'rollup', dropped = plainTool ? 'ui-button' : 'ui-input';
          T[name] = buildExample(name);
          R[name] = buildExample(name, 'nodefine', (rel, text) => text.replace(new RegExp(`^\\s*import '@affine-ui/kit/components/${dropped.slice(3)}/${dropped.slice(3)}\\.define\\.js';\\n`, 'm'), ''));
          const g = T[name], tags = TAGS[name], red = R[name], noWarn = !/\(!\)|warn|a11y_/i.test(g.log);
          const extra = name === 'astro' ? [/<ui-field label="Name">\s*<ui-input value="Ada"/.test(g.html), /<ui-button variant="primary">Save<\/ui-button>/.test(g.html), /<link rel="stylesheet"/.test(g.html), /<script type="module"/.test(g.html)] : [g.css.length > 1000, plainTool || g.html.includes('<div id=')];
          const ok = g.status === 0 && !g.error && tags.every((t) => defines(g.js, t)) && extra.every(Boolean) && noWarn && red.status === 0 && !defines(red.js, dropped) && tags.filter((t) => t !== dropped).every((t) => defines(red.js, t));
          check(ok, `examples/${name}: \`${TOOLS[name].join(' ')}\` in a project that holds the built packages ends 0 with no warning in ${g.seconds.toFixed(1)}s and writes ${g.count} files whose script registers ${tags.join(', ')}${name === 'astro' ? ', with the markup in the page\'s own HTML, its stylesheet linked and its script a module' : ''}; a second build without the ${dropped} define import registers the others and not it`, `exit ${g.status} ${g.error ?? ''}; registers: ${tags.map((t) => `${t} ${defines(g.js, t)}`).join(', ')}; extra ${extra.join(',')}; noWarn ${noWarn}; without the import: exit ${red.status}, registers ${dropped} ${defines(red.js, dropped)}; ${g.log.split('\n').filter((l) => /error|warn|\(!\)/i.test(l)).slice(0, 3).join(' | ')}`);
        }
      }
      // every kit and token specifier the new examples name is a file of the built package
      {
        const NEW = ['vite', 'react', 'vue', 'svelte', 'astro', 'vitest', 'rollup'];
        const specs = (text) => [...text.matchAll(/['"]@affine-ui\/([\w-]+)\/([^'"]+)['"]/g)].map((m) => [m[1], m[2]]);
        const bad = (text) => specs(text).filter(([pkg, path]) => !builtPk[pkg]?.disk.includes(path)).map(([pkg, path]) => `${pkg}/${path}`);
        const real = Object.entries(files).filter(([f]) => NEW.includes(f.split('/')[1])).flatMap(([f, t]) => bad(t).map((x) => `${f}: ${x}`));
        const n = Object.entries(files).filter(([f]) => NEW.includes(f.split('/')[1])).reduce((a, [, t]) => a + specs(t).length, 0);
        const fix = [files['examples/vitest/affine.js'].replace('input.define.js', 'inpt.define.js'), files['examples/react/affine.js'].replace('@affine-ui/tokens/color.css', '@affine-ui/tokens/colour.css'), files['examples/astro/src/affine.css'].replace('text-field.css', 'text-fild.css'), files['examples/astro/src/pages/index.astro'].replace('field.define.js', 'fild.define.js')];
        check(!real.length && n > 30 && fix.every((t) => bad(t).length === 1), `examples: each of the ${n} @affine-ui specifiers in the Vite, React, Vue, Svelte, Astro, Vitest and Rollup examples is a file of the built package (four misspelt ones are each one fault)`, real.join(' | ') || `${n} specifiers; the fixtures give ${fix.map((t) => bad(t).length)}`);
      }

      // the browser lines: each engine loads what the builds wrote
      const wantBrowser = !process.argv.includes('--static') && (!onlyArg || onlyArg.includes('pages')) && !missingTools.length && Object.keys(T).length === Object.keys(TOOLS).length - (ASTRO_OFF ? 1 : 0);
      if (wantBrowser) {
        let pw;
        for (const from of ['playwright', '/opt/npm-tools/node_modules/playwright/index.js']) { try { pw = await import(from); break; } catch { /* next */ } }
        const engines = pw?.default ?? pw;
        const locked = process.platform === 'darwin' && /<key>CGSSessionScreenIsLocked<\/key>\s*<true\/>/.test(spawnSync('ioreg', ['-n', 'Root', '-d1', '-a'], { encoding: 'utf8' }).stdout ?? ''); // browser.mjs says why WebKit did not run
        // pages, by the path they are served at: a built example, the plain page of the README and a copy of it with its define import gone
        const dirs = { react: T.react.dist, vue: T.vue.dist, svelte: T.svelte.dist, vite: T.vite.dist, rollup: T.rollup.dir, ...(T.astro ? { astro: T.astro.dist } : {}), 'react-nodefine': R.react.dist, 'vue-nodefine': R.vue.dist, 'svelte-nodefine': R.svelte.dist, 'vite-nodefine': R.vite.dist, 'rollup-nodefine': R.rollup.dir, ...(R.astro ? { 'astro-nodefine': R.astro.dist } : {}) };
        if (!ASTRO_OFF) {
          const nocss = buildExample('astro', 'nocss', (rel, text) => text.replace(/^@import '@affine-ui\/kit\/components\/input\/input\.css';\n/m, ''));
          dirs['astro-nocss'] = nocss.dist;
        }
        const plain = files['examples/plain-html/index.html'], plainRed = plain.replace(/^\s*import '@affine-ui\/kit\/components\/button\/button\.define\.js';\n/m, '');
        const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json' };
        // The kit README's guide, "Write your own component" (L-287, L-407): its four blocks as the files they name, served beside the built packages as node_modules/@affine-ui/<name>/,
        // and a copy whose press proposes the value it already holds, so the drive below must see a press change nothing.
        const guide = guideFiles(await readFile(at('packages/kit/README.md'), 'utf8'));
        if (guide['index.html']) guide['index.html'] = fromCdnText(guide['index.html'].replaceAll('__VERSION__', version), version); // the template's CDN addresses, served from the built packages
        const guideRed = { ...guide, 'x-chips.js': (guide['x-chips.js'] ?? '').replace("this.proposeChange('value', chip.value,", "this.proposeChange('value', this.value,") };
        const ORIGIN = 'http://repo.affine-tools.test', originOf = (key) => `http://${key}.affine-tools.test`; // one origin per page: a built page asks for /assets/ from its own root
        const route = async (context) => context.route(/^http:\/\/[\w-]+\.affine-tools\.test\//, async (r) => {
          const url = new URL(r.request().url()), key = url.hostname.split('.')[0], path = decodeURIComponent(url.pathname);
          const style = '<style>html{font-size:14px}</style>'; // 14px text, where a button is 30px tall
          const page = (html) => r.fulfill({ contentType: 'text/html', body: html.replace('</head>', `${style}</head>`) });
          if (key === 'repo') {
            if (path === '/examples/plain-html/index.html') return page(plain);
            if (path === '/examples/plain-html/red.html') return page(plainRed);
            const pk = /^\/dist\/packages\/([\w-]+)\/(.+)$/.exec(path);
            if (pk && !pk[2].includes('..')) { const body = await readFile(at(PACKAGES_DIR, pk[1], pk[2])).catch(() => null); if (body) return r.fulfill({ contentType: types[extname(pk[2])] ?? 'application/octet-stream', body }); }
          } else if ((key === 'guide' || key === 'guide-red') && !path.includes('..')) {
            const files = key === 'guide' ? guide : guideRed, name = path === '/' ? 'index.html' : path.slice(1), pk = /^node_modules\/@affine-ui\/([\w-]+)\/(.+)$/.exec(name);
            if (files[name] !== undefined) return name.endsWith('.html') ? page(files[name].includes('</head>') ? files[name] : files[name].replace(/^<!doctype html>/i, '$&<head></head>')) : r.fulfill({ contentType: types[extname(name)] ?? 'text/plain', body: files[name] });
            if (pk) { const body = await readFile(at(PACKAGES_DIR, pk[1], pk[2])).catch(() => null); if (body) return r.fulfill({ contentType: types[extname(pk[2])] ?? 'application/octet-stream', body }); }
          } else if (dirs[key] && !path.includes('..')) {
            const file = join(dirs[key], path === '/' ? 'index.html' : path), body = await readFile(file).catch(() => null);
            if (body) return file.endsWith('.html') ? page(body.toString()) : r.fulfill({ contentType: types[extname(file)] ?? 'application/octet-stream', body });
          }
          return r.fulfill({ status: 404, body: '' });
        });
        const load = async (context, url, wait = 'ui-button') => {
          const pg = await context.newPage(), errs = [], bad = [];
          pg.on('pageerror', (e) => errs.push(e.message));
          pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
          pg.on('response', (x) => { if (x.status() >= 400) bad.push(`${x.status()} ${new URL(x.url()).pathname}`); });
          await pg.goto(url);
          await pg.waitForFunction((tag) => customElements.get(tag), wait, { timeout: 4000 }).catch(() => {});
          await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
          return { pg, errs, bad };
        };
        const boxes = (pg) => pg.evaluate(() => Object.fromEntries(['ui-field', 'ui-input', 'ui-button'].map((t) => { const r = document.querySelector(t)?.getBoundingClientRect(); return [t, r ? [r.x, r.y, r.width, r.height] : null]; })));
        const buttonOf = (pg) => pg.evaluate(() => ({ defined: !!customElements.get('ui-button'), height: document.querySelector('ui-button')?.getBoundingClientRect().height ?? null }));
        const flow = async (pg) => {
          const read = () => pg.evaluate(() => ({ defined: !!customElements.get('ui-input'), value: document.querySelector('ui-input')?.value, out: document.querySelector('output')?.textContent, height: document.querySelector('ui-input')?.getBoundingClientRect().height }));
          const first = await read();
          if (!first.defined) return { first };
          await pg.locator('ui-input [data-part="text"]').focus({ timeout: 4000 });
          await pg.keyboard.press('ControlOrMeta+a'); await pg.keyboard.type('Grace'); await pg.keyboard.press('Enter');
          const typed = await read();
          await pg.locator('ui-button').click({ timeout: 4000 });
          return { first, typed, reset: await read() };
        };
        const flowOk = (f) => f.first?.defined && f.first.value === 'Ada' && f.first.out === 'Hello, Ada' && f.first.height === 30 && f.typed?.value === 'Grace' && f.typed.out === 'Hello, Grace' && f.reset?.value === 'Ada' && f.reset.out === 'Hello, Ada';
        const vitestRun = async (engine, patch) => {
          const dir = place('vitest', `${engine}${patch ? '-red' : ''}`, patch), t = Date.now();
          const r = await new Promise((done) => execFile(tool('vitest'), ['run', '--reporter=json', `--browser.name=${engine}`, `--outputFile=${join(dir, 'out.json')}`], { cwd: dir, encoding: 'utf8', timeout: 120000, env }, (error, stdout, stderr) => done({ status: error ? (typeof error.code === 'number' ? error.code : 1) : 0, stdout, stderr })));
          let j = {}; try { j = JSON.parse(readFileSync(join(dir, 'out.json'), 'utf8')); } catch { /* the line says it */ }
          return { status: r.status, passed: j.numPassedTests, failed: j.numFailedTests, seconds: (Date.now() - t) / 1000, log: `${r.stdout}${r.stderr}` };
        };
        const outputs = {};
        const runEngine = async (name) => {
          const lines = outputs[name] = [], line = (ok, what, detail = '') => lines.push([ok, `${name}: ${what}`, detail]);
          if (!engines?.[name]) return;
          if (name === 'webkit' && locked) return; // the line after the engines says so
          let browser; try { browser = await launchShared(name, engines); } catch { return; }
          try {
            const context = await browser.newContext(); await route(context);
            // the plain-HTML example of the README: its define import upgrades the button, and a copy without it does not
            { const g = await load(context, `${ORIGIN}/examples/plain-html/index.html`), r = await load(context, `${ORIGIN}/examples/plain-html/red.html`);
              const a = await buttonOf(g.pg), b = await buttonOf(r.pg);
              line(a.defined && a.height === 30 && !g.errs.length && !g.bad.length && !b.defined, 'examples/plain-html: the page the README gives defines ui-button and draws it 30px tall at 14px text, with no error and no failed request; a copy without its define import leaves it undefined', `page ${JSON.stringify(a)} ${g.errs.concat(g.bad).join('; ')}; copy ${JSON.stringify(b)}`); await g.pg.close(); await r.pg.close(); }
            // The kit README's guide (L-407): its page defines x-chips from its own three files and the built kit; the pressed chip is the value, a press proposes the chip's value (a change event,
            // aria-pressed moved), ArrowLeft moves focus to the chip before, a chip is --control-height tall (30px at 14px text); the copy whose press proposes the old value fails the press.
            { const drive = async (key) => {
                const g = await load(context, `${originOf(key)}/index.html`, 'x-chips'), pg = g.pg;
                const read = () => pg.evaluate(() => { const x = document.querySelector('x-chips'); return { defined: !!customElements.get('x-chips'), role: x?.getAttribute('role') ?? x?.internals?.role ?? null, value: x?.value ?? null, pressed: [...(x?.querySelectorAll('button') ?? [])].map((b) => b.getAttribute('aria-pressed')).join(' '), height: x?.querySelector('button')?.getBoundingClientRect().height ?? null, focus: document.activeElement?.getAttribute('value') ?? null }; });
                const first = await read();
                if (!first.defined) { await pg.close(); return { first, errs: g.errs.concat(g.bad) }; }
                await pg.evaluate(() => { window.changes = 0; document.querySelector('x-chips').addEventListener('change', () => window.changes++); });
                await pg.locator('x-chips > button[value="l"]').click({ timeout: 4000 });
                const pressed = { ...(await read()), changes: await pg.evaluate(() => window.changes) };
                await pg.keyboard.press('ArrowLeft');
                const moved = await read();
                await pg.close();
                return { first, pressed, moved, errs: g.errs.concat(g.bad) };
              };
              const ok = (d) => d.first?.defined && d.first.role === 'toolbar' && d.first.value === 'm' && d.first.pressed === 'false true false' && d.first.height === 30 && d.pressed?.value === 'l' && d.pressed.pressed === 'false false true' && d.pressed.changes === 1 && d.moved?.focus === 'm' && !d.errs.length;
              const files = ['x-chips.js', 'x-chips.define.js', 'x-chips.css', 'index.html'].filter((f) => !guide[f]);
              const good = await drive('guide'), red = await drive('guide-red');
              line(!files.length && ok(good) && !ok(red) && red.pressed?.value === 'm', 'packages/kit/README.md, "Write your own component": its class, define file, stylesheet and page, served with the built packages, define x-chips as a toolbar on m, 30px tall at 14px text; a press picks l (one change, aria-pressed moved) and ArrowLeft moves focus to m, with no error; a copy whose press proposes the old value is caught', `${files.length ? `blocks not found: ${files.join(', ')}; ` : ''}${JSON.stringify(good)}; the copy: ${JSON.stringify(red)}`); }
            // Vite and Rollup: the built page draws the button; the build without the define import does not
            { const out = [], det = [];
              for (const n of ['vite', 'rollup']) { const g = await load(context, `${originOf(n)}/index.html`), r = await load(context, `${originOf(`${n}-nodefine`)}/index.html`); const a = await buttonOf(g.pg), b = await buttonOf(r.pg);
                out.push(a.defined && a.height === 30 && !g.errs.length && !g.bad.length && !b.defined); det.push(`${n}: ${JSON.stringify(a)} ${g.errs.concat(g.bad).join('; ')}, without the import ${JSON.stringify(b)}`); await g.pg.close(); await r.pg.close(); }
              line(out.every(Boolean), 'examples/vite and examples/rollup: the built page defines ui-button and draws it 30px tall at 14px text, with no error and no failed request; the build without the define import leaves it undefined', det.join(' | ')); }
            // React, Vue and Svelte: the value is bound to the property, a typed and committed change reaches the state, and a state write reaches the input
            { const out = [], det = [];
              for (const n of ['react', 'vue', 'svelte']) { const g = await load(context, `${originOf(n)}/index.html`, 'ui-input'), r = await load(context, `${originOf(`${n}-nodefine`)}/index.html`, 'ui-input');
                const f = await flow(g.pg), f2 = await flow(r.pg).catch(() => ({ first: { defined: false } }));
                out.push(flowOk(f) && !g.errs.length && !g.bad.length && !f2.first?.defined); det.push(`${n}: ${JSON.stringify(f)} ${g.errs.concat(g.bad).join('; ')}; without the import ${JSON.stringify(f2.first)}`); await g.pg.close(); await r.pg.close(); }
              line(out.every(Boolean), 'examples/react, examples/vue and examples/svelte: the input starts at the state (Ada, 30px tall, "Hello, Ada"), what is typed and committed with Enter reaches the state (Grace), the button writes the state back to the input (Ada), with no error; the build without the input define import leaves ui-input undefined', det.join(' | ')); }
            // Astro: the server HTML is laid out before any script runs, and the upgrade moves no box
            if (ASTRO_OFF) console.log(astroLine('browser'));
            else { const off = await browser.newContext({ javaScriptEnabled: false }); await route(off);
              const first = async (key) => { const pg = await off.newPage(); await pg.goto(`${originOf(key)}/index.html`); const b = await boxes(pg); await pg.close(); return b; };
              const before = await first('astro'), without = await first('astro-nocss');
              const g = await load(context, `${originOf('astro')}/index.html`, 'ui-input'), after = await boxes(g.pg), up = await g.pg.evaluate(() => ['ui-button', 'ui-field', 'ui-input'].map((t) => !!customElements.get(t)));
              const r = await load(context, `${originOf('astro-nodefine')}/index.html`, 'ui-input'), left = await r.pg.evaluate(() => !!customElements.get('ui-input'));
              const same = JSON.stringify(before) === JSON.stringify(after);
              line(before['ui-button']?.[3] === 30 && before['ui-input']?.[3] === 30 && same && up.every(Boolean) && !g.errs.length && !g.bad.length && without['ui-input']?.[3] !== 30 && !left, 'examples/astro: with scripts blocked the server HTML draws the button and the input 30px tall at 14px text, after the scripts upgrade them every box (field, input, button) is exactly where it was, and with no error; a build without the input stylesheet is not 30px before the upgrade, one without the input define import leaves ui-input undefined', `before ${JSON.stringify(before)}; after ${JSON.stringify(after)}; defined ${up}; errors ${g.errs.concat(g.bad).join('; ')}; without the stylesheet ${JSON.stringify(without['ui-input'])}; without the import defined ${left}`);
              await g.pg.close(); await r.pg.close(); await off.close(); }
            await context.close();
            // Vitest browser mode: the test passes in this engine, and with its height assertion broken it fails
            { const good = await vitestRun(name), red = await vitestRun(name, (rel, text) => rel === 'input.test.js' ? text.replace('.toBe(30)', '.toBe(31)') : text);
              line(good.status === 0 && good.passed === 1 && !good.failed && red.status !== 0 && red.failed === 1, `examples/vitest: \`vitest run\` in browser mode runs the test in ${name} (one passed, ${good.seconds.toFixed(1)}s), and the same test with a wrong height fails`, `good: exit ${good.status}, passed ${good.passed}, failed ${good.failed} ${good.log.split('\n').slice(0, 3).join(' | ')}; broken: exit ${red.status}, failed ${red.failed}`); }
          } finally { /* the browser stays: the browser section drives its suite in it next */ }
        };
        if (engines) await Promise.all(['chromium', 'firefox', 'webkit'].map((n) => runEngine(n).catch((e) => { (outputs[n] ??= []).push([false, `${n}: the framework example lines threw`, String(e?.stack ?? e).slice(0, 500)]); })));
        for (const n of ['chromium', 'firefox', 'webkit']) for (const [ok, what, detail] of outputs[n] ?? []) check(ok, what, detail);
        // a locked screen runs no WebKit lines: say so in a line of its own, owed under the flag of `done` and `test`, a failure otherwise (browser.mjs does the same)
        if (engines?.webkit && locked) { if (process.argv.includes(OWED_FLAG)) console.log(owedLine()); else check(false, 'examples: webkit: the framework example lines ran', 'the macOS session is locked (CGSSessionScreenIsLocked): WebKit was not run. Unlock the screen and run the check again'); }
      }
    } finally { rmSync(proj, { recursive: true, force: true }); }
  }
}
  Object.assign(S, { exampleJsx });
}

/**
 * The files of the kit README's guide (L-407): the fenced blocks of its "Write your own component" section, each named by its first comment line (`// x-chips.js: …`, `/* x-chips.css: … *\/`),
 * and the page as index.html (the html block that writes <x-chips>), as written: its CDN addresses are the caller's to serve. A block the section lacks is absent.
 * @param {string} readme @returns {Record<string, string>}
 */
export function guideFiles(readme) {
  const start = readme.indexOf('## Write your own component'), next = start < 0 ? -1 : readme.indexOf('\n## ', start + 1), section = start < 0 ? '' : readme.slice(start, next < 0 ? undefined : next);
  const out = {};
  for (const m of section.matchAll(/```(\w+)\n([\s\S]*?)```/g)) {
    const named = /^(?:\/\/|\/\*)\s*([\w.-]+\.(?:js|css)):/.exec(m[2]);
    if (named) out[named[1]] = m[2];
    else if (m[1] === 'html' && /<x-chips\b/.test(m[2])) out['index.html'] = m[2];
  }
  return out;
}

