// Shared by the colour probes. Usage in a probe: node probe-x.mjs <worktree>
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
export const wt = process.argv[2];
if (!wt) { console.error('usage: node <probe> <worktree>'); process.exit(2); }
export const req = createRequire(join(wt, 'package.json'));
export const pw = req('playwright');
export const radixDir = dirname(req.resolve('@radix-ui/colors/package.json'));
export const { serve } = await import(pathToFileURL(join(wt, 'scripts/serve.mjs')).href);
const rgb = (hex) => { const h = hex.slice(1); return `rgb(${parseInt(h.slice(0, 2), 16)}, ${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)})`; };
// The first block of a Radix file is its sRGB hex block.
export function scale(file) {
  const css = readFileSync(join(radixDir, file + '.css'), 'utf8');
  const block = css.slice(0, css.indexOf('}'));
  const out = {};
  for (const m of block.matchAll(/--[a-z]+-(\d+):\s*(#[0-9a-f]{6});/g)) out[m[1]] = rgb(m[2]);
  if (Object.keys(out).length !== 12) throw new Error(file + ': not 12 steps');
  return out;
}
// Expected values, from the package and the user's table in docs/STATE.md ("### Settled"), not from the manifest.
export function expected(mode) {
  const N = scale(mode === 'light' ? 'slate' : 'sand-dark'), A = scale(mode === 'light' ? 'sky' : 'blue-dark'), R = scale(mode === 'light' ? 'red' : 'red-dark');
  const e = {};
  for (let n = 1; n <= 12; n++) { e[`--neutral-${n}`] = N[n]; e[`--accent-${n}`] = A[n]; }
  Object.assign(e, {
    '--color-paper': mode === 'light' ? N[2] : N[1], '--color-bench': mode === 'light' ? N[1] : N[2],
    '--color-line': N[6], '--color-edge': N[7], '--color-track': N[4], '--color-muted': N[11], '--color-ink': N[12],
    '--color-accent': A[9], '--color-tint': A[5], '--color-on-accent': mode === 'light' ? 'rgb(28, 32, 36)' : 'rgb(255, 255, 255)', '--color-bad': R[11],
    ring: `${A[8]} solid 2px`,
  });
  return e;
}
export const names = Object.keys(expected('light')).filter((n) => n !== 'ring');
export const swatches = names.map((n) => `<i data-n="${n}" style="color:var(${n})"></i>`).join('') + '<i data-n="ring" style="outline:var(--focus-ring)"></i>';
export const readSwatches = (rootSel) => `(() => { const o = {}; for (const el of document.querySelectorAll('${rootSel} i[data-n]')) { const s = getComputedStyle(el); o[el.dataset.n] = el.dataset.n === 'ring' ? s.outlineColor + ' ' + s.outlineStyle + ' ' + s.outlineWidth : s.color; } return o; })()`;
export function diff(got, want) { const bad = []; for (const k of Object.keys(want)) if (got[k] !== want[k]) bad.push(`${k}: got ${got[k]}, want ${want[k]}`); return bad; }
let fails = 0;
export const say = (ok, line, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'BAD '} ${line}${ok || !detail ? '' : '\n       ' + detail}`); };
export const done = () => { console.log(fails ? `${fails} BAD` : 'all ok'); process.exit(fails ? 1 : 0); };
