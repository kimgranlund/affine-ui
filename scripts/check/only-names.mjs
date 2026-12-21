// The names `check --only` accepts, and the nearest ones for a name it does not know.
import { readdir } from 'node:fs/promises';
import { at } from '../fs.mjs';
import { blocks, components, elementsFrom, patternItemsFrom, patterns, privateComponents, shells } from '../build/registries.mjs';

/** Every name `check --only` takes: a component id, a block's, shell's or private component's tag, `pattern-<id>`, a kit/test file's name, `pages` and `site`. Read from the registries and the folder, cheap. */
export async function onlyNames() {
  const files = (await readdir(at('kit/test'))).filter((f) => f.endsWith('.test.js')).map((f) => f.slice(0, -'.test.js'.length));
  const data = { components: await components(), patterns: await patterns(), blocks: await blocks(), shells: await shells(), private: await privateComponents() };
  const keys = [...elementsFrom(data).filter((e) => e.layer !== 'components').map((e) => e.key), ...patternItemsFrom(data.patterns).map((r) => r.key)];
  return { files, components: data.components.map((c) => c.id), keys, all: [...new Set([...files, ...data.components.map((c) => c.id), ...keys, 'pages', 'site'])] };
}
/** The names of `wanted` that `onlyNames()` does not hold, each with the nearest valid names (those that contain it or it contains, else the closest by edit distance). */
export function unknownOnly(wanted, valid) {
  const dist = (a, b) => { let row = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; } return row[b.length]; };
  return wanted.filter((n) => !valid.includes(n)).map((name) => {
    const near = valid.filter((v) => v.includes(name) || name.includes(v));
    const close = [...valid].sort((a, b) => dist(name, a) - dist(name, b)).filter((v) => dist(name, v) <= Math.max(2, name.length / 3)).slice(0, 3);
    return { name, suggest: [...new Set([...near.slice(0, 5), ...close])].slice(0, 5) };
  });
}
