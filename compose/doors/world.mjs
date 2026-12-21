// @ts-check
/**
 * world.mjs: what a document stands in, read from this repository for the doors that run in Node. It imports the validator, the catalog's
 * generator, the token and theme registries and the A2UI adapter; nothing of compose/ but the doors imports it.
 *
 *   loadWorld({ cat? }) → { catalog, validate, parse, a2ui, constants, themes, themeAttributes, themeConstants, version }
 *
 * `catalog` is `cat`, a catalog already made (the build passes its own, so it derives none again and reads no stale file), else kit/catalog.json
 * where it is built, else the same catalog made in memory from the manifests. `constants` are the token
 * groups' constants, each `{ name, default, group, note }`; `themes` the ids of tokens/themes/registry.ts; `themeConstants` what each theme
 * sets over the defaults. The kernel (session.js) takes this object and reads no file itself, so a page can hand it the same data.
 */
import { readFile } from 'node:fs/promises';
import { validate, parse } from '../../scripts/validate.mjs';
import { themeAttributes } from '../../scripts/theme.mjs';
import { createA2ui } from '../../kit/core/a2ui.js';

const at = (/** @type {string} */ p) => new URL(`../../${p}`, import.meta.url);

/** @param {{ cat?: object }} [options] */
export async function loadWorld({ cat } = {}) {
  const text = cat ? null : await readFile(at('kit/catalog.json'), 'utf8').catch(() => null);
  const catalog = cat ?? (text ? JSON.parse(text) : await (await import('../../scripts/lib.mjs')).catalog());
  const { tokenGroups } = await import('../../tokens/registry.ts');
  const { themes } = await import('../../tokens/themes/registry.ts');
  const a2 = await import('../../kit/a2ui.ts');
  const { version } = JSON.parse(await readFile(at('package.json'), 'utf8'));
  return {
    catalog, validate, parse, version,
    a2ui: createA2ui({ components: a2.a2uiBasicCatalog, icons: a2.materialToPhosphor }),
    constants: tokenGroups.flatMap((/** @type {any} */ g) => g.constants.map((/** @type {any} */ c) => ({ name: c.name, default: c.default, group: g.id, note: c.note ?? '' }))),
    themes: themes.map((/** @type {any} */ t) => t.id),
    themeAttributes: Object.fromEntries(themes.map((/** @type {any} */ t) => [t.id, themeAttributes(t)])),
    themeConstants: Object.fromEntries(themes.map((/** @type {any} */ t) => [t.id, Object.fromEntries(Object.entries({ ...t.constants, ...t.elevation }).map(([k, v]) => [k, /** @type {any} */ (v).value]))])),
  };
}
