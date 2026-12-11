// check.mjs's section "examples": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { readFile, readdir, mkdtemp } from 'node:fs/promises';
import { rmSync, existsSync, symlinkSync, readFileSync, mkdirSync, cpSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { join, posix, dirname } from 'node:path';
import { at, read, root, components, esbuild, patterns, blocks } from '../lib.mjs';
import { catalog, index, tokenGroups } from '../lib.mjs';
import { THEMES } from '../lib.mjs'; // the themes (L-063) // the elevation group's generated casts (L-061)
import { packageName, PACKAGES, PACKAGES_DIR, resolveExport, packageReadmeProblems, packageTemplate } from '../lib.mjs'; // the three npm packages (D123, D137)
import { build, GENERATED } from '../lib.mjs'; // the generated files, not in git (D63)
import { validate, FLAGS } from '../validate.mjs';
import { section, check } from './shared.mjs';

export default async function run(S) {
// ---- examples: the README, examples/ and llms.txt (L-277). Each example is a real file; the README's block equals it, and the file works against the built packages ----
let exampleJsx = null; // the JSX example's bundled page, built in the examples section for the browser part's line (L-297)
section('examples');
{
  const { writeFile, mkdir, cp, readdir: readdirAll } = await import('node:fs/promises');
  const { markdownBlocks, agentSection, llmsFromReadme, exampleProblems, readmeShapeProblems, readmeLinkProblems, cdnProblems, themingProblems, snippetProblems, toolCommands, styleCoverageProblems, resolveExport: resolveExp, EXAMPLE_LOCAL, RAW_PREFIX } = await import('../lib.mjs');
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
    ['a file the marker names that does not exist', exampleProblems(flip(readme, 'examples/plain-html/index.html cdn', 'examples/plain-html/gone.html cdn'), input), /no such example file/],
    ['an example folder no block names', exampleProblems(readme, { ...input, folders: [...folders, 'orphan'] }), /examples\/orphan\/ has no block/],
    ['a CDN version that is not the package\'s', exampleProblems(readme, { ...input, version: '0.38.0' }), /differs from the file/],
    ['a cdn marker on a file with no local address', exampleProblems(flip(readme, 'examples/bundler/main.js -->', 'examples/bundler/main.js cdn -->'), input), /no .* address to replace/],
    ['a validator block that is not its output', exampleProblems(flip(readme, '2 errors, 0 advice', '1 error, 0 advice'), input), /validator's output/],
    ['a marker with no fence after it', exampleProblems(readme.replace('<!-- file: examples/agent/broken.html -->\n```html', '<!-- file: examples/agent/broken.html -->\n\n```html'), input), /not followed by a code fence/],
    ['a marker dropped from a folder that keeps another block (the tsconfig block then drifts unseen)', exampleProblems(flip(readme, '<!-- file: examples/jsx/tsconfig.json -->\n', ''), input), /examples\/jsx\/tsconfig\.json is in no block/],
    ['a stylesheet block of the JSX example with its marker dropped', exampleProblems(flip(readme, '<!-- file: examples/jsx/styles.css -->\n', ''), input), /examples\/jsx\/styles\.css is in no block/],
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
    ['too short', readmeShapeProblems(lines.slice(0, 120).join('\n'), description), /250 to 350/],
    ['a heading added', readmeShapeProblems(flip(readme, '## Credits', '## Extra\n\n## Credits'), description), /H2 headings/],
    ['a count written by hand', readmeShapeProblems(flip(readme, 'Five ways in.', 'Forty-six components, 12 patterns.'), description), /hand-written count/],
    ['no line about CLAUDE.md', readmeShapeProblems(flip(readme, 'is for changing Affine itself', 'is for something'), description), /changing Affine itself/],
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
    ['a catalog file that is not in the package', cdnProblems(flip(readme, `catalog@${version}/index.json`, `catalog@${version}/indexes.json`), version, builtPk), /no file or export/],
  ];
  const cdnBad = cdnFixtures.filter(([, got, re]) => !got.some((p) => re.test(p))).map(([w]) => w);
  check(!shapeReal.length && !shapeBad.length, `README: 250 to 350 lines, one H1, the H2s in order, no hand-written count, the CLAUDE.md line first in "For coding agents", the raw prefix, package.json's description; ${shapeFixtures.length} fixtures each red`, `${shapeReal.join(' | ')}${shapeBad.length ? `; not caught: ${shapeBad.join(', ')}` : ''}`);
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
  check(llms === wantLlms && !llmsGone.length && llmsLinks.length > 5 && llmsFixtures.every(([, equal]) => !equal), `llms.txt equals the README's "For coding agents" with each relative link made a raw address (${llmsFixtures.length} drifted copies each differ), and each address names a file`, llms === wantLlms ? `${llmsGone.join(', ') || 'a fixture still equals it'}` : 'llms.txt differs from what the README gives: regenerate it by hand from the section (node -e "import(\'./scripts/lib.mjs\').then(m=>process.stdout.write(m.llmsFromReadme(require(\'fs\').readFileSync(\'README.md\',\'utf8\'))))")');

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
        for (const name of PACKAGES) await cp(builtPk[name].dir, join(tmp, 'node_modules', packageName(name)), { recursive: true });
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
      // the project: the three packed tarballs installed offline, with the example files an adopter has copied in
      const proj = join(tmp, 'project'), tgz = join(tmp, 'tgz'); await mkdir(proj, { recursive: true }); await mkdir(tgz);
      await writeFile(join(proj, 'package.json'), '{"name":"p","version":"1.0.0","private":true}');
      const tarballs = [];
      for (const name of PACKAGES) { const p = spawnSync('npm', ['pack', builtPk[name].dir, '--pack-destination', tgz, '--ignore-scripts', '--json'], { encoding: 'utf8' }); try { tarballs.push(join(tgz, JSON.parse(p.stdout)[0].filename)); } catch { /* reported below */ } }
      const inst = tarballs.length === PACKAGES.length ? spawnSync('npm', ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--no-package-lock', ...tarballs], { cwd: proj, encoding: 'utf8', timeout: 180000 }) : { status: 1, stderr: 'npm pack failed' };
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
          const r = sh(cmd, cwd), where = `\`${cmd.slice(0, 90)}\``;
          if (tool === 'validate') {
            const want = /broken\.html/.test(cmd) ? 1 : 0;
            if (r.status !== want) { problems.push(`${where} exits ${r.status}, not ${want}: ${(r.stderr || r.stdout).split('\n')[0]}`); continue; }
            // npm run prints its own two header lines first, which the filter drops
            if (want === 1) { const got = r.stdout.split('\n').filter((l) => !l.startsWith('> ')).join('\n').trim().replace('kit/catalog.json', 'catalog.json'); if (got !== brokenBlock) problems.push(`${where} prints other than the README's block`); }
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
      const exportsOf = (spec) => { const m = /^@affine-ui\/(tokens|kit|catalog)\/(.+)$/.exec(spec); if (!m) return null; const b = builtPk[m[1]], to = b.disk.includes(m[2]) ? m[2] : resolveExp(b.pkg, `./${m[2]}`); if (!to || !b.disk.includes(to)) return null; const src = readFileSync(join(b.dir, to), 'utf8'); return [...src.matchAll(/export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([\w$]+)/g)].map((x) => x[1]).concat([...src.matchAll(/export\s*\{([^}]*)\}/g)].flatMap((x) => x[1].split(',').map((s) => s.trim().split(/\s+as\s+/).pop()))).concat(/export\s+default\b/.test(src) ? ['default'] : []); };
      const snipReal = snippetProblems(readme, exportsOf);
      const snipFixtures = [
        ['a misspelt call', snippetProblems(flip(readme, 'startLoader(table)', 'startLoder(table)'), exportsOf), /calls startLoder\(\)/],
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

      // the three package READMEs (L-304, D141): what npm shows. Held as the root README is: each named file is in the built package, each version is the package's, each command runs as written (offline, in the project above), no stale wording.
      {
        const catJson = JSON.parse(readFileSync(join(builtPk.catalog.dir, 'catalog.json'), 'utf8'));
        const loadPackages = [...new Set(JSON.stringify([catJson.components, catJson.patterns, catJson.blocks, catJson.shells]).match(/@affine-ui\/(\w+)\//g)?.map((x) => x.slice('@affine-ui/'.length, -1)) ?? [])];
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
          ['a node_modules path that is not a file', problemsOf('kit', T.kit.replace('node_modules/@affine-ui/kit/components/button/button.define.js', 'node_modules/@affine-ui/kit/components/button/gone.define.js')), [/is not a file of the built package/]],
          ['a package name that is not one of the three (jsxImportSource)', problemsOf('catalog', T.catalog.replace('jsxImportSource: "@affine-ui/kit"', 'jsxImportSource: "@affine-ui/kitt"')), [/names @affine-ui\/kitt, which is not one of the three/]],
          ['a table row for a file the package lacks', problemsOf('tokens', T.tokens.replace('| `reset.css` |', '| `ghost.css` | x |\n| `reset.css` |')), [/table names `ghost\.css`/]],
          ['a table cell cut to a prefix of the file name (motion.cs)', problemsOf('tokens', T.tokens.replace('| `motion.css` |', '| `motion.cs` |')), [/table names `motion\.cs`/]],
          ['a file of the package no row names', problemsOf('kit', dropRow(T.kit, 'react.d.ts')), [/react\.d\.ts and its README does not name/]],
          ['a folder named only inside a specifier (the core/ row dropped)', problemsOf('kit', dropRow(T.kit, 'core/')), [/holds core\/ and its README does not name/]],
          ['an install line for another package', problemsOf('kit', `${T.kit}\nnpm install @affine-ui/nope\n`), [/an install line names @affine-ui\/nope, which is not one of the three/]],
          ['no install line for the package\'s own', problemsOf('kit', T.kit.replace('npm install @affine-ui/kit', 'npm install')), [/no install line names @affine-ui\/kit/]],
          ['no repository link', problemsOf('tokens', T.tokens.replace('[the repository](https://github.com/kimgranlund/affine-ui)', '[the repository](https://example.com)')), [/does not link the repository/]],
          ['no root README link', problemsOf('tokens', T.tokens.replace('(https://github.com/kimgranlund/affine-ui#readme)', '(https://example.com/readme)')), [/does not link the root README/]],
          ['stale wording: the old package name', problemsOf('catalog', `${T.catalog}\nSee affine-ui-catalog.`), [/stale wording: the old package name/]],
          ['stale wording: a path of the old unscoped package', problemsOf('catalog', `${T.catalog}\nSee affine-ui/kit/x.`), [/stale wording: a path of the old unscoped package/]],
          ['stale wording: an old token file name', problemsOf('catalog', `${T.catalog}\nSee tokens.geometry.css.`), [/stale wording: an old token file name/]],
          ['stale wording: a count of packages', problemsOf('catalog', `${T.catalog}\nBoth packages.`), [/stale wording: a count of packages/]],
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
          ['an export the catalog\'s row gives its validator that it does not have', problemsOf('catalog', T.catalog.replace('(`parse`, `validate`, `report`)', '(`parse`, `check`, `report`)')), [/says bin\/validate\.mjs exports check/]],
          ['a file in a table\'s second cell that the package lacks', problemsOf('catalog', T.catalog.replace('`entries/ui-button.json`', '`entries/ui-buton.json`')), [/a table cell after the first names `entries\/ui-buton\.json`/]],
          ['a version written with a v that is not the package\'s', problemsOf('kit', `${T.kit}\nSince v0.39.0.\n`), [/the version v0\.39\.0 is not package\.json's/]],
          ['a count of "2 packages"', problemsOf('kit', `${T.kit}\nThe 2 packages.\n`), [/stale wording: a count of packages/]],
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
        const kitHtml = markdownBlocks(T.kit).blocks.find((b) => !b.marker && b.lang === 'html' && /startLoader/.test(b.body))?.body ?? '';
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
          ['a quick start importing a stylesheet that is not there', 'tokens', T.tokens.replace("'@affine-ui/tokens/all.css'", "'@affine-ui/tokens/all.cs'")],
        ].map(([w, name, text, why = /./]) => { asHtml(text); return [w, text !== T[name] && runOf(name, text).some((p) => why.test(p))]; });
        for (const f of ['examples/bundler/main.js', 'examples/agent/page.html']) await put(proj, f); // the example files back, for the lines after
        const notRed = mutantsRan.filter(([, red]) => !red).map(([w]) => w);
        const ranBad = PACKAGES.flatMap((name) => ran[name].map((p) => `${name}: ${p}`));
        check(PACKAGES.every((n) => T[n].length > 800) && !real.length && !notCaught.length && !snipReal.length && !snipBad.length && !loaderReal.length && !loaderBad.length && !!kitHtml && !ranBad.length && !notRed.length, `package READMEs: each of the three (what npm shows) has no literal version in its template and the built one only the package's, names each file and folder its package holds (in a code span that is no specifier) and no file it lacks, resolves each specifier, CDN address and node_modules path, names only the three packages, installs only them, links the repository and the root README each, uses no stale name, and the catalog's names every key of catalog.json and the packages its \`load\` lists, the tokens' the faces fonts.css imports and exactly the themes and token groups registered (${fixtures.length} fixtures, each the one rule's messages alone); each name its blocks import is exported by the built file and each name they call is imported (${snipFixtures.length} fixtures); the kit's loader page takes the loader through its import map to a file of the package, where the loader's \`../\` finds every file of its table (${loaderFixtures.length} fixtures); each command shown (${PACKAGES.reduce((n, k) => n + toolCommands(T[k]).length, 0)}, inline ones too) runs as written offline in the project of the packed packages, the bundles register and style each tag the quick start imports, a validator result the README quotes is the line it prints, and ${mutantsRan.length} mutated commands each fail`, `${real.slice(0, 4).join(' | ')}${notCaught.length ? `; not caught: ${notCaught.join(', ')}` : ''}${snipReal.length ? `; ${snipReal.slice(0, 2).join(' | ')}` : ''}${snipBad.length ? `; snippet not caught: ${snipBad.join(', ')}` : ''}${loaderReal.length ? `; loader page: ${loaderReal.join(' | ')}` : ''}${loaderBad.length ? `; loader page not caught: ${loaderBad.join(', ')}` : ''}${kitHtml ? '' : '; the kit README has no html block with startLoader'}${ranBad.length ? `; ${ranBad.slice(0, 3).join(' | ')}` : ''}${notRed.length ? `; not red: ${notRed.join(', ')}` : ''}`);
      }
    } finally { rmSync(tmp, { recursive: true, force: true }); }
  }
}
  Object.assign(S, { exampleJsx });
}
