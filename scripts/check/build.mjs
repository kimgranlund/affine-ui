// check.mjs's section "build": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { mkdtemp } from 'node:fs/promises';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { at, read, root } from '../lib.mjs';
import { index, catalog, siteData, siteAssets, outputs } from '../lib.mjs';
import { buildPackages } from '../lib.mjs'; // the three npm packages (D123, D137)
import { build, buildDiffers, GENERATED } from '../lib.mjs'; // the generated files, not in git (D63)
import { section, check } from './shared.mjs';

export default async function run(S) {
// ---- build: the generated files are not in git (D63), so the check builds them first, then holds the build to be deterministic ----
section('build');
{
  // What several sections read, derived once for the run (S6): the index, the catalog, the site's data and its assets. The determinism line below derives them again, apart, on purpose.
  const idx = await index(), cat = await catalog({ idx });
  S.derived = { idx, cat, data: await siteData({ idx, cat }), assets: await siteAssets() };
  const planned = outputs(S.derived);
  const first = await build({ make: planned }); // writes each file whose bytes differ; every later section reads what it wrote
  await buildPackages({ rows: planned, built: first }); // dist/packages/<name>/ (D123): the rows `build` just wrote, only pruned; read by the packages section
  for (const [path, r] of Object.entries(first)) if (r.error) check(false, `${path} builds`, r.error.message.split('\n')[0]);
  const again = await build({ write: async () => {} }); // a second build, in memory
  const differs = await buildDiffers((path) => read(path).catch(() => null), again);
  check(!differs.length, `the build is deterministic: each of the ${GENERATED.length} generated files it wrote equals a second build in memory`, `${differs.join(', ')}: a generator in scripts/lib.mjs reads something besides the source (the clock, a directory's order, a random number), or build() did not write it`);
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
  const ignored = (cwd, paths) => spawnSync('git', ['check-ignore', '--no-index', '--', ...paths], { cwd, encoding: 'utf8' }).stdout.split('\n').filter(Boolean);
  const notIgnored = GENERATED.filter((p) => !ignored(root, GENERATED).includes(p));
  const fixDir = await mkdtemp(join(tmpdir(), 'affine-ignore-'));
  let fixtureMissed = 'git could not run';
  try {
    const { writeFile } = await import('node:fs/promises');
    if (!spawnSync('git', ['init', '-q'], { cwd: fixDir }).status) {
      const full = await read('.gitignore');
      await writeFile(join(fixDir, '.gitignore'), full.split('\n').filter((l) => l.trim() !== 'site/dist/').join('\n'));
      fixtureMissed = GENERATED.filter((p) => !ignored(fixDir, GENERATED).includes(p)).join();
    }
  } finally { rmSync(fixDir, { recursive: true, force: true }); }
  check(!notIgnored.length && fixtureMissed === 'site/dist/site.html', `.gitignore ignores every generated file (${GENERATED.length}), and a fixture without its site/dist/ line leaves site/dist/site.html out`, notIgnored.length ? `not ignored: ${notIgnored.join(', ')}: add each to .gitignore` : `the fixture found "${fixtureMissed}" unignored, not site/dist/site.html`);
}
}
