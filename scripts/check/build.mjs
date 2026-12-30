// check.mjs's section "build": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { mkdtemp, readdir } from 'node:fs/promises';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { at, read, root } from '../fs.mjs';
import { index } from '../build/registries.mjs';
import { catalog } from '../build/catalog.mjs';
import { siteData, siteAssets } from '../build/site-data.mjs';
import { outputs, buildPackages, build, buildDiffers, GENERATED } from '../build/outputs.mjs'; // the generated files, not in git (D63)
import { pruneEntryPages } from '../build/entry-pages.mjs';
import { stripJs } from '../strip.mjs';
import { jigBundle } from '../build/bundles.mjs';
import { buildCache, forgetCached } from '../build/cache.mjs';
import { section, check } from './shared.mjs';

/** What a build module may export that ends in Problems: a guard the build itself throws on (siteHtml refuses a page script it cannot inline), not a rule of the check. */
const BUILD_GUARDS = ['pageScriptProblem'];
/**
 * Code rubric S8, the layering half: what scripts/build/ builds, scripts/check/ judges. `files` maps a repo path to its text. A module of scripts/build/ that imports from scripts/check/
 * (by a static or dynamic specifier) or exports a name ending `Problems` that is no guard is a rule in the wrong place; scripts/lib.mjs only re-exports (`export { a } from './x.mjs';`).
 */
const buildLayerProblems = (files) => {
  const out = [];
  for (const [path, text] of Object.entries(files)) {
    const code = stripJs(text);
    if (path === 'scripts/lib.mjs') {
      const own = code.split('\n').map((l) => l.trim()).filter((l) => l && !/^export \{[^}]*\} from '[^']+';$/.test(l));
      if (own.length) out.push(`${path} holds code of its own (${own[0].slice(0, 40)}): a re-export is all it may hold`);
    } else if (path.startsWith('scripts/build/')) {
      const toCheck = [...code.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*)['"]([^'"]+)['"]/g)].map((m) => m[1]).filter((s) => /(^|\/)check\//.test(s));
      if (toCheck.length) out.push(`${path} imports ${toCheck[0]}: the build sits below the check`);
      const judges = [...code.matchAll(/^export\s+(?:async\s+)?(?:function|const|let|class)\s+(\w+Problems?)\b/gm)].map((m) => m[1]).filter((n) => !BUILD_GUARDS.includes(n));
      if (judges.length) out.push(`${path} exports ${judges.join(', ')}: a rule that judges goes in scripts/check/`);
    }
  }
  return out;
};

export default async function run(S) {
// ---- build: the generated files are not in git (D63), so the check builds them first, then holds the build to be deterministic ----
section('build');
{
  // What several sections read, derived once for the run (S6): the index, the catalog, the site's data and its assets. The determinism line below derives them again, apart, on purpose.
  const idx = await index(), cat = await catalog({ idx });
  S.derived = { idx, cat, data: await siteData({ idx, cat }), assets: await siteAssets() };
  const planned = outputs(S.derived);
  const first = await build({ make: planned, cache: await buildCache() }); // writes each file whose bytes differ, and skips one whose inputs are unchanged (D244); every later section reads what is on disk
  await pruneEntryPages();
  await buildPackages({ rows: planned, built: first }); // dist/packages/<name>/ (D123): the rows `build` just wrote, only pruned; read by the packages section
  for (const [path, r] of Object.entries(first)) if (r.error) check(false, `${path} builds`, r.error.message.split('\n')[0]);
  jigBundle.forget(); // or the second build would compare the first one's kept bundle with itself
  const again = await build({ write: async () => {} }); // a second build, in memory
  const differs = await buildDiffers((path) => read(path).catch(() => null), again), cachedN = Object.values(first).filter((r) => r.cached).length;
  await forgetCached(differs); // a file that differs is made again by the next build, whatever its cache entry said
  check(!differs.length, `the build is deterministic: each of the ${GENERATED.length} generated files on disk (${cachedN} kept by the cache, D244) equals a second build in memory, made without the cache`, `${differs.join(', ')}: a generator in scripts/build/ reads something besides the source (the clock, a directory's order, a random number), build() did not write it, or the cache kept a file that is not what its inputs make (its entry in .cache/build/keys.json is dropped, so the next build makes it again)`);
  // Fixtures: a generator that answers differently on its second call, and a writer that skips a file, are each caught; two equal builds are not.
  const memory = (store, skip) => async (path, text) => { if (path !== skip) store[path] = text; };
  let calls = 0;
  const make = () => [['a.txt', async () => 'a'], ['b.txt', async () => `b${calls++ ? ' at another time' : ''}`]];
  const fixBad = [];
  const store1 = {}; await build({ make: make(), write: memory(store1) });
  if ((await buildDiffers((p) => store1[p] ?? null, await build({ make: make(), write: memory({}) }))).join() !== 'b.txt') fixBad.push('a generator that differs on its second call is not caught');
  calls = 0; const store2 = {}; await build({ make: make(), write: memory(store2, 'a.txt') });
  calls = 0; if ((await buildDiffers((p) => store2[p] ?? null, await build({ make: make(), write: memory({}) }))).join() !== 'a.txt') fixBad.push('a skipped write is not caught');
  calls = 0; const store3 = {}; await build({ make: make(), write: memory(store3) });
  calls = 0; if ((await buildDiffers((p) => store3[p] ?? null, await build({ make: make(), write: memory({}) }))).length) fixBad.push('two equal builds differ');
  const thrown = await build({ make: [['c.txt', async () => { throw new Error('no'); }]], write: memory({}) });
  if (!thrown['c.txt']?.error || !(await buildDiffers(() => null, thrown)).includes('c.txt')) fixBad.push('a generator that throws is not reported');
  check(!fixBad.length, 'the build: a generator that differs on its second call, a skipped write and a throw are each caught, and two equal builds are not, on fixtures', fixBad.join('; '));

  // Every generated path is ignored by git, so no commit carries one again (git check-ignore --no-index reads .gitignore even for a file still in the index).
  // One git call for the whole list, read from stdin (L-447): asked once per path it was quadratic, 7 minutes with the icons package's modules.
  const ignored = (cwd, paths) => new Set(spawnSync('git', ['check-ignore', '--no-index', '--stdin'], { cwd, encoding: 'utf8', input: paths.join('\n') + '\n', maxBuffer: 64 * 1024 * 1024 }).stdout.split('\n').filter(Boolean));
  const rootIgnored = ignored(root, GENERATED);
  const notIgnored = GENERATED.filter((p) => !rootIgnored.has(p));
  const fixDir = await mkdtemp(join(tmpdir(), 'affine-ignore-'));
  let fixtureMissed = 'git could not run';
  try {
    const { writeFile } = await import('node:fs/promises');
    if (!spawnSync('git', ['init', '-q'], { cwd: fixDir }).status) {
      const full = await read('.gitignore');
      await writeFile(join(fixDir, '.gitignore'), full.split('\n').filter((l) => l.trim() !== 'site/dist/').join('\n'));
      const fixIgnored = ignored(fixDir, GENERATED);
      const left = GENERATED.filter((p) => !fixIgnored.has(p)), site = GENERATED.filter((p) => p.startsWith('site/dist/'));
      fixtureMissed = left.join() === site.join() && site.includes('site/dist/site.html') ? '' : left.join();
    }
  } finally { rmSync(fixDir, { recursive: true, force: true }); }
  check(!notIgnored.length && !fixtureMissed, `.gitignore ignores every generated file (${GENERATED.length}), and a fixture without its site/dist/ line leaves what is in it out, and nothing else`, notIgnored.length ? `not ignored: ${notIgnored.join(', ')}: add each to .gitignore` : `the fixture found "${fixtureMissed}" unignored, not the files of site/dist/`);
  // Code rubric S8: the generators are modules of scripts/build/ and the rules of scripts/check/; scripts/lib.mjs, split by concern in L-376, is a re-export of the two names a caller that cannot move still reads.
  const built = (await readdir(at('scripts/build'))).filter((f) => f.endsWith('.mjs')).sort();
  const layerFiles = Object.fromEntries(await Promise.all(['scripts/lib.mjs', ...built.map((f) => `scripts/build/${f}`)].map(async (p) => [p, await read(p)])));
  const layerReal = buildLayerProblems(layerFiles);
  check(!layerReal.length, `scripts: nothing under scripts/build/ (${built.length} modules) imports from scripts/check/ or exports a rule (a name ending Problems, but ${BUILD_GUARDS.join(', ')}), and scripts/lib.mjs only re-exports`, `${layerReal.slice(0, 4).join('; ')}: move the rule to scripts/check/ and import the build from it`);
  const layerFix = [
    ['a build module that imports a check module', buildLayerProblems({ 'scripts/build/x.mjs': "import { section } from '../check/shared.mjs';\nexport const x = 1;" }).length === 1],
    ['a dynamic import of one', buildLayerProblems({ 'scripts/build/x.mjs': "const m = await import('../check/shared.mjs');" }).length === 1],
    ['an exported rule', buildLayerProblems({ 'scripts/build/x.mjs': 'export function fooProblems(t) { return []; }' }).length === 1],
    ['code in lib.mjs', buildLayerProblems({ 'scripts/lib.mjs': "export { a } from './build/a.mjs';\nexport const b = 1;" }).length === 1],
    ['a clean set (a comment naming check/, a guard, a re-export)', !buildLayerProblems({ 'scripts/build/x.mjs': "// the rules are in ../check/y.mjs\nexport const pageScriptProblem = () => '';", 'scripts/lib.mjs': "export { a } from './build/a.mjs';" }).length],
  ].filter(([, ok]) => !ok).map(([what]) => what);
  check(!layerFix.length, 'scripts: a build module that imports a check module (statically or by import()), one that exports a rule, and a lib.mjs with code of its own are each caught, and a clean set is not, on fixtures', `not as expected: ${layerFix.join('; ')}`);
}
}
