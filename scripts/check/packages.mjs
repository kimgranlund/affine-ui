// check.mjs's section "packages": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { readFile, readdir, mkdtemp } from 'node:fs/promises';
import { rmSync, existsSync, chmodSync, symlinkSync, lstatSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { join, posix, dirname, basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { colorSource, colorScales } from '../build/colour.mjs';
import { at, read, root } from '../fs.mjs';
import { components } from '../build/registries.mjs';
import { esbuild } from '../build/bundles.mjs';
import { THEMES, themeFromChangeSet, themeInputs } from '../build/themes.mjs';
import { dtcgFiles, dtcgDocument, dtcgTokens, DTCG_KEY, DTCG_EXCLUDES, DTCG_F } from '../build/dtcg.mjs';
import { dtcgProblems } from './dtcg-rules.mjs';
import { declaredProps, tokenGroups } from '../build/tokens.mjs';
import { guideOf } from '../token-schema.mjs';
import { SCALE_FILES, THEME_BIN, THEME_FILES, packageSources, packagePlan, packageGenerated, PAGE_EXAMPLE } from '../build/packages.mjs';
import { toCdnText, fromCdnText, CDN_BASE } from '../build/readme.mjs';
import { entryPointProblems, expectedAdvice, adviceKey } from './readme-rules.mjs';
/** index.json's bound (D217): a prompt's size; 64 KB until each item took its load. */
const INDEX_BOUND = 80 * 1024;
import { themeFromSet, themeCss, themeAttributes } from '../theme.mjs';
import { packageLanding, packageName, withSpecifiers, runtimeSpecifier, PACKAGES, COPIED_PACKAGES, PACKAGES_DIR } from '../build/package-paths.mjs';
import { iconWeights, sourceVersion, assetFile, pathData, sourceLicence, copyrightLine, licenceText, LICENCE_INTRO, SOURCE_PACKAGE, moduleText } from '../build/icons.mjs';
import { buildPackages } from '../build/outputs.mjs'; // the generated files, not in git (D63)
import { packageEntries, packageSchemas, loaderTable, INDEX_START, pageTitle, entrySchema, schemaInstance, SCHEMA_IDS, propAttribute, catalogEntries } from '../build/package-schemas.mjs';
import { jsonSchemaProblems, packageSetProblems, packageCeilingProblems, packageExportProblems, packageManifestProblems, resolveExport, packDry, allowScriptsProblems, PACK_BUFFER, byPackage, publishWorkflowProblems, iconFileProblem, iconImportProblems } from './package-rules.mjs';
import { elementTypes } from '../build/package-types.mjs';
import { packagedProse } from '../build/catalog-text.mjs'; // the packaged catalog.md's prose (L-252)
import { validate, parse } from '../validate.mjs';
import { section, check } from './shared.mjs';

export default async function run(S) {
  const { diskFs, groups, layerData, linkPages, linkProblems, negativeMarginProblems } = S;
// ---- packages (D123): dist/packages/affine-ui (the runtime) and dist/packages/catalog, each a complete npm package, built from the repo and published from there ----
section('packages');
{
  // Install scripts (L-409): the root's allowScripts covers each locked package with one, at its locked version, and names nothing else.
  {
    const pkg = JSON.parse(await read('package.json')), lock = JSON.parse(await read('package-lock.json'));
    const p = allowScriptsProblems(pkg, lock);
    check(!p.length, 'packages: allowScripts in package.json covers every install script package-lock.json holds, at its locked version (npm approve-scripts --allow-scripts-pending)', p.join('; '));
    const L = { packages: { '': {}, 'node_modules/a': { version: '1.0.0', hasInstallScript: true }, 'node_modules/x/node_modules/@s/b': { version: '2.0.0', hasInstallScript: true }, 'node_modules/c': { version: '3.0.0' } } };
    const good = { 'a@1.0.0': true, '@s/b@2.0.0': false };
    const faults = {
      'no allowScripts': {},
      'a package left out': { 'a@1.0.0': true },
      'a bumped version': { 'a@0.9.0': true, '@s/b@2.0.0': false },
      'a package with no install script': { ...good, 'c@3.0.0': true },
      'a value not true or false': { ...good, 'a@1.0.0': 'yes' },
    };
    const missed = [...(allowScriptsProblems({ allowScripts: good }, L).length ? ['the passing fixture'] : []), ...Object.entries(faults).filter(([, a]) => !allowScriptsProblems({ allowScripts: a }, L).length).map(([n]) => n)];
    check(!missed.length, 'packages: allowScripts refuses a missing package, a bumped version, a stale entry and a non-boolean, on fixtures', 'not refused: ' + missed.join(', '));
  }
  const version = JSON.parse(await read('package.json')).version;
  const { writeFile, mkdir, cp } = await import('node:fs/promises');
  const diskFiles = async (dir) => (await readdir(dir, { recursive: true, withFileTypes: true })).filter((e) => e.isFile()).map((e) => posix.join(posix.relative(dir, e.parentPath.split('\\').join('/')), e.name)).sort();
  const sources = await packageSources();
  // The prune (L-212): a file with no extension left in a built package (a Makefile, a NOTES) goes at the next build, and the build leaves the planned files.
  {
    const dir = at(PACKAGES_DIR, 'kit'), stray = ['Makefile', 'NOTES', 'components/button/scratch', '.npmrc', 'components/button/.hidden'];
    for (const f of stray) { await mkdir(dirname(join(dir, f)), { recursive: true }); await writeFile(join(dir, f), 'x'); }
    // A link to a folder outside the package (an `npm install ../affine-ui` leaves one) is removed and its target kept: the prune never follows it (L-213). A stray folder or link beside the three packages goes too.
    const victim = await mkdtemp(join(tmpdir(), 'affine-prunevictim-')), beside = at(PACKAGES_DIR, 'stray-beside');
    await writeFile(join(victim, 'keep.txt'), 'keep'); await writeFile(join(victim, 'package.json'), '{}');
    symlinkSync(victim, join(dir, 'node_modules'), 'dir'); symlinkSync(victim, join(dir, 'components', 'linked'), 'dir'); symlinkSync(join(victim, 'keep.txt'), join(dir, 'link-to-file'));
    await mkdir(beside, { recursive: true }); await writeFile(join(beside, 'x.txt'), 'x'); symlinkSync(victim, at(PACKAGES_DIR, 'link-beside'), 'dir');
    let kept = false;
    try {
      await buildPackages({ shared: S.derived });
      kept = existsSync(join(victim, 'keep.txt')) && existsSync(join(victim, 'package.json'));
    } finally { rmSync(victim, { recursive: true, force: true }); }
    const left = [...stray, 'node_modules', 'components/linked', 'link-to-file'].filter((f) => lstatSync(join(dir, f), { throwIfNoEntry: false }));
    const besideLeft = ['stray-beside', 'link-beside'].filter((f) => lstatSync(at(PACKAGES_DIR, f), { throwIfNoEntry: false }));
    check(!left.length && !besideLeft.length && kept && existsSync(join(dir, 'package.json')), 'packages: a build removes a file with no extension or a dotfile left in a package (one inside a folder too), a link to a folder or a file (and keeps what it pointed at), and a folder or link beside the three packages, and keeps the planned files (fixtures)', `left behind: ${[...left, ...besideLeft].join(', ')}${kept ? '' : '; the link\'s target lost its files'}: the prune in buildPackages (scripts/build/outputs.mjs) must remove a link and never follow it`);
  }
  // The git line: dist/ is ignored, and a fixture without it is not.
  {
    const ignored = (cwd, p) => spawnSync('git', ['check-ignore', '--no-index', '--', p], { cwd, encoding: 'utf8' }).stdout.trim() === p;
    const fix = await mkdtemp(join(tmpdir(), 'affine-pkgignore-'));
    let fixture = 'git could not run';
    try { if (!spawnSync('git', ['init', '-q'], { cwd: fix }).status) { await writeFile(join(fix, '.gitignore'), (await read('.gitignore')).split('\n').filter((l) => l.trim() !== '/dist/').join('\n')); fixture = ignored(fix, `${PACKAGES_DIR}/kit/package.json`); } } finally { rmSync(fix, { recursive: true, force: true }); }
    check(ignored(root, `${PACKAGES_DIR}/kit/package.json`) && fixture === false, '.gitignore ignores dist/ (the built packages), and a fixture without its dist/ line does not', fixture === false ? 'add dist/ to .gitignore' : `the fixture said ${fixture}`);
  }
  // Fixtures for the pure rules, each broken once.
  {
    const bad = [];
    const ok = ['registry.json', 'core/element.js', 'components/button/button.css', 'components/button/button.define.js', 'jsx-runtime.js', 'jsx-dev-runtime.js', 'elements.d.ts', 'react.d.ts', 'package.json', 'README.md', 'CHANGELOG.md'];
    const okTok = ['registry.json', 'reset.css', 'fonts.css', 'geometry.css', 'color.css', 'color.srgb.css', 'motion.css', 'palettes.css', 'all.css', 'themes/glass.css', 'groups/control.css', 'bin/theme.mjs', ...SCALE_FILES, ...THEME_FILES, 'light.tokens.json', 'dark.tokens.json', 'package.json', 'README.md', 'CHANGELOG.md'];
    const okCat = ['catalog.json', 'catalog.md', 'index.json', 'a2ui.json', 'entries/ui-button.json', 'entries/pattern-dialog.json', 'schemas/ui-button.schema.json', 'jsx.d.ts', 'bin/validate.mjs', 'examples/app.html', 'examples/report-long.html', 'package.json', 'README.md'];
    const okIcons = ['registry.json', 'LICENSE', 'README.md', 'CHANGELOG.md', 'package.json', 'bold/user.js', 'bold/arrow-left.js', 'regular/user.js', 'light/user.js'];
    if (packageSetProblems('kit', ok).length || packageSetProblems('catalog', okCat).length || packageSetProblems('tokens', okTok).length || packageSetProblems('icons', okIcons).length) bad.push('a clean set is refused');
    // the icons package (D223): a weight icon.js does not draw, a file that is no module, a name off the pattern, a test, a script or a page
    for (const [path, what] of [['fill/user.js', 'a weight icon.js does not draw'], ['duotone/user.js', 'another weight'], ['bold/user.svg', 'an SVG file'], ['bold/User.js', 'a name in upper case'], ['bold/user_alt.js', 'a name with an underscore'], ['bold/a/b.js', 'a module in a folder'], ['bold/user.mjs', 'a .mjs module'], ['bold/user.d.ts', 'a type file'], ['user.js', 'a module at the root'], ['test/user.js', 'a test folder'], ['bin/x.mjs', 'a script'], ['index.html', 'a page'], ['core/signals.js', 'a kit file']]) {
      if (!packageSetProblems('icons', [...okIcons, path]).some((x) => x.startsWith(`${path}:`))) bad.push(`${what} (${path}) is not refused in the icons package`);
    }
    if (iconFileProblem('thin/user.js', ['bold', 'regular', 'light']) === null || iconFileProblem('thin/user.js', ['bold', 'regular', 'light', 'thin']) !== null) bad.push('the icons weights are not the ones given');
    for (const [name, path, what] of [['kit', 'test/button.test.js', 'a test folder'], ['kit', 'components/button/button.test.js', 'a test file'], ['kit', 'components/registry.json', 'a registry JSON other than the generated registry.json'], ['tokens', 'groups/registry.json', 'a tokens registry JSON other than the generated registry.json'], ['kit', 'components/button/button.manifest.ts', 'a manifest in the runtime'], ['kit', 'kit/choices.ts', 'a type file in the runtime'], ['kit', 'catalog.json', 'the catalog in the runtime'], ['kit', 'bin/validate.mjs', 'the validator in the runtime'],
      ['kit', 'prototypes/x/index.html', 'a prototype'], ['kit', 'components/button/CLAUDE.md', 'a guide'], ['kit', 'patterns/CONTEXT.md', 'a folder guide'], ['tokens', 'INDEX.md', 'a folder index'], ['kit', 'color/source/radix/blue.json', 'a source JSON'], ['kit', 'site/dist/site.html', 'a built page'], ['catalog', 'scripts/build.mjs', 'a script'], ['catalog', 'bin/other.mjs', 'a second bin script'], ['catalog', 'kit/core/element.js', 'a runtime script in the catalog'], ['catalog', 'kit/components/button/button.css', 'a stylesheet in the catalog'], ['catalog', 'kit/test/x.test.js', 'a test'], ['catalog', 'docs/model.md', 'a doc'], ['catalog', 'kit/manifest.ts', 'a .ts type file in the catalog (L-208)'], ['catalog', 'kit/components/button/button.manifest.ts', 'a .ts manifest in the catalog'], ['catalog', 'tokens/color/source/radix/blue.json', 'a colour source JSON in the catalog'], ['catalog', 'entries/ui-button.ts', 'an entry as .ts'], ['catalog', 'other.d.ts', 'a second .d.ts beside jsx.d.ts'], ['catalog', 'kit/jsx.d.ts', 'jsx.d.ts in a folder'], ['kit', 'jsx.d.ts', 'the catalog\'s type file in the kit'], ['kit', 'other.d.ts', 'a third type file in the kit'], ['kit', 'geometry.css', 'a token stylesheet in the kit'], ['tokens', 'core/signals.js', 'a script in the tokens'], ['tokens', 'bin/other.mjs', 'a second bin script in the tokens (D171)'], ['tokens', 'bin/theme.js', 'a .js bin in the tokens'], ['tokens', 'tokens.json', 'a third DTCG file in the tokens (L-285)'], ['tokens', 'light.json', 'a DTCG file by another name'], ['catalog', 'light.tokens.json', 'a DTCG file in the catalog'], ['kit', 'dark.tokens.json', 'a DTCG file in the kit'], ['kit', 'bin/theme.mjs', 'the theme bin in the kit'], ['catalog', 'bin/theme.mjs', 'the theme bin in the catalog'], ['tokens', 'themes/x.ts', 'a .ts file in the tokens'], ['tokens', 'jsx.d.ts', 'a type file in the tokens'], ['tokens', 'stray.css', 'a stylesheet the tokens do not name'], ['tokens', 'color/source/radix/blue.json', 'a source JSON in the tokens'], ['tokens', 'themes/x/y.css', 'a theme in a folder'], ['catalog', 'examples/App.html', 'a page by a kind in upper case (L-442)'], ['catalog', 'examples/x/y.html', 'a page in a folder of examples'], ['catalog', 'index.html', 'a page at the root of the catalog'], ['kit', 'examples/app.html', 'an example page in the kit'], ['tokens', 'page.html', 'a page in the tokens']])
      if (!packageSetProblems(name, [...({ kit: ok, tokens: okTok, catalog: okCat })[name], path]).some((p) => p.startsWith(path))) bad.push(`${what} (${path}) is not refused`);
    const pk = { exports: { './core/*': './core/*', './a.css': './a.css' }, sideEffects: ['./**/*.define.js', '**/*.css'], files: ['core'], bin: { x: './bin/v.mjs' } };
    const have = ['core/e.js', 'a.css', 'components/b/b.define.js', 'bin/v.mjs'];
    if (packageExportProblems(pk, have).length) bad.push('a sound exports map is refused');
    for (const [what, change] of [['an export to a missing file', (p) => { p.exports['./b.css'] = './b.css'; }], ['a wildcard export that matches nothing', (p) => { p.exports['./x/*'] = './x/*'; }], ['a sideEffects glob that matches nothing', (p) => { p.sideEffects.push('./**/*.nothing.js'); }], ['a sideEffects glob that reaches a class file', (p) => { p.sideEffects.push('./core/*.js'); }], ['a files entry that matches nothing', (p) => { p.files.push('gone'); }], ['a bin that is missing', (p) => { p.bin.y = './bin/none.mjs'; }]]) {
      const q = JSON.parse(JSON.stringify(pk)); change(q);
      if (!packageExportProblems(q, have).length) bad.push(`${what} is not caught`);
    }
    if (resolveExport(pk, './core/signals.js') !== 'core/signals.js' || resolveExport(pk, './a.css') !== 'a.css') bad.push('resolveExport misses a pattern or an exact key');
    if (resolveExport(pk, './components/b/b.css') !== null || resolveExport({ exports: { './core/*': './core/*' } }, './core/x/y.js') !== 'core/x/y.js') bad.push('resolveExport resolves a name no key holds, or cuts a nested path');
    // package.json: a sound one per package is accepted; each break is caught once (D137): name, version, privacy, licence, author, public access, the kit's exact tokens dependency, the catalog's optional kit peer, the sideEffects, an export named other than its path.
    const soundPkg = (f) => ({ name: packageName(f), version, type: 'module', author: 'Kim Granlund', license: 'MIT', description: 'd', repository: { type: 'git', url: 'git+https://github.com/kimgranlund/affine-ui.git', directory: `packages/${f}` }, publishConfig: { access: 'public' }, sideEffects: f === 'icons' ? false : ['**/*.css'], exports: { './a.css': './a.css', ...(f === 'kit' ? { './jsx-runtime': './jsx-runtime.js', './jsx-runtime.js': './jsx-runtime.js', './jsx-dev-runtime': './jsx-dev-runtime.js', './jsx-dev-runtime.js': './jsx-dev-runtime.js' } : {}) }, ...(f === 'kit' ? { dependencies: { [packageName('tokens')]: version }, peerDependencies: { [packageName('icons')]: version, '@types/react': '>=19' }, peerDependenciesMeta: { [packageName('icons')]: { optional: true }, '@types/react': { optional: true } } } : {}), ...(f === 'catalog' ? { peerDependencies: { [packageName('kit')]: version }, peerDependenciesMeta: { [packageName('kit')]: { optional: true } } } : {}) });
    for (const f of PACKAGES) if (packageManifestProblems(soundPkg(f), f, version).length) bad.push(`a sound package.json of ${f} is refused: ${packageManifestProblems(soundPkg(f), f, version)[0]}`);
    const kitNames = packageName('kit');
    for (const [what, f, change] of [['a wrong name', 'kit', (p) => { p.name = 'x'; }], ['no repository (npm refuses provenance)', 'tokens', (p) => { delete p.repository; }], ['another directory', 'catalog', (p) => { p.repository.directory = 'packages/kit'; }], ['the old unscoped name', 'catalog', (p) => { p.name = 'affine-ui-catalog'; }], ['a version other than the repo\'s', 'kit', (p) => { p.version = '0.0.1'; }], ['private', 'kit', (p) => { p.private = true; }], ['no licence', 'tokens', (p) => { delete p.license; }], ['no author', 'kit', (p) => { delete p.author; }], ['another author', 'catalog', (p) => { p.author = 'Someone'; }], ['no public access', 'tokens', (p) => { delete p.publishConfig; }], ['no sideEffects in the kit', 'kit', (p) => { delete p.sideEffects; }], ['sideEffects without the stylesheets in the tokens', 'tokens', (p) => { p.sideEffects = ['./x.js']; }], ['the kit without its tokens dependency', 'kit', (p) => { delete p.dependencies; }], ['the kit\'s tokens dependency as a range', 'kit', (p) => { p.dependencies[packageName('tokens')] = `^${version}`; }], ['a catalog peer at another version', 'catalog', (p) => { p.peerDependencies[kitNames] = '0.0.1'; }], ['a catalog peer that is not optional', 'catalog', (p) => { delete p.peerDependenciesMeta; }], ['a required @types/react peer in the kit', 'kit', (p) => { delete p.peerDependenciesMeta; }], ['no @types/react peer in the kit', 'kit', (p) => { delete p.peerDependencies; delete p.peerDependenciesMeta; }], ['an export named other than its file', 'tokens', (p) => { p.exports['./geometry.css'] = './tokens.geometry.css'; }], ['an alias not on the list', 'kit', (p) => { p.exports['./jsx'] = './jsx-runtime.js'; }], ['a listed alias without its own key', 'kit', (p) => { p.exports = { './jsx-runtime': './jsx-runtime.js', './jsx-dev-runtime': './jsx-dev-runtime.js' }; }], ['a listed alias gone', 'kit', (p) => { p.exports = { './jsx-runtime.js': './jsx-runtime.js' }; }], ['icons whose sideEffects is true', 'icons', (p) => { p.sideEffects = true; }], ['icons with a sideEffects list', 'icons', (p) => { p.sideEffects = ['**/*.js']; }], ['icons that depend on a package', 'icons', (p) => { p.dependencies = { [packageName('tokens')]: version }; }], ['icons with a peer', 'icons', (p) => { p.peerDependencies = { [kitNames]: version }; }], ['the kit without the icons peer', 'kit', (p) => { delete p.peerDependencies[packageName('icons')]; }], ['the kit\'s icons peer at another version', 'kit', (p) => { p.peerDependencies[packageName('icons')] = '0.0.1'; }], ['the kit\'s icons peer that is not optional', 'kit', (p) => { delete p.peerDependenciesMeta[packageName('icons')]; }]]) {
      const q = soundPkg(f); if (f === 'kit') q.exports = { './jsx-runtime.js': './jsx-runtime.js', './jsx-dev-runtime.js': './jsx-dev-runtime.js', './jsx-runtime': './jsx-runtime.js', './jsx-dev-runtime': './jsx-dev-runtime.js' }; change(q);
      if (!packageManifestProblems(q, f, version).length) bad.push(`${what} is not caught`);
    }
    if (packageManifestProblems({ ...soundPkg('kit'), exports: { './jsx-runtime.js': './jsx-runtime.js', './jsx-dev-runtime.js': './jsx-dev-runtime.js', './jsx-runtime': './jsx-runtime.js', './jsx-dev-runtime': './jsx-dev-runtime.js' } }, 'kit', version).length) bad.push('the two listed JSX aliases are refused');
    check(!bad.length, 'packages: the file-set, exports, sideEffects, resolution and package.json rules each catch a break on a fixture, and refuse nothing sound', bad.join('; '));
  }
  // The names of the packages have one home, PACKAGES (L-445): the publish workflow, the CDN text and every per-package branch read it, so a package added there needs no other list.
  {
    const wf = await read('.github/workflows/publish.yml');
    const real = publishWorkflowProblems(wf);
    check(!real.length, 'packages: .github/workflows/publish.yml publishes PACKAGES in order (its loop runs over a variable set from scripts/build/package-paths.mjs, never a literal list)', real.join('; '));
    const sound = 'packages="$(node --input-type=module -e "import { PACKAGES } from \'./scripts/build/package-paths.mjs\'; console.log(PACKAGES.join(\' \'))")"\nfor p in $packages; do\n  echo "$p"\ndone\n';
    const faults = [
      ['the old literal loop', wf.replace(/for p in \$packages; do/, 'for p in tokens kit catalog; do')],
      ['a loop over a variable nothing sets', 'for p in $packages; do\n  echo "$p"\ndone\n'],
      ['a variable set from a literal list', 'packages="tokens kit catalog"\nfor p in $packages; do\n  echo "$p"\ndone\n'],
      ['no loop at all', 'echo ./dist/packages/kit\n'],
      ['a loop over a quoted list', 'for p in "tokens kit catalog" ; do\n  echo "$p"\ndone\n'],
    ];
    const missed = [...(publishWorkflowProblems(sound).length ? ['the sound loop (refused)'] : []), ...faults.filter(([, t]) => !publishWorkflowProblems(t).length).map(([w]) => w)];
    check(!missed.length, `packages: the publish workflow's loop rule refuses ${faults.length} faults (the old literal loop, an unset variable, a literal variable, no loop, a quoted list) and passes the sound one, on fixtures`, `not as expected: ${missed.join(', ')}`);
    // the CDN text: a fourth name goes both ways
    const v = '1.2.3', local = '../../dist/packages/zz/a.css', cdn = `${CDN_BASE}${packageName('zz')}@${v}/a.css`;
    const trip = [['toCdnText on a package no list names', toCdnText(local, v) === cdn], ['fromCdnText on it, at the version', fromCdnText(cdn, v) === './node_modules/@affine-ui/zz/a.css'], ['fromCdnText leaves another version', fromCdnText(cdn, '9.9.9') === cdn], ['toCdnText leaves a path that is no package folder', toCdnText('../../dist/other/zz/a.css', v) === '../../dist/other/zz/a.css']].filter(([, ok]) => !ok).map(([w]) => w);
    check(!trip.length, 'packages: toCdnText and fromCdnText take any package name (a fourth, zz, goes to the CDN and back to ./node_modules/@affine-ui/zz/), on fixtures', trip.join(', '));
    // every per-package branch names its packages and throws on another (a fifth name never falls into the last branch)
    const throws = (f) => { try { f(); return false; } catch { return true; } };
    const gen = PACKAGES.every((n) => !throws(() => packageGenerated(n)));
    const unknown = [['packageGenerated', () => packageGenerated('zz')], ['packagePlan', () => packagePlan('zz', sources)], ['byPackage', () => byPackage('zz', { tokens: 1, kit: 2, catalog: 3 })], ['byPackage on a prototype key', () => byPackage('toString', { tokens: 1, kit: 2, catalog: 3 })]].filter(([, f]) => !throws(f)).map(([w]) => w);
    check(gen && !unknown.length && byPackage('kit', { tokens: 1, icons: 4, kit: 2, catalog: 3 }) === 2, 'packages: packageGenerated, packagePlan and byPackage each throw on a package name no branch holds and answer the packages of PACKAGES, on fixtures', `${gen ? '' : 'a package of PACKAGES threw; '}${unknown.length ? `did not throw: ${unknown.join(', ')}` : ''}`);
  }
  // What each package must hold, derived from the sources and not from `packagePlan` (L-211): a file the plan drops is then missing, where a set taken from the plan itself agrees with it.
  // kit/core files no shipped file imports but the package exports on purpose (`./core/*`), each with its reason; nothing else in that folder ships unimported.
  const CORE_PUBLIC = { 'agent.js': 'the agent bridge (createAgent, D31): a page imports it as @affine-ui/kit/core/agent.js to expose its controls to an agent; no kit file does', 'lens.js': 'startLens, Liquid Glass\'s refraction (L-097): a page that picks the material starts it itself (the demo and the site do); no kit file does', 'jsx.js': 'the JSX runtime (h, For, mount): a page imports it as @affine-ui/kit/core/jsx.js, and a block may import it for h() (D128)', 'jsx-runtime.js': 'the automatic JSX runtime (jsx, jsxs, Fragment over h, J4): a page\'s compiler imports it as @affine-ui/kit/jsx-runtime (jsxImportSource); no kit file does', 'loader.js': 'startLoader (L-208): a page starts it with the generated core/loader.data.js; no kit file does', 'prose.js': 'renderProse (L-363, D153): a page imports it as @affine-ui/kit/core/prose.js to write Markdown into a div.prose; no kit file does', 'a2ui.js': 'createA2ui (L-208): A2UI JSON to markup, given the catalog package\'s a2ui.json; no kit file does' };
  const expected = Object.fromEntries(PACKAGES.map((n) => [n, new Set()]));
  {
    const runtime = expected['kit'], catalogSet = expected['catalog'], tokenSet = expected['tokens'];
    for (const item of S.derived.idx.items) for (const p of [...item.load.css, item.load.define, item.load.script]) if (p) { const l = packageLanding(p); if (!l) throw new Error(`${p} lands in no package`); expected[l[0]].add(l[1]); }
    // kit/core is not taken whole (L-213): a file there ships because a shipped file imports it (the closure below) or because CORE_PUBLIC names it with its reason, so a scratch file dropped in the folder is refused.
    for (const f of Object.keys(CORE_PUBLIC)) runtime.add(`core/${f}`);
    for (const c of await components()) for (const f of [`${c.id}.js`, `${c.id}.define.js`, `${c.id}.css`]) if (existsSync(at('kit/components', c.id, f))) runtime.add(`components/${c.id}/${f}`);
    // The tokens package (D137), from the token registry and the theme registry, never from the plan: the page base, the three system files, the optional files, a file per theme and per group, all.css.
    for (const f of ['registry.json', 'reset.css', 'fonts.css', 'geometry.css', 'color.css', 'color.srgb.css', 'motion.css', 'palettes.css', 'all.css', 'CHANGELOG.md', 'llms.txt', THEME_BIN, ...SCALE_FILES, ...THEME_FILES, ...dtcgFiles(), ...THEMES.map((t) => `themes/${t.id}.css`), ...groups.map((g) => `groups/${g.id}.css`)]) tokenSet.add(f);
    for (const f of ['jsx-runtime.js', 'jsx-dev-runtime.js', 'elements.d.ts', 'react.d.ts', 'CHANGELOG.md', 'llms.txt']) runtime.add(f);
    catalogSet.add('CHANGELOG.md'); catalogSet.add('llms.txt');
    // The catalog package (L-208) holds generated JSON and Markdown and the validator, no .ts: the files below come from the index, not from agentKeys() or the plan.
    for (const it of S.derived.idx.items) if (['components', 'patterns', 'blocks', 'shells'].includes(it.layer)) { catalogSet.add(`entries/${it.key}.json`); if (it.layer !== 'patterns') catalogSet.add(`schemas/${it.key}.schema.json`); }
    for (const f of ['catalog.json', 'catalog.md', 'index.json', 'a2ui.json', 'jsx.d.ts', 'bin/validate.mjs']) catalogSet.add(f);
    // The example pages (L-442), from the folder examples/pages/ itself and not from the plan: a page the plan drops is then missing.
    for (const f of await readdir(at('examples/pages'))) if (f.endsWith('.html')) catalogSet.add(`examples/${f}`);
    runtime.add('core/loader.data.js');
    runtime.add('registry.json'); // D217: generated, the kit's own registry
    // The icons package (D223), from the installed Phosphor assets read here, not from iconNames() or the plan: every file of each weight's folder is one module of that weight, its name the file's without the weight's suffix.
    for (const f of ['registry.json', 'LICENSE', 'CHANGELOG.md', 'llms.txt']) expected['icons'].add(f);
    for (const w of Object.values(iconWeights())) for (const f of await readdir(at('node_modules/@phosphor-icons/core/assets', w))) if (f.endsWith('.svg')) expected['icons'].add(`${w}/${f.slice(0, -4).replace(new RegExp(`-${w}$`), '')}.js`);
    // The compose package (D225), from the folder itself: every module of the kernel, the six doors and the preview's page it copies, and what the build writes (its world and world.json, llms.txt, CHANGELOG.md).
    for (const f of await readdir(at('compose'))) if (f.endsWith('.js')) expected.compose.add(f);
    for (const f of ['doors/cli.mjs', 'doors/mcp.mjs', 'doors/store.mjs', 'doors/preview.mjs', 'doors/preview.html', 'doors/chat.mjs', 'doors/model.mjs', 'doors/world.mjs', 'world.js', 'world.json', 'registry.json', 'llms.txt', 'CHANGELOG.md']) expected.compose.add(f);
  }
  // Files a package holds that no source line above names, each with its reason (package.json and README.md are the templates under packages/).
  const LICENSE_WHY = 'the root LICENSE, copied by the plan (D135)';
  const ALLOWED_EXTRA = Object.fromEntries(PACKAGES.map((n) => [n, [['package.json', `the package template, packages/${n}/`], ['README.md', `the package template, packages/${n}/`], ...(n === 'icons' ? [] : [['LICENSE', LICENSE_WHY]])]]));
  // What the expected scripts import, transitively: a class file, a base or a shared helper is named by the file that needs it, never by a glob. The runtime's expected set takes it in, so each such file must exist too.
  const closureOf = {};
  const GEN = (name, p) => p === 'llms.txt' || byPackage(name, {
    tokens: () => p === 'registry.json' || p === 'all.css' || p === 'CHANGELOG.md' || p === THEME_BIN || p === 'design.js' || dtcgFiles().includes(p) || p.startsWith('groups/'),
    kit: () => ['registry.json', 'core/loader.data.js', 'jsx-runtime.js', 'jsx-dev-runtime.js', 'elements.d.ts', 'react.d.ts', 'CHANGELOG.md'].includes(p),
    icons: () => ['registry.json', 'LICENSE', 'CHANGELOG.md'].includes(p),
    catalog: () => p !== 'bin/validate.mjs' && p !== 'package.json' && p !== 'README.md',
    compose: () => ['CHANGELOG.md', 'doors/world.mjs', 'world.js', 'world.json', 'registry.json'].includes(p),
  })();
  // The repo file a package file is copied from (a generated one names package.json, a file that exists).
  const sourceFor = (name, p) => (GEN(name, p) ? 'package.json' : byPackage(name, {
    tokens: () => (/^themes\//.test(p) ? `tokens/tokens.theme-${p.slice(7, -4)}.css` : /^(reset|fonts)\.css$/.test(p) || SCALE_FILES.includes(p) || THEME_FILES.includes(p) ? `tokens/${p}` : `tokens/tokens.${p}`),
    kit: () => `kit/${p}`,
    icons: () => { const m = /^([a-z]+)\/(.+)\.js$/.exec(p); if (!m) throw new Error(`${p} is no module of the icons package`); return `node_modules/@phosphor-icons/core/assets/${m[1]}/${assetFile(m[2], m[1])}`; },
    catalog: () => (p === 'bin/validate.mjs' ? 'scripts/validate.mjs' : p),
    compose: () => `compose/${p}`,
  })());
  for (const name of PACKAGES) {
    const named = new Set(expected[name]);
    const queue = name === 'icons' ? [] : [...named].filter((f) => /\.(js|ts)$/.test(f) && f !== 'bin/validate.mjs'); // an icon module imports nothing
    while (queue.length) {
      const f = queue.pop(), text = await readFile(at(sourceFor(name, f)), 'utf8').catch(() => '');
      for (const m of text.matchAll(/(?:from|import)\s*['"](\.{1,2}\/[^'"]+\.(?:js|ts))['"]/g)) { const t = posix.normalize(posix.join(posix.dirname(f), m[1])); if (!named.has(t)) { named.add(t); queue.push(t); } }
    }
    closureOf[name] = named;
  }
  for (const f of closureOf['kit']) expected['kit'].add(f);
  const built = {};
  for (const name of PACKAGES) {
    const dir = at(PACKAGES_DIR, name);
    const disk = await diskFiles(dir).catch(() => []);
    built[name] = { dir, disk, pkg: JSON.parse(await readFile(join(dir, 'package.json'), 'utf8').catch(() => '{}')) };
    // exactly its file set: the plan from the repo, byte for byte, and nothing else
    const plan = new Map(packagePlan(name, sources).map(([from, to]) => [to, from])); plan.set('package.json', null); plan.set('README.md', null); for (const g of packageGenerated(name)) plan.set(g, null); // generated: each has its own line below
    const missing = [...plan.keys()].filter((p) => !disk.includes(p)), extra = disk.filter((p) => !plan.has(p));
    const stale = [];
    for (const [to, from] of plan) if (from && disk.includes(to) && !(await readFile(at(from))).equals(await readFile(join(dir, to)))) stale.push(to);
    check(!missing.length && !extra.length && !stale.length && !packageSetProblems(name, disk).length, `${name}: ${PACKAGES_DIR}/${name} holds exactly its ${plan.size} files, each equal to its source, and no test, prototype, script, guide, source JSON or built page${name === 'kit' ? ', no manifest' : ''}`, `${missing.length ? `missing ${missing.slice(0, 5).join(', ')}; ` : ''}${extra.length ? `extra ${extra.slice(0, 5).join(', ')}; ` : ''}${stale.length ? `stale ${stale.slice(0, 5).join(', ')}; ` : ''}${packageSetProblems(name, disk).slice(0, 5).join('; ')}: npm run build`);
    const lacks = [...expected[name]].filter((p) => !disk.includes(p));
    const sourceOf = (p) => sourceFor(name, p);
    const unsourced = [...expected[name]].filter((p) => !existsSync(at(sourceOf(p))));
    check(expected[name].size > byPackage(name, { tokens: 25, icons: 4000, kit: 200, catalog: 100, compose: 15 }) && !lacks.length && !unsourced.length, `${name}: it holds each of the ${expected[name].size} files the sources name (${byPackage(name, { tokens: 'the page base, the three system files and the optional ones, a file per registered theme and per token group, all.css, the scale function, the theme and value functions, the two DTCG files', kit: "every load path of the index, kit/core, each component's class, define file and stylesheet, the JSX runtimes, the two type files", icons: 'one module for each icon of each weight in the installed Phosphor assets, registry.json and the LICENSE', catalog: 'every registry and manifest, choices, a2ui, the two manifest type files, each theme file, the catalog and the validator', compose: 'every module of compose/, its three doors and its generated world' })}), which the plan did not choose`, lacks.length ? `missing ${lacks.slice(0, 6).join(', ')}${lacks.length > 6 ? ` and ${lacks.length - 6} more` : ''}: a path was dropped from packagePlan (scripts/build/packages.mjs)` : `the expectation names ${unsourced.slice(0, 4).join(', ') || 'too few files'}, which no source holds`);
    // The ceiling (L-212): the sources' set above is a floor; every file the package holds is also named by it or by this short list, each with its reason, so a scratch file, an unregistered theme file, a stray manifest or an unimported file in kit/core (named only by an import of a shipped file or by CORE_PUBLIC) cannot ship.
    {
      const allowed = ALLOWED_EXTRA[name];
      const base = [...disk], strays = byPackage(name, { kit: ['components/button/scratch-notes.js', 'core/scratch.js', 'scratch.d.ts'], tokens: ['themes/retired.css', 'groups/retired.css', 'stray.css'], icons: ['regular/scratch.js', 'fill/user.js', 'bold/user.svg'], catalog: ['kit/draft.manifest.ts'], compose: ['scratch.js', 'doors/debug.mjs', 'test/kernel.test.mjs'] });
      const named = closureOf[name];
      const noReason = packageCeilingProblems([], new Set(), [['x/', ''], ['y', '  ']]).length === 2 && !packageCeilingProblems([], new Set(), [['x/', 'because']]).length;
      const ceiling = packageCeilingProblems(disk, named, allowed);
      const missed = strays.filter((s) => !packageCeilingProblems([...base, s], named, allowed).some((p) => p.startsWith(`${s}:`)));
      check(!ceiling.length && !missed.length && noReason && allowed.every(([a]) => disk.some((p) => (a.endsWith('/') ? p.startsWith(a) : p === a))), `${name}: every one of its ${disk.length} files is named by the sources or by one of ${allowed.length} allowances with a reason (${allowed.map(([a]) => a).join(', ')}), and a stray ${strays.join(' or ')} or an allowance with no reason is refused (fixtures)`, `${ceiling.slice(0, 8).join('; ')}${missed.length ? `; the fixture ${missed.join(', ')} was not refused` : ''}${noReason ? '' : '; an allowance with no reason was not refused'}`);
    }
    {
      // D135: the licence ships and names its author, in the file and in package.json; a fixture drops each and the rule must see it.
      const rootText = await readFile(at('LICENSE'), 'utf8').catch(() => '');
      const licenceProblems = (text, pkg, files) => [...(/^MIT License\n/.test(text) && /^Copyright \(c\) 2026 Kim Granlund$/m.test(text) ? [] : ['the LICENSE is not the MIT text under Kim Granlund']), ...(files.includes('LICENSE') ? [] : ['the package holds no LICENSE']), ...(pkg.author === 'Kim Granlund' ? [] : ['package.json has no author "Kim Granlund"'])];
      const mine = join(dir, 'LICENSE');
      const got = licenceProblems(await readFile(mine, 'utf8').catch(() => ''), built[name].pkg, disk);
      const sound = licenceProblems(rootText, { author: 'Kim Granlund' }, ['LICENSE']);
      const fx = [licenceProblems(rootText, { author: 'Kim Granlund' }, []), licenceProblems(rootText, {}, ['LICENSE']), licenceProblems(rootText.replace('Kim Granlund', 'Someone'), { author: 'Kim Granlund' }, ['LICENSE'])];
      check(!got.length && !sound.length && fx.every((f) => f.length === 1), `${name}: it holds the MIT LICENSE under Kim Granlund and its package.json names that author (D135); a fixture without the file, without the author, or with another name is refused`, `${got.join('; ')}${sound.length ? `; the sound fixture is refused: ${sound}` : ''}${fx.every((f) => f.length === 1) ? '' : '; a fixture was not refused exactly once'}`);
    }
    check(!packageManifestProblems(built[name].pkg, name, version).length && !packageExportProblems(built[name].pkg, disk).length, `${name}: its package.json has its name, the repo's version ${version}, a licence and module type, and every exports, sideEffects, files and bin entry names a file it holds`, [...packageManifestProblems(built[name].pkg, name, version), ...packageExportProblems(built[name].pkg, disk)].join('; '));
  }
  // The icons package (D223): its pin, its modules, its licence and its exports, each broken once on a fixture.
  {
    const icons = built['icons'], weights = iconWeights(), list = [...new Set(Object.values(weights))];
    // 1. the pin: the source package is a devDependency at one exact version that icon.js's CDN folder, the lock and the installed copy all name
    const pinProblems = ({ dev, folder, lock, installed }) => [...(/^\d+\.\d+\.\d+$/.test(dev ?? '') ? [] : [`the devDependency is ${JSON.stringify(dev)}, not one exact version`]), ...(folder === dev ? [] : [`icon.js names ${folder} and package.json ${dev}`]), ...(lock === dev ? [] : [`package-lock.json holds ${lock}, package.json ${dev}`]), ...(installed === dev ? [] : [`${installed} is installed, package.json says ${dev}: npm ci`])];
    const pin = { dev: JSON.parse(await read('package.json')).devDependencies?.[SOURCE_PACKAGE], folder: sourceVersion(), lock: JSON.parse(await read('package-lock.json')).packages?.[`node_modules/${SOURCE_PACKAGE}`]?.version, installed: JSON.parse(await readFile(at('node_modules', SOURCE_PACKAGE, 'package.json'), 'utf8').catch(() => '{}')).version };
    const pinFx = [['a range', { ...pin, dev: `^${pin.dev}` }], ['icon.js at another version', { ...pin, folder: '0.0.1' }], ['the lock at another version', { ...pin, lock: '0.0.1' }], ['another version installed', { ...pin, installed: '0.0.1' }]].filter(([, p]) => !pinProblems(p).length).map(([w]) => w);
    check(!pinProblems(pin).length, `icons: ${SOURCE_PACKAGE} is an exact devDependency at ${pin.dev}, the version icon.js's CDN folder, package-lock.json and node_modules all name`, pinProblems(pin).join('; '));
    check(!pinFx.length, 'icons: the pin rule refuses a range, icon.js, the lock and the install each at another version (4 fixtures), on fixtures', pinFx.map((w) => `not caught: ${w}`).join('; '));
    // 2. the modules: each is a header that names its source file and a `d` equal to a second parse of that SVG (the tag's attributes read one by one, where the build matches one pattern)
    const dOf = (svg) => { const out = []; for (let i = svg.indexOf('<path'); i >= 0; i = svg.indexOf('<path', i + 1)) { const tag = svg.slice(i, svg.indexOf('>', i)); const a = tag.search(/\sd="/); if (a < 0) return null; const from = a + 4; out.push(tag.slice(from, tag.indexOf('"', from))); } return out.length ? out.join(' ') : null; };
    const copyright = copyrightLine(await sourceLicence());
    const moduleProblems = (text, svg, name, w) => {
      const lines = text.split('\n'), want = dOf(svg), head = `// GENERATED by the affine-ui build from ${SOURCE_PACKAGE} ${pin.folder}, assets/${w}/${assetFile(name, w)}. MIT, ${copyright} (LICENSE). Do not edit.`;
      return [...(lines.length === 3 && lines[2] === '' ? [] : ['not two lines']), ...(lines[0] === head ? [] : [`its first line is not "${head.slice(0, 70)}…"`]), ...(want !== null && lines[1] === `export const d = ${JSON.stringify(want)};` ? [] : ['its d is not the SVG\'s'])];
    };
    const svgA = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor"><path d="M1,2L3,4Z"/></svg>', svgTwo = '<svg viewBox="0 0 256 256"><path d="M1,2Z"/><path d="M5,6Z"/></svg>', svgFill = '<svg viewBox="0 0 256 256"><path fill="currentColor" d="M7,8Z"/></svg>';
    const mk = (svg, name, w) => moduleText(svg, name, w, { version: pin.folder, licence: `${copyright}\n` });
    const modFx = [
      ['a sound module', mk(svgA, 'x', 'bold'), svgA, 'x', 'bold', false],
      ['two paths joined by a space', mk(svgTwo, 'x', 'regular'), svgTwo, 'x', 'regular', false],
      ['a path with a fill attribute', mk(svgFill, 'x', 'light'), svgFill, 'x', 'light', false],
      ['two paths, only the first kept', mk(svgTwo, 'x', 'regular').replace(' M5,6Z', ''), svgTwo, 'x', 'regular', true],
      ['a d off by one character', mk(svgA, 'x', 'bold').replace('L3,4Z', 'L3,5Z'), svgA, 'x', 'bold', true],
      ['the fill value as the d', mk(svgFill, 'x', 'light').replace('M7,8Z', 'currentColor'), svgFill, 'x', 'light', true],
      ['a header that names another file', mk(svgA, 'x', 'bold').replace('x-bold.svg', 'y-bold.svg'), svgA, 'x', 'bold', true],
      ['a header that names another weight', mk(svgA, 'x', 'bold').replace('assets/bold/', 'assets/regular/'), svgA, 'x', 'bold', true],
      ['an import in the module', `import 'x';\n${mk(svgA, 'x', 'bold')}`, svgA, 'x', 'bold', true],
    ];
    const modBad = modFx.filter(([, text, svg, n, w, red]) => (moduleProblems(text, svg, n, w).length > 0) !== red).map(([w]) => w);
    const modules = [...expected['icons']].filter((p) => p.endsWith('.js')), modReal = [];
    for (const p of modules) {
      const [w, file] = p.split('/'), name = file.slice(0, -3);
      const bad = moduleProblems(await readFile(join(icons.dir, p), 'utf8').catch(() => ''), await readFile(at('node_modules/@phosphor-icons/core/assets', w, assetFile(name, w)), 'utf8'), name, w);
      if (bad.length) modReal.push(`${p}: ${bad.join(', ')}`);
    }
    const pairs = new Set(modules.map((p) => p.slice(p.indexOf('/') + 1)));
    check(modules.length === pairs.size * list.length && modules.length > 4000 && !modReal.length && !/https?:|import\b/.test(await readFile(join(icons.dir, 'bold/user.js'), 'utf8')), `icons: each of the ${modules.length} modules (${pairs.size} icons in ${list.join(', ')}) is a GENERATED line that names its Phosphor file, the pinned version and the licence, and \`export const d\` equal to a second parse of that SVG, with no import and no address`, modReal.slice(0, 4).join('; '));
    check(!modBad.length, `icons: the module rule accepts a sound module, two paths joined by a space and a path with a fill attribute, and refuses two paths with one kept, a d off by one character, the fill value as the d, a header that names another file or weight, and an import (${modFx.length} fixtures), on fixtures`, modBad.join('; '));
    // 3. the LICENSE: the repo's MIT text under its author, one line that says the next notice covers the icon path data, then Phosphor's notice byte for byte (its line endings kept)
    const rootText = await readFile(at('LICENSE'), 'utf8'), theirs = await sourceLicence();
    const licProblems = (text, repo = rootText, notice = theirs) => {
      const base = repo.replace(/\n*$/, '\n'), at0 = text.startsWith(base), tail = text.endsWith(notice), middle = at0 && tail ? text.slice(base.length, text.length - notice.length) : null;
      return [...(at0 ? [] : ['it does not begin with the repo\'s LICENSE']), ...(tail ? [] : ['it does not end with Phosphor\'s notice byte for byte']), ...(middle === `\n${LICENCE_INTRO}\n\n` ? [] : at0 && tail ? [`between them it holds ${JSON.stringify(middle)}, not one line that introduces the notice`] : []), ...(/icon path data/.test(LICENCE_INTRO) && !LICENCE_INTRO.includes('\n') ? [] : ['the introducing line is not one line about the icon path data']), ...(notice.includes('Copyright (c) 2023 Phosphor Icons') && /\bMIT\b/.test(notice) ? [] : ['the notice is not Phosphor\'s MIT text'])];
    };
    const licText = await readFile(join(icons.dir, 'LICENSE'), 'utf8').catch(() => '');
    const licFx = [['no Phosphor notice', rootText], ['the notice with its line endings changed', licenceText(rootText, theirs.replaceAll('\r\n', '\n'))], ['no introducing line', `${rootText}\n${theirs}`], ['Phosphor\'s notice alone', theirs], ['the repo\'s text altered', licenceText(rootText.replace('Kim Granlund', 'Someone'), theirs)], ['a notice cut short', licenceText(rootText, theirs.slice(0, -40))]].filter(([, t]) => !licProblems(t).length).map(([w]) => w);
    check(!licProblems(licText).length && !licProblems(licenceText(rootText, theirs)).length, `icons: its LICENSE is the repo's MIT text under Kim Granlund, one line that says the next notice covers the icon path data, then Phosphor's notice (${copyright}) byte for byte`, licProblems(licText).join('; '));
    check(!licFx.length, "icons: the LICENSE rule refuses no notice, a notice with its line endings changed, no introducing line, the notice alone, the repo's text altered and a notice cut short (6 fixtures), on fixtures", licFx.map((w) => `not caught: ${w}`).join('; '));
    // 4. the exports: a subpath for each weight's folder and the registry, each a folder of modules; a package.json without one refuses
    const exportProblems = (pkg) => [...list.flatMap((w) => (pkg.exports?.[`./${w}/*`] === `./${w}/*` ? [] : [`exports has no ./${w}/*`])), ...(pkg.exports?.['./registry.json'] === './registry.json' ? [] : ['exports has no ./registry.json']), ...Object.keys(pkg.exports ?? {}).filter((k) => k !== './registry.json' && !list.some((w) => k === `./${w}/*`)).map((k) => `exports names ${k}, which is neither a weight's folder nor the registry`)];
    const noLight = JSON.parse(JSON.stringify(icons.pkg)); delete noLight.exports['./light/*'];
    const extra = JSON.parse(JSON.stringify(icons.pkg)); extra.exports['./fill/*'] = './fill/*';
    check(!exportProblems(icons.pkg).length, `icons: its package.json exports ./registry.json and one folder for each of the ${list.length} weights icon.js draws (${list.join(', ')}), and no other`, exportProblems(icons.pkg).join('; '));
    check(exportProblems(noLight).length === 1 && exportProblems(extra).length === 1, 'icons: the exports rule refuses a package.json without ./light/* and one with ./fill/* (2 fixtures), on fixtures', 'a fixture was not refused exactly once');
  }
  // npm pack: each package packs, to exactly the files on disk; its sizes are printed (gzipped tarball, unpacked, files)
  {
    const broken = await mkdtemp(join(tmpdir(), 'affine-pack-'));
    let fixture;
    try { await writeFile(join(broken, 'package.json'), '{ "name": '); fixture = await packDry(broken); } finally { rmSync(broken, { recursive: true, force: true }); }
    check(fixture.ok === false && fixture.error, 'packages: npm pack on a broken package.json fails, on a fixture', `the fixture packed: ${JSON.stringify(fixture)}`);
    for (const name of PACKAGES) {
      const r = await packDry(built[name].dir);
      const lost = r.ok ? built[name].disk.filter((p) => !r.files.includes(p)) : [];
      check(r.ok && !lost.length && r.files.length === r.count, `${name}: npm pack --dry-run succeeds and packs every file: ${r.ok ? `${(r.size / 1024).toFixed(0)} KB gzipped, ${(r.unpacked / 1024).toFixed(0)} KB unpacked, ${r.count} files` : r.error}`, lost.length ? `not packed: ${lost.slice(0, 5).join(', ')}: the package.json files list drops them` : r.error ?? 'npm pack failed');
    }
  }
  // a page resolves through the runtime's export names: its define import and its stylesheet links, and every define file and stylesheet the package holds
  {
    const runtime = built['kit'];
    const page = `<link rel="stylesheet" href="@affine-ui/tokens/reset.css"><link rel="stylesheet" href="@affine-ui/tokens/geometry.css"><link rel="stylesheet" href="@affine-ui/tokens/color.css"><link rel="stylesheet" href="@affine-ui/tokens/motion.css"><link rel="stylesheet" href="@affine-ui/kit/components/button/button.css"><script type="module">import '@affine-ui/kit/components/button/button.define.js'; import { signal } from '@affine-ui/kit/core/signals.js';</script>`;
    const specs = [...page.matchAll(/(?:href|from|import)\s*=?\s*["']@affine-ui\/(tokens|kit)\/([^"']+)["']/g)].map((m) => [m[1], `./${m[2]}`]);
    const unresolved = (pkgs, list) => list.filter(([f, s]) => { const t = resolveExport(pkgs[f].pkg, s); return !t || !pkgs[f].disk.includes(t); });
    const both = { tokens: built.tokens, kit: runtime };
    const reachable = ['tokens', 'kit'].flatMap((f) => built[f].disk.filter((p) => /\.(css|js)$/.test(p)).map((p) => [f, `./${p}`]));
    const lost = unresolved(both, [...specs, ...reachable]);
    const noComponents = { ...both, kit: { ...runtime, pkg: { exports: { ...runtime.pkg.exports } } } }; delete noComponents.kit.pkg.exports['./components/*'];
    const renamed = { ...both, tokens: { ...built.tokens, pkg: { exports: { ...built.tokens.pkg.exports, './geometry.css': './tokens.length.css' } } } };
    check(specs.length === 7 && !lost.length && unresolved(noComponents, specs).length > 0 && unresolved(renamed, specs).length > 0, `@affine-ui/tokens and @affine-ui/kit: a page's seven imports and links resolve through the exports of the tokens and the kit, as does each of the ${reachable.length} scripts and stylesheets they hold (a fixture without ./components/* or with a token file renamed does not)`, `${specs.length} imports read; not resolved: ${lost.slice(0, 5).map(([f, s]) => `${f} ${s}`).join(', ')}`);
    // every define file bundles from the package alone: each relative import lands inside it
    const defines = runtime.disk.filter((p) => p.endsWith('.define.js'));
    const bundleErrors = async (dir, entries) => { const r = await (await esbuild()).build({ entryPoints: entries.map((e) => join(dir, e)), bundle: true, write: false, outdir: join(dir, '.out'), format: 'esm', logLevel: 'silent', absWorkingDir: dir }).catch((e) => e); return r.errors?.map((e) => e.text) ?? []; };
    const lone = await mkdtemp(join(tmpdir(), 'affine-bundle-'));
    let fixErrors;
    try { await writeFile(join(lone, 'a.define.js'), "import './gone.js';\n"); fixErrors = await bundleErrors(lone, ['a.define.js']); } finally { rmSync(lone, { recursive: true, force: true }); }
    const errors = await bundleErrors(runtime.dir, defines);
    check(fixErrors.length > 0 && !errors.length && defines.length > 0 && defines.length === sources.filter((f) => /^kit\/.+\.define\.js$/.test(f) && !f.startsWith('kit/test/')).length, `@affine-ui/kit: each of its ${defines.length} define files bundles from the package alone, and a fixture that imports a missing file does not`, errors.slice(0, 3).join('; ') || `fixture errors ${fixErrors.length}, define files ${defines.length}`);
  }
  // JSX for a page with its own build (J4, D128): esbuild bundles one .jsx file through the built package.json, classic (jsxFactory h) and automatic (jsxImportSource @affine-ui/kit), and core/jsx.js is in the output
  {
    const runtime = built['kit'];
    const fixture = 'import { h, Fragment } from "@affine-ui/kit/core/jsx.js";\nexport const view = <><ui-button disabled={true} on:my-event={() => 1} prop:value="a">Go</ui-button></>;\n';
    const bundleJsx = async (mode, patch) => {
      const tmp = await mkdtemp(join(tmpdir(), 'affine-jsx-'));
      try {
        await cp(runtime.dir, join(tmp, 'node_modules/@affine-ui/kit'), { recursive: true });
        if (patch) { const f = join(tmp, 'node_modules/@affine-ui/kit/package.json'); const pk = JSON.parse(await readFile(f, 'utf8')); patch(pk); await writeFile(f, JSON.stringify(pk)); }
        await writeFile(join(tmp, 'page.jsx'), mode !== 'classic' ? fixture.split('\n').slice(1).join('\n') : fixture);
        const opts = mode === 'automatic' || mode === 'dev' ? { jsx: 'automatic', jsxImportSource: '@affine-ui/kit', ...(mode === 'dev' ? { jsxDev: true } : {}) } : { jsx: 'transform', jsxFactory: 'h', jsxFragment: 'Fragment' };
        const r = await (await esbuild()).build({ entryPoints: [join(tmp, 'page.jsx')], bundle: true, write: false, metafile: true, format: 'esm', logLevel: 'silent', absWorkingDir: tmp, ...opts }).catch((e) => ({ errors: e.errors ?? [{ text: String(e.message) }], metafile: { inputs: {} } }));
        return { errors: (r.errors ?? []).map((e) => e.text), inputs: Object.keys(r.metafile.inputs), text: r.outputFiles?.[0]?.text ?? '' };
      } finally { rmSync(tmp, { recursive: true, force: true }); }
    };
    const results = {};
    for (const mode of ['classic', 'automatic', 'dev']) results[mode] = await bundleJsx(mode, null);
    const without = await bundleJsx('automatic', (pk) => { delete pk.exports['./jsx-runtime']; });
    const withoutDev = await bundleJsx('dev', (pk) => { delete pk.exports['./jsx-dev-runtime']; });
    const sound = (r) => !r.errors.length && r.inputs.some((i) => i.endsWith('core/jsx.js')) && r.text.includes('on:my-event') && r.text.includes('prop:value');
    check(sound(results.classic) && sound(results.automatic) && results.automatic.inputs.some((i) => i.endsWith('core/jsx-runtime.js')) && without.errors.length > 0 && sound(results.dev) && results.dev.inputs.some((i) => i.endsWith('jsx-dev-runtime.js')) && withoutDev.errors.length > 0, '@affine-ui/kit: a .jsx page bundles through the built package.json in classic mode (jsxFactory h) and in automatic mode (jsxImportSource @affine-ui/kit, which reads ./jsx-runtime, the one extensionless alias a compiler forces) and in development mode (esbuild jsxDev, which reads ./jsx-dev-runtime), keeping prop: and on: names and core/jsx.js; with ./jsx-runtime or ./jsx-dev-runtime removed from exports its mode fails (fixtures)', `classic: ${results.classic.errors.join('; ') || 'ok'}; automatic: ${results.automatic.errors.join('; ') || 'ok'}; dev: ${results.dev.errors.join('; ') || 'ok'}; without the exports: ${without.errors.length} and ${withoutDev.errors.length} errors`);
  }
  // JSX element types (J5, D128): the catalog package's jsx.d.ts, reached by its export name from installed copies of the catalog and the kit (and the tokens the kit needs), under TypeScript (a devDependency; nothing at run time reads it), in the three JSX modes.
  // One good file has no error; each bad file has exactly one error, with its code and the token it names (a nonzero exit alone would pass if the types did not resolve and every file failed for that). Each mutation of the package turns the line red.
  {
    const tscPath = at('node_modules/.bin/tsc');
    const typeText = await readFile(join(built['catalog'].dir, 'jsx.d.ts'), 'utf8').catch(() => '');
    const items = S.derived.idx.items.filter((it) => ['components', 'blocks', 'shells'].includes(it.layer));
    const tagsOf = (text) => [...text.matchAll(/^ {4}"((?:ui|block|shell)-[a-z0-9-]+)": /gm)].map((m) => m[1]);
    const sameTags = (text) => { const have = tagsOf(text), want = items.map((it) => it.key); return have.length === want.length && want.every((t, i) => have[i] === t) && new Set(have).size === have.length; };
    // The good files: every kind of key once. `signal` is a literal, since signals.js has no types of its own.
    const sig = 'const open = { value: false, peek: () => false };\n';
    const goodAuto = `${sig}export const a = <ui-select name="x" value="a" disabled={open} on:change={(e) => e.type} onInput={(e) => e.target} prop:value={open.value ? 'a' : 'b'} aria-label="x" data-foo="1" tabindex={0}><ui-option value="a">A</ui-option></ui-select>;\nexport const b = <ui-button variant="primary" size="sm" ref={(el) => { el.focus(); }}>Go</ui-button>;\nexport const c = <div class="x" anything="1"><block-composer on:submit={() => 1} onSubmit={[() => 1, { once: true }]} /></div>;\nexport const d = <><svg viewBox="0 0 1 1"><path d="M0" /></svg></>;\nexport const e = <ui-input form="f" aria-label="x" />;\nconst files: File[] = [];\ndeclare const list: FileList; declare const input: HTMLInputElement;\nexport const g = <ui-upload name="f" prop:value={files} />;\nexport const g2 = <><ui-upload prop:value={list} /><ui-upload prop:value={input.files} /><ui-upload prop:value={null} /><ui-upload prop:value="" /><ui-upload prop:value={Object.freeze([] as File[])} /></>;\n`;
    const goodClassic = `import { h, Fragment, For, mount } from '@affine-ui/kit/core/jsx.js';\nconst items = [{ id: 1 }];\nexport const a = <><ui-select value="a" /><For each={items} key={(i) => i.id}>{(i, n) => <li>{i.id}{n.value}</li>}</For></>;\nexport const b = h('ui-select', { value: 'a' }, 'x');\nmount(a, document.body);\n`;
    const head = "import { h, Fragment } from '@affine-ui/kit/core/jsx.js';\n";
    // [file, source, TS code, a token the message holds, mode]
    const bad = [
      ['unknown-prop', 'export const x = <ui-select nope="1" />;', 'TS2322', 'nope', 'automatic'],
      ['enum', 'export const x = <ui-button variant="loud" />;', 'TS2322', '"loud"', 'automatic'],
      ['boolean', 'export const x = <ui-select disabled="yes" />;', 'TS2322', 'boolean', 'automatic'],
      ['tag', 'export const x = <ui-selct />;', 'TS2339', 'ui-selct', 'automatic'],
      ['prop-function', 'export const x = <ui-select prop:value={() => "x"} />;', 'TS2322', '() => string', 'automatic'],
      ['event', 'export const x = <block-composer on:submti={() => 1} />;', 'TS2322', 'on:submti', 'automatic'],
      ['form-on-a-surface', 'export const x = <ui-card form="f" />;', 'TS2322', 'form', 'automatic'],
      ['files-prop-string', 'export const x = <ui-upload prop:value="x" />;', 'TS2322', 'readonly File[]', 'automatic'],
      ['classic-tag', `${head}export const x = <ui-selct />;`, 'TS2339', 'ui-selct', 'classic'],
      ['classic-h', `${head}export const x = h('ui-select', { nope: 1 });`, 'TS2769', 'No overload', 'classic'],
    ];
    const run = async (patch) => {
      const tmp = await mkdtemp(join(tmpdir(), 'affine-tsc-'));
      try {
        for (const name of COPIED_PACKAGES) await cp(built[name].dir, join(tmp, 'node_modules', packageName(name)), { recursive: true });
        if (patch) await patch(join(tmp, 'node_modules'));
        const problems = [];
        for (const mode of ['automatic', 'classic', 'dev']) {
          const files = { [`good-${mode}.tsx`]: mode === 'classic' ? goodClassic : goodAuto, ...Object.fromEntries(bad.filter((b) => b[4] === mode).map((b) => [`${b[0]}.tsx`, b[1]])) };
          for (const [f, text] of Object.entries(files)) await writeFile(join(tmp, f), text);
          const options = { strict: true, noEmit: true, moduleResolution: 'bundler', module: 'esnext', target: 'es2022', lib: ['es2022', 'dom'], types: ['@affine-ui/catalog/jsx.d.ts'], skipLibCheck: false, ...(mode !== 'classic' ? { jsx: mode === 'dev' ? 'react-jsxdev' : 'react-jsx', jsxImportSource: '@affine-ui/kit' } : { jsx: 'react', jsxFactory: 'h', jsxFragmentFactory: 'Fragment' }) };
          await writeFile(join(tmp, `tsconfig-${mode}.json`), JSON.stringify({ compilerOptions: options, files: Object.keys(files) }));
          const r = spawnSync(tscPath, ['-p', `tsconfig-${mode}.json`, '--pretty', 'false'], { cwd: tmp, encoding: 'utf8', timeout: 120000 });
          if (r.error) { problems.push(`${mode}: tsc did not run: ${r.error.message}`); continue; }
          const errors = (r.stdout + r.stderr).split('\n').filter((l) => /^\S.*\(\d+,\d+\): error TS\d+/.test(l) || /^error TS\d+/.test(l));
          const of = (f) => errors.filter((l) => l.startsWith(`${f}(`));
          if (errors.some((l) => !Object.keys(files).some((f) => l.startsWith(`${f}(`)))) problems.push(`${mode}: an error outside the fixtures: ${errors.find((l) => !Object.keys(files).some((f) => l.startsWith(`${f}(`)))}`);
          if (of(`good-${mode}.tsx`).length) problems.push(`good-${mode}.tsx: ${of(`good-${mode}.tsx`)[0]}`);
          for (const b of bad.filter((x) => x[4] === mode)) { const e = of(`${b[0]}.tsx`); if (e.length !== 1 || !e[0].includes(` ${b[2]}:`) || !e[0].includes(b[3])) problems.push(`${b[0]}.tsx: wanted one ${b[2]} naming ${b[3]}, got ${e.length ? e.join(' | ').slice(0, 200) : 'no error'}`); }
        }
        return problems;
      } finally { rmSync(tmp, { recursive: true, force: true }); }
    };
    const editTypes = (fn) => async (nm) => { const f = join(nm, '@affine-ui/catalog/jsx.d.ts'); await writeFile(f, fn(await readFile(f, 'utf8'))); };
    const mutations = [
      ['a tag dropped (ui-select)', editTypes((t) => t.replace(/^ {4}"ui-select": [\s\S]*?\n {4}\};\n/m, ''))],
      ['an enum widened to string (ui-button variant)', editTypes((t) => t.replace(/variant\?: Live<[^;]+>;/, 'variant?: Live<string>;'))],
      ['a boolean widened to string (disabled)', editTypes((t) => t.replaceAll('\n      disabled?: Live<boolean>;', '\n      disabled?: Live<string>;'))],
      ['an index signature on the intrinsic tags', editTypes((t) => t.replace('interface Kit {', 'interface Kit {\n    [tag: `ui-${string}`]: Global;'))],
      ['the event keys opened (on:${string})', editTypes((t) => t.replace('type Open = {', 'type Open0 = {').replace('interface Global {', 'interface Global {\n    [name: `on:${string}`]: any;'))],
      ['the h() declaration dropped', editTypes((t) => t.replace("export function h<K extends keyof JSX.IntrinsicElements>", "export function h0<K extends keyof JSX.IntrinsicElements>"))],
      ['a files prop written as a list only (ui-upload prop:value)', editTypes((t) => t.replace(/("prop:value"\?: Prop<)readonly File\[\] \| FileList \| null \| ''>/, '$1readonly File[]>'))],
      ['a files prop widened to string (ui-upload prop:value)', editTypes((t) => t.replace(/("prop:value"\?: Prop<)readonly File\[\] \| FileList \| null \| ''>/, '$1string>'))],
      ['the form attribute dropped from the form controls', editTypes((t) => t.replaceAll(' & { form?: Live<string> }', ''))],
      ['the ./jsx.d.ts export removed', async (nm) => { const f = join(nm, '@affine-ui/catalog/package.json'); const pk = JSON.parse(await readFile(f, 'utf8')); delete pk.exports['./jsx.d.ts']; await writeFile(f, JSON.stringify(pk)); }],
    ];
    let have = null, real = [], reds = [];
    if (existsSync(tscPath) && typeText) {
      real = await run(null);
      for (const [what, patch] of mutations) reds.push([what, (await run(patch)).length]);
    }
    const quiet = ['catalog', 'runtime'].every((k, i) => { const pk = built[i ? 'kit' : 'catalog'].pkg; return !JSON.stringify(pk).includes('typescript'); });
    have = typeText ? tagsOf(typeText) : [];
    const dropped = typeText.replace(/^ {4}"ui-select": [\s\S]*?\n {4}\};\n/m, '');
    const unmutated = reds.filter(([, n]) => !n).map(([w]) => w);
    check(existsSync(tscPath) && !!typeText && !real.length && !unmutated.length && sameTags(typeText) && !sameTags(dropped) && quiet && have.length === items.length, `@affine-ui/catalog: jsx.d.ts holds exactly the ${items.length} tags of the components, blocks and shells (no private tag, no pattern), and TypeScript ${existsSync(tscPath) ? 'reads it by its export name from installed copies of the catalog, the kit and the tokens' : ''} in the three JSX modes (classic, automatic, development): one good file per mode (three) has no error and each of ${bad.length} bad files has exactly its one error (an unknown prop, form on a surface, an enum value, a boolean, an unknown tag, a function for prop:, on:submti, h() with an unknown prop); each of ${mutations.length} mutations of the package turns it red (a tag dropped, form dropped, an enum or a boolean widened, an index signature on the tags, on:\${string} opened, h() dropped, ./jsx unexported); neither package.json names typescript`, !existsSync(tscPath) ? 'node_modules/.bin/tsc is missing: run npm ci (typescript is a devDependency, J5)' : !typeText ? 'dist/packages/catalog/jsx.d.ts is missing: npm run build' : `${real.slice(0, 4).join('; ')}${unmutated.length ? `; not red under: ${unmutated.join(', ')}` : ''}${sameTags(typeText) ? '' : `; the tags differ from the index (${have.length} against ${items.length})`}${quiet ? '' : '; a package.json names typescript'}`);
  }
  // Element types (D137): the kit's elements.d.ts (an interface per tag and HTMLElementTagNameMap) and react.d.ts (React 19's JSX.IntrinsicElements), read from installed copies of the three packages under TypeScript and @types/react (devDependencies; nothing at run time).
  // One good file per kind has no error; each bad file has exactly one, with its code and a token it names; each mutation of the generated files turns the line red.
  {
    const tscPath = at('node_modules/.bin/tsc'), reactTypes0 = at('node_modules/@types/react'), csstype = at('node_modules/csstype');
    const elementsText = await readFile(join(built['kit'].dir, 'elements.d.ts'), 'utf8').catch(() => ''), reactText = await readFile(join(built['kit'].dir, 'react.d.ts'), 'utf8').catch(() => '');
    const items = S.derived.idx.items.filter((it) => ['components', 'blocks', 'shells'].includes(it.layer));
    const mapTags = (text) => [...(/interface HTMLElementTagNameMap \{([\s\S]*?)\n  \}/.exec(text)?.[1] ?? '').matchAll(/"([a-z-]+)": /g)].map((m) => m[1]);
    const intrinsic = (text) => [...(/interface IntrinsicElements \{([\s\S]*?)\n    \}\n  \}\n\}/.exec(text)?.[1] ?? '').matchAll(/^ {6}"([a-z-]+)": El</gm)].map((m) => m[1]);
    const sameList = (have, want) => have.length === want.length && want.every((w, i) => have[i] === w);
    const wantTags = items.map((it) => it.key);
    const goodDom = "const nu = document.createElement('ui-number'); nu.min = 1;\ndocument.createElement('ui-input').placeholder = 'x';\nconst u = document.createElement('ui-upload');\nconst files: File[] = [];\ndeclare const input: HTMLInputElement; declare const list: FileList;\nu.value = files; u.value = Object.freeze([...files]); u.value = list; u.value = input.files; u.value = null; u.value = '';\nconst n: number = u.value.length; const names: string[] = u.value.map((f) => f.name); void n; void names;\nconst b = document.createElement('ui-button');\nb.variant = 'primary'; b.disabled = true;\nconst s = document.querySelector('ui-select');\nif (s) { s.value = 'a'; const d: boolean = s.disabled; void d; }\nconst c = document.createElement('block-composer'); void c;\nconst p = document.createElement('div'); p.title = 'x';\nexport {};\n";
    const goodReact = "import type { ReactElement } from 'react';\nexport const a: ReactElement = <div className=\"x\" aria-label=\"y\"><ui-number min={1} /><ui-number min=\"1\" /><ui-input placeholder=\"x\" /><ui-button variant=\"primary\" disabled>Go</ui-button><ui-select value=\"a\" name=\"n\" class=\"z\" /><block-composer /></div>;\n";
    const bad = [
      ['dom-tag', "export const x: HTMLElementTagNameMap['ui-selct'] = null as never;", 'TS2339', 'ui-selct', 'dom'],
      ['dom-enum', "document.createElement('ui-button').variant = 'loud';\nexport {};", 'TS2322', 'loud', 'dom'],
      ['dom-boolean', "document.createElement('ui-select').disabled = 'yes';\nexport {};", 'TS2322', 'boolean', 'dom'],
      ['dom-files-push', "document.createElement('ui-upload').value.push(new File([], 'a'));\nexport {};", 'TS2339', 'push', 'dom'],
      ['dom-files-string', "document.createElement('ui-upload').value = 'x';\nexport {};", 'TS2322', 'readonly File[]', 'dom'],
      ['dom-number-string', "document.createElement('ui-number').min = 'x';\nexport {};", 'TS2322', 'number', 'dom'],
      ['dom-unknown-prop', "document.createElement('ui-button').nope;\nexport {};", 'TS2339', 'nope', 'dom'],
      ['dom-other-tag-prop', "document.createElement('ui-select').variant;\nexport {};", 'TS2339', 'variant', 'dom'],
      ['react-unknown-attribute', "export const x = <ui-button nope=\"1\" />;", 'TS2322', 'nope', 'react'],
      ['react-number', "export const x = <ui-number min=\"x\" />;", 'TS2322', 'number', 'react'],
      ['react-enum', "export const x = <ui-button variant=\"loud\" />;", 'TS2322', 'loud', 'react'],
      ['react-boolean', "export const x = <ui-select disabled=\"yes\" />;", 'TS2322', 'boolean', 'react'],
      ['react-tag', "export const x = <ui-selct />;", 'TS2339', 'ui-selct', 'react'],
    ];
    const run = async (patch) => {
      const tmp = await mkdtemp(join(tmpdir(), 'affine-elements-'));
      try {
        for (const name of COPIED_PACKAGES) await cp(built[name].dir, join(tmp, 'node_modules', packageName(name)), { recursive: true });
        await cp(reactTypes0, join(tmp, 'node_modules/@types/react'), { recursive: true }); await cp(csstype, join(tmp, 'node_modules/csstype'), { recursive: true });
        if (patch) await patch(join(tmp, 'node_modules/@affine-ui/kit'));
        const problems = [];
        for (const mode of ['dom', 'react']) {
          const files = { [`good-${mode}.${mode === 'dom' ? 'ts' : 'tsx'}`]: mode === 'dom' ? goodDom : goodReact, ...Object.fromEntries(bad.filter((b) => b[4] === mode).map((b) => [`${b[0]}.${mode === 'dom' ? 'ts' : 'tsx'}`, b[1]])) };
          for (const [f, text] of Object.entries(files)) await writeFile(join(tmp, f), text);
          const types = mode === 'dom' ? ['@affine-ui/kit/elements.d.ts'] : ['@affine-ui/kit/elements.d.ts', '@affine-ui/kit/react.d.ts'];
          await writeFile(join(tmp, `tsconfig-${mode}.json`), JSON.stringify({ compilerOptions: { strict: true, noEmit: true, moduleResolution: 'bundler', module: 'esnext', target: 'es2022', lib: ['es2022', 'dom'], types, skipLibCheck: false, ...(mode === 'react' ? { jsx: 'react-jsx', jsxImportSource: 'react' } : {}) }, files: Object.keys(files) }));
          const r = spawnSync(tscPath, ['-p', `tsconfig-${mode}.json`, '--pretty', 'false'], { cwd: tmp, encoding: 'utf8', timeout: 120000 });
          if (r.error) { problems.push(`${mode}: tsc did not run: ${r.error.message}`); continue; }
          const errors = (r.stdout + r.stderr).split('\n').filter((l) => /^\S.*\(\d+,\d+\): error TS\d+/.test(l) || /^error TS\d+/.test(l));
          const names = Object.keys(files), of = (f) => errors.filter((l) => l.startsWith(`${f}(`));
          const outside = errors.find((l) => !names.some((f) => l.startsWith(`${f}(`)));
          if (outside) problems.push(`${mode}: an error outside the fixtures: ${outside.slice(0, 200)}`);
          const goodName = names[0];
          if (of(goodName).length) problems.push(`${goodName}: ${of(goodName)[0].slice(0, 200)}`);
          for (const b of bad.filter((x) => x[4] === mode)) { const e = of(`${b[0]}.${mode === 'dom' ? 'ts' : 'tsx'}`); if (e.length !== 1 || !e[0].includes(` ${b[2]}:`) || !e[0].includes(b[3])) problems.push(`${b[0]}: wanted one ${b[2]} naming ${b[3]}, got ${e.length ? e.join(' | ').slice(0, 200) : 'no error'}`); }
        }
        return problems;
      } finally { rmSync(tmp, { recursive: true, force: true }); }
    };
    const edit = (file, fn) => async (kit) => { const f = join(kit, file); await writeFile(f, fn(await readFile(f, 'utf8'))); };
    const mutations = [
      ['a tag dropped from HTMLElementTagNameMap (ui-select)', edit('elements.d.ts', (x) => x.replace(/^ {4}"ui-select": [^\n]*\n/m, ''))],
      ['an enum widened to string (ui-button variant)', edit('elements.d.ts', (x) => x.replace(/(interface UiButtonElement[\s\S]*?\n  variant: )[^;]+;/, '$1string;'))],
      ['a boolean widened to string (ui-select disabled)', edit('elements.d.ts', (x) => x.replace(/(interface UiSelectElement[\s\S]*?\n  disabled: )boolean;/, '$1string;'))],
      ['a files prop read as string (ui-upload value)', edit('elements.d.ts', (x) => x.replace(/(interface UiUploadElement[\s\S]*?\n  get value\(\): )readonly File\[\];/, '$1string;'))],
      ['a files prop written as a list only (no FileList, null or empty string)', edit('elements.d.ts', (x) => x.replace(/(interface UiUploadElement[\s\S]*?\n  set value\(v: )readonly File\[\] \| FileList \| null \| ''\)/, '$1readonly File[])'))],
      ['a files prop written as a string too', edit('elements.d.ts', (x) => x.replace(/(interface UiUploadElement[\s\S]*?\n  set value\(v: readonly File\[\] \| FileList \| null \| '')\)/, '$1 | string)'))],
      ['a files prop made a plain property again (ui-upload value)', edit('elements.d.ts', (x) => x.replace(/(interface UiUploadElement[\s\S]*?\n  )get value\(\): readonly File\[\];\n  set value\([^)]*\);/, '$1value: readonly File[];'))],
      ['a number widened to string (ui-number min)', edit('elements.d.ts', (x) => x.replace(/(interface UiNumberElement[\s\S]*?\n  min: )number;/, '$1string;'))],
      ['a number widened to string in React (ui-number min)', edit('react.d.ts', (x) => x.replace(/(El<UiNumberElement, \{[\s\S]*?\n {8}min\?: )number \| `\$\{number\}`;/, '$1string;'))],
      ['a placeholder dropped from the element (ui-input)', edit('elements.d.ts', (x) => x.replace(/(interface UiInputElement[\s\S]*?)\n  placeholder: string;/, '$1'))],
      ['the map made open (an index signature)', edit('elements.d.ts', (x) => x.replace('interface HTMLElementTagNameMap {', 'interface HTMLElementTagNameMap {\n    [tag: `ui-${string}`]: HTMLElement;'))],
      ['a tag dropped from the React elements (ui-select)', edit('react.d.ts', (x) => x.replace(/^ {6}"ui-select": El<UiSelectElement, \{[\s\S]*?\n {6}\}>;\n/m, ''))],
      ['an enum widened in React (ui-button variant)', edit('react.d.ts', (x) => x.replace(/(El<UiButtonElement, \{[\s\S]*?\n {8}variant\?: )[^;]+;/, '$1string;'))],
      ['a boolean widened in React (ui-select disabled)', edit('react.d.ts', (x) => x.replace(/(El<UiSelectElement, \{[\s\S]*?\n {8}disabled\?: )boolean;/, '$1string;'))],
      ['an index signature on React\'s intrinsic elements', edit('react.d.ts', (x) => x.replace('interface IntrinsicElements {', 'interface IntrinsicElements {\n      [tag: `ui-${string}`]: any;'))],
      ['the ./elements.d.ts export removed', async (kit) => { const f = join(kit, 'package.json'); const pk = JSON.parse(await readFile(f, 'utf8')); delete pk.exports['./elements.d.ts']; await writeFile(f, JSON.stringify(pk)); }],
    ];
    let real = [], reds = [];
    const ready = existsSync(tscPath) && existsSync(reactTypes0) && existsSync(csstype) && elementsText && reactText;
    if (ready) { real = await run(null); for (const [what, patch] of mutations) reds.push([what, (await run(patch)).length]); }
    const unmutated = reds.filter(([, n]) => !n).map(([w]) => w);
    const dropped = elementsText.replace(/^ {4}"ui-select": [^\n]*\n/m, '');
    // A prop named for an HTMLElement member (no manifest has one today) is written through Omit, so the interface never conflicts with the DOM; held on a synthetic entry, since no real one reaches the branch.
    const clash = elementTypes({ components: [{ tag: 'ui-x', summary: 's', props: [{ name: 'title', type: 'string', default: '' }, { name: 'hidden', type: 'boolean', default: false }, { name: 'plain', type: 'string', default: '' }] }], blocks: [], shells: [] });
    const clashOk = clash.includes('export interface UiXElement extends Omit<HTMLElement, "title" | "hidden"> {') && !/Omit<HTMLElement[^>]*"plain"/.test(clash);
    check(ready && clashOk && !real.length && !unmutated.length && sameList(mapTags(elementsText), wantTags) && !sameList(mapTags(dropped), wantTags) && sameList(intrinsic(reactText), wantTags) && !JSON.stringify(built['kit'].pkg).includes('typescript'), `@affine-ui/kit: elements.d.ts maps each of the ${wantTags.length} tags of the components, blocks and shells (no private tag, no pattern) in HTMLElementTagNameMap, react.d.ts gives React 19 the same ${wantTags.length}, and TypeScript with @types/react reads both from an installed copy of the three packages by their export names: a good file per kind has no error and each of ${bad.length} bad files has exactly its one error (an unknown tag, an enum value, a boolean, an unknown property, another tag's property, an unknown attribute); a prop named for an HTMLElement member is written through Omit<HTMLElement, …> (a synthetic entry); each of ${mutations.length} mutations (a tag, an enum, a boolean, a number or a files prop widened, a prop dropped, an open index signature, the export gone) turns it red`, !ready ? 'node_modules/.bin/tsc, @types/react or the built elements.d.ts and react.d.ts is missing: npm ci and npm run build' : `${real.slice(0, 4).join('; ')}${clashOk ? '' : '; an interface of a prop named for an HTMLElement member does not extend Omit<HTMLElement, …>'}${unmutated.length ? `; not red under: ${unmutated.join(', ')}` : ''}${sameList(mapTags(elementsText), wantTags) ? '' : `; the map holds ${mapTags(elementsText).length} tags, the index ${wantTags.length}`}${sameList(intrinsic(reactText), wantTags) ? '' : `; react.d.ts holds ${intrinsic(reactText).length}`}`);
  }
  // The type files in one program (L-304, the review of L-282; L-310): a page that types its JSX by the catalog's jsx.d.ts, its elements by the kit's elements.d.ts and React's by react.d.ts reads them together. elements.d.ts adds the kit's tags to HTMLElementTagNameMap, which jsx.d.ts maps its native tags over,
  // so an interface that extends that map and the kit's own types needs the kit's tags left out of the map (`Omit<Native, keyof Kit>`); with skipLibCheck off, tsc reports it as TS2320 in jsx.d.ts. Three cells (jsx.d.ts with elements.d.ts, react.d.ts with elements.d.ts, all three), each with a good file with no error and a bad file with exactly its one error;
  // the old line put back is red in the two cells that hold jsx.d.ts (react.d.ts holds no such line: its own mutation, a tag dropped from the React elements, is red in the cell that reads it).
  {
    const tscPath = at('node_modules/.bin/tsc'), reactTypes0 = at('node_modules/@types/react'), csstype = at('node_modules/csstype');
    const kitJsx = { jsx: 'react-jsx', jsxImportSource: '@affine-ui/kit' }, reactJsx = { jsx: 'react-jsx', jsxImportSource: 'react' };
    const goodKit = "const b = document.createElement('ui-button');\nb.variant = 'primary';\nconst u = document.createElement('ui-upload');\nconst files: File[] = [];\nu.value = files;\nexport const x = <ui-button variant=\"primary\" ref={(el) => { el.focus(); }}>Go</ui-button>;\nexport const y = <div title=\"t\"><ui-select value=\"a\" /></div>;\n";
    const goodReact = "const b = document.createElement('ui-button');\nb.variant = 'primary';\nexport const x = <ui-button variant=\"primary\">Go</ui-button>;\nexport const y = <div title=\"t\"><ui-select value=\"a\" /></div>;\n";
    const J = '@affine-ui/catalog/jsx.d.ts', E = '@affine-ui/kit/elements.d.ts', R = '@affine-ui/kit/react.d.ts';
    const cells = [
      { name: 'jsx.d.ts with elements.d.ts', types: [J, E], opts: kitJsx, good: goodKit },
      { name: 'react.d.ts with elements.d.ts', types: [E, R], opts: reactJsx, good: goodReact },
      { name: 'jsx.d.ts, elements.d.ts and react.d.ts', types: [J, E, R], opts: kitJsx, good: goodKit },
    ];
    const run = async (cell, patch) => {
      const tmp = await mkdtemp(join(tmpdir(), 'affine-both-'));
      try {
        for (const name of COPIED_PACKAGES) await cp(built[name].dir, join(tmp, 'node_modules', packageName(name)), { recursive: true });
        await cp(reactTypes0, join(tmp, 'node_modules/@types/react'), { recursive: true }); await cp(csstype, join(tmp, 'node_modules/csstype'), { recursive: true });
        if (patch) await patch(join(tmp, 'node_modules/@affine-ui'));
        const files = { 'both-good.tsx': cell.good, 'both-bad.tsx': 'export const z = <ui-selct />;\n' };
        for (const [f, text] of Object.entries(files)) await writeFile(join(tmp, f), text);
        await writeFile(join(tmp, 'tsconfig.json'), JSON.stringify({ compilerOptions: { strict: true, noEmit: true, moduleResolution: 'bundler', module: 'esnext', target: 'es2022', lib: ['es2022', 'dom'], types: cell.types, skipLibCheck: false, ...cell.opts }, files: Object.keys(files) }));
        const r = spawnSync(tscPath, ['-p', 'tsconfig.json', '--pretty', 'false'], { cwd: tmp, encoding: 'utf8', timeout: 120000 });
        if (r.error) return [`${cell.name}: tsc did not run: ${r.error.message}`];
        const errors = (r.stdout + r.stderr).split('\n').filter((l) => /^\S.*\(\d+,\d+\): error TS\d+/.test(l) || /^error TS\d+/.test(l));
        const problems = errors.filter((l) => !l.startsWith('both-bad.tsx(')).map((l) => `${cell.name}: ${l.slice(0, 160)}`);
        const bad = errors.filter((l) => l.startsWith('both-bad.tsx('));
        if (bad.length !== 1 || !bad[0].includes(' TS2339:') || !bad[0].includes('ui-selct')) problems.push(`${cell.name}: both-bad.tsx wanted one TS2339 naming ui-selct, got ${bad.length ? bad.join(' | ').slice(0, 160) : 'no error'}`);
        return problems;
      } finally { rmSync(tmp, { recursive: true, force: true }); }
    };
    const ready = existsSync(tscPath) && existsSync(reactTypes0) && existsSync(csstype);
    const OLD = 'interface IntrinsicElements extends Omit<Native, keyof Kit>, Kit {}';
    const oldForm = (nm) => async (dir) => { const f = join(dir, 'catalog/jsx.d.ts'), t = await readFile(f, 'utf8'); if (!t.includes(OLD)) throw new Error('jsx.d.ts no longer holds the line the fixture puts back'); await writeFile(f, t.replace(OLD, 'interface IntrinsicElements extends Native, Kit {}')); };
    const noSelect = async (dir) => { const f = join(dir, 'kit/react.d.ts'), t = await readFile(f, 'utf8'), out = t.replace(/^ {6}"ui-select": El<UiSelectElement, \{[\s\S]*?\n {6}\}>;\n/m, ''); if (out === t) throw new Error('react.d.ts no longer holds the ui-select entry the fixture drops'); await writeFile(f, out); };
    const reals = [], oldRed = [], dropRed = [];
    if (ready) for (const cell of cells) {
      reals.push(...await run(cell, null));
      oldRed.push([cell.name, (await run(cell, oldForm()).catch((e) => [`fixture: ${e.message}`])).some((l) => /TS2320/.test(l))]);
      dropRed.push([cell.name, (await run(cell, noSelect).catch((e) => [`fixture: ${e.message}`])).length > 0]);
    }
    const holdsJsx = (name) => cells.find((c) => c.name === name).types.includes(J), holdsReact = (name) => cells.find((c) => c.name === name).types.includes(R) && cells.find((c) => c.name === name).opts === reactJsx;
    const oldWrong = oldRed.filter(([n, red]) => red !== holdsJsx(n)).map(([n, red]) => `${n} ${red ? 'is red under the old line' : 'stays green under the old line'}`);
    const dropWrong = dropRed.filter(([n, red]) => red !== holdsReact(n)).map(([n, red]) => `${n} ${red ? 'is red with ui-select dropped from react.d.ts' : 'stays green with ui-select dropped from react.d.ts'}`);
    check(ready && !reals.length && !oldWrong.length && !dropWrong.length, `@affine-ui/catalog and @affine-ui/kit: the type files type-check in one program with skipLibCheck off, in three cells (jsx.d.ts with elements.d.ts, react.d.ts with elements.d.ts, all three), each a good file with no error and a bad one with exactly its one; the old line (\`extends Native, Kit\`, which 59 tags of the map made TS2320) put back is red in the two cells that hold jsx.d.ts and in no other, and a tag dropped from react.d.ts is red in the cell that reads React's JSX alone`, !ready ? 'node_modules/.bin/tsc, @types/react or csstype is missing: npm ci' : `${reals.slice(0, 3).join('; ')}${oldWrong.length ? `; ${oldWrong.join('; ')}` : ''}${dropWrong.length ? `; ${dropWrong.join('; ')}` : ''}`);
  }
  // The generated runtime and the history files (L-304, the review of L-282): the development runtime's jsxDEV is the production runtime's jsx (run in Node, not read as text), and each package's CHANGELOG.md holds one heading per news entry with its sentence.
  {
    const kitDir = built['kit'].dir;
    const probe = async (dev, prod) => { try { const d = await import(`${pathToFileURL(join(kitDir, dev)).href}?${Date.now()}`), r = await import(`${pathToFileURL(join(kitDir, prod)).href}?${Date.now()}`); return { dev: typeof d.jsxDEV === 'function' && d.jsxDEV === r.jsx, fragment: d.Fragment === r.Fragment, jsxs: typeof r.jsxs === 'function' && r.jsxs === r.jsx }; } catch (e) { return { error: e.message }; } };
    const run = await probe('jsx-dev-runtime.js', 'jsx-runtime.js');
    const { news } = await import(pathToFileURL(at('site/news.mjs')).href);
    const changelogProblems = (text, name) => [...(text.startsWith(`# Changelog of ${packageName(name)}\n`) ? [] : [`${name}: CHANGELOG.md does not start with its heading`]), ...news.filter((n) => !text.includes(`\n## ${n.version}\n\n${n.what}\n`)).map((n) => `${name}: CHANGELOG.md has no entry for ${n.version} with its sentence`)];
    const logs = {}; for (const name of PACKAGES) logs[name] = await readFile(join(built[name].dir, 'CHANGELOG.md'), 'utf8').catch(() => '');
    const realLogs = PACKAGES.flatMap((name) => changelogProblems(logs[name], name));
    const emptied = changelogProblems(logs['kit'].replace(/\n## [\s\S]*$/, '\n'), 'kit'), oneDropped = changelogProblems(logs['kit'].replace(/\n## 0\.40\.0\n\n[\s\S]*?(?=\n## |$)/, '\n'), 'kit');
    check(!run.error && run.dev && run.fragment && run.jsxs && !realLogs.length && news.length >= 2 && emptied.length >= news.length && oneDropped.length === 1, `@affine-ui/kit: the built jsx-dev-runtime.js's jsxDEV is jsx-runtime.js's jsx and its Fragment the same (imported in Node), jsxs is jsx; each package's CHANGELOG.md starts with its heading and holds a heading and the sentence of each of the ${news.length} entries of site/news.mjs (a fixture emptied, and one with an entry dropped, each name what is missing)`, `${run.error ?? JSON.stringify(run)}; ${realLogs.slice(0, 3).join('; ')}`);
  }
  // sideEffects, as the package's own consumer meets it (L-211): a bundler resolving `@affine-ui/kit/...` keeps a define import only where package.json says the file has effects; without the glob it bundles the import to nothing and the tag is never registered
  {
    const runtime = built['kit'];
    // Every define file the package holds, each bundled alone as a consumer's page would import it: the tag its own `define('tag', …)` names must be registered in the bundle (components, blocks, shells, private components, patterns with a define: all 60).
    const defineFiles = runtime.disk.filter((p) => p.endsWith('.define.js')).sort();
    const tagOf = async (f) => (/\bdefine\(\s*['"]([a-z][a-z0-9-]*)['"]/.exec(await readFile(join(runtime.dir, f), 'utf8')) ?? [])[1];
    const bundled = async (patch) => {
      const tmp = await mkdtemp(join(tmpdir(), 'affine-consumer-'));
      const out = {};
      try {
        await cp(runtime.dir, join(tmp, 'node_modules/@affine-ui/kit'), { recursive: true });
        if (patch) { const f = join(tmp, 'node_modules/@affine-ui/kit/package.json'); const pk = JSON.parse(await readFile(f, 'utf8')); patch(pk); await writeFile(f, JSON.stringify(pk)); }
        const es = await esbuild();
        // Every define file is an entry of one build, each bundled whole on its own (no splitting): 0.6 s, where a build apiece took 34 s one after another (D244). Should it fail, a build apiece names the file.
        const pages = [];
        for (const [k, f] of defineFiles.entries()) { pages.push(join(tmp, `page${k}.js`)); await writeFile(pages[k], `import '@affine-ui/kit/${f}';\n`); }
        const all = await es.build({ entryPoints: pages, bundle: true, write: false, format: 'esm', logLevel: 'silent', absWorkingDir: tmp, outdir: join(tmp, 'out') }).catch(() => null);
        const byName = new Map((all?.outputFiles ?? []).map((o) => [basename(o.path), o.text]));
        for (const [k, f] of defineFiles.entries()) {
          if (all && byName.has(`page${k}.js`)) { out[f] = byName.get(`page${k}.js`); continue; }
          const r = await es.build({ entryPoints: [pages[k]], bundle: true, write: false, format: 'esm', logLevel: 'silent', absWorkingDir: tmp }).catch((e) => ({ outputFiles: [{ text: `error: ${e.message}` }] }));
          out[f] = r.outputFiles[0].text;
        }
      } finally { rmSync(tmp, { recursive: true, force: true }); }
      return out;
    };
    const tags = Object.fromEntries(await Promise.all(defineFiles.map(async (f) => [f, await tagOf(f)])));
    // A tag is registered in a bundle when it calls customElements and names the tag, in either quote (the `&&` binds first: the old line let a bare mention of the tag count).
    const registers = (text, tag) => /customElements/.test(text) && (text.includes(`"${tag}"`) || text.includes(`'${tag}'`));
    const silent = (texts) => defineFiles.filter((f) => !tags[f] || !registers(texts[f], tags[f]));
    check(registers('customElements.define("ui-x", X)', 'ui-x') && registers("customElements.define('ui-x', X)", 'ui-x') && !registers('const tag = "ui-x"', 'ui-x') && !registers("const tag = 'ui-x'", 'ui-x') && !registers('customElements.define("ui-y", Y)', 'ui-x'), '@affine-ui/kit: a bundle registers a tag only when it calls customElements and names that tag (a bare mention of the tag, or another tag registered, does not count: fixtures)', 'the registers rule of the sideEffects line is wrong: `&&` and `||` need their parentheses');
    // The two patches fixtures make to package.json's sideEffects; a package whose sideEffects is not a list (true, missing) is a FAIL line below, not a TypeError that ends the check.
    const effects = (pk) => (Array.isArray(pk.sideEffects) ? pk.sideEffects : []);
    const narrow = (pk) => { pk.sideEffects = effects(pk).map((g) => (/define/.test(g) ? './components/**/*.define.js' : g)); }, drop = (pk) => { pk.sideEffects = effects(pk).filter((g) => !/define/.test(g)); };
    const notAList = [true, undefined, 'x', {}].map((v) => { const pk = { sideEffects: v }; try { narrow(pk); drop(pk); return Array.isArray(pk.sideEffects); } catch { return false; } });
    const real = await bundled(null), narrowed = await bundled(narrow), noGlob = await bundled(drop);
    check(notAList.every(Boolean) && Array.isArray(runtime.pkg.sideEffects), '@affine-ui/kit: the sideEffects patches of the next line take a package.json whose sideEffects is not a list (true, missing, a string, an object) without throwing, and the built one is a list (fixtures)', `the built package.json has sideEffects ${JSON.stringify(runtime.pkg.sideEffects)}, which is not a list${notAList.every(Boolean) ? '' : '; a patch threw on a non-list'}`);
    const kinds = new Set(defineFiles.map((f) => f.split('/')[0]));
    check(defineFiles.length > 50 && ['components', 'blocks', 'shells'].every((k) => kinds.has(k)) && !silent(real).length && silent(narrowed).length > 0 && silent(noGlob).length === defineFiles.length, `@affine-ui/kit: a bundler that resolves each of the ${defineFiles.length} define files (${[...kinds].join(', ')}) through the built package.json keeps the import and registers its tag, and one whose sideEffects lacks the define glob, or is narrowed to ./components/, bundles some or all of them to nothing (fixtures)`, `${silent(real).length ? `no tag registered by ${silent(real).slice(0, 4).join(', ')}: sideEffects in packages/kit/package.json lacks ./**/*.define.js` : `the fixtures left the tags registered (${silent(narrowed).length} lost with the glob narrowed, ${silent(noGlob).length} with it gone), so the line cannot fail`}`);
    // The icon's module transport (issue #1): the built icon.js holds only the one import( form a bundler leaves alone, and the icon's define bundle keeps an import( to run.
    const GOOD = 'import(/* @vite-ignore */ /* webpackIgnore: true */ spec)';
    const iconFixtures = [['a template literal', 'import(/* @vite-ignore */ /* webpackIgnore: true */ `x/${n}.js`)'], ['import.meta', `${GOOD}; new URL('./x', import.meta.url)`], ['import.meta after a try', `${GOOD}; try { f(); } catch {} new URL('./x', import.meta.url)`], ['import.meta in a try whose block holds a brace', `${GOOD}; try { if (a) { new URL('./x', import.meta.url); } } catch {}`], ['no webpackIgnore comment', 'import(/* @vite-ignore */ spec)'], ['no vite-ignore comment', 'import(/* webpackIgnore: true */ spec)'], ['a string literal', 'import(/* @vite-ignore */ /* webpackIgnore: true */ "x.js")'], ['a good import beside a bad one', `${GOOD}; import(other)`], ['the good form only in a comment', `// ${GOOD}\nimport(other)`]];
    const iconBad = iconFixtures.filter(([, text]) => !iconImportProblems(text).length).map(([what]) => what);
    check(!iconBad.length && !iconImportProblems(`${GOOD}.then(() => 1);`).length && !iconImportProblems('const x = 1;').length && !iconImportProblems(`${GOOD}; const u = (() => { try { return new URL('./x', import.meta.url).href; } catch { return ''; } })();`).length, `icon import rule: refuses a template literal, import.meta outside a try (bare, after a try, in a try block that holds a brace), a missing webpackIgnore or vite-ignore comment, a string literal, a good import beside a bad one and the good form only in a comment, and accepts the good form and import.meta inside a try, on fixtures`, `not refused: ${iconBad.join(', ')}`);
    const iconFile = join(runtime.dir, 'components/icon/icon.js');
    check(!iconImportProblems(await readFile(iconFile, 'utf8')).length, '@affine-ui/kit: the built components/icon/icon.js reads import.meta only inside a try and every import( in it is import(/* @vite-ignore */ /* webpackIgnore: true */ <identifier>)', iconImportProblems(await readFile(iconFile, 'utf8')).join('; '));
    const keepsImport = (text) => /\bimport\s*\(/.test(text ?? '');
    check(keepsImport(real['components/icon/icon.define.js']) && !keepsImport('const a = 1;\nexport {};'), 'the esbuild bundle of icon.define.js keeps a runtime import( (a bundle with none is refused, on fixtures)', 'the bundle of components/icon/icon.define.js holds no import(: a bundler rewrote the icon module transport');
  }
  // The tokens as DTCG JSON (L-285, D172): light.tokens.json and dark.tokens.json in the built tokens package. Each line has its oracle apart from the generator: the format's own rules (dtcgProblems, with a break each),
  // the system files' own properties (declaredProps of the three built stylesheets), and the colour source's own digits (tokens/color/source/radix/*.json, the text of each `css`). The lengths against getComputedStyle are the browser's line.
  {
    const dir = at(PACKAGES_DIR, 'tokens'), schemes = ['light', 'dark'];
    const docs = {}, texts = {};
    for (const s of schemes) { texts[s] = await readFile(join(dir, `${s}.tokens.json`), 'utf8').catch(() => ''); try { docs[s] = JSON.parse(texts[s]); } catch { docs[s] = null; } }
    const fresh = await Promise.all(schemes.map(async (s) => JSON.stringify(dtcgDocument(await tokenGroups(), s), null, 2) + '\n'));
    const clone = (o) => JSON.parse(JSON.stringify(o));
    const tryProblems = (d) => { try { return dtcgProblems(d); } catch (e) { return [`threw ${e.message}`]; } };
    // 1. the format: each file is valid, each reference resolves and keeps its type; every break below is seen alone
    {
      const sound = schemes.map((s) => (docs[s] ? tryProblems(docs[s]) : [`${s}.tokens.json is not JSON`]));
      const base = docs.light ? clone(docs.light) : { control: {} };
      const edit = (f) => { const d = clone(base); f(d); return d; };
      const first = (g) => Object.entries(base[g]).find(([, t]) => t.$type === 'dimension')?.[0], ref = Object.entries(base.color).find(([, t]) => typeof t.$value === 'string')?.[0], oklch = Object.entries(base.color).find(([, t]) => t.$value?.colorSpace === 'oklch')?.[0];
      const g0 = first('control');
      const breaks = [
        ['an em unit', edit((d) => { d.control[g0].$value.unit = 'em'; }), /unit px or rem/],
        ['a dimension with no unit', edit((d) => { delete d.control[g0].$value.unit; }), /not \{ value, unit \}/],
        ['a dangling reference', edit((d) => { d.color[ref].$value = '{color.no-such-step}'; }), /names no token/],
        ['a reference loop', edit((d) => { d.color[ref].$value = `{color.${ref}}`; }), /loops/],
        ['a reference to a token of another type', edit((d) => { d.color[ref].$value = `{control.${g0}}`; }), /reaches control\./],
        ['a hue of 360', edit((d) => { d.color[oklch].$value.components[2] = 360; }), /OKLCH is L 0 to 1/],
        ['a name with a period', edit((d) => { d.control['a.b'] = d.control[g0]; }), /a name has/],
        ['a token with no type', edit((d) => { delete d.control[g0].$type; }), /is not a type this export uses/],
        ['a hex fallback left as a number', edit((d) => { d.color[oklch].$value.alpha = 2; }), /alpha is a number/],
        ['a duration in em', edit((d) => { d.motion.duration.$value.unit = 'em'; }), /unit ms or s/],
        ['a cubicBezier with x of 2', edit((d) => { d.motion.easing.$value[2] = 2; }), /x from 0 to 1/],
        ['a token property the format does not have', edit((d) => { d.control[g0].$unit = 'px'; }), /no property of a token/],
      ];
      const missed = breaks.filter(([, d, say]) => !tryProblems(d).some((p) => say.test(p))).map(([what]) => what);
      check(sound.every((p) => !p.length) && !missed.length && dtcgTokens(docs.light ?? {}).size > 300, `@affine-ui/tokens: light.tokens.json and dark.tokens.json hold only what the DTCG Format and Color modules 2025.10 allow (${breaks.length} breaks of a sound file each fail: ${breaks.map(([w]) => w).join(', ')}): a value object per type, no em, each reference to a token of its own type, no loop`, sound.flat().slice(0, 3).join(' | ') || (missed.length ? `the format rule does not see: ${missed.join(', ')}` : 'too few tokens'));
    }
    // 2. what each file is built from: the groups again, byte for byte (the build writes the file; a second derivation must agree), and the two files differ only where a scheme does
    {
      const strip = (d) => { const c = clone(d); delete c.$extensions[DTCG_KEY].scheme; delete c.$extensions[DTCG_KEY].css; delete c.$description; for (const [k, v] of Object.entries(c)) if (!k.startsWith('$')) for (const [n, t] of Object.entries(v)) if (t.$type === 'color' || typeof t.$value === 'string') delete v[n]; return c; };
      const same_ = docs.light && docs.dark && JSON.stringify(strip(docs.light)) === JSON.stringify(strip(docs.dark));
      check(texts.light === fresh[0] && texts.dark === fresh[1] && texts.light.endsWith('}\n') && same_ && Object.keys(docs.light?.$extensions?.[DTCG_KEY]?.resolvedAt ?? {}).join() === 'F,tier,theme,material' && docs.light.$extensions[DTCG_KEY].resolvedAt.F.value === DTCG_F, `@affine-ui/tokens: each DTCG file is its scheme's document from the manifests, byte for byte, and the two differ only in the colours and the root's scheme and css, never in a length (F = ${DTCG_F}px, product tier, no theme, Flat, written in the root's $extensions)`, texts.light === fresh[0] ? 'the dark file or the shared tokens differ' : `${PACKAGES_DIR}/tokens/light.tokens.json is not what dtcgDocument writes: run npm run build`);
    }
    // 3. the names: every property of the three system files is a token, a css entry or a listed exclusion, once
    {
      const declared = new Set();
      for (const f of ['geometry', 'color', 'motion']) for (const n of declaredProps(await read('tokens', `tokens.${f}.css`))) declared.add(n);
      const partition = (doc, declaredSet) => {
        const toks = [...dtcgTokens(doc).keys()].map((p) => ({ path: p, name: p === 'control.F' ? '--F' : `--${p.replace('.', '-')}` }));
        const cssNames = Object.keys(doc.$extensions?.[DTCG_KEY]?.css ?? {});
        const excluded = [...declaredSet].filter((n) => DTCG_EXCLUDES.some((x) => n.startsWith(x.prefix)));
        const all = [...toks.map((t) => t.name), ...cssNames, ...excluded], seen = new Set(), twice = [];
        for (const n of all) { if (seen.has(n)) twice.push(n); seen.add(n); }
        const inNone = [...declaredSet].filter((n) => !seen.has(n)), notDeclared = [...seen].filter((n) => !declaredSet.has(n));
        const badPath = toks.filter((t) => t.path.split('.').length !== 2 || t.path.includes('..')).map((t) => t.path);
        return { twice, inNone, notDeclared, badPath, n: seen.size };
      };
      const real = schemes.map((s) => (docs[s] ? partition(docs[s], declared) : { twice: ['not JSON'], inNone: [], notDeclared: [], badPath: [] }));
      const bent = (f) => { const d = clone(docs.light), set = new Set(declared); f(d, set); return partition(d, set); };
      const addsOne = bent((d, set) => set.add('--zz-new-token'));
      const dropsOne = bent((d) => { delete d.control.height; });
      const twiceOne = bent((d) => { d.$extensions[DTCG_KEY].css['--control-slot'] = '1px'; });
      const phantom = bent((d) => { d.control['not-a-property'] = d.control.slot; });
      const ok = real.every((r) => !r.twice.length && !r.inNone.length && !r.notDeclared.length && !r.badPath.length);
      check(ok && addsOne.inNone.includes('--zz-new-token') && dropsOne.inNone.includes('--control-height') && twiceOne.twice.includes('--control-slot') && phantom.notDeclared.includes('--control-not-a-property'), `@affine-ui/tokens: the token names are the system files' own properties (tokens.geometry.css, tokens.color.css, tokens.motion.css: ${declared.size}), each a token at <group>.<name>, a css entry of the root's $extensions or a listed exclusion (${DTCG_EXCLUDES.map((x) => x.prefix + '*').join(', ')}), none twice and none lacking; a new property, a dropped token, a token also listed as css and a token no stylesheet declares each fail`, real.map((r, i) => `${schemes[i]}: twice ${r.twice.slice(0, 3)} / in none ${r.inNone.slice(0, 3)} / not declared ${r.notDeclared.slice(0, 3)} / path ${r.badPath.slice(0, 3)}`).join(' | '));
    }
    // 4. the colours: each step's components are the source file's digits, text for text (no conversion, no hex), and each role is a reference to what the built stylesheet points it at
    {
      const src = await colorSource(), nums = (css) => [...css.matchAll(/-?\d*\.?\d+(?:e[+-]?\d+)?/g)].map((m) => m[0]);
      const mismatches = (doc, scheme) => {
        const bad = []; let steps = 0;
        const node = doc.color ?? {};
        for (const [scale, fams] of Object.entries(colorScales)) {
          const fam = fams[scheme === 'light' ? 0 : 1];
          for (let n = 1; n <= 12; n++) for (const [key, name] of [[`steps/${n}`, `${scale}-${n}`], [`alpha/a${n}`, `${scale}-a${n}`]]) {
            const [group, step] = key.split('/'), css = src[fam]?.[group]?.[step]?.[scheme]?.css, v = node[name]?.$value;
            steps++;
            if (!css || !v || typeof v !== 'object') { bad.push(`${name}: no value`); continue; }
            const want = nums(css), sp = group === 'steps' ? 'oklch' : 'srgb';
            if (!css.startsWith(group === 'steps' ? 'oklch(' : 'color(srgb ')) { bad.push(`${name}: the source is ${css}`); continue; }
            const got = [...v.components, ...(group === 'alpha' ? [v.alpha] : [])].map(String);
            if (v.colorSpace !== sp || got.join(' ') !== want.join(' ') || 'hex' in v) bad.push(`${name}: ${sp} ${got.join(' ')} is not the source's ${want.join(' ')}`);
          }
          const w = node[`${scale}-contrast`]?.$value;
          if (!(w?.colorSpace === 'srgb' && w.components.join() === '1,1,1')) bad.push(`${scale}-contrast is not white`);
        }
        return { bad, steps };
      };
      const css = await read('tokens/tokens.color.css'), roles = [...css.matchAll(/^\s*(--[\w-]+):\s*(?:light-dark\(var\((--[\w-]+)\),\s*var\((--[\w-]+)\)\)|var\((--[\w-]+)\))\s*;/gm)].map((m) => ({ name: m[1], light: m[2] ?? m[4], dark: m[3] ?? m[4] })).filter((r) => /^--color-/.test(r.name) && !/^--color-(neutral|accent|critical|warning|success|information)-(a?\d+|contrast)$/.test(r.name)); // the colour group's roles: the materials' paints and relief roles are not the colour group's
      const roleBad = (doc, scheme) => roles.filter((r) => { const t = doc.color?.[r.name.slice('--color-'.length)]; return !t || t.$value !== `{color.${r[scheme].slice('--color-'.length)}}`; }).map((r) => r.name);
      const real = schemes.map((s) => (docs[s] ? { ...mismatches(docs[s], s), roles: roleBad(docs[s], s) } : { bad: ['not JSON'], steps: 0, roles: [] }));
      const digit = clone(docs.light), a1 = digit.color['accent-4'].$value.components; a1[1] = Number((a1[1] + 0.0001).toFixed(4));
      const hexed = clone(docs.light); hexed.color['accent-4'].$value.hex = '#000000';
      const rolled = clone(docs.light); rolled.color['under-2'].$value = '{color.neutral-3}';
      check(real.every((r) => !r.bad.length && !r.roles.length && r.steps === 144) && roles.length > 20 && mismatches(digit, 'light').bad.length === 1 && mismatches(hexed, 'light').bad.length === 1 && roleBad(rolled, 'light').includes('--color-under-2'), `@affine-ui/tokens: in each file the 144 scale steps (the six scales' 1 to 12 and a1 to a12) keep the source file's own digits (OKLCH components, sRGB components and alpha, no hex, none rounded), and each of the ${roles.length} roles is a reference to the step the built stylesheet points it at in that scheme; one digit moved by 0.0001, a hex added and a role pointed elsewhere each fail`, real.flatMap((r) => [...r.bad, ...r.roles]).slice(0, 3).join(' | '));
    }
  }
  // @affine-ui/compose (D225, L-469): installed beside the catalog, the kit and the tokens as a project gets them, its bin runs by the link npm makes (node_modules/.bin), describes its commands,
  // replays the recorded checkout script, exports a page whose every address is a file of the built packages on the CDN at the version and that the validator passes, prints the same markup as the
  // repo's door, and serves the MCP door's four tools; without @affine-ui/catalog installed it cannot run (the dependency is real)
  {
    const C = built['compose'];
    const install = async (names) => {
      const tmp = await mkdtemp(join(tmpdir(), 'affine-compose-'));
      for (const n of names) if (built[n]) await cp(built[n].dir, join(tmp, 'node_modules/@affine-ui', n), { recursive: true });
      const bin = join(tmp, 'node_modules/.bin/affine-ui-compose');
      await mkdir(dirname(bin), { recursive: true });
      const target = C?.pkg?.bin?.['affine-ui-compose'];
      if (target) { symlinkSync(join('..', '@affine-ui/compose', target), bin); chmodSync(join(tmp, 'node_modules/@affine-ui/compose', target), 0o755); }
      return { tmp, bin };
    };
    const runBin = (bin, args, input, cwd) => spawnSync(bin, args, { cwd, input, encoding: 'utf8', timeout: 60000, env: { ...process.env, PATH: `${dirname(process.execPath)}:${process.env.PATH}` } });
    const script = await read('compose/test/checkout.script.txt');
    const body = (html) => /<body>([\s\S]*)<\/body>/.exec(html ?? '')?.[1] ?? '';
    const got = {};
    if (C && existsSync(C.dir)) {
      const { tmp, bin } = await install(['tokens', 'kit', 'catalog', 'compose']);
      try {
        got.describe = runBin(bin, ['describe'], '', tmp);
        got.replay = runBin(bin, ['design.json', '-'], script, tmp);
        got.export = runBin(bin, ['design.json', 'export @checkout'], '', tmp);
        const init = { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'check', version: '1' } } };
        const list = { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} };
        got.mcp = runBin(bin, ['design.json', 'mcp'], `${JSON.stringify(init)}\n${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n${JSON.stringify(list)}\n`, tmp);
      } finally { rmSync(tmp, { recursive: true, force: true }); }
      const { tmp: lone, bin: loneBin } = await install(['compose']);
      try { got.alone = runBin(loneBin, ['describe'], '', lone); } finally { rmSync(lone, { recursive: true, force: true }); }
    }
    // the repo's own door on the same script, for the markup the two must share
    const repoTmp = await mkdtemp(join(tmpdir(), 'affine-compose-repo-'));
    let repoExport;
    try {
      const cliPath = at('compose/doors/cli.mjs');
      spawnSync(process.execPath, [cliPath, join(repoTmp, 'design.json'), '-'], { input: script, encoding: 'utf8' });
      repoExport = spawnSync(process.execPath, [cliPath, join(repoTmp, 'design.json'), 'export @checkout'], { encoding: 'utf8' });
    } finally { rmSync(repoTmp, { recursive: true, force: true }); }
    const page = got.export?.stdout ?? '';
    const addresses = [...page.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
    const notCdn = addresses.filter((a) => !a.startsWith(`https://cdn.jsdelivr.net/npm/@affine-ui/`));
    const { cdnProblems } = await import('./readme-rules.mjs');
    const unresolved = cdnProblems(addresses.join('\n'), version, built);
    const pageErrors = page ? validate(page, JSON.parse(await readFile(join(built.catalog.dir, 'catalog.json'), 'utf8'))).errors.map((e) => `${e.id}: ${e.message}`) : ['no page'];
    const tools = (() => { try { return got.mcp.stdout.split('\n').filter(Boolean).map((l) => JSON.parse(l)).find((m) => m.id === 2)?.result?.tools?.map((t) => t.name) ?? []; } catch { return []; } })();
    const faults = [
      ...(!C ? ['no built package dist/packages/compose'] : []),
      ...(C && C.pkg.name !== '@affine-ui/compose' ? [`its name is ${C.pkg.name}`] : []),
      ...(C && !['catalog', 'kit'].every((n) => C.pkg.dependencies?.[`@affine-ui/${n}`] === version) ? ['it does not depend on @affine-ui/catalog and @affine-ui/kit at the version'] : []),
      ...(got.describe?.status !== 0 || !/\badd\b/.test(got.describe?.stdout ?? '') ? [`describe by the .bin link: exit ${got.describe?.status} ${(got.describe?.stderr ?? '').slice(0, 200)}`] : []),
      ...(got.replay?.status !== 0 ? [`the checkout script: exit ${got.replay?.status} ${(got.replay?.stderr ?? '').slice(0, 200)}`] : []),
      ...(got.export?.status !== 0 ? [`export: exit ${got.export?.status} ${(got.export?.stderr ?? '').slice(0, 200)}`] : []),
      ...(addresses.length < 5 || notCdn.length ? [`the page's addresses are not all on the CDN: ${notCdn.slice(0, 3).join(', ') || `only ${addresses.length}`}`] : []),
      ...unresolved.map((p) => `the page: ${p}`),
      ...pageErrors.map((e) => `the page does not validate: ${e}`),
      ...(!repoExport || repoExport.status !== 0 || body(repoExport.stdout) !== body(page) || !body(page).trim() ? ['the page\'s markup is not the repo door\'s for the same script'] : []),
      ...(JSON.stringify([...tools].sort()) !== JSON.stringify(['describe', 'edit', 'plan', 'read']) ? [`the MCP door lists ${tools.join(', ') || 'no tools'}: ${(got.mcp?.stderr ?? '').slice(0, 200)}`] : []),
      ...(got.alone && got.alone.status === 0 ? ['without @affine-ui/catalog installed it still ran: the dependency is not real'] : []),
    ];
    check(!faults.length, `@affine-ui/compose: installed with the catalog, the kit and the tokens, its bin affine-ui-compose runs by its .bin link: describe, the recorded checkout script, an export whose ${addresses.length} addresses are files of the built packages on the CDN at ${version} and whose page passes the validator with the repo door's markup, and the MCP door's four tools; installed alone it cannot run`, faults.join('; '));
  }
  // the catalog package: its registries import from their own folder, and its validator bin runs on a sample and a counter-example
  {
    const cat = built['catalog'];
    const runNode = (args, input, cwd = cat.dir) => spawnSync(process.execPath, args, { cwd, input, encoding: 'utf8' });
    const good = runNode(['bin/validate.mjs', '--fragment', '-'], '<ui-button>Save</ui-button>'), badRun = runNode(['bin/validate.mjs', '--fragment', '-'], '<ui-nothing></ui-nothing>');
    const alone = await mkdtemp(join(tmpdir(), 'affine-bin-'));
    let noCatalog;
    try { await mkdir(join(alone, 'bin')); await cp(join(cat.dir, 'bin/validate.mjs'), join(alone, 'bin/validate.mjs')); noCatalog = runNode(['bin/validate.mjs', '--fragment', '-'], '<ui-button>Save</ui-button>', alone); } finally { rmSync(alone, { recursive: true, force: true }); }
    check(good.status === 0 && /0 errors/.test(good.stdout) && /catalog\.json/.test(good.stdout) && badRun.status === 1 && /unknown-tag/.test(badRun.stdout) && noCatalog.status === 2, '@affine-ui/catalog: bin/validate.mjs, run from the package folder, passes a button (exit 0), refuses an unknown tag (exit 1, unknown-tag) and, with no catalog.json beside it, cannot run (exit 2)', `exits ${good.status}, ${badRun.status}, ${noCatalog.status}; ${good.stdout.split('\n')[0]}; ${badRun.stdout.split('\n')[0]}`);
    // --json, of the repo's validator and of the bin (scripts/test/validate-json.test.mjs)
    {
      const t = spawnSync(process.execPath, ['--test', '--test-reporter=tap', at('scripts/test/validate-json.test.mjs')], { encoding: 'utf8' });
      const passed = /^# pass (\d+)/m.exec(t.stdout)?.[1] ?? '0';
      check(t.status === 0 && passed !== '0', `affine-ui-validate --json: one JSON object whatever happens: each finding with its line, tag, rule and known fixes, the exit codes of the sentences, and why it could not run (${passed} Node tests)`, `node --test scripts/test/validate-json.test.mjs: ${(t.stdout + t.stderr).split('\n').filter((l) => /not ok|Error|assert/.test(l)).slice(0, 6).join('; ')}`);
    }
    // The installed bin's own messages (L-212): no --fresh, no lib.mjs path, a catalog that is not JSON is said so; the repo's validator is unchanged.
    {
      const alone = await mkdtemp(join(tmpdir(), 'affine-binmsg-'));
      try {
        await mkdir(join(alone, 'bin')); await cp(join(cat.dir, 'bin/validate.mjs'), join(alone, 'bin/validate.mjs'));
        const run = (args) => runNode(['bin/validate.mjs', ...args], '<ui-button>Save</ui-button>', alone);
        const fresh = run(['--fragment', '--fresh', '-']), none = run(['--fragment', '-']);
        await writeFile(join(alone, 'catalog.json'), '{ not json');
        const junk = run(['--fragment', '-']);
        const repoFresh = spawnSync(process.execPath, [at('scripts/validate.mjs'), '--fragment', '--fresh', '-'], { cwd: root, input: '<ui-button>Save</ui-button>', encoding: 'utf8' });
        const said = (r, text) => r.status === 2 && r.stdout.includes(text);
        check(said(fresh, 'affine-ui-validate has no --fresh: it reads catalog.json beside bin/') && said(none, 'cannot read the catalog: catalog.json is missing beside bin/. Reinstall @affine-ui/catalog.') && !/lib\.mjs/.test(none.stdout) && said(junk, 'cannot read the catalog: catalog.json is not valid JSON') && repoFresh.status === 0 && /the manifests\)/.test(repoFresh.stdout), '@affine-ui/catalog: the installed bin says "no --fresh" for --fresh, "catalog.json is missing beside bin/" for a missing catalog (no lib.mjs path) and "is not valid JSON" for a broken one, each with exit 2, and the repo validator still reads the manifests for --fresh', `fresh ${fresh.status} ${fresh.stdout.slice(0, 120)}; missing ${none.status} ${none.stdout.slice(0, 160)}; broken ${junk.status} ${junk.stdout.slice(0, 120)}; repo --fresh ${repoFresh.status}`);
      } finally { rmSync(alone, { recursive: true, force: true }); }
    }
    // A catalog the bin cannot read, or that is not one (L-213): its own message, exit 2, never a stack or the repo's "Run npm run build".
    {
      const alone = await mkdtemp(join(tmpdir(), 'affine-bincat-'));
      try {
        await mkdir(join(alone, 'bin')); await cp(join(cat.dir, 'bin/validate.mjs'), join(alone, 'bin/validate.mjs'));
        const run = () => runNode(['bin/validate.mjs', '--fragment', '-'], '<ui-button>Save</ui-button>', alone), file = join(alone, 'catalog.json');
        const got = [];
        await mkdir(file); got.push(['a folder', run(), 'catalog.json beside bin/ cannot be read (EISDIR). Reinstall @affine-ui/catalog.']); rmSync(file, { recursive: true });
        await writeFile(file, '{}'); chmodSync(file, 0o000);
        if (process.getuid?.() !== 0) got.push(['an unreadable file', run(), 'catalog.json beside bin/ cannot be read (EACCES). Reinstall @affine-ui/catalog.']);
        chmodSync(file, 0o644);
        for (const body of ['null', '{}', '[]', '{"components":3}']) { await writeFile(file, body); got.push([`a catalog holding ${body}`, run(), 'catalog.json is not a catalog. Reinstall @affine-ui/catalog.']); }
        const bad = got.filter(([, r, text]) => !(r.status === 2 && r.stdout.includes(`cannot read the catalog: ${text}`) && !/npm run build|--fresh|at |Error/.test(r.stdout))).map(([what, r]) => `${what}: exit ${r.status} ${r.stdout.slice(0, 120)}`);
        check(!bad.length, `@affine-ui/catalog: the installed bin says "cannot be read (<code>)" for a catalog.json that is a folder or unreadable and "is not a catalog" for one holding null, {}, [] or no components list, each with exit 2 and no stack or build hint (${got.length} fixtures)`, bad.join('; '));
      } finally { rmSync(alone, { recursive: true, force: true }); }
    }
    // the bin runs as an executable (npm links a bin by its shebang and sets its mode), not only as `node bin/validate.mjs` (L-211)
    {
      const asBin = async (strip) => {
        const tmp = await mkdtemp(join(tmpdir(), 'affine-exec-'));
        try {
          await cp(cat.dir, tmp, { recursive: true });
          const f = join(tmp, 'bin/validate.mjs'), text = await readFile(f, 'utf8');
          if (strip) await writeFile(f, text.replace(/^#![^\n]*\n/, ''));
          chmodSync(f, 0o755);
          const r = spawnSync(f, ['--fragment', '-'], { cwd: tmp, input: '<ui-button>Save</ui-button>', encoding: 'utf8', env: { ...process.env, PATH: `${dirname(process.execPath)}:${process.env.PATH}` } });
          return { first: text.split('\n')[0], status: r.status, out: r.stdout, error: r.error?.code };
        } finally { rmSync(tmp, { recursive: true, force: true }); }
      };
      const real = await asBin(false), bare = await asBin(true);
      check(real.first === '#!/usr/bin/env node' && real.status === 0 && /0 errors/.test(real.out) && bare.status !== 0, '@affine-ui/catalog: bin/validate.mjs starts #!/usr/bin/env node and, made executable and run by its path, validates a button; without its first line it does not run (a fixture)', `first line "${real.first}", exit ${real.status} ${real.error ?? ''}; without the shebang exit ${bare.status}: put #!/usr/bin/env node first in scripts/validate.mjs`);
    }
    // The catalog package as a consumer gets it (L-208): both tarballs packed and installed into a scratch project, offline, so nothing here reads dist/packages/ or the repo's .ts. Every line below reads `inst`.
    const inst = await mkdtemp(join(tmpdir(), 'affine-installed-'));
    process.once('exit', () => rmSync(inst, { recursive: true, force: true })); // the examples section copies this install (S.installed), so it outlives this section
    const instRoot = join(inst, 'node_modules');
    let installError = '';
    try {
      const tarballs = [];
      for (const name of PACKAGES) {
        const p = spawnSync('npm', ['pack', built[name].dir, '--pack-destination', inst, '--ignore-scripts', '--json'], { encoding: 'utf8', maxBuffer: PACK_BUFFER });
        try { tarballs.push(join(inst, JSON.parse(p.stdout)[0].filename)); } catch { installError = `npm pack ${name}: ${(p.stderr || p.stdout).split('\n')[0]}`; }
      }
      if (!installError) {
        await writeFile(join(inst, 'package.json'), JSON.stringify({ name: 'scratch', private: true, type: 'module' }));
        const i = spawnSync('npm', ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--no-package-lock', ...tarballs], { cwd: inst, encoding: 'utf8', timeout: 180000 });
        if (i.status !== 0) installError = `npm install: ${(i.stderr || i.stdout).split('\n').find((l) => l.trim()) ?? 'failed'}`;
      }
      S.installed = installError ? { error: installError } : { dir: inst, tarballs };
      const inCat = (...p) => join(instRoot, '@affine-ui', 'catalog', ...p), inRun = (...p) => join(instRoot, '@affine-ui', 'kit', ...p), inTok = (...p) => join(instRoot, '@affine-ui', 'tokens', ...p);
      const readJson = async (...p) => JSON.parse(await readFile(inCat(...p), 'utf8'));
      const repoCat = JSON.parse(await read('kit/catalog.json'));
      const wanted = catalogEntries(repoCat);
      // 1. a subprocess in the scratch project: the validator through its export name, the data files through theirs, the way a consumer imports them
      const probe = installError ? { error: installError } : (() => {
        const code = "const v = await import('@affine-ui/catalog/bin/validate.mjs'); const t = (await import('@affine-ui/kit/core/loader.data.js')).default; const a = await import('@affine-ui/kit/core/a2ui.js'); const c = (await import('node:fs')).readFileSync(new URL(import.meta.resolve('@affine-ui/catalog/catalog.json'))); const cat = JSON.parse(c); const r = v.validate('<ui-button>Save</ui-button>', cat, { fragment: true }), bad = v.validate('<ui-nothing></ui-nothing>', cat, { fragment: true }); console.log(JSON.stringify({ exports: Object.keys(v).sort(), loader: Object.keys(t).length, adapter: Object.keys(a), errors: r.errors.length, badErrors: bad.errors.map((e) => e.id) }));";
        const r = spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd: inst, encoding: 'utf8' });
        try { return JSON.parse(r.stdout); } catch { return { error: (r.stderr || 'no output').split('\n').find((l) => l.trim()) ?? 'no output' }; }
      })();
      const installedFiles = installError ? [] : (await readdir(inCat(), { recursive: true, withFileTypes: true })).filter((e) => e.isFile()).map((e) => posix.join(posix.relative(inCat(), e.parentPath.split('\\').join('/')), e.name));
      const tsFiles = installedFiles.filter((p) => /\.(ts|mts|cts)$/.test(p) && p !== 'jsx.d.ts');
      check(!probe.error && !tsFiles.length && probe.exports.includes('parse') && probe.exports.includes('validate') && probe.exports.includes('report') && probe.errors === 0 && probe.badErrors.includes('unknown-tag') && probe.adapter.includes('createA2ui') && probe.loader > 55, `@affine-ui/catalog: installed from its tarball beside @affine-ui/kit (offline, in a scratch project) it holds no .ts file but the generated jsx.d.ts, and \`@affine-ui/catalog/validate\` imports in Node (${(probe.exports ?? []).join(', ')}), passes a button and refuses an unknown tag; \`@affine-ui/kit/core/loader.data.js\` (${probe.loader} tags) and \`@affine-ui/kit/core/a2ui.js\` import by their names`, probe.error ?? `${tsFiles.slice(0, 3).join(', ') || 'the probe disagreed'}: ${JSON.stringify(probe)}`);
      // 1b. the three packages as a consumer meets them (D137): the kit's exact dependency brought the tokens in; each export of the tokens resolves, by Node, to the file of that path; the catalog installed alone runs (its kit peer is optional)
      {
        const tokPkg = JSON.parse(await readFile(inTok('package.json'), 'utf8').catch(() => '{}'));
        const probeNode = (cwd, code) => spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd, encoding: 'utf8' });
        const sample = Object.keys(tokPkg.exports ?? {}).map((k) => (k.endsWith('/*') ? [k.replace('*', 'glass.css').replace('./groups/glass.css', './groups/control.css')] : [k])).flat();
        const got = installError ? { out: '' } : { out: probeNode(inst, `import { existsSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; const bad = []; for (const k of ${JSON.stringify(sample)}) { const u = import.meta.resolve('@affine-ui/tokens/' + k.slice(2)); if (!existsSync(fileURLToPath(u)) || !u.endsWith('/node_modules/@affine-ui/tokens/' + k.slice(2))) bad.push(k); } console.log(JSON.stringify({ n: ${sample.length}, bad }));`).stdout };
        let resolved = {}; try { resolved = JSON.parse(got.out); } catch { /* reported below */ }
        const kitDep = JSON.parse(await readFile(inRun('package.json'), 'utf8').catch(() => '{}')).dependencies ?? {};
        const alone = async (stripMeta) => {
          const dir = await mkdtemp(join(tmpdir(), 'affine-catalogalone-'));
          try {
            const src = stripMeta ? join(dir, 'src') : null;
            if (src) { await cp(built['catalog'].dir, src, { recursive: true }); const f = join(src, 'package.json'), pk = JSON.parse(await readFile(f, 'utf8')); delete pk.peerDependenciesMeta; await writeFile(f, JSON.stringify(pk)); }
            // the catalog tarball packed above is the unchanged package; only the copy without its optional-peer marker is packed again
            let tgz = stripMeta || installError ? null : tarballs[PACKAGES.indexOf('catalog')];
            if (!tgz) { const pack = spawnSync('npm', ['pack', src ?? built['catalog'].dir, '--pack-destination', dir, '--ignore-scripts', '--json'], { encoding: 'utf8', maxBuffer: PACK_BUFFER }); tgz = join(dir, JSON.parse(pack.stdout)[0].filename); }
            const use = join(dir, 'use');
            await mkdir(use); await writeFile(join(use, 'package.json'), JSON.stringify({ name: 'scratch', private: true, type: 'module' }));
            const i = spawnSync('npm', ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--no-package-lock', tgz], { cwd: use, encoding: 'utf8', timeout: 180000 });
            const hasKit = existsSync(join(use, 'node_modules/@affine-ui/kit'));
            const bin = i.status === 0 ? spawnSync(join(use, 'node_modules/.bin/affine-ui-validate'), ['--fragment', '-'], { input: '<ui-button>Save</ui-button>', encoding: 'utf8' }) : { status: null, stdout: '' };
            const mod = i.status === 0 ? probeNode(use, "const v = await import('@affine-ui/catalog/bin/validate.mjs'); console.log(typeof v.validate)") : { stdout: '' };
            return { installed: i.status === 0, hasKit, binOk: bin.status === 0 && /0 errors/.test(bin.stdout), modOk: mod.stdout.trim() === 'function' };
          } catch (e) { return { installed: false, hasKit: false, binOk: false, modOk: false, error: e.message }; } finally { rmSync(dir, { recursive: true, force: true }); }
        };
        const real = await alone(false), noMeta = await alone(true);
        check(!installError && resolved.n >= 8 && !(resolved.bad ?? ['x']).length && kitDep[packageName('tokens')] === version && existsSync(inTok('all.css')) && real.installed && !real.hasKit && real.binOk && real.modOk && !(noMeta.installed && !noMeta.hasKit), `@affine-ui/tokens: installed beside the kit (which depends on it at exactly ${version}) each of its ${resolved.n} exports, a wildcard by a sample, resolves in Node to the file of that path; @affine-ui/catalog installed alone, with no kit, runs its bin and imports its validator, and one packed without peerDependenciesMeta does not install alone (a fixture)`, installError || `${JSON.stringify(resolved)}; kit depends on ${JSON.stringify(kitDep)}; alone ${JSON.stringify(real)}; without the meta ${JSON.stringify(noMeta)}`);
      }
      // 1b-icons. the icons package as a consumer meets it (D223): Node imports a module through its export name and gets `d`, a weight icon.js does not draw is not exported, and registry.json names exactly the modules of each weight
      {
        const w = iconWeights(), list = [...new Set(Object.values(w))], sample = 'user';
        const code = `import { readdirSync, readFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; const out = { d: {}, names: {} };
          for (const w of ${JSON.stringify(list)}) { out.d[w] = (await import('@affine-ui/icons/' + w + '/${sample}.js')).d; out.names[w] = readdirSync(fileURLToPath(new URL('./' + w + '/', import.meta.resolve('@affine-ui/icons/registry.json')))).map((f) => f.replace(/\\.js$/, '')).sort(); }
          for (const [k, spec] of [['fill', '@affine-ui/icons/fill/${sample}.js'], ['svg', '@affine-ui/icons/bold/${sample}.svg']]) { try { await import(spec); out[k] = 'imported'; } catch (e) { out[k] = e.code; } }
          out.registry = JSON.parse(readFileSync(fileURLToPath(import.meta.resolve('@affine-ui/icons/registry.json')), 'utf8')); console.log(JSON.stringify(out));`;
        const r = installError ? { stdout: '', stderr: installError } : spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd: inst, encoding: 'utf8', maxBuffer: PACK_BUFFER });
        let got = null; try { got = JSON.parse(r.stdout); } catch { /* reported below */ }
        const want = Object.fromEntries(await Promise.all(list.map(async (x) => [x, pathData(await readFile(at('node_modules/@phosphor-icons/core/assets', x, assetFile(sample, x)), 'utf8'))])));
        const consumerProblems = (g) => !g ? [`the probe printed no JSON: ${(r.stderr || r.stdout).split('\n').find((l) => l.trim()) ?? 'nothing'}`] : [
          ...list.filter((x) => g.d?.[x] !== want[x]).map((x) => `@affine-ui/icons/${x}/${sample}.js does not export the path data of ${x}`),
          ...(new Set(Object.values(g.d ?? {})).size === list.length ? [] : ['the weights of one icon give the same path data']),
          ...(g.fill === 'ERR_PACKAGE_PATH_NOT_EXPORTED' ? [] : [`a weight icon.js does not draw resolves (${g.fill})`]),
          ...(g.svg === 'ERR_MODULE_NOT_FOUND' ? [] : [`an SVG path resolves to a file (${g.svg})`]),
          ...list.filter((x) => JSON.stringify(g.names?.[x]) !== JSON.stringify(g.registry?.names)).map((x) => `registry.json names are not the files of ${x}/`),
        ];
        const clone = () => JSON.parse(JSON.stringify(got ?? {}));
        const fx = [['no probe', consumerProblems(null)], ['a weight with another weight\'s path data', consumerProblems({ ...clone(), d: { ...got?.d, light: got?.d?.bold } })], ['the fill weight exported', consumerProblems({ ...clone(), fill: 'imported' })], ['an SVG exported', consumerProblems({ ...clone(), svg: 'imported' })], ['a registry missing a name', consumerProblems({ ...clone(), registry: { ...got?.registry, names: (got?.registry?.names ?? []).slice(1) } })], ['a file the registry lacks', consumerProblems({ ...clone(), names: { ...got?.names, regular: [...(got?.names?.regular ?? []), 'zzz'] } })]].filter(([, p]) => !p.length).map(([x]) => x);
        const real = consumerProblems(got);
        check(!installError && !real.length && got?.registry?.names?.length > 1000, `@affine-ui/icons: installed from its tarball, Node imports @affine-ui/icons/<weight>/${sample}.js for ${list.join(', ')} by its export name and gets \`d\`, the path data of the Phosphor file (three different values); a weight icon.js does not draw is not exported (ERR_PACKAGE_PATH_NOT_EXPORTED) and an SVG path is no file (ERR_MODULE_NOT_FOUND); registry.json's ${got?.registry?.names?.length ?? 0} names are the files of each weight's folder`, real.slice(0, 5).join('; '));
        check(!fx.length, '@affine-ui/icons: the consumer rule refuses no probe, one weight with another\'s path data, the fill weight exported, an SVG exported, a registry missing a name and a file the registry lacks (6 fixtures), on fixtures', fx.map((x) => `not caught: ${x}`).join('; '));
      }
      // 1c. the tokens' bin (D171): `affine-ui-theme`, run from the scratch install by its name, writes what the repo's own theme path writes for the same change set, and refuses what that path or the theme rules refuse
      {
        const tokGroups = await tokenGroups();
        const sound = { $schema: 'jig.changeset/1', base: { version }, context: { theme: 'affine' }, changes: [{ path: 'a', home: 'tokens/control/control.css --control-slot-slope', from: 2, to: 3 }, { path: 'b', home: 'tokens/elevation/elevation.css --elevation-ratio', from: 2, to: 3 }, { path: 'c', home: 'tokens/control/control.css --control-border', from: 1, to: 2 }, { path: 'd', home: 'tokens/motion/motion.css --motion-easing', from: 'ease', to: 'linear' }, { path: 'e', home: 'tokens/control/control.css --control-slot-offset', from: -8, to: -6 }], overrides: [], note: 'Roomier controls' };
        const scratch = await mkdtemp(join(tmpdir(), 'affine-themebin-'));
        const runBin = (bin, set, args = ['--id', 'mine'], raw = null) => {
          const f = join(scratch, 'set.json'); writeFileSync(f, raw ?? JSON.stringify(set));
          const r = spawnSync(bin, [f, ...args], { encoding: 'utf8', env: { ...process.env, PATH: `${dirname(process.execPath)}:${process.env.PATH}` } });
          return { status: r.status, out: r.stdout ?? '', err: r.stderr ?? '', error: r.error?.code };
        };
        try {
          const installed = join(instRoot, '.bin', 'affine-ui-theme'), shipped = inTok('bin/theme.mjs');
          const first = installError ? '' : (await readFile(shipped, 'utf8')).split('\n')[0];
          const got = installError ? { status: null, out: '', err: installError } : runBin(installed, sound);
          // The repo's own path: the same set as a theme (themeFromChangeSet) and its stylesheet (themeCss). Only the header's first sentence is the bin's; every byte after it is the repo's.
          const own = themeCss(themeFromChangeSet(sound, { id: 'mine', name: 'mine', sentence: 'A theme of your own, made from a jig change set.' }, tokGroups, []), { groups: tokGroups, src: null });
          const after = (css) => css.slice(css.indexOf('\n   Link it after'));
          const equal = got.out === got.out.trim() + '\n' && after(got.out) === after(own) && got.out.startsWith('/* GENERATED by affine-ui-theme ') && /--elevation-h3: /.test(got.out) && /--control-slot-slope: 3;/.test(got.out);
          // the break: a changed default in the shipped data is a different bin, and must not agree with the repo (a copy of the package, one default edited)
          const bent = join(scratch, 'bent'); await mkdir(join(bent, 'bin'), { recursive: true });
          const text = await readFile(shipped, 'utf8').catch(() => ''), edited = text.replace(/("name": "--control-slot-slope",\s*"default": )"2"/, '$1"5"');
          await writeFile(join(bent, 'bin/theme.mjs'), edited); chmodSync(join(bent, 'bin/theme.mjs'), 0o755); await cp(inTok('package.json'), join(bent, 'package.json'));
          const bentRun = runBin(join(bent, 'bin/theme.mjs'), sound), bentMoved = edited !== text;
          check(!installError && first === '#!/usr/bin/env node' && got.status === 0 && equal && bentMoved && bentRun.status === 1 && /was 2, and in these tokens it is 5/.test(bentRun.err), `@affine-ui/tokens: \`affine-ui-theme\`, run from the scratch install by its name, writes the repo's own theme stylesheet for a change set (a number, a px, a keyword and an elevation constant, with the casts again), every byte after its header's first sentence equal to \`themeCss\` of \`themeFromChangeSet\`; a copy whose default of --control-slot-slope is edited refuses the same set (a fixture)`, `${first}; exit ${got.status} ${got.error ?? ''} ${got.err.split('\n')[0]}; ${equal ? '' : 'the output differs from the repo\'s'}; edited copy: ${bentMoved ? `exit ${bentRun.status} ${bentRun.err.split('\n')[0]}` : 'the fixture did not edit the data'}`);
          // refusals: each sound twin with one break exits 1 with its sentence; the sound set exits 0
          const withChange = (c) => ({ ...sound, changes: [...sound.changes, c] }), base = (o) => ({ ...sound, ...o });
          const cases = [
            ['another base version', base({ base: { version: '0.0.1' } }), 'was made against version 0.0.1'],
            ['no base version', base({ base: {} }), 'a base with no version'],
            ['a set made under another theme', base({ context: { theme: 'glass' } }), 'under Affine'],
            ['a wrong from', withChange({ path: 'w', home: 'tokens/control/control.css --control-slot-slope', from: 9, to: 4 }), 'says --control-slot-slope was 9, and in these tokens it is 2'],
            ['no from', withChange({ path: 'w', home: 'tokens/control/control.css --radius-slope', to: 4 }), 'has no from'],
            ['overrides', base({ overrides: [{ target: 'x', to: 1 }] }), 'pins 1 derived values'],
            ['no note', base({ note: '' }), 'give a reason'],
            ['a home that names no constant', withChange({ path: 'w', home: 'tokens/control/control.css --no-such', from: 1, to: 2 }), 'names no constant'],
            ['a home that names no constant, with only a home, as the README writes it', withChange({ home: 'tokens/control/control.css --no-such', from: 1, to: 2 }), 'the change --no-such: its home'],
            ['a derived token', withChange({ path: 'w', home: 'tokens/control/control.css --control-height', from: 1, to: 2 }), 'names no constant'],
            ['a value of another kind (themeProblems)', withChange({ path: 'w', home: 'tokens/control/control.css --radius-slope', from: 1, to: 'wide' }), 'the system accepts'],
            ['a colour constant (themeProblems)', withChange({ path: 'w', home: 'tokens/color/color.css --color-neutral-1', from: tokGroups.find((g) => g.id === 'color').constants.find((c) => c.name === '--color-neutral-1').default, to: 'red' }), 'colour group'],
          ];
          const ran = cases.map(([what, set, say]) => [what, say, runBin(installed, set)]);
          const noId = runBin(installed, sound, []), emptyId = runBin(installed, sound, ['--id', 'Not An Id']), twice = runBin(installed, sound, ['--id', 'affine']), junk = runBin(installed, null, ['--id', 'mine'], '{ not json'), flag = runBin(installed, sound, ['--id', 'mine', '--nope']);
          const said = (r, t) => r.status === 1 && !r.out && r.err.includes(t);
          const bad = ran.filter(([, say, r]) => !said(r, say)).map(([what, say, r]) => `${what}: exit ${r.status}, "${r.err.split('\n')[0]}" (wanted "${say}")`);
          if (!said(noId, 'give the theme an id')) bad.push('no --id');
          if (!said(emptyId, 'lower-case words')) bad.push(`a bad id: exit ${emptyId.status} ${emptyId.err.split('\n')[0]}`);
          if (!said(twice, 'the registry lists it twice')) bad.push(`the id affine: exit ${twice.status} ${twice.err.split('\n')[0]}`);
          if (!said(junk, 'cannot read')) bad.push('a file that is no JSON');
          if (!said(flag, 'has no --nope')) bad.push('an unknown flag');
          check(!installError && !bad.length && got.status === 0, `@affine-ui/tokens: \`affine-ui-theme\` exits 1 with a sentence and writes nothing for each of ${ran.length + 5} breaks of a sound set (another or no base version, another theme, a wrong or missing from, overrides, no note, a home that is no constant or a derived token, a value of another kind, a colour constant, no --id, a bad id, an id the registry has, a file that is no JSON, an unknown flag), and exits 0 for the sound set`, installError || bad.join('; '));
          // The inputs table of the README: the constants a theme may set. "Accepted" is asked of the bin's own rule (themeFromSet), constant by constant, apart from the generator's probe (themeInputs, which asks themeProblems).
          const readme = installError ? '' : await readFile(inTok('README.md'), 'utf8');
          const tableNames = (text) => new Set([...text.matchAll(/^\| `(--[\w-]+)` \| [\w-]+ \| .* \| [a-z]+ \|$/gm)].map((m) => m[1]));
          const accepted = new Set();
          for (const g of tokGroups) for (const c of g.constants) {
            const d = String(c.default).trim(), kind = /^-?[\d.]+$/.test(d) ? 'n' : /^-?[\d.]+px$/.test(d) ? 'px' : /^-?[\d.]+m?s$/.test(d) ? 't' : /^[a-z][\w-]*(\([^;{}]*\))?$/i.test(d) ? 'k' : 'o';
            const to = kind === 'n' ? String(Number(d) + 1) : kind === 'px' ? `${parseFloat(d) + 1}px` : kind === 't' ? `${parseFloat(d) + 1}${d.endsWith('ms') ? 'ms' : 's'}` : kind === 'k' ? 'probe-value' : `0 ${d}`;
            try { themeFromSet({ base: { version }, changes: [{ home: `x ${c.name}`, from: d, to }], note: 'probe' }, { id: 'probe', version, data: { groups: tokGroups } }); accepted.add(c.name); } catch { /* refused */ }
          }
          const have = tableNames(readme), generated = new Set(themeInputs(tokGroups).map((i) => i.name));
          const diff = (a, b) => [...a].filter((x) => !b.has(x));
          const drop = readme.replace(/^\| `--control-slot-slope` .*\n/m, ''), plus = readme.replace(/^(\| `--control-slot-slope` .*\n)/m, '$1| `--color-neutral-1` | color | `x` | keyword |\n');
          const mismatch = (text) => diff(tableNames(text), accepted).length + diff(accepted, tableNames(text)).length;
          check(!installError && accepted.size > 80 && have.size === accepted.size && !mismatch(readme) && !diff(generated, accepted).length && !diff(accepted, generated).length && mismatch(drop) === 1 && mismatch(plus) === 1 && !accepted.has('--color-neutral-1') && accepted.has('--elevation-ratio') && !/CSS only|no script/.test(readme), `@affine-ui/tokens: its README's table of theme inputs lists the ${accepted.size} constants \`affine-ui-theme\` accepts (each asked of the bin with a value of its default's kind), no colour role, relief role or derived token, and a copy with a row dropped or a colour step added is a mismatch of one (fixtures); the README no longer says "CSS only"`, installError || `the table has ${have.size}, the bin accepts ${accepted.size}: missing ${diff(accepted, have).slice(0, 4)}; extra ${diff(have, accepted).slice(0, 4)}`);
        } finally { rmSync(scratch, { recursive: true, force: true }); }
      }
      // 2. the index
      const indexText = installError ? '{"items":[]}' : await readFile(inCat('index.json'), 'utf8');
      const idx = JSON.parse(indexText);
      const indexProblems = (index, keys) => {
        const have = index.items.map((i) => i.key), out = [];
        for (const k of keys) if (!have.includes(k)) out.push(`${k} is not in the index`);
        for (const k of have) if (!keys.includes(k)) out.push(`${k} is in the index and no registry`);
        for (const i of index.items) { if (!i.use?.trim()) out.push(`${i.key}: no use`); if (!i.example?.trim()) out.push(`${i.key}: no example`); if (!i.entry) out.push(`${i.key}: no entry file`); }
        // each item's props (attribute, type, values) and parts are the catalog entry's, read from its manifest props and children, not from the index's own derivation
        for (const i of index.items) {
          const w = wanted.find((x) => x.key === i.key);
          if (!w) continue;
          const props = (w.entry.props ?? []).filter((p) => propAttribute(p)), got = i.props ?? [];
          if (!!w.entry.props !== !!i.props || props.length !== got.length) out.push(`${i.key}: ${got.length} props where the catalog has ${props.length}`);
          else props.forEach((p, n) => {
            if (got[n].name !== propAttribute(p)) out.push(`${i.key}: prop ${n} is ${got[n].name}, the catalog's is ${propAttribute(p)}`);
            else if (got[n].type !== p.type) out.push(`${i.key}: ${got[n].name} has type ${got[n].type}, the catalog's is ${p.type}`);
            else if (JSON.stringify(got[n].values ?? null) !== JSON.stringify(p.values ?? null)) out.push(`${i.key}: ${got[n].name} has values ${JSON.stringify(got[n].values ?? null)}, the catalog's are ${JSON.stringify(p.values ?? null)}`);
          });
          const parts = w.entry.children.filter((c) => !c.tag).map((c) => c.part).filter(Boolean); // one the page writes as an element of its own (`tag`) is no data-part
          if (JSON.stringify(i.parts) !== JSON.stringify(parts)) out.push(`${i.key}: parts ${JSON.stringify(i.parts)}, the catalog's are ${JSON.stringify(parts)}`);
        }
        return out;
      };
      const keys = wanted.map((w) => w.key), size = Buffer.byteLength(indexText);
      const untyped = { ...idx, items: idx.items.map((i) => (i.props ? { ...i, props: i.props.map(({ values, ...p }) => ({ ...p, type: 'string' })) } : i)) }, noParts = { ...idx, items: idx.items.map((i) => ({ ...i, parts: ['nonsense'] })) };
      const dropped = { ...idx, items: idx.items.slice(1) }, noUse = { ...idx, items: idx.items.map((i, n) => (n ? i : { ...i, use: '' })) };
      check(!indexProblems(idx, keys).length && size < INDEX_BOUND && indexProblems(dropped, keys).length > 0 && indexProblems(noUse, keys).length > 0 && indexProblems(untyped, keys).some((p) => /type string|has values/.test(p)) && indexProblems(noParts, keys).some((p) => /parts/.test(p)) && idx.items.length === 83 + (keys.length - 83), `@affine-ui/catalog: index.json is ${(size / 1024).toFixed(1)} KB (under 80 KB, a prompt's size; raised from 64 KB when each item took its load, D217), names each of the ${keys.length} components, patterns, blocks and shells of the registries once, each with a use, an example, its entry file, and the props (attribute, type, values) and parts of its catalog entry; an index without one, with an empty use, with every prop a string or with wrong parts is refused (fixtures)`, `${indexProblems(idx, keys).slice(0, 4).join('; ')}${size >= INDEX_BOUND ? `; ${size} bytes` : ''}`);
      // the page: valid, each CDN address and each @affine-ui/kit/ specifier it imports a file of the installed packages, the import map's kit folder the kit's CDN folder at this version
      const pageAddresses = (html) => [...html.matchAll(/https:\/\/cdn\.jsdelivr\.net\/npm\/@affine-ui\/(tokens|kit)@[^/]+\/([^"'\s]+)/g), ...html.matchAll(/from\s+['"]@affine-ui\/(kit)\/([^'"]+)['"]/g)].map((m) => [m[1], m[2]]);
      const pageProblems = (html) => [
        ...validate(html, repoCat).errors.map((e) => `page: ${e.id}`),
        ...(installError ? [] : pageAddresses(html).filter(([pkgName, f]) => !existsSync((pkgName === 'kit' ? inRun : inTok)(f))).map(([pk, f]) => `page: ${pk}/${f} is not a file of the package`)),
        ...(html.includes(`"@affine-ui/kit/": "${CDN_BASE}@affine-ui/kit@${version}/"`) ? [] : ['page: its import map does not map @affine-ui/kit/ to the kit\'s CDN folder at this version']),
      ];
      // 2b. the entry point (D217): index.json's head and each item's load are the loader's rows; its page is the example made the CDN's, valid, every address a file of the packages;
      // the kit's registry.json lists every part (private ones too) with the same rows, each file in the runtime. Each rule is broken once on a fixture.
      {
        const table = loaderTable(repoCat), version = repoCat.version, kitReg = installError ? { items: [] } : JSON.parse(await readFile(inRun('registry.json'), 'utf8').catch(() => '{"items":[]}'));
        const pageWant = toCdnText(await read(PAGE_EXAMPLE), version);
        const headProblems = (x) => {
          const out = [];
          if (x.start !== INDEX_START) out.push('start is not the entry sentence');
          if (x.load?.root !== '@affine-ui/kit/' || x.load?.cdn !== `${CDN_BASE}@affine-ui/kit@${version}/`) out.push('load names no root and CDN folder of the kit at this version');
          if (x.registries?.tokens?.file !== '@affine-ui/tokens/registry.json' || x.registries?.icons?.file !== '@affine-ui/icons/registry.json' || x.registries?.kit?.file !== '@affine-ui/kit/registry.json' || x.registries?.catalog?.file !== '@affine-ui/catalog/index.json' || x.registries?.compose?.file !== '@affine-ui/compose/registry.json') out.push('registries do not name the tokens\', the icons\', the kit\'s and compose\'s registry.json and this file');
          if (x.page?.html !== pageWant) out.push(`page.html is not ${PAGE_EXAMPLE} with the CDN's addresses`);
          for (const i of x.items) { const row = table[i.tag ?? i.selector]; if (!row) out.push(`${i.key}: the loader has no row`); else if (JSON.stringify(i.load) !== JSON.stringify(row)) out.push(`${i.key}: load is not the loader's row`); }
          for (const i of x.items) { const e = wanted.find((w) => w.key === i.key)?.entry; if (JSON.stringify(i.requires ?? null) !== JSON.stringify(e?.requires ?? null)) out.push(`${i.key}: requires is not its catalog entry's`); }
          return out;
        };
        const addresses = pageAddresses(pageWant);
        const regProblems = (r) => {
          const out = [], keys = [...wanted.map((w) => w.key), ...repoCat.blocks.concat(repoCat.shells).flatMap((b) => b.private.map((x) => x.tag))];
          const have = r.items.map((i) => i.key);
          for (const k of keys) if (!have.includes(k)) out.push(`${k} is not in registry.json`);
          if (new Set(have).size !== have.length || have.length !== keys.length) out.push('registry.json names a part twice or one no registry has');
          for (const i of r.items) { const row = table[i.tag ?? i.selector]; if (JSON.stringify(i.load) !== JSON.stringify(row)) out.push(`${i.key}: load is not the loader's row`); for (const f of [...(i.load?.css ?? []), ...(i.load?.define ? [i.load.define] : [])]) if (!installError && !existsSync(inRun(f))) out.push(`${i.key}: ${f} is not in the kit`); }
          // a pattern's row is keyed by its selector, which holds a dot, and no other row's key does: the loader tells them apart by it (D218)
          for (const i of r.items) if ((i.kind === 'pattern') !== String(i.selector ?? i.tag).includes('.')) out.push(`${i.key}: its key ${i.selector ?? i.tag} ${i.kind === 'pattern' ? 'has no dot, so the loader reads it as a tag' : 'has a dot, so the loader reads it as a selector'}`);
          if (r.start?.file !== '@affine-ui/catalog/index.json' || r.loader?.module !== 'core/loader.js') out.push('registry.json does not say where to start or name the loader');
          return out;
        };
        const firstRow = Object.keys(table)[0];
        const fx = [
          ['an item whose load differs', headProblems({ ...idx, items: idx.items.map((i, n) => (n ? i : { ...i, load: { css: [] } })) }), /load is not/],
          ['a page that is not the example', headProblems({ ...idx, page: { ...idx.page, html: (idx.page?.html ?? '').replace('startLoader(table, { patterns: true });', '') } }), /page\.html/],
          ['no registries', headProblems({ ...idx, registries: {} }), /registries/],
          ['no icons registry', headProblems({ ...idx, registries: (({ icons, ...rest }) => rest)(idx.registries ?? {}) }), /registries/],
          ['no tokens registry', headProblems({ ...idx, registries: (({ tokens, ...rest }) => rest)(idx.registries ?? {}) }), /registries/],
          ['no compose registry', headProblems({ ...idx, registries: (({ compose, ...rest }) => rest)(idx.registries ?? {}) }), /registries/],
          ['a registry missing a private component', regProblems({ ...kitReg, items: kitReg.items.filter((i) => i.kind !== 'private') }), /not in registry\.json/],
          ['a registry row with a file the kit lacks', regProblems({ ...kitReg, items: kitReg.items.map((i, n) => (n ? i : { ...i, load: { ...i.load, css: ['components/gone/gone.css'] } })) }), /gone\.css is not in the kit/],
          ['a pattern row whose selector has no dot', regProblems({ ...kitReg, items: kitReg.items.map((i) => (i.kind === 'pattern' && i.selector === 'span.badge' ? { ...i, selector: 'badge' } : i)) }), /has no dot/],
          ['a start that is not the entry sentence', headProblems({ ...idx, start: 'Read catalog.md.' }), /start is not/],
          ['a CDN folder at another version', headProblems({ ...idx, load: { ...idx.load, cdn: `${CDN_BASE}@affine-ui/kit@0.0.1/` } }), /CDN folder/],
          ['ui-icon without its requires', headProblems({ ...idx, items: idx.items.map((i) => (i.key === 'ui-icon' ? (({ requires, ...rest }) => rest)(i) : i)) }), /ui-icon: requires/],
          ['a page with an unknown tag', pageProblems(pageWant.replace('<ui-button', '<ui-buton').replace('</ui-button>', '</ui-buton>')), /page: unknown-tag/],
          ['a page that imports a file the kit lacks', pageProblems(pageWant.replace("core/loader.data.js", 'core/loader.gone.js')), /loader\.gone\.js is not a file/],
          ['a page whose CDN address is no file', pageProblems(pageWant.replace('reset.css', 'resett.css')), /resett\.css is not a file/],
          ['a page whose import map points elsewhere', pageProblems(pageWant.replace(`@affine-ui/kit@${version}/"`, '@affine-ui/kit@0.0.1/"')), /import map/],
        ].filter(([, got, re]) => !got.some((p) => re.test(p))).map(([w]) => w);
        const got = [...headProblems(idx), ...regProblems(kitReg), ...pageProblems(pageWant)];
        check(!installError && !got.length && !fx.length && addresses.length >= 4 && !!firstRow, `@affine-ui/catalog: index.json is the entry point (D217): its start, the kit's load root and CDN folder, the registries; each item's load is the loader's row and its requires its entry's; page is ${PAGE_EXAMPLE} with the CDN's addresses (${addresses.length}, each a file of the installed packages), and the validator passes it; @affine-ui/kit's registry.json lists all ${kitReg.items.length} parts, private ones too, each load the loader's row with every file in the kit (${15 - fx.length} of 15 fixtures red, one per clause)`, [...got.slice(0, 6), ...fx.map((w) => `fixture not caught: ${w}`)].join('; '));
      }
      // 2c. every package points at the entry point (D217): the README's first paragraph and the npm description, as installed
      {
        const got = [], fx = [];
        for (const name of PACKAGES) {
          const dir = (...p) => join(instRoot, '@affine-ui', name, ...p);
          const readme = await readFile(dir('README.md'), 'utf8').catch(() => ''), pkg = JSON.parse(await readFile(dir('package.json'), 'utf8').catch(() => '{}'));
          got.push(...entryPointProblems(name, readme, pkg));
          if (!entryPointProblems(name, readme.replace('@affine-ui/catalog/index.json', '@affine-ui/catalog/catalog.md'), pkg).length) fx.push(`${name}: a README naming catalog.md instead`);
          if (!entryPointProblems(name, readme, { ...pkg, description: 'Affine UI.' }).length) fx.push(`${name}: a description that does not start with it`);
          if (!entryPointProblems(name, readme, { ...pkg, version: '0.0.1' }).length) fx.push(`${name}: a CDN address at another version`);
        }
        check(!installError && !got.length && !fx.length, 'every package, as installed: the README\'s first paragraph names @affine-ui/catalog/index.json and its CDN address at the version, and the npm description starts "Start at @affine-ui/catalog/index.json." (D217); a README naming catalog.md, another description and another version each fail (12 fixtures)', [...got, ...fx.map((f) => `fixture not caught: ${f}`)].join('; '));
      }
      // 2d. the tokens' registry.json (D220), as installed: every public property the system files declare (not a private --_ name) is a token of one group and in one guide with its purpose;
      // every theme file of themes/ has an entry and every entry its file, with the attributes its root needs; each DTCG token's $description is its manifest guide's what; the card gap is answered
      {
        const reg = installError ? { groups: [], themes: [] } : JSON.parse(await readFile(inTok('registry.json'), 'utf8').catch(() => '{"groups":[],"themes":[]}'));
        const props = new Set();
        if (!installError) for (const f of ['geometry.css', 'color.css', 'motion.css']) for (const n of declaredProps(await readFile(inTok(f), 'utf8').catch(() => ''))) if (!n.startsWith('--_')) props.add(n);
        const themeFiles = installError ? [] : (await readdir(inTok('themes')).catch(() => [])).filter((f) => f.endsWith('.css')).map((f) => `themes/${f}`);
        const groups = await tokenGroups();
        const coverage = (r) => {
          const out = [], where = new Map(), guided = new Map();
          for (const g of r.groups) { for (const t of g.tokens) where.set(t.name, (where.get(t.name) ?? 0) + 1); for (const e of g.guides) for (const t of e.tokens) guided.set(t, [...(guided.get(t) ?? []), e]); }
          for (const n of props) { if (where.get(n) !== 1) out.push(`${n}: in ${where.get(n) ?? 0} groups' tokens`); const gs = guided.get(n) ?? []; if (gs.length !== 1 || !gs[0].what?.trim()) out.push(`${n}: ${gs.length} guides${gs.length === 1 ? ', with no what' : ''}`); }
          for (const n of where.keys()) if (!props.has(n)) out.push(`${n}: in the registry and declared by no system file`);
          for (const t of r.themes) { if (!themeFiles.includes(t.file)) out.push(`theme ${t.id}: ${t.file} is not in the package`); const row = THEMES.find((x) => x.id === t.id); if (!row) out.push(`theme ${t.id}: no theme of that id`); else if (JSON.stringify(t.attributes) !== JSON.stringify(themeAttributes(row))) out.push(`theme ${t.id}: its attributes are not the ones its root needs (${JSON.stringify(themeAttributes(row))})`); }
          for (const f of themeFiles) if (!r.themes.some((t) => t.file === f)) out.push(`${f}: a theme file the registry lacks`);
          for (const g of r.groups) { const m = groups.find((x) => x.id === g.id); if (!m) { out.push(`group ${g.id}: no token group of that id`); continue; }
            const src = new Map([...m.constants.map((c) => [c.name, JSON.stringify({ value: c.default })]), ...m.derived.map((d) => [d.name, JSON.stringify({ formula: d.formula, ...(d.linked ? { linked: d.linked } : {}), ...(d.line ? { line: d.line } : {}) })])]);
            for (const t of g.tokens) { const { name, ...rest } = t; if (src.get(name) !== JSON.stringify(rest)) out.push(`${name}: its value, formula or line is not its manifest's`); } }
          const pm = r.groups.flatMap((g) => g.guides).find((e) => e.tokens.includes('--page-margin'));
          if (!/between cards/.test(pm?.use ?? '')) out.push('no guide answers "the gap between two cards": --page-margin\'s use does not say it');
          return out;
        };
        const want = new Map(groups.flatMap((g) => [...guideOf(g)].map(([n, e]) => [n, e.what])));
        const descriptions = (doc) => [...dtcgTokens(doc)].map(([p, v]) => [p === 'control.F' ? '--F' : `--${p.replace('.', '-')}`, v.$description]).filter(([n, d]) => d !== want.get(n)).map(([n]) => `${n}: its $description is not its guide's what`);
        const light = installError ? {} : JSON.parse(await readFile(inTok('light.tokens.json'), 'utf8').catch(() => '{}'));
        const edit = (f) => { const r = structuredClone(reg); f(r); return r; };
        const firstName = reg.groups[0]?.tokens[0]?.name;
        const fx = [
          ['a token dropped', coverage(edit((r) => { r.groups[0]?.tokens.shift(); })), /in 0 groups/],
          ['a token in two groups', coverage(edit((r) => { if (r.groups[1]) r.groups[1].tokens.push(r.groups[0].tokens[0]); })), /in 2 groups/],
          ['a token no system file declares', coverage(edit((r) => { r.groups[0]?.tokens.push({ name: '--ghost', value: '1' }); })), /declared by no system file/],
          ['a value changed', coverage(edit((r) => { const t = r.groups.flatMap((g) => g.tokens).find((x) => 'value' in x); if (t) t.value = 'wrong'; })), /not its manifest's/],
          ['a formula changed', coverage(edit((r) => { const t = r.groups.flatMap((g) => g.tokens).find((x) => 'formula' in x); if (t) t.formula = 'wrong'; })), /not its manifest's/],
          ['a material attribute dropped', coverage(edit((r) => { const t = r.themes.find((x) => x.attributes?.['data-material']); if (t) delete t.attributes['data-material']; })), /attributes are not/],
          ['a guide with no what', coverage(edit((r) => { if (r.groups[0]?.guides[0]) r.groups[0].guides[0].what = ''; })), /no what/],
          ['a theme file the registry lacks', coverage(edit((r) => { r.themes.pop(); })), /registry lacks/],
          ['a theme entry whose file is missing', coverage(edit((r) => { if (r.themes[0]) r.themes[0].file = 'themes/gone.css'; })), /not in the package/],
          ['the card gap unanswered', coverage(edit((r) => { for (const g of r.groups) for (const e of g.guides) if (e.tokens.includes('--page-margin')) e.use = 'Around a page.'; })), /between two cards/],
          ['a $description changed', descriptions(((d) => { const j = structuredClone(d); const [p] = [...dtcgTokens(j).keys()]; const [a, b] = p.split('.'); j[a][b].$description = 'x'; return j; })(light)), /description/],
        ].filter(([, got, re]) => !got.some((p) => re.test(p))).map(([w]) => w);
        const got = [...coverage(reg), ...descriptions(light)];
        check(!installError && !got.length && !fx.length && props.size > 400 && !!firstName && themeFiles.length >= 7, `@affine-ui/tokens: registry.json (D220) holds each of the ${props.size} public properties of the system files as one group's token in one guide with its purpose and its manifest's value, or formula and line, and each of the ${themeFiles.length} theme files with the root attributes its theme needs; light.tokens.json's ${dtcgTokens(light).size} tokens each carry their guide's what as $description; --page-margin answers "the gap between two cards" (${11 - fx.length} of 11 fixtures red)`, [...got.slice(0, 6), ...fx.map((w) => `fixture not caught: ${w}`)].join('; '));
      }
      // 2e. the example pages (L-442): the folder examples/pages/, index.json's `examples` and the installed package's examples/ name the same kinds; each entry's kind, title, file and cdn are right, its `uses` is derived a second time with the
      // validator's own parse; each installed copy is the source with the CDN's addresses at this version, valid, every address a file of the packages; the installed validator, run on each as a document, exits 0 with the three parse lines and one experimental line for each experimental component it uses.
      {
        const kinds = (await readdir(at('examples/pages'))).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5)).sort();
        const sourceOf = Object.fromEntries(await Promise.all(kinds.map(async (k) => [k, await read('examples/pages', `${k}.html`)])));
        const copyOf = (k) => toCdnText(sourceOf[k], version);
        const installed = installError ? [] : (await readdir(inCat('examples')).catch(() => [])).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5)).sort();
        const texts = Object.fromEntries(await Promise.all(installed.map(async (k) => [k, await readFile(inCat('examples', `${k}.html`), 'utf8')])));
        // the second derivation: the elements the validator's parse finds, a tag or an element with the selector's class, over the items in order
        const usesByParse = (html, items) => {
          const els = []; const walk = (ns) => { for (const n of ns) if (n.type === 'element') { els.push(n); walk(n.children); } };
          walk(parse(html).nodes);
          const has = (el, cls) => els.some((n) => n.tag.toLowerCase() === el && (!cls || (n.attrs.find((a) => a.name.toLowerCase() === 'class')?.value ?? '').split(/\s+/).includes(cls)));
          return items.filter((i) => (i.tag ? has(i.tag) : has(...i.selector.split('.')))).map((i) => i.key);
        };
        const exampleProblems = (list, copies) => {
          const out = [], listed = (list ?? []).map((e) => e.kind);
          if (new Set(listed).size !== listed.length) out.push('index.json examples lists a kind twice');
          if (JSON.stringify(listed) !== JSON.stringify([...listed].sort())) out.push('index.json examples is not sorted by kind');
          for (const k of kinds) if (!listed.includes(k)) out.push(`${k} is in examples/pages/ and not in index.json examples`);
          for (const k of listed) if (!kinds.includes(k)) out.push(`index.json examples lists ${k}, which has no source in examples/pages/`);
          for (const k of kinds) if (!(k in copies)) out.push(`the package holds no examples/${k}.html`);
          for (const k of Object.keys(copies)) if (!kinds.includes(k)) out.push(`the package holds examples/${k}.html, which has no source in examples/pages/`);
          for (const e of list ?? []) {
            if (!kinds.includes(e.kind)) continue;
            if (e.title !== pageTitle(sourceOf[e.kind]) || !e.title) out.push(`${e.kind}: title is ${JSON.stringify(e.title)}, not the page's <title>`);
            if (e.file !== `examples/${e.kind}.html`) out.push(`${e.kind}: file is ${e.file}, not examples/${e.kind}.html`);
            if (e.cdn !== `${CDN_BASE}@affine-ui/catalog@${version}/examples/${e.kind}.html`) out.push(`${e.kind}: cdn is ${e.cdn}, not the catalog's folder at ${version}`);
            const want = usesByParse(sourceOf[e.kind], idx.items);
            if (JSON.stringify(e.uses) !== JSON.stringify(want)) out.push(`${e.kind}: uses ${JSON.stringify(e.uses)}, the validator's parse finds ${JSON.stringify(want)}`);
          }
          for (const [k, t] of Object.entries(copies)) {
            if (!kinds.includes(k)) continue;
            if (t !== copyOf(k)) out.push(`${k}: the package's copy is not the source with the CDN's addresses at ${version} (a local ../../dist/ address, or another version, is left)`);
            for (const p of pageProblems(t)) out.push(`${k}: ${p}`);
          }
          return out;
        };
        const edit = (f) => { const l = structuredClone(idx.examples ?? []); f(l); return l; };
        const k0 = kinds[0], t0 = texts[k0] ?? '';
        const experimentalTags = new Set(repoCat.components.filter((c) => c.status === 'experimental').map((c) => c.tag));
        const fixtureAll = [
          ['a kind missing from the index', exampleProblems(edit((l) => { l.shift(); }), texts), /is in examples\/pages\/ and not in index\.json/],
          ['a kind the folder lacks', exampleProblems(edit((l) => { l.push({ ...l[0], kind: 'zzz', file: 'examples/zzz.html' }); }), texts), /has no source in examples\/pages\//],
          ['a title changed', exampleProblems(edit((l) => { l[0].title = 'Other'; }), texts), /not the page's <title>/],
          ['a uses key dropped', exampleProblems(edit((l) => { l[0].uses.pop(); }), texts), /the validator's parse finds/],
          ['a uses key added', exampleProblems(edit((l) => { l[0].uses.push('ui-tabs'); }), texts), /the validator's parse finds/],
          ['a cdn at version 0.0.1', exampleProblems(edit((l) => { l[0].cdn = l[0].cdn.replace(version, '0.0.1'); }), texts), /cdn is/],
          ['a local address left in the copy', exampleProblems(idx.examples, { ...texts, [k0]: t0.replace(`${CDN_BASE}@affine-ui/kit@${version}/`, '../../dist/packages/kit/') }), /is not the source with the CDN's addresses/],
          ['a file address that is no file', exampleProblems(idx.examples, { ...texts, [k0]: t0.replace('reset.css', 'resett.css') }), /resett\.css is not a file/],
          ['a kind listed twice', exampleProblems(edit((l) => { l.push(structuredClone(l[0])); }), texts), /lists a kind twice/],
          ['a list not sorted by kind', exampleProblems(edit((l) => { l.reverse(); }), texts), /is not sorted by kind/],
          ['a wrong file', exampleProblems(edit((l) => { l[0].file = `examples/${l[0].kind}.htm`; }), texts), /file is/],
          ['a package copy with no source', exampleProblems(idx.examples, { ...texts, zzz: t0 }), /which has no source in examples\/pages\//],
          ['a copy missing from the package', exampleProblems(idx.examples, (({ [k0]: _, ...rest }) => rest)(texts)), /the package holds no examples\//],
        ];
        const fixtures = fixtureAll.filter(([, got, re]) => !got.some((p) => re.test(p))).map(([w]) => w), nFixtures = fixtureAll.length + 2;
        // the installed validator, as a document: exit 0 with the three parse lines and one experimental line for each experimental component it uses, nothing else
        const bin = inCat('bin/validate.mjs'), scratch = await mkdtemp(join(tmpdir(), 'affine-examples-'));
        const run = (file, ...flags) => spawnSync(process.execPath, [bin, ...flags, file], { encoding: 'utf8' });
        const adviceKeys = (r) => r.stdout.split('\n').flatMap((l) => { const m = /^advice (\S+)\s.*?: (.*)$/.exec(l); return m ? [adviceKey(m[1], m[2])] : []; }).sort();
        const bad = [], neg = [];
        try {
          if (!installError) for (const k of installed) { const r = run(inCat('examples', `${k}.html`)), a = adviceKeys(r), want = expectedAdvice(sourceOf[k], experimentalTags); if (r.status !== 0 || JSON.stringify(a) !== JSON.stringify(want)) bad.push(`${k}: exit ${r.status}, advice ${JSON.stringify(a)}, not ${JSON.stringify(want)}`); }
          const write = (name, text) => { const f = join(scratch, name); writeFileSync(f, text); return f; };
          const typo = run(write('typo.html', t0.replace(/<main\b/, '<ui-buton></ui-buton><main'))), usesPattern = Object.keys(texts).find((k) => (idx.examples ?? []).find((e) => e.kind === k)?.uses.some((u) => u.startsWith('pattern-'))) ?? k0;
          const noLoader = (flags) => run(write(`no-loader${flags.length}.html`, (texts[usesPattern] ?? '').replace(/<script type="module">[\s\S]*?<\/script>/, '')), ...flags);
          const strict = noLoader([]), loose = noLoader(['--fragment']);
          if (installError || typo.status !== 1 || !/unknown-tag/.test(typo.stdout)) neg.push(`<ui-buton> exits ${typo.status}`);
          if (strict.status !== 1 || !/pattern-not-loaded/.test(strict.stdout)) neg.push(`${usesPattern} without its loader script exits ${strict.status} as a document, not 1 with pattern-not-loaded`);
          if (loose.status !== 0) neg.push(`${usesPattern} without its loader script exits ${loose.status} with --fragment, not 0`);
        } finally { rmSync(scratch, { recursive: true, force: true }); }
        // the bin's advice count: a page's own advice keys against a different set of experimental tags is red, and the installed bin's lines are read the same way
        const usesExperimental = kinds.find((k) => expectedAdvice(sourceOf[k], experimentalTags).length > 3) ?? k0;
        if (!installError) {
          const real0 = adviceKeys(run(inCat('examples', `${usesExperimental}.html`))), noneExperimental = expectedAdvice(sourceOf[usesExperimental] ?? '', new Set());
          if (JSON.stringify(real0) === JSON.stringify(noneExperimental)) fixtures.push('the bin\'s advice count: a page with an experimental tag expected with none');
          if (JSON.stringify(adviceKeys({ stdout: `${run(inCat('examples', `${usesExperimental}.html`)).stdout}advice order  line 9 <ui-tabs>: in ui-tabs, part goes first\n` })) === JSON.stringify(real0)) fixtures.push('the bin\'s advice count: an extra order line');
        }
        const got = exampleProblems(idx.examples, texts);
        check(!installError && kinds.length >= 5 && installed.length === kinds.length && !got.length && !fixtures.length && !bad.length && !neg.length, `@affine-ui/catalog: examples/ holds each of the ${kinds.length} pages of examples/pages/ as installed, with the CDN's addresses at ${version}, each a file of the packages, each valid as a document with exactly the three parse lines and one experimental line for each experimental component it uses from the installed validator; index.json lists them under examples (kind, title, file, cdn, uses) and uses equals the validator's parse; ${nFixtures - fixtures.length} of ${nFixtures} fixtures red, one per clause, and the installed bin exits 1 on <ui-buton> and on a page without its loader script, 0 with --fragment`, [...got.slice(0, 5), ...bad, ...neg, ...fixtures.map((w) => `fixture not caught: ${w}`)].join('; '));
      }
      // 3. each entry and schema file is its catalog entry and schema, derived again from the repo's catalog
      const plain = withSpecifiers(repoCat), entries = packageEntries(plain), schemas = packageSchemas(repoCat);
      const filesBad = [];
      for (const [k, e] of entries) if (JSON.stringify(await readJson('entries', `${k}.json`).catch(() => null)) !== JSON.stringify(e)) filesBad.push(`entries/${k}.json`);
      for (const [k, s] of schemas) if (JSON.stringify(await readJson('schemas', `${k}.schema.json`).catch(() => null)) !== JSON.stringify(s)) filesBad.push(`schemas/${k}.schema.json`);
      const installedCatalog = installError ? {} : await readJson('catalog.json');
      if (JSON.stringify(installedCatalog) !== JSON.stringify(plain)) filesBad.push('catalog.json');
      check(!installError && !filesBad.length && entries.size === keys.length && schemas.size === keys.length - repoCat.patterns.length, `@affine-ui/catalog: its ${entries.size} entry files, ${schemas.size} schemas and catalog.json equal what the repo's catalog gives, each entry with its corrections`, installError || filesBad.slice(0, 5).join(', '));
      // 4. every load is a specifier that resolves through the exports of the installed kit or tokens package to a file it holds; no repo path stays
      {
        const installedOf = async (pick) => ({ pkg: JSON.parse(await readFile(pick('package.json'), 'utf8').catch(() => '{}')), files: installError ? [] : (await readdir(pick(), { recursive: true, withFileTypes: true })).filter((e) => e.isFile()).map((e) => posix.join(posix.relative(pick(), e.parentPath.split('\\').join('/')), e.name)) });
        const installedPk = { kit: await installedOf(inRun), tokens: await installedOf(inTok) };
        const loads = [];
        const walk = (v, where) => { if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${where}[${i}]`)); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (k === 'load') for (const [n, p] of Object.entries(x)) for (const s of [].concat(p)) loads.push([`${where}.load.${n}`, s]); else walk(x, `${where}.${k}`); } };
        walk(installedCatalog, 'catalog');
        const unresolved = (list) => list.filter(([, s]) => { const m = /^@affine-ui\/(kit|tokens)\/(.+)$/.exec(s); if (!m) return true; const t = resolveExport(installedPk[m[1]].pkg, `./${m[2]}`); return !t || !installedPk[m[1]].files.includes(t); });
        const md = installError ? '' : await readFile(inCat('catalog.md'), 'utf8');
        const repoPathsIn = (text) => [...text.matchAll(/(?<![\w/-])(?:kit|tokens)\/[\w<>*./-]*/g)].map((m) => m[0]).filter((p) => p !== 'tokens/<group>/<file>' && p !== 'tokens/' && p !== 'tokens/.');
        const mdRepoPaths = repoPathsIn(md);
        const proseSample = 'Accessibility: announced through kit/core/live.js. Faces: without `tokens/fonts.css` the faces stay. GENERATED from `tokens/type/type.manifest.ts`. GENERATED from kit/blocks/*/*.manifest.ts.';
        const fixtureRepo = [['x', 'kit/components/input/input.css']], fixtureGone = [['x', '@affine-ui/kit/components/input/gone.css']];
        check(loads.length > 150 && !unresolved(loads).length && !mdRepoPaths.length && !/npm run validate/.test(md) && /affine-ui-validate/.test(md) && unresolved(fixtureRepo).length === 1 && unresolved(fixtureGone).length === 1 && repoPathsIn(proseSample).length === 4 && !repoPathsIn(packagedProse(proseSample)).length && runtimeSpecifier('kit/core/dialog.js') === '@affine-ui/kit/core/dialog.js' && runtimeSpecifier('tokens/reset.css') === '@affine-ui/tokens/reset.css' && runtimeSpecifier('tokens/tokens.theme-glass.css') === '@affine-ui/tokens/themes/glass.css' && runtimeSpecifier('tokens/tokens.color.srgb.css') === '@affine-ui/tokens/color.srgb.css', `@affine-ui/catalog: each of the ${loads.length} \`load\` paths of its catalog.json is a specifier that resolves through the installed @affine-ui/kit's or @affine-ui/tokens's exports to a file it holds; catalog.md names no repo path anywhere in its prose (a runtime file is its specifier) and tells its reader to run the bin; a repo path or a missing file does not resolve (fixtures)`, `${unresolved(loads).slice(0, 3).map(([w, s]) => `${w}: ${s}`).join('; ')}${mdRepoPaths.length ? `; catalog.md names ${mdRepoPaths[0]}` : ''}`);
      }
      // 5. the schemas: each accepts every element of its manifest's examples and refuses the counter-examples a per-element schema can; the other counter-example ids are named, so a new one fails until it is sorted
      {
        const { parse } = await import(at('scripts/validate.mjs'));
        const NOT_EXPRESSIBLE = { 'needs-name': 'a name comes from a label, a field or text: the nesting', within: 'where an element sits', accepts: 'what a part holds', context: 'what provides a context above it', 'needs-text': 'text content', 'head-holds-title': 'where a heading sits', 'field-needs-label': 'a field and its label', 'field-one-control': 'what a field holds', 'icon-only-needs-name': 'an icon child and a name', 'nests-small-controls': 'nesting', 'option-label-in-part': 'where a label sits', 'join-needs-joinable': 'what a join holds', count: 'how many of a part', 'nested-interactive': 'nesting', 'needs-alt': 'the alt attribute of an image pattern, not a component', 'sortable-heading-holds-button': 'a table heading\'s children', 'locale-phrases-json': 'the text of a script part', 'locale-not-between': 'what sits between a kit parent and its part' };
        const elementsOf = (markup, tag) => { const out = []; (function walk(nodes) { for (const n of nodes) if (n.type === 'element') { if (n.tag === tag) out.push(n); walk(n.children); if (n.tag === 'template') walk(n.content ?? []); } })(parse(markup).nodes); return out; };
        const problems = (schemaFor, entry, key, corrections = repoCat.corrections) => {
          const out = [];
          let instances = 0;
          for (const ex of entry.examples) for (const n of elementsOf(ex.markup, entry.tag)) { instances++; for (const p of jsonSchemaProblems(schemaFor, schemaInstance(entry, n))) out.push(`${key} example "${ex.title}": ${p}`); }
          if (!instances) out.push(`${key}: no element of the schema in any example, so it was not tested`);
          for (const [id, list] of Object.entries(corrections[entry.tag] ?? {})) {
            if (SCHEMA_IDS.includes(id)) for (const c of list) { if (!elementsOf(c.markup, entry.tag).some((n) => jsonSchemaProblems(schemaFor, schemaInstance(entry, n)).length)) out.push(`${key}: the counter-example "${c.title}" (${id}) is accepted`); }
            else if (!(id in NOT_EXPRESSIBLE)) out.push(`${key}: counter-example id ${id} is in neither SCHEMA_IDS nor the list a schema cannot express`);
          }
          return out;
        };
        const bad = [];
        for (const { entry, key, kind } of wanted) if (kind !== 'pattern') bad.push(...problems(await readJson('schemas', `${key}.schema.json`).catch(() => ({ type: 'string' })), entry, key));
        // fixtures: a schema that lost an enum or its closed attributes accepts a counter-example, and one that was never given an instance is said
        const owner = repoCat.components.find((c) => repoCat.corrections[c.tag]?.['enum-value'] && c.examples.some((x) => /\s(?:variant|type|size|gap|mode)=/.test(x.markup))) ?? repoCat.components.find((c) => repoCat.corrections[c.tag]?.['enum-value']);
        const closed = () => JSON.parse(JSON.stringify(entrySchema(owner)));
        const openEnum = closed(); for (const p of Object.values(openEnum.properties.attributes.properties)) delete p.enum;
        const typed = closed(); for (const p of Object.values(typed.properties.attributes.properties)) if (p.type) p.type = 'array';
        const enumCounter = problems(openEnum, owner, owner.tag).some((p) => /counter-example/.test(p));
        const typedProblems = problems(typed, owner, owner.tag).some((p) => /example/.test(p) && !/counter-example/.test(p));
        const empty = problems(entrySchema(owner), { ...owner, examples: [{ title: 't', markup: '<p>none</p>' }] }, owner.tag).some((p) => /not tested/.test(p));
        const unsorted = problems(entrySchema(owner), owner, owner.tag, { [owner.tag]: { ...repoCat.corrections[owner.tag], "brand-new-rule": [] } }).some((p) => /neither SCHEMA_IDS/.test(p));
        // one fixture per schema id: a counter-example written for the id, which the real schema refuses and the schema with that rule taken out accepts (the catalog holds none of unknown-attribute and boolean-value, so each is written here)
        const withProp = (type, extra = () => true) => repoCat.components.find((c) => c.props.some((p) => propAttribute(p) && p.type === type && extra(p)));
        const attrOf = (c, type, extra = () => true) => propAttribute(c.props.find((p) => propAttribute(p) && p.type === type && extra(p)));
        const counter = (c, id, markup, schema) => problems(schema, c, c.tag, { [c.tag]: { [id]: [{ title: `fixture ${id}`, markup }] } }).some((p) => /counter-example/.test(p));
        const idFixtures = {
          'unknown-attribute': { c: owner, markup: `<${owner.tag} no-such-attribute="x"></${owner.tag}>`, mutate: (sc) => { sc.properties.attributes.additionalProperties = true; } },
          'enum-value': { c: owner, markup: `<${owner.tag} ${attrOf(owner, 'enum')}="no-such-value"></${owner.tag}>`, mutate: (sc) => { for (const q of Object.values(sc.properties.attributes.properties)) delete q.enum; } },
          'number-value': (() => { const c = withProp('number'); return { c, markup: `<${c.tag} ${attrOf(c, 'number')}="not-a-number"></${c.tag}>`, mutate: (sc) => { for (const q of Object.values(sc.properties.attributes.properties)) if (q.type === 'number') delete q.type; } }; })(),
          'boolean-value': (() => { const c = withProp('boolean'); return { c, markup: `<${c.tag} ${attrOf(c, 'boolean')}="maybe"></${c.tag}>`, mutate: (sc) => { for (const q of Object.values(sc.properties.attributes.properties)) if (q.type === 'boolean') delete q.type; } }; })(),
          'missing-prop': (() => { const c = repoCat.components.find((x) => x.props.some((p) => propAttribute(p) && p.required)); return { c, markup: `<${c.tag}></${c.tag}>`, mutate: (sc) => { delete sc.properties.attributes.required; } }; })(),
        };
        const idMissed = SCHEMA_IDS.filter((id) => {
          const x = idFixtures[id];
          if (!x?.c) return true;
          const real = entrySchema(x.c), cut = JSON.parse(JSON.stringify(real));
          x.mutate(cut);
          return counter(x.c, id, x.markup, real) || !counter(x.c, id, x.markup, cut);
        });
        const ids = [...new Set(Object.values(repoCat.corrections).flatMap((m) => Object.keys(m)))];
        const unsortedFixture = ids.filter((i) => !SCHEMA_IDS.includes(i) && !(i in NOT_EXPRESSIBLE));
        check(!bad.length && enumCounter && typedProblems && empty && unsorted && !unsortedFixture.length && !idMissed.length, `@affine-ui/catalog: each of the ${schemas.size} installed schemas accepts every element of its manifest's examples, and refuses the counter-examples of ${SCHEMA_IDS.join(', ')}; the ${Object.keys(NOT_EXPRESSIBLE).length} other counter-example ids (nesting, names, text) are the validator's alone; a schema without its enum, with a wrong type or tested on no element is refused, and one fixture per id (a counter-example written here, refused by the schema and accepted by it with its rule taken out: closed attributes, enum, number and boolean types, required) holds each of the ${SCHEMA_IDS.length}`, `${bad.slice(0, 3).join('; ')}${unsortedFixture.length ? `; unsorted ids ${unsortedFixture.join(', ')}` : ''}${idMissed.length ? `; no fixture holds ${idMissed.join(', ')}` : ''}${enumCounter && typedProblems && empty ? '' : '; a fixture did not fail the line'}`);
      }
      // 6. the loader's table: the installed one equals the repo catalog's, names every component, block, shell and private tag with a define file, and its files are the runtime's
      {
        const table = installError ? {} : (await import(pathToFileURL(inRun('core/loader.data.js')).href)).default;
        const want = loaderTable(repoCat);
        const tableProblems = (t) => {
          const out = [];
          for (const [tag, e] of Object.entries(want)) { if (!t[tag]) out.push(`${tag}: no row`); else if (JSON.stringify(t[tag]) !== JSON.stringify(e)) out.push(`${tag}: differs`); }
          for (const [tag, e] of Object.entries(t)) for (const f of [...e.css, ...(e.define ? [e.define] : [])]) if (!existsSync(inRun(f))) out.push(`${tag}: ${f} is not in the runtime`);
          const css = (t['ui-input'] ?? t['ui-icon']).css;
          if (t['ui-input'] && !(css.indexOf('components/text-field/text-field.css') >= 0 && css.indexOf('components/text-field/text-field.css') < css.indexOf('components/input/input.css'))) out.push('ui-input: its base text-field.css is not before input.css');
          return out;
        };
        const noSelect = { ...table }; delete noSelect['ui-select'];
        const swapped = { ...table, 'ui-input': { ...table['ui-input'], css: [...(table['ui-input']?.css ?? [])].reverse() } };
        const missingFile = { ...table, 'ui-icon': { ...table['ui-icon'], define: 'components/icon/gone.define.js' } };
        const defined = repoCat.components.every((c) => table[c.tag]?.define) && repoCat.blocks.every((b) => table[b.tag]?.define) && repoCat.shells.every((s) => table[s.tag]?.define);
        check(!installError && !tableProblems(table).length && defined && Object.keys(table).length > 55 && tableProblems(noSelect).length > 0 && tableProblems(swapped).length > 0 && tableProblems(missingFile).length > 0 && (table['ui-tabs']?.with ?? []).join() === 'ui-tab,ui-tab-panel' && (table['ui-select']?.with ?? []).includes('ui-option'), `@affine-ui/kit: the installed core/loader.data.js has a row for each of ${Object.keys(table).length} tags (every component, block, shell and private component), each equal to its catalog entry's \`load\`, every file in the runtime, a base before its component, and a container's items (ui-tabs: ui-tab, ui-tab-panel) in \`with\`; a table without a tag, with a base after its component or naming a missing file is refused (fixtures)`, installError || tableProblems(table).slice(0, 4).join('; '));
      }
      // 7. the validator module runs in a browser: it imports no node: module at the top (the a2ui test imports it into the page); a fixture with one is refused
      {
        const source = await readFile(inCat('bin/validate.mjs'), 'utf8').catch(() => '');
        const staticNode = (text) => text.split('\n').filter((l) => /^\s*import\b[^(]*['"]node:/.test(l) || /^\s*export\b.*from\s*['"]node:/.test(l));
        check(!installError && source.startsWith('#!') && !staticNode(source).length && staticNode("import { x } from 'node:fs';\nexport const y = 1;").length === 1 && staticNode("const { readFile } = await import('node:fs/promises');").length === 0, '@affine-ui/catalog: the validator module has no static node: import, so a browser takes parse and validate (kit/test/a2ui.test.js imports it into each engine); a fixture that imports node:fs at its top is refused', staticNode(source).join('; '));
      }
      // 8. every file the catalog holds resolves through its exports to itself (the bin by its name), and its README names each kind of file
      {
        const readme = await readFile(inCat('README.md'), 'utf8').catch(() => '');
        const pkg = built['catalog'].pkg, disk = built['catalog'].disk;
        const unreached = (p0) => disk.filter((p) => !['package.json', 'README.md', 'LICENSE', 'CHANGELOG.md', 'llms.txt'].includes(p) && resolveExport(p0, `./${p}`) !== p);
        const promised = ['index.json', 'entries/', 'schemas/', 'examples/', 'catalog.json', 'catalog.md', 'a2ui.json', 'bin/validate.mjs', 'jsx.d.ts'];
        const unnamed = promised.filter((n) => !readme.includes(n));
        const reaches = (p0) => promised.filter((n) => !n.endsWith('/') && resolveExport(p0, `./${n}`) !== n);
        const noEntries = { exports: { ...pkg.exports } }; delete noEntries.exports['./entries/*'];
        const noIndex = { exports: { ...pkg.exports } }; delete noIndex.exports['./index.json'];
        check(!unreached(pkg).length && !reaches(pkg).length && !unnamed.length && resolveExport(pkg, './bin/validate.mjs') === 'bin/validate.mjs' && resolveExport(pkg, './jsx.d.ts') === 'jsx.d.ts' && unreached(noEntries).length > 0 && reaches(noIndex).includes('index.json'), `@affine-ui/catalog: each of its ${disk.filter((p) => !['package.json', 'README.md', 'LICENSE', 'CHANGELOG.md'].includes(p)).length} files resolves through its exports to itself (the bin and the type file by their own paths: no alias), and its README names ${promised.join(', ')} (a fixture without ./entries/* or ./index.json does not)`, `${unreached(pkg).slice(0, 4).join(', ')}${reaches(pkg).length ? `; no export for ${reaches(pkg).join(', ')}` : ''}${unnamed.length ? `; README lacks ${unnamed.join(', ')}` : ''}`);
      }
    } finally { /* inst stays until the process ends: scripts/check/examples.mjs copies it */ }
  }
}

// Each page links the CSS of every ui-* tag it uses, once, each base's file before its component's own: the cascade is the link order. Since the layers: every demo/*.html, and block and shell tags (with what they use) and pattern selectors too.
{
  const problems = await linkProblems(diskFs, await linkPages(diskFs), layerData);
  check(!problems.length, 'each page links the CSS of every ui-* tag it uses, base first', problems.join('; '));
}

// The change path: no component, pattern, block or shell makes its own input or change event; it goes through UIElement.proposeChange or announce (kit/core/element.js).
// esbuild strips the comments and settles spacing and quotes first, so a commented-out form counts for nothing and a spaced or quoted one is still found.
/** The forms in one file's code (esbuild's minified output) that make an event of their own, or that hide which event they make: each is a problem. */
function ownEventForms(code) {
  const own = [];
  if (/new (?:[\w$]+\.)*InputEvent\(/.test(code)) own.push('new InputEvent(');
  for (const m of code.matchAll(/new (?:[\w$]+\.)*((?:Custom)?Event)\((["'`])(input|change)\2/g)) own.push(`new ${m[1]}('${m[3]}')`);
  // An event whose type is not a literal (a helper such as fire(el, type), a variable, a template with a hole) may be input or change: the guard cannot tell, so it is refused.
  for (const m of code.matchAll(/new (?:[\w$]+\.)*((?:Custom|Input)?Event)\((?!(["'])[^"'`]*\2|`[^`$]*`)([^,)]{0,40})/g)) own.push(`new ${m[1]}(${m[3]}…), a type not written as a literal`);
  for (const m of code.matchAll(/\bemit\((["'`])(input|change)\1/g)) own.push(`emit('${m[2]}')`);
  // The old DOM way: createEvent and initEvent, whatever the type.
  if (/\.createEvent\(/.test(code)) own.push('document.createEvent(');
  if (/\.initEvent\(/.test(code)) own.push('initEvent(');
  for (const m of code.matchAll(/import\{([^}]*)\}from"[^"]*\/shared\.js"/g)) if (m[1].split(',').some((n) => n.trim().split(' ')[0] === 'commit')) own.push('commit from shared.js');
  if (/import\*as [\w$]+ ?from"[^"]*\/shared\.js"/.test(code) && /[\w$]\.commit\(/.test(code)) own.push('commit through a namespace import of shared.js');
  // A dynamic import of shared.js hides which names it takes: import it statically.
  if (/\bimport\((["'`])[^"'`]*\/shared\.js\1\)/.test(code)) own.push('a dynamic import() of shared.js');
  return [...new Set(own)];
}
const minified = async (es, text) => (await es.transform(text, { minifyWhitespace: true, legalComments: 'none', format: 'esm' })).code;
{
  const es = await esbuild();
  const walk = async (dir) => { let out = []; for (const e of await readdir(at(dir), { withFileTypes: true }).catch(() => [])) out = out.concat(e.isDirectory() ? await walk(`${dir}/${e.name}`) : /\.m?js$/.test(e.name) ? [`${dir}/${e.name}`] : []); return out; };
  const problems = [];
  for (const dir of ['kit/components', 'kit/patterns', 'kit/blocks', 'kit/shells']) for (const file of await walk(dir)) {
    const own = ownEventForms(await minified(es, await read(file)));
    if (own.length) problems.push(`${file}: ${own.join(', ')}`);
  }
  check(!problems.length, 'no component, pattern, block or shell fires its own input or change event: each goes through proposeChange or announce (kit/core/element.js)', problems.join('; ') + '. Propose a new value with this.proposeChange(key, value, { reason, event }), re-announce an approved one with this.announce(type). The guard reads each file alone: it does not see a helper imported from kit/core that fires an event, an event built elsewhere and passed to dispatchEvent, or a constructor reached by a computed name (window[\'Ev\' + \'ent\'], Reflect.construct)');
  // The guard proved on fixtures: each form below must be caught, each green one must not.
  const forms = [
    ["el.dispatchEvent(new Event('change', { bubbles: true }));", 'new Event'], ['el.dispatchEvent(new CustomEvent( "input" ));', 'new CustomEvent'], ['el.dispatchEvent(new window.InputEvent("input"));', 'new InputEvent('],
    ["const fire = (el, type) => el.dispatchEvent(new Event(type, { bubbles: true })); fire(this, 'change');", 'a type not written as a literal'], ['el.dispatchEvent(new CustomEvent(`${kind}`));', 'a type not written as a literal'],
    ["const e = document.createEvent('Event'); e.initEvent('change', true, false); el.dispatchEvent(e);", 'document.createEvent('], ["e.initEvent('input', true, false);", 'initEvent('],
    ["const { commit } = await import('../shared.js'); commit(this);", 'a dynamic import() of shared.js'], ["import('../shared.js').then((m) => m.commit(this));", 'a dynamic import() of shared.js'],
    ["import { place, commit as c } from '../shared.js'; c(this);", 'commit from shared.js'], ["import * as s from '../shared.js'; s.commit(this);", 'commit through a namespace import'], ["this.emit( 'change' );", "emit('change')"],
  ];
  const green = ["el.dispatchEvent(new Event('toggle'));", "// el.dispatchEvent(new Event('change'));", "/* new Event(type) */ const t = 'x';", "import { place } from '../shared.js'; place(this);", "const m = await import('./other.js');", "el.dispatchEvent(new CustomEvent('ui-open', { detail: 1 }));"];
  const faults = [];
  for (const [code, want] of forms) { const got = ownEventForms(await minified(es, code)); if (!got.some((g) => g.includes(want))) faults.push(`${JSON.stringify(code)}: expected "${want}", got ${got.join(' | ') || 'nothing'}`); }
  for (const code of green) { const got = ownEventForms(await minified(es, code)); if (got.length) faults.push(`${JSON.stringify(code)} is no own event and was caught: ${got.join(' | ')}`); }
  check(!faults.length, 'kit: the change-path guard catches each form in its fixtures', faults.join('; '));
}

// ---- no negative margin (D42): a length that must be given back is padding on the side that needs it ----
{
  // Every source stylesheet, every page's <style> and style attribute, and every style attribute a script writes, under kit, tokens, site, demo and jig; not a generated file.
  const generated = (f) => /(^|\/)dist\//.test(f) || /^tokens\/tokens\.[\w-]+\.css$/.test(f) || /^kit\/catalog\./.test(f) || /^kit\/test\/kit\.iife\.js$/.test(f);
  const walk = async (dir) => { let out = []; for (const e of await readdir(at(dir), { withFileTypes: true }).catch(() => [])) { if (e.name === 'node_modules') continue; out = out.concat(e.isDirectory() ? await walk(`${dir}/${e.name}`) : /\.(css|html|m?js)$/.test(e.name) ? [`${dir}/${e.name}`] : []); } return out; };
  const files = [];
  for (const dir of ['kit', 'tokens', 'site', 'demo', 'jig']) for (const f of await walk(dir)) if (!generated(f)) files.push({ file: f, text: await read(f) });
  check(!negativeMarginProblems(files).length, 'kit: no negative margin in a source stylesheet, a page\'s <style> or style attribute, or a custom property a margin reads (kit, tokens, site, demo, jig; D42)',
    negativeMarginProblems(files).slice(0, 8).join('; ') + '. A length that must be given back is padding on the side that needs it, or a margin on what is placed: see docs/loops/stack/L-006-no-negative-margins-anywhere-in-the-kit/result.md');
  // Each form must bite alone, and the formula constants must pass.
  const bites = [
    ['margin: -1px', 'a.css', 'x { margin: -1px; }'],
    ['margin-top: calc(-1 * var(--x))', 'a.css', 'x { margin-top: calc(-1 * var(--x)); }'],
    ['calc(var(--x) / -2)', 'a.css', 'x { margin-block: calc(var(--x) / -2); }'],
    ['a custom property a margin reads', 'a.css', 'x { --foo-margin: calc(-1 * var(--m)); } x > y { margin-inline: 0 var(--foo-margin); }'],
    ['the fallback of a property a margin reads', 'a.css', 'x { --_x-pull: var(--x-pull, calc(-1 * var(--m))); } x { margin-inline: var(--_x-pull); }'],
    ['upper case and spaced', 'a.css', 'x { MARGIN-LEFT :  CALC( -0.5EM ); }'],
    ['a page\'s <style>', 'p.html', '<style>.a { margin-inline-start: -4px }</style><p class="a">x</p>'],
    ['a style attribute', 'p.html', '<p style="margin-top:-2px">x</p>'],
    ['a style attribute a script writes', 'a.js', "el.innerHTML = '<span style=\"margin-bottom: calc(var(--g) * -1)\">';"],
  ];
  const quiet = [
    ['the formula constant --control-margin-offset', 'a.css', ':root { --control-margin-offset: -1px; } :root { --control-margin: max(calc(var(--control-mg) * (var(--control-slot) - var(--F) + var(--control-margin-offset))), var(--control-border)); } x { margin-inline-start: var(--control-margin); }'],
    ['a commented-out one', 'a.css', '/* x { margin: -1px; } */ x { margin: 0; }'],
    ['a negative custom property no margin reads', 'a.css', 'x { --tilt: -1deg; transform: rotate(var(--tilt)); margin: 0 var(--gap); }'],
    ['a subtraction', 'a.css', 'x { margin-top: calc(var(--a) - 1px); }'],
  ];
  const faults = [];
  for (const [what, file, text] of bites) if (!negativeMarginProblems([{ file, text }]).length) faults.push(`${what}: not caught`);
  for (const [what, file, text] of quiet) { const got = negativeMarginProblems([{ file, text }]); if (got.length) faults.push(`${what}: caught, ${got[0]}`); }
  check(!faults.length, `kit: the negative-margin line catches each form in its fixtures and passes the formula constants (${bites.length} + ${quiet.length} fixtures)`, faults.join('; '));
}
  Object.assign(S, { minified });
}
