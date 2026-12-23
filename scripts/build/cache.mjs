// The build's cache (D244): a generated file whose inputs hash as they did when it was last written, and whose bytes on disk are still the ones written then, is not made again.
// The keys live in `.cache/build/keys.json` (ignored by git). Only `scripts/build.mjs` and the check's first build ask for it; the check's determinism line builds again for real, without it, and compares
// that build with the files on disk, so a stale entry (a key that matches over a wrong file) is a FAIL there, never a pass.
// Inputs, per output, by `inputsOf`: a token stylesheet reads tokens/ (its generators' imports and reads, by an esbuild metafile and their fs calls, stay there; the theme faces too), Compose's two files compose/ and package.json; every other output (the jig, the demo, the catalog,
// the site, the record pages, the packages) reads too much to list (the registries, every manifest, esbuild's bundles, the records), so its key is the whole source tree: it is skipped only when nothing changed.
// Every key also holds the generators' own code (scripts/build/ and the modules beside it they import), package.json, the lockfile and Node's version.
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname } from 'node:path';
import { at, root } from '../fs.mjs';

/** Where the keys are kept, from the root. */
export const CACHE_FILE = '.cache/build/keys.json';
/** The generators' own code and what pins their tools: in every key. */
const CODE = [/^scripts\/build\//, /^scripts\/(fs|strip|theme|token-schema|public-pages|lib)\.mjs$/, /^package(-lock)?\.json$/];
/** Never read into a key, whatever git says: the environment files. */
const NEVER = /(^|\/)\.env(\.|$)/;

/** The inputs of one output path, as a test over the tree's paths; null means the whole tree. Pure. */
export const inputsOf = (path) => {
  if (/^tokens\/(tokens\.[^/]+\.css|scale\.data\.js)$/.test(path)) return (f) => f.startsWith('tokens/') || f === 'kit/manifest.ts';
  if (path === 'compose/registry.json' || path === 'compose/api.js') return (f) => f.startsWith('compose/');
  return null;
};

/**
 * The source tree's files (tracked, and untracked but not ignored: the generated files and `.cache/` are ignored), each with what stands for its bytes: git's blob id for a tracked file
 * the working tree has not changed (git status compares each file's stat with the index and reads it when they differ), null for one changed or untracked (its bytes are hashed). Null where git cannot say.
 */
const treeFiles = () => {
  const git = (...a) => spawnSync('git', ['--no-optional-locks', ...a], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
  // Only a checkout whose own top is the root: a copy inside another repo (a scratch copy under an ignored folder) would list nothing, and its key would never change.
  const top = git('rev-parse', '--show-toplevel');
  try { if (top.status || realpathSync(top.stdout.trim()) !== realpathSync(root)) return null; } catch { return null; }
  const st = git('status', '--porcelain', '-z', '--untracked-files=all', '--no-renames'), ls = git('ls-files', '-s', '-z');
  if (st.status || ls.status) return null;
  const changed = new Set(st.stdout.split('\0').filter(Boolean).map((l) => l.slice(3)));
  const out = new Map();
  for (const row of ls.stdout.split('\0').filter(Boolean)) { const [meta, f] = row.split('\t'); out.set(f, changed.has(f) ? null : meta.split(' ')[1]); }
  for (const f of changed) out.set(f, null);
  return new Map([...out].filter(([f]) => !NEVER.test(f)).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
};

const hashOf = (text) => createHash('sha256').update(text).digest('hex');
/** The kept keys, or none: a file that is missing or does not parse (a run killed while it wrote) is an empty cache, never a throw. */
const readKept = async () => { try { const v = JSON.parse(await readFile(at(CACHE_FILE), 'utf8')); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } };
/** Writes the keys whole or not at all: to a file of its own, then renamed over the old. */
const writeKept = async (kept) => { const tmp = at(`${CACHE_FILE}.${process.pid}.tmp`); await mkdir(dirname(tmp), { recursive: true }); await writeFile(tmp, JSON.stringify(kept, null, 1) + '\n'); await rename(tmp, at(CACHE_FILE)); };

/**
 * The cache for one build: `keyOf(path)` the hash of that output's inputs (null where the tree cannot be read: then nothing is cached), `fresh(path)` the text on disk when its key and bytes are those recorded,
 * `record(path, text)` after a write, `save()` at the end. Each changed or untracked file is read and hashed once per build; git's blob id stands for every other.
 */
export async function buildCache() {
  const files = treeFiles();
  const kept = await readKept();
  const next = { ...kept };
  const fileHash = new Map();
  const hashFile = async (f) => { if (!fileHash.has(f)) fileHash.set(f, files.get(f) ? Promise.resolve(`git ${files.get(f)}`) : readFile(at(f)).then(hashOf, () => 'gone')); return fileHash.get(f); };
  const keys = new Map();
  const keyOf = async (path) => {
    if (!files) return null;
    const test = inputsOf(path), group = test ? path.replace(/^tokens\/.*$/, 'tokens').replace(/^compose\/.*$/, 'compose') : 'tree';
    if (!keys.has(group)) keys.set(group, (async () => {
      const chosen = [...files.keys()].filter((f) => !test || test(f) || CODE.some((re) => re.test(f)));
      const h = createHash('sha256').update(`node ${process.version}\n`);
      for (const f of chosen) h.update(`${f}\0${await hashFile(f)}\n`);
      return h.digest('hex');
    })());
    return keys.get(group);
  };
  return {
    keyOf,
    async fresh(path) {
      const key = await keyOf(path), entry = kept[path];
      if (!key || !entry || entry.key !== key) return null;
      const text = await readFile(at(path), 'utf8').catch(() => null);
      return text !== null && hashOf(text) === entry.out ? text : null;
    },
    async record(path, text) { const key = await keyOf(path); if (key) next[path] = { key, out: hashOf(text) }; else delete next[path]; },
    forget(path) { delete next[path]; },
    save: () => writeKept(next),
  };
}

/** Drops the entries of `paths` from the kept keys, so the next build makes those files again: the check calls it for each file its determinism line found different. */
export async function forgetCached(paths) {
  if (!paths.length) return;
  const kept = await readKept();
  for (const p of paths) delete kept[p];
  await writeKept(kept);
}
