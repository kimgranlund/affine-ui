// The themes (D75): the registry loaded once, a theme's file, the change set as a theme over the registry's, and the inputs the tokens package's README tabulates (D171).
import { readdir } from 'node:fs/promises';
import { themeCss, themeFromChangeSet as themeFromChangeSetOver } from '../theme.mjs';
import { inputKind, themeProblems } from '../token-schema.mjs';
import { at, read } from '../fs.mjs';
import { tokenGroups } from './tokens.mjs';
import { colorSource } from './colour.mjs';

/** Every theme, in registry order (tokens/themes/registry.ts), read once when this module loads, so `outputs()` can list each theme's file without waiting. */
/**
 * The themes and the files that did not load (L-067): `{ themes, errors }`, each error `{ file, message }`. A theme file that does not parse or throws must not stop build, check and serve,
 * so the registry is imported inside a catch; when it fails, each of `files` (`[file, url]`, the theme files) is imported alone to name the broken one, and the themes are none.
 * `registry` and `files` are URLs a fixture may replace (a `data:` module).
 */
export async function loadThemes(registry = at('tokens/themes/registry.ts'), files = null) {
  try { return { themes: (await import(registry)).default, errors: [] }; }
  catch (e) {
    const list = files ?? (await readdir(at('tokens/themes')).catch(() => [])).filter((f) => f.endsWith('.theme.ts') || f === 'theme.ts').sort().map((f) => [`tokens/themes/${f}`, at(`tokens/themes/${f}`)]);
    const errors = [];
    for (const [file, url] of list) { try { await import(url); } catch (x) { errors.push({ file, message: String(x?.message ?? x).split('\n')[0] }); } }
    if (!errors.length) errors.push({ file: 'tokens/themes/registry.ts', message: String(e?.message ?? e).split('\n')[0] });
    return { themes: [], errors };
  }
}
const LOADED_THEMES = await loadThemes();
export const THEMES = LOADED_THEMES.themes;
/** The theme files that did not load, each `{ file, message }`: `check` prints a FAIL naming each, the build exits 1 naming each, and the rest of both runs. */
export const THEME_ERRORS = LOADED_THEMES.errors;
export const themes = async () => THEMES;
/** tokens/tokens.theme-<id>.css as the build writes it. */
export const themeFile = async (theme) => themeCss(theme, { groups: await tokenGroups(), src: await colorSource(), faces: theme.faces ? await read(theme.faces.stylesheet) : null });
/** `themeFromChangeSet` of scripts/theme.mjs over the registry's themes (the repo's path: a set made under another theme is that theme with the changes over it). The doc is there. */
export const themeFromChangeSet = (set, meta, groups, themes = THEMES) => themeFromChangeSetOver(set, meta, groups, themes);
/** A theme as the text of its file, tokens/themes/<id>.theme.ts. */
export const themeSource = (theme) => `import { defineTheme } from './theme.ts';\n\n/** ${theme.name}: ${theme.sentence.replaceAll('*/', '* /')} */\nexport default defineTheme(${JSON.stringify(theme, null, 2)});\n`;
/** What the bin knows of the token groups, as JSON: each group's id, its constants' names and defaults and its derived tokens' names (a theme names an input, and a derived token is refused by name). Elevation's casts are generated again from the constants. */
export function themeData(groups) {
  return { groups: groups.map((g) => ({ id: g.id, constants: g.constants.map((c) => ({ name: c.name, default: c.default })), derived: g.derived.map((d) => ({ name: d.name })) })) };
}
/** A value of the kind of `def` (inputKind) that is not `def`, to put an input through `themeProblems`. */
const probeValue = (def) => {
  const s = String(def).trim(), kind = inputKind(s), n = parseFloat(s);
  return kind === 'number' ? String(n + 1) : kind === 'px' ? `${n + 1}px` : kind === 'time' ? `${n + 1}${/ms$/.test(s) ? 'ms' : 's'}` : kind === 'keyword' ? 'probe-value' : `0 ${s}`;
};
/** The inputs a theme may set, each `{ group, name, default, kind, field }`: a constant that `themeProblems` accepts as a one-override theme (a colour role or step, a relief role, a derived token is refused), in the registry's order. `field` is where the theme holds it (`elevation` or `constants`). */
export function themeInputs(groups) {
  const ctx = { groups, families: [], scales: [], MATERIALS: ['flat'], files: ['affine.theme.ts', 'probe.theme.ts'], exists: () => false };
  const affine = { id: 'affine', name: 'Affine', sentence: 'x', status: 'stable', colour: {}, material: 'flat' };
  const out = [];
  for (const g of groups) for (const c of g.constants) {
    const field = g.id === 'elevation' ? 'elevation' : 'constants';
    const probe = { id: 'probe', name: 'Probe', sentence: 'x', status: 'experimental', colour: {}, material: 'flat', [field]: { [c.name]: { value: probeValue(c.default), reason: 'probe' } } };
    if (!themeProblems([affine, probe], ctx).length) out.push({ group: g.id, name: c.name, default: c.default, kind: inputKind(c.default), field });
  }
  return out;
}
/** The README's table of theme inputs (the tokens package, `__THEME_INPUTS__`): a row per input `themeProblems` accepts, with its group, default and kind. */
export function themeInputsTable(groups) {
  const cell = (t) => String(t).replaceAll('|', '\\|');
  return ['| Constant | Group | Default | Kind |', '|---|---|---|---|', ...themeInputs(groups).map((i) => `| \`${i.name}\` | ${i.group} | \`${cell(i.default)}\` | ${i.kind} |`)].join('\n');
}
