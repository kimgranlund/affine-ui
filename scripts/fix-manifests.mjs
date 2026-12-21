// Rewrites each manifest's property `default` to what the CSS token block says (`npm run fix:manifests [-- --dry]`).
// A property's default is written twice, in the stylesheet's `/* tokens */` block and in the manifest's `properties`; `check` fails when they differ and this makes the manifest follow the block.
// It changes only the quoted default of a property that is in both, nothing else in the file; a property in only one of them is reported, never added or removed (exit 1).
import { readFileSync, writeFileSync } from 'node:fs';
import { elements, patternItems } from './build/registries.mjs';
import { at } from './fs.mjs';
import { stripCss as stripComments } from './strip.mjs';

const dry = process.argv.includes('--dry');
const squash = (v) => v.replace(/\s+/g, ' ').trim();

/** The token block's lines as `{ name, fallback }`: `--_<id>-<role>: var(--<id>-<role>, <default>);`, the fallback squashed as `check` reads it; null when there is no block. */
export function blockDefaults(css) {
  const mark = css.indexOf('/* tokens */');
  if (mark < 0) return null;
  const open = css.indexOf('{', mark), close = css.indexOf('}', open);
  if (open < 0 || close < 0) return null;
  const out = [];
  for (const line of stripComments(css.slice(open + 1, close)).split('\n').map((l) => l.trim()).filter(Boolean)) {
    const m = /^--_[\w-]+:\s*var\(\s*(--[\w-]+)\s*,([\s\S]*)\)\s*;$/.exec(line);
    if (m) out.push({ name: m[1], fallback: squash(m[2]) });
  }
  return out;
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const items = [...await elements(), ...await patternItems()];
const changes = [], reports = [];
for (const it of items) {
  const props = it.m.properties;
  if (!Array.isArray(props) || !props.length) continue;
  const sheet = it.css[it.css.length - 1];
  const block = blockDefaults(readFileSync(at(sheet), 'utf8'));
  if (!block) { reports.push(`${sheet}: no /* tokens */ block to read`); continue; }
  const file = `${it.dir}/${it.id}.manifest.ts`;
  let text = readFileSync(at(file), 'utf8'), edited = false;
  for (const n of block.filter((b) => !props.some((p) => p.name === b.name))) reports.push(`${file}: ${n.name} is in the block and not in the manifest: add it by hand`);
  for (const p of props) {
    const b = block.find((x) => x.name === p.name);
    if (!b) { reports.push(`${file}: ${p.name} is in the manifest and not in the block: remove it by hand`); continue; }
    if (squash(p.default) === b.fallback) continue;
    const re = new RegExp(`(\\{\\s*name:\\s*"${esc(p.name)}",\\s*default:\\s*)"((?:[^"\\\\]|\\\\.)*)"`);
    const m = re.exec(text);
    if (!m || JSON.parse(`"${m[2]}"`) !== p.default) { reports.push(`${file}: the default of ${p.name} is not a plain double-quoted string after its name: edit it by hand (the block says ${b.fallback})`); continue; }
    text = text.replace(re, (_, head) => `${head}${JSON.stringify(b.fallback)}`);
    edited = true;
    changes.push(`${file}: ${p.name}: ${p.default} -> ${b.fallback}`);
  }
  if (edited && !dry) writeFileSync(at(file), text);
}
for (const c of changes) console.log(`${dry ? 'would change' : 'changed'} ${c}`);
for (const r of reports) console.error(`not changed: ${r}`);
console.log(`${changes.length} default${changes.length === 1 ? '' : 's'} ${dry ? 'to change' : 'changed'}, ${reports.length} reported`);
process.exit(reports.length ? 1 : 0);
