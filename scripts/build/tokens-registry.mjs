// The tokens package's registry.json (D220): every token group, its guides and tokens, and every theme, from the token manifests and the theme registry. Pure: `tokensRegistry` takes what was read.
import { tokenKind } from './tokens.mjs';
import { themeAttributes } from '../theme.mjs';
import { CDN_BASE } from './readme.mjs';

const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
/**
 * `{ schema, package, version, start, files, groups, themes }`. A group: its id, title, summary, system, its own file (`groups/<id>.css`) and the system file it is built into, its layers, its guides
 * (each `{ tokens, layer, kind?, scales, what, use, avoid? }`, once, as the manifest groups them: what a token is for and when not to use it) and its tokens (a constant's `value`, a derived token's
 * `formula` and, where the manifest has one, its `line` in F, such as `2F - 8`). A theme: its file, the attributes the root needs (`themeAttributes`) and what it overrides.
 * @param {any[]} groups `tokenGroups()` @param {any[]} themes `THEMES` @param {string} version
 */
export function tokensRegistry(groups, themes, version) {
  return {
    schema: 1, package: '@affine-ui/tokens', version,
    start: { file: '@affine-ui/catalog/index.json', cdn: `${CDN_BASE}@affine-ui/catalog@${version}/index.json`, why: 'every part of the kit, the files it loads, and a page that loads it' },
    files: { all: 'all.css', dtcg: ['light.tokens.json', 'dark.tokens.json'] },
    groups: groups.map((g) => ({
      id: g.id, title: g.title, summary: g.summary, system: g.system, file: `groups/${g.id}.css`, builtInto: `${tokenKind(g.id)}.css`,
      layers: (g.layers ?? []).map((l) => pick(l, ['id', 'name', 'what'])),
      guides: (g.guidance ?? []).map((e) => ({ tokens: [...e.tokens], ...pick(e, ['layer', 'kind', 'scales', 'what', 'use']), ...(e.avoid?.length ? { avoid: e.avoid.map((a) => pick(a, ['when', 'instead', 'why'])) } : {}) })),
      tokens: [...g.constants.map((c) => ({ name: c.name, value: c.default })), ...g.derived.map((d) => ({ name: d.name, formula: d.formula, ...(d.linked ? { linked: d.linked } : {}), ...(d.line ? { line: d.line } : {}) }))],
    })),
    themes: themes.map((t) => ({
      id: t.id, name: t.name, sentence: t.sentence, status: t.status, file: `themes/${t.id}.css`, attributes: themeAttributes(t),
      overrides: {
        ...(Object.keys(t.colour ?? {}).length ? { colour: Object.fromEntries(Object.entries(t.colour).map(([k, v]) => [k, { light: v.light, dark: v.dark }])) } : {}),
        material: t.material,
        ...(t.elevation && Object.keys(t.elevation).length ? { elevation: Object.keys(t.elevation) } : {}),
        ...(t.constants && Object.keys(t.constants).length ? { constants: Object.keys(t.constants) } : {}),
        ...(t.faces ? { faces: { in: `themes/${t.id}.css`, what: t.faces.reason } } : {}),
      },
    })),
  };
}
