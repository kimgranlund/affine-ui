// Shared by build.mjs and check.mjs: where things are, and how the generated files are made.
import { readFile, readdir } from 'node:fs/promises';
import { readdirSync, existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join, posix, relative } from 'node:path';
import { OPTIONAL_CONTEXTS } from '../kit/manifest.ts'; // a context that needs no provider (L-228)
import { attributeText, isLive, read as bindRead } from '../kit/core/bind.js'; // a block's view as markup (L-244)
import { Fragment, For } from '../kit/core/jsx.js';
import { signal } from '../kit/core/signals.js';

export const root = fileURLToPath(new URL('..', import.meta.url));
export const at = (...parts) => join(root, ...parts);
export const read = (...parts) => readFile(at(...parts), 'utf8');

/** Every token group, in registry order; the elevation group with its generated casts in `derived` (`withGenerated`), so every reader sees the tokens the built file declares. */
export const tokenGroups = async () => (await import(at('tokens/registry.ts'))).default.map(withGenerated);

/**
 * The elevation group's casts (L-061, D82), after massimo-v4's packages/ui/src/shadows.ts: generated from the group's constants (`constants`, the manifest's, which `check` holds to elevation.css), never typed.
 * q = unit-share x M. A cast at height h (scale s, N key layers) is a contact layer, drop contact-drop x q, blur contact-blur x q, alpha contact / (1 + s), then key layers k = 1 to N,
 * drop y_k = 2s x q x ratio^(k - N), blur blur x y_k, spread -spread x y_k, alpha budget x (1 - decay) x decay^(k - 1) / (1 - decay^N), so the key alphas sum to the budget at every height.
 * A recess (inset-1, inset-2) is N inset layers, drop s x q x ratio^(k - N), blur blur x y_k, no spread, from the inset budget and decay. Every alpha is a light-dark() pair over the scheme's shade.
 * A length is `calc(<coefficient> * var(--margin))`; a coefficient and an alpha are printed at CAST_DIGITS significant digits (L-064): a shadow is paint and may be fractional (D82), and a double's own shortest form prints float noise (0.39999999999999997 for 0.4).
 *  Seven is the least that leaves every length coefficient as the formula gives it (0.03515625, 9/256, has seven), so only the alphas lose digits.
 * Returns derived entries `{ name, formula, note, layers }`, h0 to h5 then the insets; `layers` is the layer count a browser reads back. Throws on a missing or malformed constant.
 */
/** The significant digits a cast prints each number at (L-064, D82). */
export const CAST_DIGITS = 7;
export function elevationCasts(constants) {
  const c = Object.fromEntries(constants.map((k) => [k.name.replace(/^--elevation-/, ''), k.default]));
  const num = (key) => { const v = Number(c[key]); if (c[key] === undefined || !Number.isFinite(v)) throw new Error(`the elevation group has no number --elevation-${key}`); return v; };
  const shade = (scheme) => { const m = /^rgb\((\d+) (\d+) (\d+)\)$/.exec(c[`${scheme}-shade`] ?? ''); if (!m) throw new Error(`--elevation-${scheme}-shade is not rgb(r g b)`); return `${m[1]} ${m[2]} ${m[3]}`; };
  const keysOf = (key) => { const n = num(key); if (!Number.isInteger(n) || n < 1) throw new Error(`--elevation-${key} is not a whole count of layers`); return n; };
  const share = num('unit-share'), ratio = num('ratio'), blur = num('blur'), spread = num('spread');
  const fig = (x) => Number(x.toPrecision(CAST_DIGITS));
  const len = (k) => (k === 0 ? '0' : `calc(${fig(k)} * var(--margin))`);
  const color = (a) => `light-dark(rgb(${shade('light')} / ${fig(a.light)}), rgb(${shade('dark')} / ${fig(a.dark)}))`;
  const layer = (inset, y, b, sp, a) => `${inset ? 'inset ' : ''}0 ${len(y)} ${len(b)} ${len(sp)} ${color(a)}`;
  const series = (scheme, budget, decay, n) => Array.from({ length: n }, (_, i) => (num(`${scheme}-${budget}`) * (1 - num(`${scheme}-${decay}`)) * num(`${scheme}-${decay}`) ** i) / (1 - num(`${scheme}-${decay}`) ** n));
  const out = [{ name: '--elevation-h0', formula: 'none', note: 'h0 casts no shadow', layers: 0 }];
  for (const h of ['h1', 'h2', 'h3', 'h4', 'h5']) {
    const s = num(`${h}-scale`), n = keysOf(`${h}-keys`);
    const light = series('light', 'budget', 'decay', n), dark = series('dark', 'budget', 'decay', n);
    const layers = [layer(false, share * num('contact-drop'), share * num('contact-blur'), 0, { light: num('light-contact') / (1 + s), dark: num('dark-contact') / (1 + s) })];
    for (let i = 0; i < n; i++) { const y = share * 2 * s * ratio ** (i + 1 - n); layers.push(layer(false, y, blur * y, -spread * y, { light: light[i], dark: dark[i] })); }
    out.push({ name: `--elevation-${h}`, formula: layers.join(', '), note: `generated: a contact layer and ${n} key layers at scale ${s}`, layers: n + 1 });
  }
  for (const r of ['inset-1', 'inset-2']) {
    const s = num(`${r}-scale`), n = keysOf(`${r}-keys`);
    const light = series('light', 'inset-budget', 'inset-decay', n), dark = series('dark', 'inset-budget', 'inset-decay', n);
    const layers = Array.from({ length: n }, (_, i) => { const y = share * s * ratio ** (i + 1 - n); return layer(true, y, blur * y, 0, { light: light[i], dark: dark[i] }); });
    out.push({ name: `--elevation-${r}`, formula: layers.join(', '), note: `generated: ${n} inset layers at scale ${s}`, layers: n });
  }
  return out;
}
/** The groups whose derived tokens are generated, by id: the generator over the group's constants. */
export const GENERATED_DERIVED = { elevation: elevationCasts };
/** A group as the build reads it: the elevation group gains its generated casts after its own derived entries; every other group as it is. The manifest module is not changed. */
export function withGenerated(group) {
  const make = GENERATED_DERIVED[group.id];
  return make ? { ...group, derived: [...group.derived, ...make(group.constants).map(({ layers, ...d }) => d)] } : group;
}
/** A group's first stylesheet as the build writes it: its derived block gains the generated declarations of `withGenerated`, each `--name: formula;` on a line of its own. */
export async function groupCss(group) {
  const css = await read('tokens', group.id, group.files[0]);
  const make = GENERATED_DERIVED[group.id];
  if (!make) return css;
  const decls = make(group.constants).map((d) => `  ${d.name}: ${d.formula};`).join('\n');
  const re = /(\n:root, \.scope, ui-tier \{\n[\s\S]*?)(\n\})/;
  if (!re.test(css)) throw new Error(`tokens/${group.id}/${group.files[0]} has no derived block for its generated tokens`);
  return css.replace(re, (m, head, end) => `${head}\n${decls}${end}`);
}
export const components = async () => (await import(at('kit/components/registry.ts'))).default;

/** Folders of a parent that hold a manifest. */
export async function manifestFolders(parent) {
  const out = [];
  for (const entry of await readdir(at(parent), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const files = await readdir(at(parent, entry.name));
    if (files.includes(`${entry.name}.manifest.ts`)) out.push(entry.name);
  }
  return out.sort();
}

/** The three sections of a group's token stylesheet: constants, derived, and the rules after them. */
export function sections(css) {
  const constants = /(^|\n):root \{\n([\s\S]*?)\n\}/.exec(css);
  const derived = /\n:root, \.scope, ui-tier \{\n([\s\S]*?)\n\}/.exec(css);
  const extra = css.includes('\n/* rules */\n') ? css.slice(css.indexOf('\n/* rules */\n') + 13) : '';
  const property = /@property[^\n]*\n/.exec(css)?.[0] ?? '';
  return { property, constants: constants?.[2] ?? '', derived: derived?.[1] ?? '', extra };
}

/** tokens/tokens.<kind>.css, kind geometry, color or motion: the groups of that kind (`tokenKind`), in registry order. */
export async function tokenFile(kind) {
  let out = `/* GENERATED by scripts/build.mjs from tokens/<group>/ (${kind} groups). Do not edit: change the group stylesheet and run \`npm run build\`. */\n`;
  for (const group of await tokenGroups()) {
    if (tokenKind(group.id) !== kind) continue;
    for (const [i, file] of group.files.entries()) out += '\n' + (i === 0 ? await groupCss(group) : await read('tokens', group.id, file)).trimEnd() + '\n';
  }
  return out;
}

/** The colour source: the user's "Radix colors in HCT" boards (D78), one file per family (tokens/color/source/radix/<family>.json, each board's data copied unchanged), read as data.
 * Each holds `steps` 1 to 12 per mode, each with its Display P3 `css` (the default) and its `srgb.css` (the sRGB boards' value, the companion's), `alpha` a1 to a12 (sRGB, both files), and `tonal` 050 to 950 (kept from the nowind export of D74; the boards carry none).
 * The build passes each `css` through as written; CSS stays the token format (D16). `colorSource()` is { <family>: file }, the families in name order. */
export const colorSourcePath = 'tokens/color/source/radix';
export const colorSource = async () => {
  const names = (await readdir(at(colorSourcePath))).filter((f) => f.endsWith('.json')).sort();
  return Object.fromEntries(await Promise.all(names.map(async (f) => [f.slice(0, -5), JSON.parse(await read(colorSourcePath, f))])));
};

/** The six semantic scales of color.css (D74): each scale's family in light and in dark. */
export const colorScales = { neutral: ['slate', 'sand'], accent: ['blue', 'blue'], critical: ['red', 'red'], warning: ['amber', 'amber'], success: ['green', 'green'], information: ['blue', 'blue'] };
/** The text colour on a scale's step 9 (`--<scale>-contrast`): white in both modes on every scale, a pick of L-041. */
export const colorContrast = 'light-dark(white, white)';
/** What color.css must hold for the defaults, from the source: each semantic scale's steps 1 to 12 and a1 to a12, `light-dark(light, dark)` of the source's own `css`, its `-contrast`, and the roles that point at a scale's step: on-accent at the accent's contrast, each status role at step 11 of its own scale.
 * `gamut` 'srgb' takes each step 1 to 12 from its `srgb.css` instead (tokens.color.srgb.css, D78); the alpha steps are sRGB in both. */
export function colorDefaults(src, gamut = 'p3') {
  const css = (fam, group, step, mode) => { const v = src?.[fam]?.[group]?.[step]?.[mode]; return gamut === 'srgb' && group === 'steps' ? v?.srgb?.css : v?.css; };
  const out = {};
  for (const [scale, [l, d]] of Object.entries(colorScales)) {
    for (let n = 1; n <= 12; n++) out[`--${scale}-${n}`] = `light-dark(${css(l, 'steps', n, 'light')}, ${css(d, 'steps', n, 'dark')})`;
    for (let n = 1; n <= 12; n++) out[`--${scale}-a${n}`] = `light-dark(${css(l, 'alpha', 'a' + n, 'light')}, ${css(d, 'alpha', 'a' + n, 'dark')})`;
    out[`--${scale}-contrast`] = colorContrast;
  }
  out['--color-on-accent'] = 'var(--accent-contrast)';
  for (const s of ['critical', 'warning', 'success', 'information']) out[`--color-${s}`] = `var(--${s}-11)`;
  return out;
}

/** tokens/tokens.palettes.css: optional, like tokens/fonts.css. Every family of the source as --<family>-1..12 and --<family>-a1..a12 (light-dark pairs) and --<family>-050..950 (one value), each the source's own `css`, unconverted and unrounded. It sets its own color-scheme, so it loads alone. */
export async function paletteFile() {
  const src = await colorSource();
  let out = `/* GENERATED by scripts/build.mjs from ${colorSourcePath}/<family>.json (the Radix export). Do not edit: run \`npm run build\`.\n   Optional, like tokens/fonts.css: link it after tokens/tokens.color.css to use any family. It loads alone.\n   --<family>-1..12 and -a1..a12 are light-dark(light, dark); -050..950 is one ramp for both schemes. Each value is the source's own css, passed through. */\n:root {\n  color-scheme: light dark;\n`;
  for (const [fam, f] of Object.entries(src)) {
    out += `  /* ${fam} */\n`;
    for (const k of Object.keys(f.steps).sort((a, b) => a - b)) out += `  --${fam}-${k}: light-dark(${f.steps[k].light.css}, ${f.steps[k].dark.css});\n`;
    for (const k of Object.keys(f.alpha).sort((a, b) => a.slice(1) - b.slice(1))) out += `  --${fam}-${k}: light-dark(${f.alpha[k].light.css}, ${f.alpha[k].dark.css});\n`;
    for (const k of Object.keys(f.tonal).sort((a, b) => Number(a) - Number(b))) out += `  --${fam}-${k}: ${f.tonal[k].css};\n`;
  }
  return out + `}\n:root[data-theme="dark"] { color-scheme: dark; }\n:root[data-theme="light"] { color-scheme: light; }\n`;
}

/** tokens/tokens.color.srgb.css (D78): tokens.color.css with each of the six scales' steps 1 to 12 taken from the sRGB boards (`srgb.css`) instead of Display P3, every other line the same, so a page links it instead of tokens.color.css, or after it, to stay in sRGB. It loads alone. */
export async function colorSrgbFile() {
  const text = await tokenFile('color'), want = colorDefaults(await colorSource(), 'srgb');
  let out = text.replace(/^\/\* GENERATED[^\n]*\n/, `/* GENERATED by scripts/build.mjs from tokens/color/ and ${colorSourcePath}/<family>.json: tokens.color.css with the six scales' steps 1 to 12 in sRGB (the sRGB boards, D78). Do not edit: run \`npm run build\`.\n   Link it instead of tokens/tokens.color.css (or after it) to stay in sRGB. */\n`);
  for (const [scale] of Object.entries(colorScales)) for (let n = 1; n <= 12; n++) {
    const name = `--${scale}-${n}`, re = new RegExp(`^(\\s*${name}:\\s*)[^;]+;`, 'm');
    if (!re.test(out)) throw new Error(`tokens/color/color.css declares no ${name}`);
    out = out.replace(re, `$1${want[name]};`);
  }
  return out;
}

// ---- themes (L-063, D75, D76, D77, D81): named sets of inputs, tokens/themes/<id>.theme.ts, each built into tokens/tokens.theme-<id>.css ----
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
/** The selector a theme's declarations sit under: the root only, since every colour role resolves on the root where it is declared (a role a region re-declares is not repainted). */
export const themeSelector = (id) => `:root[data-affine-theme="${id}"]`;
/** The steps a role scale's family sets, in color.css's order: 1 to 12, then a1 to a12; `-contrast` stays the colour group's (white on every scale, L-041). */
export const THEME_STEPS = [...Array.from({ length: 12 }, (_, i) => String(i + 1)), ...Array.from({ length: 12 }, (_, i) => `a${i + 1}`)];
/** The attributes a page sets on its root for a theme: the theme's id, and its material when it is not Flat (CSS cannot set an attribute, and a material is a scope on `data-material`, D77). */
export const themeAttributes = (theme) => ({ 'data-affine-theme': theme.id, ...(theme.material && theme.material !== 'flat' ? { 'data-material': theme.material } : {}) });
/**
 * A theme's stylesheet (tokens/tokens.theme-<id>.css): only what it overrides, under `themeSelector(id)`, each value a literal, so it needs nothing but the token files before it.
 * A role scale's family is each step's own Display P3 `css` from the source, in light and in dark (`light-dark()`, so both schemes hold, D76); a constant is its value as written, its reason in a comment.
 * Elevation constants are declared too (materials.css reads one at run time), and the casts are generated again from the theme's constants (`elevationCasts`) on the root, its `.scope`s and its `ui-tier`s, since the build bakes them.
 * Faces (L-067): the theme's face stylesheet is copied in, never imported, so a page that inlines its sheets (the site) carries it as one that links the file does: its absolute `@import`s first,
 * its `@font-face` rules as written, and each other rule under `themeSelector(id)` (`:root` becomes the selector, any other selector a descendant of it), so the faces apply under this theme only.
 * `faces` is that stylesheet's text (`themeFile` reads it). A theme with no override is its header alone. `groups` is `tokenGroups()`, `src` `colorSource()`.
 * Throws on a family or a step the source lacks, on faces whose text is not given, and on a face stylesheet with a relative `@import` or a nested rule.
 */
export function themeCss(theme, { groups, src, faces = null }) {
  const sel = themeSelector(theme.id);
  const note = (s) => String(s).replaceAll('*/', '* /');
  let out = `/* GENERATED by scripts/build.mjs from tokens/themes/${theme.id}.theme.ts: ${note(theme.name)}. ${note(theme.sentence)} Do not edit: change the theme file and run \`npm run build\`.\n   Link it after the token files and put ${Object.entries(themeAttributes(theme)).map(([k, v]) => `${k}="${v}"`).join(' ')} on the root. It sets only what the theme overrides, each value a literal; the scheme stays data-theme. */\n`;
  const face = theme.faces ? themeFaces(theme, faces) : null;
  if (face) out += `${face.imports.map((i) => `${i}\n`).join('')}`;
  const decls = [];
  for (const [scale, f] of Object.entries(theme.colour ?? {})) {
    for (const step of THEME_STEPS) {
      const group = /^a/.test(step) ? 'alpha' : 'steps', key = group === 'alpha' ? step : Number(step);
      const l = src?.[f.light]?.[group]?.[key]?.light?.css, d = src?.[f.dark]?.[group]?.[key]?.dark?.css;
      if (!l || !d) throw new Error(`theme ${theme.id}: the source has no ${group === 'alpha' ? step : `step ${step}`} for ${f.light} light or ${f.dark} dark`);
      decls.push([`--${scale}-${step}`, `light-dark(${l}, ${d})`, step === '1' ? `${scale}: ${f.light} | ${f.dark}, ${f.reason}` : null]);
    }
  }
  for (const [name, o] of [...Object.entries(theme.elevation ?? {}), ...Object.entries(theme.constants ?? {})]) decls.push([name, o.value, o.reason]);
  if (decls.length) out += `${sel} {\n${decls.map(([n, v, r]) => `  ${n}: ${v};${r ? `  /* ${note(r)} */` : ''}`).join('\n')}\n}\n`;
  if (face?.rules.length) out += `/* the faces of ${theme.faces.stylesheet}: ${note(theme.faces.reason)} */\n${face.rules.join('\n')}\n`;
  if (Object.keys(theme.elevation ?? {}).length) {
    const eg = groups.find((g) => g.id === 'elevation');
    const casts = elevationCasts(eg.constants.map((c) => (theme.elevation[c.name] ? { ...c, default: theme.elevation[c.name].value } : c)));
    out += `${sel}, ${sel} .scope, ${sel} ui-tier {\n${casts.map((c) => `  ${c.name}: ${c.formula};`).join('\n')}\n}\n`;
  }
  return out;
}
/** tokens/tokens.theme-<id>.css as the build writes it. */
export const themeFile = async (theme) => themeCss(theme, { groups: await tokenGroups(), src: await colorSource(), faces: theme.faces ? await read(theme.faces.stylesheet) : null });
/**
 * A theme's face stylesheet as its built file carries it (L-067): `{ imports, rules }`. The stylesheet is flat, as tokens/fonts.css is: `@import`s of absolute URLs (a relative one cannot be followed
 * where a page inlines the file), `@font-face` rules, and style rules. Each style rule's selectors go under `themeSelector(id)`: `:root` (or `html`) becomes it, any other selector `<it> <selector>`.
 */
export function themeFaces(theme, css) {
  if (typeof css !== 'string') throw new Error(`theme ${theme.id}: the text of its faces (${theme.faces?.stylesheet}) was not given`);
  const sel = themeSelector(theme.id), text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const IMPORT = /@import\s+(?:url\(\s*(?:"[^"]*"|'[^']*'|[^)]*)\s*\)|"[^"]*"|'[^']*')[^;]*;/gi; // a URL may hold a semicolon (Google Fonts' wght@400;500)
  const imports = [...text.matchAll(IMPORT)].map((m) => m[0].trim());
  for (const i of imports) if (!/^@import\s+(?:url\(\s*)?["']?(?:https?:)?\/\//i.test(i)) throw new Error(`theme ${theme.id}: its faces (${theme.faces.stylesheet}) import ${i}, a relative URL, which a page that inlines its sheets cannot follow: import an absolute URL`);
  const rest = text.replace(IMPORT, '');
  if (/\{[^{}]*\{/.test(rest)) throw new Error(`theme ${theme.id}: its faces (${theme.faces.stylesheet}) hold a nested rule: a face stylesheet is flat`);
  const rules = [];
  for (const m of rest.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
    const head = m[1].trim(), body = m[2].trim();
    if (/^@font-face$/i.test(head)) { rules.push(`@font-face { ${body} }`); continue; }
    if (head.startsWith('@')) throw new Error(`theme ${theme.id}: its faces (${theme.faces.stylesheet}) hold ${head}, a nested rule: a face stylesheet is flat`);
    const scoped = head.split(',').map((x) => x.trim()).map((x) => (/^(?::root|html)$/i.test(x) ? sel : /^(?::root|html)\b/i.test(x) ? `${sel}${x.replace(/^(?::root|html)/i, '')}` : `${sel} ${x}`));
    rules.push(`${scoped.join(', ')} { ${body} }`);
  }
  if (rest.replace(/([^{}]*)\{([^{}]*)\}/g, '').trim()) throw new Error(`theme ${theme.id}: its faces (${theme.faces.stylesheet}) hold text outside a flat rule`);
  return { imports, rules };
}
/**
 * The jig's change set as a theme (D75: the jig's changes are inputs): `{ id, name, sentence, reason }` and the set (`window.jig.changeSet()`), against `groups` (`tokenGroups()`).
 * Each change becomes a constant override, its value the change's `to` with the unit of the constant's default (`px` or none), its reason the set's `note` or `reason`; a change of an elevation constant goes to `elevation`.
 * A set made under a theme (`context.theme` other than affine, D101) is that theme's file with the changes applied over it, from `themes` (the registry's, a parameter for fixtures): the theme's id, name, sentence, colour, material,
 * faces and every other constant kept, a moved constant replacing the theme's value or adding one, and one moved back to its default dropping its entry, and a change whose `from` equals its `to` writing nothing (D105: the theme keeps its own value and reason, a set of such changes needs no note); the first argument's id, name and sentence are not read. A theme with no change is itself.
 * Throws on a set with `overrides` (a pinned derived value is not an input), on a moved change whose `home` names no constant (a change with no `from` counts as moved), on a moved change with no note or reason, on a theme that is none, and on a set made on Affine that moved nothing. Write the result to tokens/themes/<id>.theme.ts with `themeSource`.
 */
export function themeFromChangeSet(set, { id, name, sentence, reason } = {}, groups, themes = THEMES) {
  if (set?.overrides?.length) throw new Error(`the change set pins ${set.overrides.length} derived values (overrides): a theme holds inputs only (D75); turn each into a constant first`);
  const under = set?.context?.theme;
  const named = under !== undefined && under !== 'affine';
  const base = named ? themes.find((t) => t.id === under) : null;
  if (named && !base) throw new Error(`the change set was made under the theme ${JSON.stringify(under)}, which is no theme of tokens/themes/registry.ts (${themes.map((t) => t.id).join(', ')})`);
  const moved = (set?.changes ?? []).filter((ch) => !(ch.from !== undefined && String(ch.from) === String(ch.to)));   /* D105: a change whose from equals its to writes nothing */
  if (!moved.length && !named) throw new Error('the change set has no changes that moved a value: a theme with none is Affine');
  const why = (set.note ?? '').trim() || reason;
  if (moved.length && !why?.trim()) throw new Error('give a reason: the change set has no note');
  const theme = named ? JSON.parse(JSON.stringify(base)) : { id, name, sentence, status: 'experimental', colour: {}, material: 'flat' };
  for (const ch of moved) {
    const prop = String(ch.home ?? '').trim().split(/\s+/).at(-1);
    const g = groups.find((x) => x.constants.some((c) => c.name === prop));
    if (!g) throw new Error(`the change ${ch.path ?? ch.label}: its home ${JSON.stringify(ch.home)} names no constant of a token group`);
    const def = g.constants.find((c) => c.name === prop).default;
    const value = typeof ch.to === 'number' ? `${ch.to}${/px$/.test(def) ? 'px' : ''}` : String(ch.to);
    const field = g.id === 'elevation' ? 'elevation' : 'constants';
    if (named && value === def) { if (theme[field]) delete theme[field][prop]; if (theme[field] && !Object.keys(theme[field]).length) delete theme[field]; continue; }
    (theme[field] ??= {})[prop] = { value, reason: why.trim() };
  }
  return theme;
}
/** A theme as the text of its file, tokens/themes/<id>.theme.ts. */
export const themeSource = (theme) => `import { defineTheme } from './theme.ts';\n\n/** ${theme.name}: ${theme.sentence.replaceAll('*/', '* /')} */\nexport default defineTheme(${JSON.stringify(theme, null, 2)});\n`;

/** The geometry groups (everything but colour and motion) re-scoped: constants on one selector, derived on another. */
async function scoped(constantsSelector, derivedSelector, withRules) {
  let property = '', constants = '', derived = '', extra = '';
  for (const group of await tokenGroups()) {
    if (tokenKind(group.id) !== 'geometry') continue;
    const s = sections(await groupCss(group));
    property += s.property;
    constants += `  /* ${group.title} */\n${s.constants}\n`;
    derived += `  /* ${group.title} */\n${s.derived}\n`;
    extra += s.extra;
  }
  return `${property}${constantsSelector} {\n${constants}}\n${derivedSelector} {\n${derived}}\n${withRules ? extra : ''}`;
}

/** The jig's host block: the system on .host, so the dials (inline styles on .host) override the constants. */
export const hostTokens = () => scoped('.host', '.host, .host .scope', true);
/** The jig panel's copy: the same system on the panel, out of reach of the dials. */
export const panelTokens = async () => (await scoped('.jig, .tool', '.jig, .tool', false)).replace(/@property[^\n]*\n/, '');

export const sha256 = (text) => createHash('sha256').update(text).digest('hex');

/** Which stylesheet declares each constant: the `home` of a change in a change set. */
export async function tokenHomes() {
  const homes = {};
  for (const group of await tokenGroups()) for (const c of group.constants) homes[c.name] = `tokens/${group.id}/${group.files[0]}`;
  return homes;
}

/** esbuild, from the project or from a global install. */
export async function esbuild() {
  for (const from of ['esbuild', '/opt/npm-tools/node_modules/esbuild/lib/main.js']) {
    try { const m = await import(from); return m.default ?? m; } catch { /* next */ }
  }
  return null;
}

/** The stylesheets one component brings, in order: what its base shares, then its own. */
export const cssFiles = (c) => [...(c.base === 'UIToggleElement' ? ['toggle/toggle.css'] : c.base === 'UITextElement' ? ['text-field/text-field.css'] : []), `${c.id}/${c.css}`];

// ---- the layers above components (kit/patterns, kit/blocks, kit/shells): their registries, and one list of every element of every layer ----
/** A registry's list; [] when the file does not exist (a layer not made yet). */
const registry = async (path) => ((await readFile(at(path)).then(() => true, () => false)) ? (await import(at(path))).default ?? [] : []);
/** Whether a registry file that exists lacks a default export (a list exported only by name reads as empty, and check says why). */
export const registryLacksDefault = async (path) => (await readFile(at(path)).then(() => true, () => false)) && !('default' in (await import(at(path))));
export const patterns = () => registry('kit/patterns/registry.ts');
export const blocks = () => registry('kit/blocks/registry.ts');
export const shells = () => registry('kit/shells/registry.ts');

// ---- prototypes (D60): trials of an idea on the kit, never part of the system; read only here (for the site's list) and by check's prototypes line, so the folder can move ----
/** The one place outside check.mjs that names the folder: from the repo root, or, once it moves, wherever it is. */
export const PROTOTYPES = 'prototypes';
/** The registry's entries, each with the address its page is served at by `npm run serve` (its folder, with a trailing slash, which the server answers with its index.html); [] when the folder is not here. */
export const prototypes = async () => (await registry(`${PROTOTYPES}/registry.ts`)).map((p) => ({ ...p, href: `/${PROTOTYPES}/${p.id}/` }));

/** The private components of every block and shell folder that has a components/registry.ts: `{ layer, owner, dir, list }`, dir from the root (kit/shells/app/components). Folders, not manifests, so a folder its owner forgot is found. */
export async function privateComponents() {
  const out = [];
  for (const layer of ['blocks', 'shells']) {
    const entries = await readdir(at('kit', layer), { withFileTypes: true }).catch(() => []);
    for (const e of entries.filter((d) => d.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
      const dir = `kit/${layer}/${e.name}/components`;
      if (!(await readdir(at(dir)).catch(() => null))) continue;
      const list = (await readdir(at(dir))).includes('registry.ts') ? await registry(`${dir}/registry.ts`) : null; // null: a components folder with no registry
      out.push({ layer, owner: e.name, dir, list, ...(list !== null && await registryLacksDefault(`${dir}/registry.ts`) ? { noDefault: true } : {}) });
    }
  }
  return out;
}

/**
 * Every element of every layer, in cascade order: components (registry order), then per block and per shell its private components and itself. Patterns are not elements; see `patternItems`.
 * Each is `{ key, layer, owner, id, tag, dir, define, file, css, m }`: key is the tag (unique across layers), layer components, private, blocks or shells, owner `blocks/<id>` or `shells/<id>` for a private one,
 * dir the folder from the root, define and file the define and class files, css its stylesheets from the root (base files first), m the manifest.
 * `elementsFrom` builds the list from registries already read (check.mjs runs the rules on fixtures through it); `elements` reads them.
 */
export function elementsFrom({ components: comps, blocks: bs = [], shells: ss = [], private: priv = [] }) {
  const out = [];
  const one = (m, layer, dir, owner = null) => ({ key: m.tag, layer, owner, id: m.id, tag: m.tag, dir, define: `${dir}/${m.id}.define.js`, file: `${dir}/${m.file}`, css: cssFiles(m).map((f, i, all) => (i < all.length - 1 ? `kit/components/${f}` : `${dir}/${m.css}`)), m });
  for (const c of comps) out.push(one(c, 'components', `kit/components/${c.id}`));
  for (const [layer, list] of [['blocks', bs], ['shells', ss]]) {
    for (const b of list) {
      for (const c of priv.find((p) => p.layer === layer && p.owner === b.id)?.list ?? []) out.push(one(c, 'private', `kit/${layer}/${b.id}/components/${c.id}`, `${layer}/${b.id}`));
      out.push(one(b, layer, `kit/${layer}/${b.id}`));
    }
  }
  return out;
}
export const elements = async () => elementsFrom({ components: await components(), blocks: await blocks(), shells: await shells(), private: await privateComponents() });
/** Every pattern as `{ key: 'pattern-<id>', id, dir, css: [path], script, m }`, paths from the root. */
export const patternItemsFrom = (list) => list.map((m) => ({ key: `pattern-${m.id}`, id: m.id, dir: `kit/patterns/${m.id}`, css: [`kit/patterns/${m.id}/${m.css}`], script: m.script ?? null, m }));
export const patternItems = async () => patternItemsFrom(await patterns());

/** The generated token file a group's stylesheets are built into: color, motion, or geometry for every other group. */
/** The token file a group lands in: colour and materials (paint, L-062) in tokens.color.css, motion in tokens.motion.css, every other group in tokens.geometry.css. */
export const tokenKind = (id) => (id === 'color' || id === 'materials' ? 'color' : id === 'motion' ? 'motion' : 'geometry');
/**
 * The index (schema stage 5a, L-018): every registry entry once, as `{ items }`, in cascade and registry order: token groups, components, patterns, then each block and shell after its private components.
 * An item is `{ key, layer, owner, id, name, summary, status, load: { css, define?, script? }, m }`: key a tag, `pattern-<id>` or `tokens-<id>`; layer tokens, components, patterns, blocks, shells or private;
 * owner the key (tag) of the block or shell that owns a private component, else null; name a tag, a pattern's selector (`dialog.dialog`) or a group's title; status `m.status ?? null`;
 * load the files a page links, from the root (a group's is the generated `tokens/tokens.<kind>.css`); m the manifest. A function, not a file: `catalog()` takes its components from it.
 * `indexFrom` builds it from registries already read (`private` is `privateComponents()`'s shape); `index` reads them.
 */
export function indexFrom({ tokens = [], components: comps = [], patterns: ps = [], blocks: bs = [], shells: ss = [], private: priv = [] }) {
  const item = (key, layer, owner, m, name, load) => ({ key, layer, owner, id: m.id, name, summary: m.summary, status: m.status ?? null, load, m });
  const els = elementsFrom({ components: comps, blocks: bs, shells: ss, private: priv });
  const el = (e) => item(e.key, e.layer, e.layer === 'private' ? [...bs.map((b) => ['blocks', b]), ...ss.map((s) => ['shells', s])].find(([l, b]) => e.owner === `${l}/${b.id}`)?.[1].tag ?? null : null, e.m, e.tag, { css: e.css, define: e.define });
  return {
    items: [
      ...tokens.map((g) => item(`tokens-${g.id}`, 'tokens', null, g, g.title, { css: [`tokens/tokens.${tokenKind(g.id)}.css`] })),
      ...els.filter((e) => e.layer === 'components').map(el),
      ...patternItemsFrom(ps).map((r) => item(r.key, 'patterns', null, r.m, r.m.selector, { css: r.css, ...(r.script ? { script: r.script } : {}) })),
      ...els.filter((e) => e.layer !== 'components').map(el),
    ],
  };
}
export const index = async () => indexFrom({ tokens: await tokenGroups(), components: await components(), patterns: await patterns(), blocks: await blocks(), shells: await shells(), private: await privateComponents() });

/**
 * The stylesheets of the items with these keys (a tag, or pattern-<id>), each file once: components in registry order with each base's file first, then patterns, then each block and shell after its private components.
 * The header names kit/components because that is what it said before the layers; jig/dist/jig.html must rebuild byte for byte.
 */
export async function kitCss(keys) {
  let out = '/* GENERATED by scripts/build.mjs from kit/components/<id>/<id>.css. Do not edit: change the component stylesheet and run `npm run build`.\n   Everything is in the cascade layer `kit`, so any rule a page writes outside a layer wins over it. */\n';
  const seen = new Set();
  const els = await elements();
  const order = [...els.filter((e) => e.layer === 'components'), ...await patternItems(), ...els.filter((e) => e.layer !== 'components')];
  for (const item of order) {
    if (!keys.includes(item.key)) continue;
    for (const file of item.css) {
      if (seen.has(file)) continue;
      seen.add(file);
      out += '\n' + (await read(file)).trimEnd() + '\n';
    }
  }
  return out;
}

/**
 * jig/kit.js as esbuild bundles it, in memory: `text` is one minified script that sets window.AffineUI, `ids` the keys (`elements`, `patternItems`) of every element whose define file, and every pattern whose script, put code in it,
 * `exports` the names the entry exports. Nothing here reads the source as text, so a comment, a string or a dead import cannot count.
 */
export async function jigBundle() {
  const es = await esbuild();
  if (!es) throw new Error('esbuild is not installed: run `npm install`');
  const options = { entryPoints: [at('jig/kit.js')], bundle: true, minify: true, target: 'es2022', write: false, logLevel: 'silent', metafile: true, absWorkingDir: root };
  const iife = await es.build({ ...options, format: 'iife', globalName: 'AffineUI' });
  const esm = await es.build({ ...options, format: 'esm' }); // an iife reports no exports; the same entry as a module does
  const inputs = Object.values(iife.metafile.outputs).flatMap((o) => Object.entries(o.inputs).filter(([, v]) => v.bytesInOutput > 0).map(([k]) => k));
  const paths = new Set(inputs.map((k) => k.replaceAll('\\', '/')));
  const ids = [...(await elements()).filter((e) => paths.has(e.define)).map((e) => e.key), ...(await patternItems()).filter((r) => r.script && paths.has(r.script)).map((r) => r.key)].sort();
  return { text: iife.outputFiles[0].text.trim(), ids, exports: Object.values(esm.metafile.outputs).flatMap((o) => o.exports) };
}

/** The kit for kit/test/parse.html: every registry define file, bundled in memory as one script. Served at /kit/test/kit.iife.js. */
export async function testKit() {
  const es = await esbuild();
  if (!es) throw new Error('esbuild is not installed: run `npm install`');
  const contents = (await elements()).map((e) => `import './${e.define}';`).join('\n');
  const result = await es.build({ stdin: { contents, resolveDir: root, sourcefile: 'kit-test.js' }, bundle: true, format: 'iife', minify: true, target: 'es2022', write: false, logLevel: 'silent' });
  return result.outputFiles[0].text.trim();
}

// ---- which element reads which token (schema stage 3, L-013): generated from the stylesheets, never written by hand ----
/**
 * The custom-property names a stylesheet reads by `var()`, in the order first read. A scanner, not a pattern: a comment and a quoted string are skipped whole (an escape inside a string too),
 * `var(` is taken in any case, after white space, line breaks or a comment, and nested in another's fallback; the name keeps its case (custom properties are case-sensitive), and a declaration (`--x: …`) is no read.
 * It does not see: a name written with a CSS escape (`var(--\62 order)`, left out), a read in a script (a block's class reading a value), a class in markup (`.ty t-label` reads the type tokens through `type-roles.css`), an `@import`, or a token a page reads.
 */
export function cssReads(css) {
  const out = new Set(), n = css.length;
  const comment = (k) => { const e = css.indexOf('*/', k + 2); return e < 0 ? n : e + 2; };
  let k = 0;
  while (k < n) {
    const ch = css[k];
    if (ch === '/' && css[k + 1] === '*') { k = comment(k); continue; }
    if (ch === '"' || ch === "'") { k++; while (k < n && css[k] !== ch && css[k] !== '\n') k += css[k] === '\\' ? 2 : 1; k++; continue; }
    if (ch === '\\') { k += 2; continue; }
    if ((ch === 'v' || ch === 'V') && css.slice(k, k + 4).toLowerCase() === 'var(' && !/[\w-]/.test(css[k - 1] ?? '')) {
      let j = k + 4;
      while (j < n) { if (/\s/.test(css[j])) j++; else if (css[j] === '/' && css[j + 1] === '*') j = comment(j); else break; }
      const name = /^--[\w-]+/.exec(css.slice(j, j + 200))?.[0];
      if (name && css[j + name.length] !== '\\') out.add(name);
      k = j;
      continue;
    }
    k++;
  }
  return [...out];
}
/** The system's token names, in manifest order: each group's constants and derived, then `--font-mono`, which `tokens/fonts.css` declares and no group does. */
export const systemTokens = (groups) => [...new Set([...groups.flatMap((g) => [...g.constants.map((c) => c.name), ...g.derived.map((d) => d.name)]), '--font-mono'])];
/** The tokens a group's guidance covers, in its entries' order. */
export const guidedTokens = (groups) => groups.flatMap((g) => (g.guidance ?? []).flatMap((e) => e.tokens));
export const READ_LAYERS = ['components', 'patterns', 'blocks', 'shells'];
/**
 * `reads` and `readBy` from items already read: `items` is `[{ layer, name, css: [text] }]`, layer one of READ_LAYERS, name a tag (a pattern's id), in registry order.
 * `reads[layer][name]` lists the system tokens its stylesheets read, in system order; `readBy[token]` lists, per layer, who reads it, for every token read and every token with guidance, in system order.
 */
export function readsFrom(items, groups) {
  const names = systemTokens(groups), known = new Set(names), guided = new Set(guidedTokens(groups));
  const reads = Object.fromEntries(READ_LAYERS.map((l) => [l, {}]));
  for (const it of items) {
    const got = new Set(it.css.flatMap(cssReads).filter((x) => known.has(x)));
    const list = reads[it.layer][it.name] ??= [];
    for (const x of got) if (!list.includes(x)) list.push(x);
  }
  for (const l of READ_LAYERS) for (const k of Object.keys(reads[l])) reads[l][k].sort((a, b) => names.indexOf(a) - names.indexOf(b));
  const readBy = {};
  for (const t of names) {
    const by = Object.fromEntries(READ_LAYERS.map((l) => [l, Object.keys(reads[l]).filter((k) => reads[l][k].includes(t))]));
    if (guided.has(t) || READ_LAYERS.some((l) => by[l].length)) readBy[t] = by;
  }
  return { reads, readBy };
}
/** The items the reads are taken from, with their stylesheets' text: every component (its base's file first), every pattern, and every block and shell, each with its private components' stylesheets, which have no page of their own. */
export async function readItems() {
  const els = await elements(), out = [];
  for (const e of els) {
    const css = await Promise.all(e.css.map((f) => read(f).catch(() => '')));
    if (e.layer === 'private') { const [layer, id] = e.owner.split('/'); out.push({ layer, name: els.find((o) => o.layer === layer && o.id === id).tag, css }); }
    else out.push({ layer: e.layer, name: e.tag, css });
  }
  for (const r of await patternItems()) out.push({ layer: 'patterns', name: r.id, css: await Promise.all(r.css.map((f) => read(f).catch(() => ''))) });
  return out;
}

// ---- the manifest schema (kit/manifest.ts) and the catalog a model reads (kit/catalog.json, kit/catalog.md) ----
/** Whether a stylesheet's text (any case, any space after `var(`, comments ignored) reads --radius-start, which ui-join sets: then the component is joinable. */
export const readsRadiusStart = (css) => /(?<![\w-])var\(\s*--radius-start(?![\w-])/i.test(css.replace(/\/\*[\s\S]*?\*\//g, ''));
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));

/**
 * The catalog (schema 2, D54) from manifests already read: `{ index, components, patterns?, blocks?, shells?, private?, choices, kinds, version, css, tokens, reads }`, its components, patterns, blocks and shells the index's (`indexFrom`; `layerCatalog`), or, for a fixture, the lists given indexed alone; css a function from a manifest to its stylesheets' text, reads `readsFrom()`'s result (optional). Emitted from an allow-list, so
 * `behaviour`, `notes`, `tokens`, `colors`, `properties`, `file` and `class` never reach it; the token names a component reads reach it as the generated `reads` and `readBy`, never from the hand-written `tokens` field. check.mjs builds fixture catalogs through this too.
 */
/**
 * The type and colour parts of the catalog, from the token manifests: roles, modifiers and faces; the colour layers, roles and aliases. Keyed away from the leak list
 * (no `class`, `tokens` or `note`), and naming no size token, so a model reads what to write (`class="ty t-title"`, `var(--color-ink)`), not how the scale is built.
 */
export function tokenCatalog(groups) {
  const type = groups.find((g) => g.id === 'type'), color = groups.find((g) => g.id === 'color');
  if (!type?.roles || !color?.guidance) return {};
  const guides = (kinds) => color.guidance.filter((g) => kinds.includes(g.kind));
  return {
    type: {
      roles: type.roles.map((r) => ({ id: r.id, name: r.name, markup: `ty ${r.class}`, line: r.size.line, at14: r.sizes, lineHeight: r.lineHeight, weight: r.weight, face: r.face, ...pick(r, ['tracking']), tierMultiplied: r.tierMultiplied, elements: r.elements, what: r.what, use: r.use, ...pick(r, ['avoid']) })),
      modifiers: (type.modifiers ?? []).map((m) => ({ id: m.id, name: m.name, markup: m.class, on: m.on, sets: m.sets, elements: m.elements, what: m.what, use: m.use, ...pick(m, ['avoid']) })),
      faces: (type.faces ?? []).map((f) => pick(f, ['id', 'name', 'family', 'token', 'source', 'weights', 'usedBy', 'what', 'use'])),
    },
    color: {
      layers: (color.layers ?? []).map((l) => pick(l, ['id', 'name', 'what', 'setBy', 'readBy'])),
      roles: guides(['role', 'ring']).map((g) => ({ name: g.tokens[0], kind: g.kind, value: color.constants.find((c) => c.name === g.tokens[0])?.default, what: g.what, use: g.use, ...pick(g, ['avoid', 'on']) })),
      aliases: guides(['alias']).map((g) => ({ names: g.tokens, what: g.what, use: g.use, ...pick(g, ['avoid']) })),
    },
  };
}

/**
 * The geometry, motion and materials guidance of the catalog (L-052, L-067), from the token manifests: `{ geometry: [group], motion: [group], materials: [group] }`, each group `{ id, title, guidance }` in registry order and each entry
 * from an allow-list: `names` (the manifest's `tokens`, under the colour aliases' key, since `tokens` is a key the catalog never holds), `layer`, `kind`, `what`, `use`, `avoid` (when, instead, why), `scales`. No `decision`, `question` or note.
 */
export function guideCatalog(groups) {
  const of = (system) => groups.filter((g) => (system === 'materials' ? g.id === 'materials' : g.system === system) && g.guidance?.length).map((g) => ({ id: g.id, title: g.title, guidance: g.guidance.map((e) => ({ names: [...e.tokens], ...pick(e, ['layer', 'kind', 'what', 'use']), ...(e.avoid ? { avoid: e.avoid.map((a) => pick(a, ['when', 'instead', 'why'])) } : {}), ...pick(e, ['scales']) })) }));
  return { geometry: of('geometry'), motion: of('motion'), materials: of('materials') }; // materials (L-067): the colour system's one group with what, use and scales, keyed by its id
}
/** What a guidance entry's `scales` says, in words: kit/catalog.md and the token sheets print it so. */
export const SCALES_SAID = { F: 'scales with F', viewport: 'scales with the viewport', fixed: 'fixed', none: 'not a length' };
/** A guidance entry's line in kit/catalog.md: its names, its layer and what it scales with, then what, use and each avoid as "Not for <when>: <instead>; <why>." */
const guideLine = (e, code, cell) => `- ${e.names.map(code).join(', ')} (${e.layer}, ${SCALES_SAID[e.scales] ?? e.scales}): ${cell(e.what)} ${cell(e.use)}${(e.avoid ?? []).map((a) => ` Not for ${cell(a.when)}: ${code(a.instead)}${a.why ? `; ${cell(a.why)}` : ''}.`).join('')}`;

// ---- phrases (L-228, D127): the words an element says, in its manifest (kit/manifest.ts Phrase) and the class (`static phrases`, kit/core/locale.js) ----
const PHRASE_KEYS = ['key', 'default', 'params', 'plural', 'note'];
/** The `{name}` holes of every string a phrase's default holds. @param {unknown} d */
const holesOf = (d) => [...new Set((typeof d === 'string' ? [d] : d && typeof d === 'object' ? Object.values(d) : []).flatMap((t) => [...String(t).matchAll(/\{(\w+)\}/g)].map((x) => x[1])))];
/** The param that picks a plural category: only a default of categories has one, `count` unless the phrase says. */
const pluralOf = (p) => (p.default && typeof p.default === 'object' ? p.plural ?? 'count' : null);
/**
 * What is wrong with a manifest's `phrases`: each a key and a default, the `{x}` holes of the text exactly its `params` (the plural param needs no hole), a plural param among them, a key once, and, where the manifest has a `consumes`
 * (`needsContext`, a component, block, shell or private component; a pattern has none), `LocaleContext` in it.
 * @param {{ phrases?: unknown, consumes?: string[] }} m @param {{ needsContext?: boolean }} [opts] @returns {string[]}
 */
export function phraseProblems(m, { needsContext = true } = {}) {
  if (m.phrases === undefined) return [];
  if (!Array.isArray(m.phrases)) return ['phrases is not a list of { key, default, params?, plural?, note? }'];
  const out = [], seen = new Set(), isStr = (x) => typeof x === 'string' && x.trim() !== '';
  for (const p of m.phrases) {
    if (!p || typeof p !== 'object' || Array.isArray(p)) { out.push('a phrase is not { key, default, params?, plural?, note? }'); continue; }
    const k = p.key, at = `phrase ${k}`;
    for (const x of Object.keys(p)) if (!PHRASE_KEYS.includes(x)) out.push(`${at} has the unknown key ${x}`);
    if (!isStr(k)) { out.push('a phrase has no key'); continue; }
    if (seen.has(k)) out.push(`${at} is listed twice: a key has one default`); seen.add(k);
    const d = p.default;
    if (isStr(d)) { /* a string */ }
    else if (d && typeof d === 'object' && !Array.isArray(d) && Object.keys(d).length && Object.entries(d).every(([c, t]) => ['zero', 'one', 'two', 'few', 'many', 'other'].includes(c) && isStr(t)) && isStr(d.other)) { /* plural categories with an other */ }
    else out.push(`${at}: default is not a sentence, or an object of plural categories with an \`other\``);
    if (p.params !== undefined && (!Array.isArray(p.params) || !p.params.every(isStr))) { out.push(`${at}: params is not a list of names`); continue; }
    if (p.note !== undefined && !isStr(p.note)) out.push(`${at}: note is not a sentence`);
    const params = p.params ?? [], plural = pluralOf(p);
    if (p.plural !== undefined && plural === null) out.push(`${at}: plural names a param, and the default is one sentence, not plural categories`);
    for (const h of holesOf(d)) if (!params.includes(h)) out.push(`${at}: {${h}} is not in params`);
    for (const x of params) if (!holesOf(d).includes(x) && x !== plural) out.push(`${at}: the param ${x} is never used`);
    if (plural !== null && !params.includes(plural)) out.push(`${at}: plural ${plural} is not in params`);
  }
  if (needsContext && m.phrases.length && !(m.consumes ?? []).includes('LocaleContext')) out.push('phrases are the words the element reads from the page\'s locale, so consumes must hold LocaleContext');
  return out;
}
/**
 * A key means one phrase across the kit: a page's table is keyed by key alone, so two items saying one key must say it the same way (default, params, plural param).
 * @param {{ name: string, phrases?: { key: string, default: unknown, params?: string[], plural?: string }[] }[]} items @returns {string[]}
 */
export function phraseKeyProblems(items) {
  const first = new Map(), out = [];
  const sig = (p) => ({ d: JSON.stringify(p.default), params: JSON.stringify([...(p.params ?? [])].sort()), plural: pluralOf(p) });
  for (const it of items) for (const p of it.phrases ?? []) {
    if (!first.has(p.key)) { first.set(p.key, { name: it.name, p }); continue; }
    const f = first.get(p.key);
    if (f.name === it.name) continue;
    const a = sig(f.p), b = sig(p), say = (x) => (typeof x === 'string' ? JSON.stringify(x) : JSON.stringify(x));
    if (a.d !== b.d) out.push(`phrase ${p.key}: ${f.name} says ${say(f.p.default)}, ${it.name} says ${say(p.default)}`);
    else if (a.params !== b.params) out.push(`phrase ${p.key}: ${f.name} and ${it.name} name different params`);
    else if (a.plural !== b.plural) out.push(`phrase ${p.key}: ${f.name} and ${it.name} name different plural params`);
  }
  return out;
}
/**
 * The live class against the manifest's phrases. `got` is what the page read from the class chain: `{ [key]: { default, plural?, fn? } }`, `fn` for a default that is a function (it has no text to compare).
 * @param {{ key: string, default: unknown, plural?: string }[]} manifest @param {Record<string, { default: unknown, plural?: string, fn?: boolean }>} got @returns {string[]}
 */
export function phraseLiveProblems(manifest, got) {
  const out = [], want = new Map((manifest ?? []).map((p) => [p.key, p]));
  for (const k of want.keys()) if (!Object.hasOwn(got, k)) out.push(`the manifest lists the phrase ${k}, which the class lacks`);
  for (const [k, g] of Object.entries(got)) {
    const p = want.get(k);
    if (!p) { out.push(`the class has the phrase ${k}, which the manifest lacks`); continue; }
    if (!g.fn && JSON.stringify(p.default) !== JSON.stringify(g.default)) out.push(`phrase ${k}: the manifest says ${JSON.stringify(p.default)}, the class ${JSON.stringify(g.default)}`);
    if (!g.fn && g.default && typeof g.default === 'object' && (pluralOf(p) ?? 'count') !== (g.plural ?? 'count')) out.push(`phrase ${k}: plural is ${pluralOf(p) ?? 'count'} in the manifest, ${g.plural ?? 'count'} in the class`);
  }
  return out;
}
/** A manifest's phrases as the catalog prints them, from an allow-list. */
const catalogPhrases = (list) => list.map((p) => pick(p, PHRASE_KEYS));
/** A phrase's English as a sentence of the catalog: the text, or each plural category. */
const phraseSaid = (p, code, cell) => (typeof p.default === 'string' ? code(p.default) : Object.entries(p.default).map(([c, t]) => `${c} ${code(t)}`).join(', '));
/** The line of an entry's phrases in kit/catalog.md. */
const phraseLine = (m, code, cell) => `Phrases: ${m.phrases.map((p) => `${code(p.key)} ${phraseSaid(p, code, cell)}${p.params?.length ? ` (params ${p.params.map(code).join(', ')}${typeof p.default === 'object' ? `; plural by ${p.plural ?? 'count'}` : ''})` : typeof p.default === 'object' ? ` (plural by ${p.plural ?? 'count'})` : ''}${p.note ? ` ${cell(p.note)}` : ''}`).join('; ')}.`;
/** The one line an entry that reads the locale prints. */
const READS_LOCALE = '- Reads the page\'s locale (`LocaleContext`), which needs no provider: with none above it, it says the English below.';
/** What an entry carries for the locale: `readsLocale` when it consumes an optional context, `phrases` when it has any. */
const localeOf = (m) => ({ ...((m.consumes ?? []).some((c) => OPTIONAL_CONTEXTS.includes(c)) ? { readsLocale: true } : {}), ...(m.phrases?.length ? { phrases: catalogPhrases(m.phrases) } : {}) });
/** The kit's phrase keys, one row each, sorted: the key, its default, params, plural param and note (the first item's), and every item that says it. `null` when nothing does. */
const phraseTable = (items) => {
  const rows = new Map();
  for (const { m, name } of items) for (const p of m.phrases ?? []) { const r = rows.get(p.key) ?? { ...pick(p, PHRASE_KEYS), by: [] }; r.by.push(name); rows.set(p.key, r); }
  return rows.size ? [...rows.values()].sort((a, b) => (a.key < b.key ? -1 : 1)) : null;
};

export function catalogFrom({ index: idx, components: list, patterns: ps, blocks: bs, shells: ss, private: priv, choices, kinds, version, css, tokens, reads }) {
  const corrections = {};
  const all = idx ?? indexFrom({ components: list, patterns: ps, blocks: bs, shells: ss, private: priv }); // a fixture passes its manifests alone, indexed the same way
  const entries = all.items.filter((it) => it.layer === 'components');
  const comps = entries.map((it) => it.m);
  const out = entries.map(({ m, load }) => {
    for (const x of m.counterExamples ?? []) ((corrections[m.tag] ??= {})[x.breaks] ??= []).push(pick(x, ['title', 'markup', 'fix']));
    const props = m.props.map((p) => pick({ ...p, default: typeof p.default === 'number' && !Number.isFinite(p.default) ? String(p.default) : p.default }, ['name', 'attribute', 'type', 'values', 'valueNotes', 'default', 'purpose', 'required', 'note']));
    return {
      ...pick(m, ['tag']),
      kinds: m.kinds,
      ...pick(m, ['base', 'status', 'summary', 'use', 'avoid']),
      load: { css: load.css, define: load.define },
      props,
      children: m.children.map((c) => pick(c, ['part', 'by', 'what', 'accepts', 'count', 'order'])),
      ...pick(m, ['within', 'effects']),
      events: m.events.map((e) => pick(e, ['name', 'when', 'detail', 'value'])),
      states: m.states.map((s) => pick(s, ['name', 'means', 'reach'])),
      a11y: pick(m.a11y, ['role', 'name', 'keys', 'apgPattern', 'tabStops']), // not the keymap's rows: they are check's, and a model writes markup from keys
      rules: (m.rules ?? []).map((r) => pick(r, ['id', 'text'])),
      examples: [{ title: 'Example', markup: m.example }, ...(m.examples ?? []).map((e) => pick(e, ['title', 'markup']))],
      needs: m.consumes.filter((c) => !OPTIONAL_CONTEXTS.includes(c)).map((context) => ({ context, from: comps.filter((o) => o.provides.includes(context)).map((o) => o.tag) })),
      joinable: readsRadiusStart(css(m)),
      ...localeOf(m),
      ...(reads ? { reads: reads.reads.components[m.tag] ?? [] } : {}),
    };
  });
  // a layer's counter-examples (D55, L-046) are corrections too, by the name that owns the fault: a pattern's selector, a block's or shell's tag
  for (const { m } of all.items.filter((it) => ['patterns', 'blocks', 'shells'].includes(it.layer))) for (const x of m.counterExamples ?? []) ((corrections[m.selector ?? m.tag] ??= {})[x.breaks] ??= []).push(pick(x, ['title', 'markup', 'fix']));
  const layers = layerCatalog(all, reads);
  const phraseKeys = phraseTable(all.items.map((it) => ({ m: it.m, name: it.m.tag ?? it.m.selector })));
  return { schema: 2, version, kinds: [...kinds], choices, ...(tokens ? tokenCatalog(tokens) : {}), ...(tokens ? guideCatalog(tokens) : {}), components: out, ...layers, ...(reads ? { readBy: reads.readBy } : {}), ...(phraseKeys ? { phraseKeys } : {}), corrections };
}
/** The props of a catalog entry, from an allow-list: a prop's note stays, as on a component. */
const catalogProps = (props) => props.map((p) => pick({ ...p, default: typeof p.default === 'number' && !Number.isFinite(p.default) ? String(p.default) : p.default }, ['name', 'attribute', 'type', 'values', 'valueNotes', 'default', 'purpose', 'required', 'note']));
/** Every example of a manifest as `{ title, markup }`, its `example` first. */
const catalogExamples = (m) => [{ title: 'Example', markup: m.example }, ...(m.examples ?? []).map((e) => pick(e, ['title', 'markup']))];
/**
 * The patterns, blocks and shells of the catalog (schema 2, D54), from the index's items, each from an allow-list as a component is, so `notes`, `tokens`, `colors`, `properties`, `file`, `class` and a keymap's rows never reach it.
 * A block's or shell's `private` lists its private components (a page writes `shell-app-sidebar` but never imports it): tag, status, summary, use, the stylesheet to link and its children.
 */
export function layerCatalog(idx, reads) {
  const of = (layer) => idx.items.filter((it) => it.layer === layer);
  const read = (layer, name) => (reads ? { reads: reads.reads[layer][name] ?? [] } : {});
  const patterns = of('patterns').map(({ m, load }) => ({
    ...pick(m, ['id', 'selector', 'element', 'status', 'summary', 'use', 'avoid']),
    load: pick(load, ['css', 'script']),
    exports: m.exports.map((e) => pick(e, ['name', 'signature', 'what'])),
    children: m.children.map((c) => pick(c, ['part', 'by', 'what'])),
    a11y: pick(m.a11y, ['role', 'name', 'keys']),
    rules: (m.rules ?? []).map((r) => pick(r, ['id', 'text'])),
    examples: catalogExamples(m),
    ...(m.phrases?.length ? { phrases: catalogPhrases(m.phrases) } : {}),
    ...read('patterns', m.id),
  }));
  const layer = (name) => of(name).map(({ key, m, load }) => ({
    ...pick(m, ['tag', 'level', 'status', 'summary', 'use', 'avoid']),
    load: pick(load, ['css', 'define']),
    uses: { components: [...m.uses.components], patterns: [...m.uses.patterns] },
    private: idx.items.filter((it) => it.layer === 'private' && it.owner === key).map((it) => ({ ...pick(it.m, ['tag', 'status', 'summary', 'use']), load: { css: it.load.css }, children: it.m.children.map((c) => pick(c, ['part', 'by', 'what'])), ...localeOf(it.m) })),
    props: catalogProps(m.props),
    children: m.children.map((c) => pick(c, ['part', 'by', 'what'])),
    regions: m.regions.map((r) => pick(r, ['part', 'required', 'what'])),
    events: m.events.map((e) => pick(e, ['name', 'when', 'detail', 'value'])),
    states: m.states.map((st) => (typeof st === 'string' ? { name: st } : pick(st, ['name', 'means', 'reach']))),
    a11y: pick(m.a11y, ['role', 'name', 'keys', 'apgPattern', 'tabStops']),
    rules: (m.rules ?? []).map((r) => pick(r, ['id', 'text'])),
    examples: catalogExamples(m),
    ...localeOf(m),
    ...read(name, m.tag),
  }));
  return { patterns, blocks: layer('blocks'), shells: layer('shells') };
}
/** The catalog of the kit as it is on disk. */
export async function catalog() {
  const idx = await index(), comps = idx.items.filter((it) => it.layer === 'components').map((it) => it.m);
  const { KINDS } = await import(at('kit/manifest.ts'));
  const choices = (await import(at('kit/choices.ts'))).default;
  const version = JSON.parse(await read('package.json')).version;
  const texts = new Map();
  for (const m of comps) { let t = ''; for (const f of cssFiles(m)) t += await read('kit/components', f).catch(() => ''); texts.set(m.id, t); }
  const groups = await tokenGroups();
  return catalogFrom({ index: idx, choices, kinds: KINDS, version, css: (m) => texts.get(m.id), tokens: groups, reads: readsFrom(await readItems(), groups) });
}
/** kit/catalog.json. */
export const catalogJson = async (cat) => JSON.stringify(cat ?? await catalog(), null, 2) + '\n';
/**
 * The prose of the packaged catalog.md without a repo path: an installed reader cannot open `kit/core/lens.js` or a manifest. A runtime file is named by its specifier (`@affine-ui/kit/core/lens.js`), a source file by what it is
 * (the manifests of this version, `catalog.json`). The `Load:` lines are already specifiers. The one path left is `tokens/<group>/<file>`, the jig's own data format (the home of a change), not a file to open.
 */
export function packagedProse(md) {
  return md
    .replace(/GENERATED from each group's `guidance` in `(?:tokens|kit)\/[^`]*manifest\.ts`/g, "GENERATED from each group's `guidance`")
    .replace(/GENERATED from `?(?:tokens|kit)\/[^\s`]*manifest\.ts`?/g, 'GENERATED from the manifests of this version')
    .replace(/\bkit\/core\/([\w-]+\.js)/g, '@affine-ui/kit/core/$1')
    .replace(/\btokens\/fonts\.css/g, '@affine-ui/tokens/fonts.css')
    .replace(/\btokens\/tokens\.palettes\.css/g, '@affine-ui/tokens/palettes.css')
    .replace(/\bkit\/catalog\.json/g, 'catalog.json')
    .replace(/`tokens\/color\/source\/radix\/`/g, 'the Radix source files')
    .replace(/\(tokens\/grid\)/g, '(the grid token group)');
}
/** kit/catalog.md: what a model reads to write markup. The choices first, then what goes inside what, then type, colour, geometry, motion and materials (from the token manifests), then one block per tag. No corrections: wrong markup would prime a model to copy it. */
export async function catalogText(cat, groups, { packaged = false } = {}) {
  const c = cat ?? await catalog();
  const guided = guidedTokens(groups ?? await tokenGroups());
  const L = [];
  const code = (s) => '`' + String(s).replaceAll('`', "'") + '`';
  const cell = (s) => String(s).replaceAll('|', '\\|').replaceAll('\n', ' ');
  L.push(`# Affine UI components ${c.version}`, '', packaged ? `GENERATED by the affine-ui build from the manifests of this version (catalog schema ${c.schema}). Do not edit. Each Load line names files of the package @affine-ui/kit, by the specifier a bundler or an import map takes.` : `GENERATED by scripts/build.mjs from kit/components/*/*.manifest.ts, ${c.patterns ? 'the pattern, block and shell manifests, ' : ''}kit/choices.ts and the token manifests (catalog schema ${c.schema}). Do not edit.`,
    `Markup is the API: write these tags in HTML, then check the markup with ${packaged ? '`npx affine-ui-validate <file>`' : '`npm run validate -- <file>`'}, which reads the patterns, blocks and shells in it too. A part is a child marked \`data-part="<name>"\`; "by element" parts are made by the component, so leave them out.`, '');
  L.push('## Which to use', '');
  for (const ch of c.choices) { L.push(`**${ch.question}** (${ch.id})`, ''); for (const o of ch.options) L.push(`- ${o.when}: ${code(o.use)}`); L.push(''); }
  L.push('## What goes inside what', '', '| Tag | Kinds | Part | By | Accepts | Count | Must sit in |', '|---|---|---|---|---|---|---|');
  for (const m of c.components) {
    const sit = [...(m.within ?? []), ...m.needs.map((n) => `under ${n.from.join(' or ')}`)].join('; ') || '';
    const rows = m.children.length ? m.children : [{ part: '', by: 'author' }];
    rows.forEach((ch, i) => L.push(`| ${i ? '' : code(m.tag)} | ${i ? '' : (m.kinds ?? []).join(', ')} | ${ch.part ? code(ch.part) : '(unmarked)'} | ${ch.by} | ${ch.by === 'element' && !ch.accepts ? '' : ch.accepts ? (ch.accepts.length ? ch.accepts.join(', ') : 'nothing') : 'anything'} | ${ch.count ?? (ch.accepts ? 'many' : '')}${ch.order && ch.order !== 'any' ? `, ${ch.order}` : ''} | ${i ? '' : cell(sit)} |`));
  }
  L.push('', 'Kinds: ' + c.kinds.join(', ') + '. `text` is text and the phrasing tags (span, strong, em, code, br…).', '');
  if (c.type) {
    const t = c.type, role = (id) => t.roles.find((r) => r.id === id)?.name ?? t.modifiers.find((m) => m.id === id)?.name ?? id;
    const not = (x) => (x.avoid ?? []).map((a) => ` Not for ${a.when}: ${role(a.instead)}.`).join('');
    L.push('## Type', '', 'Set a role on text with `class="ty t-<role>"`, and `sm` or `lg` beside it for the same scale at text 2px smaller or larger (`class="ty t-body lg"`). Line height is the size plus one leading, S − F. GENERATED from `tokens/type/type.manifest.ts`.', '',
      '| Role | Markup | md size | At 14px: sm, md, lg | Weight, with fonts.css | Use |', '|---|---|---|---|---|---|');
    for (const r of t.roles) L.push(`| ${r.name} | ${code(`class="${r.markup}"`)} | ${r.tierMultiplied ? `tier × (${r.line})` : r.line} | ${r.at14.sm}, ${r.at14.md}, ${r.at14.lg} | ${r.weight.plain}${r.weight.fonts !== r.weight.plain ? `, ${r.weight.fonts}` : ''} | ${cell(r.use)}${cell(not(r))} |`);
    L.push('');
    for (const m of t.modifiers) L.push(`- ${code(m.markup)} (${m.name}), beside ${m.on.map(role).join(', ')}: ${cell(m.what)} ${cell(m.use)}${cell(not(m))}`);
    L.push('', 'Faces: ' + t.faces.map((f) => `${f.name} (${f.token ? code(f.token) : 'no token'}${f.usedBy.length ? `; ${f.usedBy.map(role).join(', ')} with fonts.css` : ''})`).join('; ') + '. Without `tokens/fonts.css` every role is in the body stack; with it, link it after the token files.', '');
  }
  if (c.color) {
    L.push('## Colour', '', 'A component reads only roles, through its own properties; a page changes its neutral or accent by remapping an alias on `:root`. GENERATED from `tokens/color/color.manifest.ts`.', '');
    for (const l of c.color.layers) L.push(`- ${l.name} (${l.id}): ${cell(l.what)}`);
    L.push('', '| Role | Value | Use |', '|---|---|---|');
    for (const r of c.color.roles) L.push(`| ${code(r.name)} | ${code(r.value)} | ${cell(r.use)}${(r.avoid ?? []).map((a) => ` Not for ${cell(a.when)}: ${code(a.instead)}.`).join('')} |`);
    L.push('');
    for (const a of c.color.aliases) L.push(`- ${code(a.names[0])} to ${code(a.names.at(-1))}: ${cell(a.what)} ${cell(a.use)}`);
    L.push('');
  }
  // geometry, motion and materials (L-052, L-067): one line an entry, every token of each group, from the manifests' guidance
  for (const [key, title, intro] of [['geometry', 'Geometry', 'Every length is a line in F, the font size of its scope. A component reads the semantic tokens, through its own properties; a primitive is an input the semantic lines are made of, read by tokens only.'], ['motion', 'Motion', 'The times and the easing of a change. A component reads them through its own `--<id>-duration` and `--<id>-easing`; reduced motion stays in each component.'], ['materials', 'Materials', 'What a material adds to a surface: `data-material` on a region sets the relief roles, and a surface reads its relief\'s roles through its own properties; the paint roles are what the materials are made of.']]) {
    if (!c[key]?.length) continue;
    L.push(`## ${title}`, '', `${intro} GENERATED from each group's \`guidance\` in \`tokens/<group>/<group>.manifest.ts\`.`, '');
    for (const g of c[key]) {
      L.push(`${g.title} (${code(g.id)}):`, '');
      for (const e of g.guidance) L.push(guideLine(e, code, cell));
      L.push('');
    }
  }
  if (c.readBy) {
    const who = (by) => READ_LAYERS.filter((l) => by[l].length).map((l) => `${l === 'components' ? '' : `${l} `}${by[l].join(', ')}`).join('; ');
    L.push('## Read by', '', 'For each token with guidance, the kit stylesheets that read it: components by tag, then patterns by id, blocks and shells by tag. GENERATED from the stylesheets (`readBy` in kit/catalog.json, which lists every token read).', '');
    for (const t of guided.filter((x) => c.readBy[x])) L.push(`- ${code(t)}: ${who(c.readBy[t]) || 'nothing in the kit'}`);
    L.push('');
  }
  if (c.phraseKeys) {
    L.push('## Phrases', '', 'The kit\'s own words. A page that provides a locale (`provideLocale()` or `<ui-locale>`) writes a table per language, keyed by these keys alone, so one key means one phrase wherever it is said; a key with no entry says its English. `{name}` in a text is a param.', '', '| Key | English | Params | Said by |', '|---|---|---|---|');
    for (const r of c.phraseKeys) L.push(`| ${code(r.key)} | ${cell(phraseSaid(r, code, cell))}${r.note ? ` ${cell(r.note)}` : ''} | ${(r.params ?? []).map(code).join(', ')}${typeof r.default === 'object' ? `${r.params?.length ? '; ' : ''}plural by ${code(r.plural ?? 'count')}` : ''} | ${r.by.map(code).join(', ')} |`);
    L.push('');
  }
  L.push('## Components', '');
  for (const m of c.components) {
    L.push(`### ${m.tag}`, '', `${(m.kinds ?? []).join(', ')}${m.status ? `; ${m.status}` : ''}. ${cell(m.summary)}`);
    if (m.use) L.push('', `Use: ${cell(m.use)}`);
    for (const a of m.avoid ?? []) L.push(`Avoid when ${cell(a.when)}: use ${code(a.instead)}. ${cell(a.why)}`);
    L.push('', `Load: ${m.load.css.map(code).join(', ')}, then ${code(m.load.define)}.`);
    if (m.props.length) {
      L.push('', 'Attributes:');
      for (const p of m.props) {
        if (p.attribute === false) continue;
        const name = p.attribute || p.name.replace(/[A-Z]/g, (x) => '-' + x.toLowerCase());
        const values = p.type === 'enum' ? `: ${p.values.map((v) => (p.valueNotes?.[v] ? `${code(v)} (${cell(p.valueNotes[v])})` : code(v))).join(', ')}` : '';
        L.push(`- ${code(name)} ${p.type}${p.purpose ? `, ${p.purpose}` : ''}${p.required ? ', required' : ''}${p.default !== '' && p.default !== false ? `, default ${code(p.default)}` : ''}${values}${p.note ? `. ${cell(p.note)}` : ''}`);
      }
    }
    L.push('', 'Inside:');
    for (const ch of m.children) L.push(`- ${ch.part ? code(`data-part="${ch.part}"`) : 'unmarked'}, by ${ch.by}: ${cell(ch.what)}`);
    for (const w of m.within ?? []) L.push(`- Sits only inside ${code(w)}.`);
    for (const n of m.needs) L.push(`- Sits under ${n.from.map(code).join(' or ')} (${n.context}).`);
    if (m.readsLocale) L.push(READS_LOCALE);
    for (const e of m.effects ?? []) L.push(`- On ${e.on === '*' ? 'everything inside' : `each ${e.on} inside`}: ${cell(e.does)}.`);
    if (m.joinable) L.push('- Joinable: it may sit in `ui-join`.');
    if (m.events.length) L.push('', 'Events: ' + m.events.map((e) => `${code(e.name)} ${cell(e.when)}${e.value ? ` Value: ${code(e.value)}.` : ''}${e.detail ? ` Detail: ${code(e.detail)}.` : ''}`).join(' '));
    if (m.states.length) L.push('', 'States: ' + m.states.map((s) => `${code(s.name)} ${cell(s.means)} (${cell(s.reach)})`).join('; ') + '.');
    if (m.phrases) L.push('', phraseLine(m, code, cell));
    L.push('', `Accessibility: role ${m.a11y.role ?? 'none'}. ${cell(m.a11y.name)}${m.a11y.keys.length ? ` Keys: ${m.a11y.keys.map(cell).join('; ')}.` : ''}${m.a11y.apgPattern ? ` APG pattern: [${cell(m.a11y.apgPattern.name)}](${m.a11y.apgPattern.url}).` : ''}`);
    for (const r of m.rules) L.push(`Rule ${code(r.id)}: ${cell(r.text)}`);
    for (const e of m.examples) L.push('', `${e.title}:`, '', '```html', e.markup, '```');
    L.push('');
  }
  // the layers above (L-045, D54): one block per pattern by its selector, per block and shell by its tag, in the components' style
  const avoids = (m) => { if (m.use) L.push('', `Use: ${cell(m.use)}`); for (const a of m.avoid ?? []) L.push(`Avoid when ${cell(a.when)}: use ${code(a.instead)}. ${cell(a.why)}`); };
  const access = (a) => L.push('', `Accessibility: role ${a.role ?? 'none'}. ${cell(a.name)}${a.keys.length ? ` Keys: ${a.keys.map(cell).join('; ')}.` : ''}${a.apgPattern ? ` APG pattern: [${cell(a.apgPattern.name)}](${a.apgPattern.url}).` : ''}`);
  const inside = (list) => { for (const ch of list) L.push(`- ${ch.part ? code(`data-part="${ch.part}"`) : 'unmarked'}, by ${ch.by}: ${cell(ch.what)}`); };
  const examples = (m) => { for (const e of m.examples) L.push('', `${e.title}:`, '', '```html', e.markup, '```'); L.push(''); };
  if (c.patterns?.length) {
    L.push('## Patterns', '', `Markup and CSS on a native element and a class, with no element of their own: write the element with its class and its parts; ${packaged ? "`affine-ui-validate`" : "`npm run validate`"} knows each by its element and class and holds its parts and rules. Link the token files, then the pattern's stylesheet after the CSS of the components inside it. GENERATED from kit/patterns/*/*.manifest.ts.`, '');
    for (const m of c.patterns) {
      L.push(`### ${m.selector}`, '', `${m.element}; ${m.status}. ${cell(m.summary)}`);
      avoids(m);
      L.push('', `Load: ${m.load.css.map(code).join(', ')}${m.load.script ? `, and import from ${code(m.load.script)}: ${m.exports.map((e) => code(e.signature)).join(', ')}` : ''}.`);
      if (m.children.length) { L.push('', 'Inside:'); inside(m.children); }
      if (m.phrases) L.push('', phraseLine(m, code, cell));
      access(m.a11y);
      for (const r of m.rules ?? []) L.push(`Rule ${code(r.id)}: ${cell(r.text)}`);
      examples(m);
    }
  }
  for (const [key, title, lede] of [['blocks', 'Blocks', 'Elements that compose components into one piece of a page; the page writes their regions.'], ['shells', 'Shells', 'The frame of a page; its regions are the page\'s landmarks.']]) {
    if (!c[key]?.length) continue;
    L.push(`## ${title}`, '', `${lede} Import only the define file; link the CSS of what it uses, then of each private component, then its own. GENERATED from kit/${key}/*/*.manifest.ts.`, '');
    for (const m of c[key]) {
      L.push(`### ${m.tag}`, '', `${m.level}; ${m.status}. ${cell(m.summary)}`);
      avoids(m);
      const used = [...m.uses.components.map((id) => `ui-${id}`), ...m.uses.patterns.map((id) => c.patterns?.find((r) => r.id === id)?.selector ?? id)];
      L.push('', `Load: ${used.length ? `the CSS of ${used.map(code).join(', ')}, ` : ''}${m.private.length ? `${m.private.flatMap((x) => x.load.css).map(code).join(', ')}, ` : ''}${m.load.css.map(code).join(', ')}, then ${code(m.load.define)}.`);
      if (m.props.length) {
        L.push('', 'Attributes:');
        for (const p of m.props) {
          if (p.attribute === false) continue;
          const name = p.attribute || p.name.replace(/[A-Z]/g, (x) => '-' + x.toLowerCase());
          L.push(`- ${code(name)} ${p.type}${p.purpose ? `, ${p.purpose}` : ''}${p.required ? ', required' : ''}${p.default !== '' && p.default !== false && p.default !== undefined ? `, default ${code(p.default)}` : ''}${p.type === 'enum' ? `: ${p.values.map(code).join(', ')}` : ''}${p.note ? `. ${cell(p.note)}` : ''}`);
        }
      }
      L.push('', 'Regions:');
      for (const r of m.regions) L.push(`- ${r.part ? code(`data-part="${r.part}"`) : 'its children'}${r.required ? ', required' : ''}: ${cell(r.what)}`);
      if (m.readsLocale) L.push(READS_LOCALE);
      for (const x of m.private) { L.push('', `Private ${code(x.tag)} (${x.status}): ${cell(x.summary)}${x.use ? ` Use: ${cell(x.use)}` : ''}`); inside(x.children); if (x.readsLocale) L.push(READS_LOCALE); if (x.phrases) L.push('', phraseLine(x, code, cell)); }
      if (m.events.length) L.push('', 'Events: ' + m.events.map((e) => `${code(e.name)} ${cell(e.when)}${e.value ? ` Value: ${code(e.value)}.` : ''}${e.detail ? ` Detail: ${code(e.detail)}.` : ''}`).join(' '));
      if (m.states.length) L.push('', 'States: ' + m.states.map((st) => `${code(st.name)}${st.means ? ` ${cell(st.means)}` : ''}${st.reach ? ` (${cell(st.reach)})` : ''}`).join('; ') + '.');
      if (m.phrases) L.push('', phraseLine(m, code, cell));
      access(m.a11y);
      for (const r of m.rules) L.push(`Rule ${code(r.id)}: ${cell(r.text)}`);
      examples(m);
    }
  }
  const text = L.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
  return packaged ? packagedProse(text) : text;
}

/**
 * The jig's themes (L-163): `list` is every theme of the registry, Affine first, as `{ id, name, sentence, attrs }` (the picker's options, and `themeAttributes()`, the attributes a page puts on its root), and `css` the built theme files without their faces
 * (a face is a request to a font host, which the jig makes none of beyond its own links), each twice: as its file is, under the root, which carries a theme's colour to the roles declared there,
 * and under `.host[data-affine-theme]`, which beats the host's own constants (`.host { … }`) that the root's cannot reach. A theme with no override has no rule.
 */
export async function jigThemes() {
  const groups = await tokenGroups(), src = await colorSource(), list = [], css = [];
  for (const t of THEMES) {
    list.push({ id: t.id, name: t.name, sentence: t.sentence, attrs: themeAttributes(t) });
    const root = themeCss({ ...t, faces: undefined }, { groups, src }).replace(/^\/\*[\s\S]*?\*\/\n/, '');
    if (!root.trim()) continue;
    css.push(root.trimEnd(), root.split(themeSelector(t.id)).join(`.host[data-affine-theme="${t.id}"]`).trimEnd());
  }
  return { list, css: css.join('\n') };
}

/** jig/dist/jig.html: the source with the tokens, the kit, its stylesheet and the base stamped in. */
export async function jigHtml() {
  const { text: kit, ids } = await jigBundle();
  const host = await hostTokens();
  const version = JSON.parse(await read('package.json')).version;
  if (kit.includes('</script')) throw new Error('the kit bundle contains </script and cannot be inlined');
  const src = await read('jig/jig.src.html');
  const fill = (text, mark, value) => { if (!text.includes(mark)) throw new Error(`jig.src.html has no ${mark}`); return text.split(mark).join(value); };
  let out = fill(src, '/*TOKENS:host*/', host);
  out = fill(out, '/*TOKENS:panel*/', await panelTokens());
  const themes = await jigThemes();
  out = fill(out, '/*TOKENS:themes*/', themes.css);
  out = fill(out, '/*THEMES*/[]', JSON.stringify(themes.list).replaceAll('<', '\\u003c'));
  out = fill(out, '/*TOKENS:color*/', await tokenFile('color')); // the kit's palette (L-056): the jig's colours are its roles, never its own
  out = fill(out, '/*KIT*/', kit);
  out = fill(out, '/*KITCSS*/', await kitCss(ids));
  out = fill(out, '/*HOMES*/{}', JSON.stringify(await tokenHomes()));
  out = fill(out, '__TOKENS_SHA__', sha256(host));
  out = fill(out, '__VERSION__', version);
  // The note goes after the doctype, so the file still starts with it.
  return out.replace(/^(<!doctype html>\s*\n)/i, '$1<!-- GENERATED by scripts/build.mjs from jig/jig.src.html, tokens/ and kit/. Do not edit. -->\n');
}

/** The line a built page carries when it may fetch nothing (L-056, D71): demo/icons.js and site/site.js then turn ui-icon's online source off, so the page draws only the icons it registers, and check fails a blank one.
 *  The build writes it into the files it publishes (outputs()); the pages the dev server makes from the source (siteHtml() at /, demoHtml() for the live built demo) and demo/index.html lack it, so they load a missing icon from the source. */
export const ICONS_REGISTERED = '<meta name="affine-icons" content="registered">';
/** Puts ICONS_REGISTERED first in the head. */
const registeredOnly = (html, page) => { if (!/<head>/i.test(html)) throw new Error(`${page} has no <head>`); return html.replace(/<head>/i, (m) => `${m}\n${ICONS_REGISTERED}`); };

/** demo/dist/demo.html: demo/index.html with each stylesheet link inlined as a <style>, demo.js bundled (esm, minified) as the inline module, and a GENERATED note after the doctype. `registered`: the build's, ICONS_REGISTERED in the head. */
export async function demoHtml({ registered = false } = {}) {
  const es = await esbuild();
  if (!es) throw new Error('esbuild is not installed: run `npm install`');
  const result = await es.build({ entryPoints: [at('demo/demo.js')], bundle: true, format: 'esm', minify: true, target: 'es2022', write: false, logLevel: 'silent' });
  const script = result.outputFiles[0].text.trim();
  if (script.includes('</script')) throw new Error('the demo bundle contains </script and cannot be inlined');
  let out = await read('demo/index.html');
  const links = [...out.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*>/g)];
  for (const m of links) {
    const href = /\bhref="([^"]+)"/.exec(m[0])?.[1];
    if (!href) throw new Error(`demo/index.html has a stylesheet link with no href: ${m[0]}`);
    // A generated token file is made in memory, not read from disk, so the demo never inlines a stale or missing one.
    const path = posix.join('demo', href), make = outputs().find(([p]) => p === path)?.[1];
    const css = make ? await make() : await readFile(join(at('demo'), href), 'utf8');
    if (css.includes('</style')) throw new Error(`${href} contains </style and cannot be inlined`);
    out = out.replace(m[0], () => `<style>\n${css.trimEnd()}\n</style>`);
  }
  const tag = '<script type="module" src="./demo.js"></script>';
  if (!out.includes(tag)) throw new Error(`demo/index.html has no ${tag}`);
  out = out.replace(tag, () => `<script type="module">${script}</script>`);
  if (registered) out = registeredOnly(out, 'demo/index.html');
  return out.replace(/^(<!doctype html>\s*\n)/i, '$1<!-- GENERATED by scripts/build.mjs from demo/index.html, demo/demo.js, tokens/ and kit/. Do not edit. -->\n');
}

// ---- the site (site/CLAUDE.md): site/dist/site.html, one file with a template per page, generated from the registries and manifests by site/pages.mjs ----
/** Everything the site's pages are made from, read from the registries; the catalog is built in memory, so a manifest change reaches the site on the same build. `index` is the index (`index()`), from whose items the pages' indexes take their entries (L-020); site-check.mjs never derives from it. */
export async function siteData() {
  const { news } = await import('../site/news.mjs');
  const { stories } = await import('../site/stories/registry.mjs');
  const { MATERIALS, RELIEFS } = await import(at('tokens/manifest.ts'));
  // L-064: the Materials and Themes tabs read the closed lists of materials and reliefs, every theme with the attributes a page sets for it, and the Theme type's own text
  return { index: await index(), catalog: await catalog(), components: await components(), patterns: await patterns(), blocks: await blocks(), shells: await shells(), tokens: await tokenGroups(), version: JSON.parse(await read('package.json')).version, news, stories, prototypes: await prototypes(), palettes: await colorSource(),
    materials: [...MATERIALS], reliefs: [...RELIEFS], themes: THEMES.map((t) => ({ ...t, attrs: themeAttributes(t) })), themeType: await read('tokens/themes/theme.ts') };
}
/** The site's pages as data and HTML: `{ routes }` (site/pages.mjs). */
export async function sitePages(data) {
  const { sitePagesFrom } = await import('../site/pages.mjs');
  return sitePagesFrom(data ?? await siteData());
}
/** The parts of site.html that do not depend on the pages: the styles, each its own <style> in cascade order (the token files, fonts.css, reset.css, every kit stylesheet, site.css), and the entry: every define file of every layer and site/site.js, bundled. */
export async function siteAssets() {
  const es = await esbuild();
  if (!es) throw new Error('esbuild is not installed: run `npm install`');
  const els = await elements();
  // site.js is the entry's own code, not an import: package.json's sideEffects does not list it, so esbuild would drop `import './site/site.js'` as free of effects.
  const contents = [...els.map((e) => `import './${e.define}';`), await read('site/site.js')].join('\n');
  const result = await es.build({ stdin: { contents, resolveDir: root, sourcefile: 'site-entry.js' }, bundle: true, format: 'esm', minify: true, target: 'es2022', write: false, logLevel: 'silent' });
  const entry = result.outputFiles[0].text.trim();
  if (entry.includes('</script')) throw new Error('the site bundle contains </script and cannot be inlined');
  const sheets = [];
  for (const kind of ['geometry', 'color', 'motion']) sheets.push([`tokens/tokens.${kind}.css`, await tokenFile(kind)]);
  sheets.push(...await themeSheets()); // L-064: Settings' Theme sets data-affine-theme on the root, so every theme's file is in the page
  for (const f of ['tokens/fonts.css', 'tokens/reset.css']) sheets.push([f, await read(f)]);
  sheets.push(['kit', await kitCss([...els.map((e) => e.key), ...(await patternItems()).map((r) => r.key)])]);
  sheets.push(['site/site.css', await read('site/site.css')]);
  for (const [f, css] of sheets) if (css.includes('</style')) throw new Error(`${f} contains </style and cannot be inlined`);
  return { entry, styles: sheets.map(([, css]) => `<style>\n${css.trimEnd()}\n</style>`).join('\n'), jig: await siteJig(), frames: await siteFrames() };
}
/** Every theme's built file, to inline after the token files: `[path, css]`. A theme's faces are copied into its file (L-067), so an inlined file carries them. */
export async function themeSheets() {
  const out = [];
  for (const t of THEMES) {
    const css = await themeFile(t);
    out.push([`tokens/tokens.theme-${t.id}.css`, css]);
  }
  return out;
}
/** Escapes a document for an attribute (a srcdoc carried in data-srcdoc). */
const forAttr = (html) => html.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
/**
 * The documents of the blocks the site shows live in a frame (FRAMED in site/copy.mjs, L-056), by id, escaped for an attribute: each its example as the body, with the token files, reset.css, the stylesheets of
 * every element its define file brings and that define file bundled, as the site carries them. The jig is not here: its frame is the built jig, the document Tune already carries (`__JIG__`), so the file holds it once.
 */
export async function siteFrames() {
  const { FRAMED } = await import('../site/copy.mjs');
  const es = await esbuild();
  if (!es) throw new Error('esbuild is not installed: run `npm install`');
  const els = await elements(), out = {};
  for (const id of Object.keys(FRAMED).filter((x) => x !== 'jig')) {
    const b = els.find((e) => e.layer === 'blocks' && e.id === id);
    if (!b) throw new Error(`site/copy.mjs FRAMED names ${id}, which is no block`);
    const result = await es.build({ entryPoints: [at(b.define)], bundle: true, format: 'esm', minify: true, target: 'es2022', write: false, logLevel: 'silent', metafile: true, absWorkingDir: root });
    const paths = new Set(Object.values(result.metafile.outputs).flatMap((o) => Object.entries(o.inputs).filter(([, v]) => v.bytesInOutput > 0).map(([k]) => k.replaceAll('\\', '/'))));
    const keys = els.filter((e) => paths.has(e.define)).map((e) => e.key);
    const script = result.outputFiles[0].text.trim();
    const css = [await tokenFile('geometry'), await tokenFile('color'), await tokenFile('motion'), await read('tokens/reset.css'), await kitCss(keys)];
    if (script.includes('</script') || css.some((c) => c.includes('</style'))) throw new Error(`the frame of ${b.tag} cannot be inlined`);
    const html = `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>${b.tag}, live</title>\n${css.map((c) => `<style>\n${c.trimEnd()}\n</style>`).join('\n')}\n</head>\n<body>\n${b.m.example}\n<script type="module">${script}</script>\n</body>\n</html>\n`;
    out[id] = forAttr(html);
  }
  out.themes = forAttr(await themesFrame(els));
  return out;
}
/** The path data site/site.js registers for these icon names, by weight: the one home of the site's icons, read from its registerIcons calls. @param {string[]} names @returns {Promise<Record<string, Record<string, string>>>} */
export async function siteIcons(names) {
  const out = {};
  const src = await read('site/site.js');
  for (const [, set, weight] of src.matchAll(/^registerIcons\((\{\n[\s\S]*?\n\}), '(\w+)'\);$/gm)) {
    const all = new Function(`return ${set}`)();
    out[weight] = Object.fromEntries([...new Set(names)].map((n) => { if (!all[n]) throw new Error(`site/site.js registers no ${weight} "${n}", which a frame draws`); return [n, all[n]]; }));
  }
  if (Object.keys(out).length !== 3) throw new Error('site/site.js does not register three weights');
  return out;
}
/**
 * The Themes tab's document (L-064): the bento of BENTO (site/copy.mjs), each first example in a cell of site/frame.css's grid, with the token files, every theme's file (themeSheets), reset.css,
 * the stylesheets of every element and pattern the bento holds and their define files bundled; nothing linked. A theme applies on a root only (L-063), so site/site.js gives each frame this document with its theme's attributes on the root.
 */
export async function themesFrame(els) {
  const { BENTO } = await import('../site/copy.mjs');
  const es = await esbuild();
  if (!es) throw new Error('esbuild is not installed: run `npm install`');
  els ??= await elements();
  const pats = await patternItems();
  const markup = [];
  for (const [layer, id] of BENTO) {
    const m = layer === 'components' ? (await components()).find((x) => x.id === id) : (await patterns()).find((x) => x.id === id);
    if (!m) throw new Error(`site/copy.mjs BENTO names ${layer}/${id}, which is no entry`);
    markup.push(`<div class="site-bento-cell">${m.example}</div>`);
  }
  const body = markup.join('\n');
  const tags = new Set([...body.matchAll(/<((?:ui|block|shell)-[a-z-]+)/g)].map((x) => x[1]));
  const used = els.filter((e) => tags.has(e.tag));
  const classes = new Set([...body.matchAll(/class="([^"]*)"/g)].flatMap((x) => x[1].split(/\s+/)));
  const patKeys = pats.filter((r) => classes.has(/\.([\w-]+)$/.exec(r.m.selector ?? '')?.[1])).map((r) => r.key);
  // The icons come first, before a define file upgrades an element: a frame in a published page may fetch nothing, so it draws only what is registered (D71).
  const icons = await siteIcons([...body.matchAll(/<ui-icon\b[^>]*\bname="([^"]+)"/g)].map((x) => x[1]));
  const first = { name: 'frame-icons', setup: (b) => {
    b.onResolve({ filter: /^frame-icons$/ }, () => ({ path: 'frame-icons', namespace: 'frame-icons' }));
    b.onLoad({ filter: /.*/, namespace: 'frame-icons' }, () => ({ resolveDir: root, contents: `import { registerIcons, setIconSource } from './kit/components/icon/icon.js';\n${Object.entries(icons).map(([w, set]) => `registerIcons(${JSON.stringify(set)}, '${w}');`).join('\n')}\nsetIconSource(null);` }));
  } };
  const result = await es.build({ plugins: [first], stdin: { contents: ["import 'frame-icons';", ...used.map((e) => `import './${e.define}';`)].join('\n'), resolveDir: root, sourcefile: 'themes-frame.js' }, bundle: true, format: 'esm', minify: true, target: 'es2022', write: false, logLevel: 'silent' });
  const script = result.outputFiles[0].text.trim();
  const css = [await tokenFile('geometry'), await tokenFile('color'), await tokenFile('motion'), ...(await themeSheets()).map(([, c]) => c), await read('tokens/reset.css'), await kitCss([...used.map((e) => e.key), ...patKeys]), await read('site/frame.css')];
  if (script.includes('</script') || css.some((c) => c.includes('</style'))) throw new Error('the themes frame cannot be inlined');
  return `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Themes, live</title>\n${css.map((c) => `<style>\n${c.trimEnd()}\n</style>`).join('\n')}\n</head>\n<body class="site-bento">\n${body}\n<script type="module">${script}</script>\n</body>\n</html>\n`;
}
/** The jig for the site's Tune dialog (docs/loops/pages/plan.md, DESIGN 12): jigHtml() without its Google Fonts links, so the site makes no request, escaped for an attribute. site.js assigns it to the iframe's srcdoc on the first open. */
export async function siteJig() {
  const fonts = /<link\b[^>]*\bhref="https:\/\/fonts\.(?:googleapis|gstatic)\.com[^"]*"[^>]*>\s*/g;
  const html = (await jigHtml()).replace(fonts, '');
  if (/https:\/\/fonts\./.test(html.replace(/<script[\s\S]*?<\/script>/g, ''))) throw new Error('the jig still links a font host outside its script');
  return html.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}
/** A material's name as Settings prints it: its id, hyphens as spaces, the first letter capital (`liquid-glass` is "Liquid glass"). */
export const materialLabel = (id) => id.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());
/** The `type` of an opening script tag as the HTML parser reads it: the first `type` attribute wins (a later one is dropped), names are case-insensitive, a value is quoted or bare, and what follows a `;` is a parameter, not the type. null when there is none. */
export function scriptType(tag) {
  const body = tag.replace(/^<script\b/i, '').replace(/\/?>$/, '');
  // HTML's white space is ASCII only (tab, line feed, form feed, carriage return, space): a no-break space or any other JS `\s` is part of a name, so `x&nbsp;type` is one attribute, not `x` and `type`.
  const re = /([^ \t\n\f\r"'<>\/=]+)(?:[ \t\n\f\r]*=[ \t\n\f\r]*(?:"([^"]*)"|'([^']*)'|([^ \t\n\f\r"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(body))) if (m[1].toLowerCase() === 'type') return (m[2] ?? m[3] ?? m[4] ?? '').split(';')[0].replace(/^[ \t\n\f\r]+|[ \t\n\f\r]+$/g, '').toLowerCase();
  return null;
}
/** Why the site's page templates cannot be inlined, or ''. A page may show a JSON data script (ui-locale's phrases, L-230, L-251): it never runs, and its own </script closes it inside its template. A script of any other type, or a </script with no opening tag, is refused. */
export function pageScriptProblem(templates) {
  const open = templates.match(/<script\b[^>]*>/gi) ?? [];
  const runs = open.find((t) => scriptType(t) !== 'application/json');
  if (runs) return `a page holds ${runs} and cannot be inlined`;
  if ((templates.match(/<\/script/gi) ?? []).length !== open.length) return 'a page holds a </script with no script of its own and cannot be inlined';
  return '';
}
/** site/dist/site.html: site/index.html with its marks filled. `pages` defaults to the repo's; check builds a fixture site through the same function with its own pages. */
export async function siteHtml({ pages, assets, version, registered = false } = {}) {
  const { templatesHtml, tabsHtml } = await import('../site/pages.mjs');
  const { entry, styles, jig, frames } = assets ?? await siteAssets();
  const p = pages ?? await sitePages();
  const v = version ?? JSON.parse(await read('package.json')).version;
  const fill = (text, mark, value) => { if (!text.includes(mark)) throw new Error(`site/index.html has no ${mark}`); return text.split(mark).join(value); };
  const templates = templatesHtml(p);
  const bad = pageScriptProblem(templates);
  if (bad) throw new Error(bad);
  let out = await read('site/index.html');
  out = fill(out, '<!--STYLES-->', styles);
  out = fill(out, '<!--PAGES-->', templates);
  out = fill(out, '<!--TABS-->', tabsHtml());
  // Settings' Theme and Material (L-064): an option per theme of tokens/themes/registry.ts, carrying the material it draws in, and one per material of MATERIALS
  const { MATERIALS } = await import(at('tokens/manifest.ts'));
  const attrEsc = (t) => String(t).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
  out = fill(out, '<!--THEME-OPTIONS-->', THEMES.map((t) => `<ui-option value="${attrEsc(t.id)}" data-material="${attrEsc(t.material)}">${attrEsc(t.name)}</ui-option>`).join(''));
  out = fill(out, '<!--MATERIAL-OPTIONS-->', MATERIALS.map((m) => `<ui-option value="${m}">${materialLabel(m)}</ui-option>`).join(''));
  out = fill(out, '/*ENTRY*/', entry);
  out = fill(out, '__VERSION__', v);
  out = fill(out, '__JIG__', jig ?? '');
  out = fill(out, '<!--FRAMES-->', Object.entries(frames ?? {}).map(([id, doc]) => `<template data-frame-doc="${id}" data-srcdoc="${doc}"></template>`).join('\n'));
  if (registered) out = registeredOnly(out, 'site/index.html');
  return out.replace(/^(<!doctype html>\s*\n)/i, '$1<!-- GENERATED by scripts/build.mjs from site/, tokens/, kit/ and jig/. Do not edit. -->\n');
}

/** The packages, in the order they are built (D137), each by its folder under dist/packages/ and packages/: `tokens` the token CSS, `kit` the runtime that depends on it, `catalog` what agents and generators read. The npm name is `packageName(folder)`. */
export const PACKAGES = ['tokens', 'kit', 'catalog'];
/** The npm scope (D136, D137): the package in folder `kit` is `@affine-ui/kit`. */
export const packageName = (folder) => `@affine-ui/${folder}`;
/** Where the build writes them. */
export const PACKAGES_DIR = 'dist/packages';

// ---- the generated files (D63): not in git, written by build(); check, serve and the batch build them first ----
/** Every file the build writes, in the order it writes them, each with the function that makes its text. One catalog is made for both catalog files. Nothing runs until a function is called. */
export function outputs() {
  let kit; const cat = () => (kit ??= catalog());
  const base = [
    ['tokens/tokens.geometry.css', () => tokenFile('geometry')],
    ['tokens/tokens.color.css', () => tokenFile('color')],
    ['tokens/tokens.color.srgb.css', () => colorSrgbFile()],
    ['tokens/tokens.motion.css', () => tokenFile('motion')],
    ['tokens/tokens.palettes.css', () => paletteFile()],
    ...THEMES.map((t) => [`tokens/tokens.theme-${t.id}.css`, () => themeFile(t)]),
    ['jig/dist/jig.html', () => jigHtml()],
    ['demo/dist/demo.html', () => demoHtml({ registered: true })],
    ['kit/catalog.json', async () => catalogJson(await cat())],
    ['kit/catalog.md', async () => catalogText(await cat())],
    ['site/dist/site.html', () => siteHtml({ registered: true })],
  ];
  return [...base, ...packageRows(base.map(([path]) => path), cat)];
}
/** The paths of every generated file: the list `.gitignore` must ignore and `check` reads. */
export const GENERATED = outputs().map(([path]) => path);
/** Writes a generated file only when its bytes differ, so a build that changes nothing leaves every file and its time alone. */
export async function writeIfChanged(path, text) {
  const { writeFile, mkdir } = await import('node:fs/promises');
  const { dirname } = await import('node:path');
  if ((await read(path).catch(() => null)) === text) return false;
  await mkdir(dirname(at(path)), { recursive: true });
  await writeFile(at(path), text);
  return true;
}
/** Builds every file of `make` (outputs() by default) through `write` (the disk by default). Returns `{ [path]: { text } | { error } }`: a generator that throws is reported and the others still run. */
export async function build({ make = outputs(), write = writeIfChanged } = {}) {
  const out = {};
  for (const [path, fn] of make) {
    try { const text = await fn(); await write(path, text); out[path] = { text }; } catch (error) { out[path] = { error }; }
  }
  return out;
}
/** The paths of `again` (a second build, in memory) whose text is not what `left(path)` gives for the first (the file it wrote): a generator that reads the clock, a directory's order or a random number, or a write that was skipped. */
export async function buildDiffers(left, again) {
  const out = [];
  for (const [path, r] of Object.entries(again)) if (!('text' in r) || (await left(path)) !== r.text) out.push(path);
  return out;
}
/** The hash a published page is tracked by (docs/registry.ts `published`): the first 16 hex digits of the SHA-256 of its bytes. The records' `stale` line and the batch's kept pages both use it. */
export const pageHash = (bytes) => createHash('sha256').update(bytes).digest('hex').slice(0, 16);
/** Copies each generated page of `rows` (docs/registry.ts pages of kind generated) out of the tree `from` into the folder `to`, by file name, and returns `{ title, source, file, hash }` for each. Throws when a page is missing or two share a name. */
export async function keepPages(from, to, rows) {
  const { mkdir, writeFile } = await import('node:fs/promises');
  const { basename } = await import('node:path');
  const out = [], names = new Set();
  await mkdir(to, { recursive: true });
  for (const p of rows.filter((r) => r.kind === 'generated')) {
    const name = basename(p.source);
    if (names.has(name)) throw new Error(`two published pages are named ${name}`);
    names.add(name);
    const bytes = await readFile(join(from, p.source)).catch(() => null);
    if (!bytes) throw new Error(`${p.source} was not built in ${from}`);
    const file = join(to, name);
    await writeFile(file, bytes);
    out.push({ title: p.title, source: p.source, file, hash: pageHash(bytes) });
  }
  return out;
}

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

/** APCA Lc, 0.0.98G (sRGB), of text `fg` on ground `bg`, each [r, g, b] in 0 to 1: signed (positive dark on light, negative light on dark). Not rounded. */
export function apcaLc(fg, bg) {
  const y = ([r, g, b]) => { const v = 0.2126729 * r ** 2.4 + 0.7151522 * g ** 2.4 + 0.0721750 * b ** 2.4; return v >= 0.022 ? v : v + (0.022 - v) ** 1.414; };
  const yt = y(fg), yb = y(bg);
  if (Math.abs(yb - yt) < 0.0005) return 0;
  if (yb > yt) { const s = (yb ** 0.56 - yt ** 0.57) * 1.14; return (s < 0.1 ? 0 : s - 0.027) * 100; }
  const s = (yb ** 0.65 - yt ** 0.62) * 1.14;
  return (s > -0.1 ? 0 : s + 0.027) * 100;
}
/** An OKLCH colour [L, C, h in degrees] as sRGB [r, g, b] in 0 to 1, clamped to the gamut and not rounded. */
export function oklchToSrgb([L, C, h]) {
  const a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  const lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  return lin.map((c) => { c = Math.min(1, Math.max(0, c)); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; });
}
/** The sRGB colour and alpha of a colour role in a scheme, `{ rgb, alpha }`, followed through the colour group's constants to a step of a scale (1 to 12) or an alpha step (a1 to a12) and read from the source's sRGB boards (`srgb.oklch`, an alpha step's own `srgb` and `alpha`; the page's measure, D113). Null where a role does not end in a step. */
export function roleSrgba(group, src, role, scheme, depth = 0) {
  const def = (group.constants ?? []).find((c) => c.name === role)?.default;
  if (def === undefined || depth > 6) return null;
  const pick = (expr) => {
    expr = expr.trim();
    const ld = expr.match(/^light-dark\((.*)\)$/s);
    if (ld) { let d = 0, at = -1; for (let i = 0; i < ld[1].length; i++) { const ch = ld[1][i]; if (ch === '(') d++; else if (ch === ')') d--; else if (ch === ',' && !d) { at = i; break; } } return pick(scheme === 'light' ? ld[1].slice(0, at) : ld[1].slice(at + 1)); }
    const v = expr.match(/^var\((--[\w-]+)\)$/);
    if (!v) return null;
    const step = v[1].match(/^--(neutral|accent|critical|warning|success|information)-(a?\d+)$/);
    if (step) {
      const fam = colorScales[step[1]][scheme === 'light' ? 0 : 1];
      if (step[2][0] === 'a') { const a = src?.[fam]?.alpha?.[step[2]]?.[scheme]; return a?.srgb ? { rgb: a.srgb, alpha: a.alpha } : null; }
      const o = src?.[fam]?.steps?.[step[2]]?.[scheme]?.srgb?.oklch; return o ? { rgb: oklchToSrgb(o), alpha: 1 } : null;
    }
    return roleSrgba(group, src, v[1], scheme, depth + 1);
  };
  return pick(def);
}
/** The opaque sRGB colour [r, g, b] of a role (`roleSrgba` with alpha 1), null where it does not end in an opaque step. */
export function roleSrgb(group, src, role, scheme) {
  const c = roleSrgba(group, src, role, scheme);
  return c && c.alpha === 1 ? c.rgb : null;
}
/** `fg` with `alpha` over the opaque `bg`, each [r, g, b] in 0 to 1, blended in sRGB as the browser does. Not rounded. */
export const compositeSrgb = (fg, alpha, bg) => fg.map((c, i) => alpha * c + (1 - alpha) * bg[i]);
/** D113: every text strength of the colour manifest's `strengths` at its step on every ground its `contrast` list pairs it with (kind body or text), in both schemes, as APCA Lc.
 * A strength's `target` is a Lc, or `{ below: <strength> }` (weaker than that strength on the same ground). `strengthScopes` ({ ground, strength, step }) is a ground that redefines a strength in its own scope, as a surface sets `--fill`; there the strength is measured at that step.
 * A ground that is an alpha step (`--color-field`) is composited over each rung its guidance's `on` lists, in sRGB with the source's alpha, and measured over each (L-324); a pair is met only over every rung, and a miss names `over`.
 * `strengthAccepted` ({ strength, ground, over?, scheme, reason }; `over` for an alpha ground) is a miss left to the user, named with its reason; it stops passing when the strength meets its target there.
 * Returns { rows: [{ strength, ground, scheme, lc, target, scoped, ok }], problems }. A miss is a problem unless its ground's scope redefines it to a step that meets the target; a miss with no scope names the ground. */
export function strengthMeasure(group, src) {
  const rows = [], problems = [];
  const strengths = group.strengths ?? [], scopes = group.strengthScopes ?? [];
  const names = new Set(strengths.map((s) => s.role));
  const lcOf = (fgRole, ground, scheme, step, over) => {
    const fg = step ? roleSrgb({ constants: [{ name: '--scoped', default: `var(${step})` }] }, src, '--scoped', scheme) : roleSrgb(group, src, fgRole, scheme);
    let bg = roleSrgb(group, src, ground, scheme);
    if (!bg && over) { const a = roleSrgba(group, src, ground, scheme), under = roleSrgb(group, src, over, scheme); bg = a && under ? compositeSrgb(a.rgb, a.alpha, under) : null; }
    return fg && bg ? Math.abs(apcaLc(fg, bg)) : null;
  };
  /** The rungs a ground that is an alpha step lies over: its guidance's `on` list. An opaque ground has none (`[undefined]`, one cell). */
  const rungsOf = (ground, scheme) => {
    if (roleSrgb(group, src, ground, scheme) || !roleSrgba(group, src, ground, scheme)) return [undefined];
    return (group.guidance ?? []).find((g) => g.tokens?.includes(ground))?.on ?? [];
  };
  for (const s of strengths) {
    const grounds = [...new Set((group.contrast ?? []).filter((p) => p.fg === s.role && ['body', 'text'].includes(p.kind)).map((p) => p.ground))];
    if (!grounds.length) problems.push(`${s.role}: the contrast list pairs it with no ground`);
    for (const ground of grounds) for (const scheme of ['light', 'dark']) for (const over of rungsOf(ground, scheme)) {
      const scope = scopes.find((x) => x.ground === ground && x.strength === s.role);
      const where = `${ground}${over ? ` over ${over}` : ''}`;
      const lc = lcOf(s.role, ground, scheme, scope?.step, over);
      if (lc === null) { problems.push(`${s.role} on ${where} (${scheme}): a colour does not resolve to a step of the source`); continue; }
      let ok, want;
      if (typeof s.target === 'number') { want = s.target; ok = lc >= want; }
      else { const other = lcOf(s.target.below, ground, scheme, scopes.find((x) => x.ground === ground && x.strength === s.target.below)?.step, over); want = other; ok = other !== null && lc < other; }
      const acc = (group.strengthAccepted ?? []).find((x) => x.strength === s.role && x.ground === ground && x.scheme === scheme && x.over === over);
      rows.push({ strength: s.role, ground, over, scheme, lc, target: s.target, scoped: !!scope, ok, accepted: !!(acc && !ok) });
      if (acc && ok) problems.push(`strengthAccepted: ${s.role} on ${where} (${scheme}) meets its target (Lc ${lc.toFixed(1)}): delete the entry`);
      else if (!ok && !acc) problems.push(`${s.role} on ${where} (${scheme}): Lc ${lc.toFixed(1)}, ${typeof s.target === 'number' ? `target ${want}` : `not below ${s.target.below}'s ${want?.toFixed(1)}`}${scope ? `, though the ground's scope redefines it as ${scope.step}` : ', and the ground does not redefine it: name a scope step that meets it, or change the ground'}`);
    }
  }
  for (const x of scopes) if (!names.has(x.strength)) problems.push(`strengthScopes: ${x.strength} is not a strength`);
  return { rows, problems };
}

// ---- what an agent or a generator reads (L-208): the catalog package's index, entries, schemas and A2UI table, and the runtime's loader table ----
// The attributes the validator allows on any element: a copy of scripts/validate.mjs's GLOBAL and FORM_GLOBAL, since lib.mjs cannot import it (validate.mjs imports lib.mjs for --fresh, and the two would wait on each other); check holds the copies equal.
export const GLOBAL_ATTRS = ['id', 'class', 'style', 'title', 'lang', 'dir', 'hidden', 'tabindex', 'inert', 'accesskey', 'translate', 'draggable', 'popover', 'popovertarget', 'part', 'inputmode', 'enterkeyhint', 'autocapitalize', 'autocorrect', 'spellcheck', 'autofocus', 'role'];
export const FORM_GLOBAL_ATTRS = ['form'];
/**
 * Where a repo file lands in the packages (D137), `[folder, path]` or null: kit/**.js and .css (not kit/test) in `kit` with the `kit/` dropped, so every relative import keeps its target; in `tokens` tokens/reset.css and tokens/fonts.css
 * at the root, each built tokens/tokens.<name>.css as `<name>.css` (geometry, color, color.srgb, motion, palettes) and each tokens/tokens.theme-<id>.css as `themes/<id>.css`. The one mapping the plan, the catalog's `load` specifiers, the prose
 * of catalog.md and the loader table all take, so a path is renamed in one place.
 */
export function packageLanding(path) {
  let m;
  if (/^kit\/.+\.(js|css)$/.test(path) && !path.startsWith('kit/test/')) return ['kit', path.slice(4)];
  if (path === 'tokens/reset.css' || path === 'tokens/fonts.css') return ['tokens', path.slice(7)];
  if ((m = /^tokens\/tokens\.theme-([\w-]+)\.css$/.exec(path))) return ['tokens', `themes/${m[1]}.css`];
  if ((m = /^tokens\/tokens\.([\w.]+)\.css$/.exec(path))) return ['tokens', `${m[1]}.css`];
  return null;
}
/** A repo path of the kit or the tokens as the path inside its package: `kit/core/dialog.js` is `core/dialog.js`, `tokens/tokens.geometry.css` is `geometry.css`. */
export const runtimePath = (path) => packageLanding(path)?.[1] ?? path;
/** The same path as the specifier a page imports or links: `@affine-ui/kit/core/dialog.js`, `@affine-ui/tokens/reset.css`. One function for the packaged catalog, its Markdown, the index and the loader table. */
export const runtimeSpecifier = (path) => { const l = packageLanding(path); return l ? `${packageName(l[0])}/${l[1]}` : path; };
const kebabName = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
/** The attribute a prop is written as in markup (the validator's rule): its `attribute` when a string, none when `attribute: false`, else its name in kebab-case. */
export const propAttribute = (p) => (p.attribute === false ? null : p.attribute || kebabName(p.name));
/**
 * The JSON Schema (draft 2020-12) of one manifest prop, as its attribute is written: a boolean is a boolean, a number a number, an enum a string of its values. A files prop (a list of File) has no attribute and no schema: it is never passed. The one mapping from a prop to a schema:
 * the catalog's entry schemas call it, and the JSX element types will (docs/loops/jsx-core/plan.md, J5). Keywords used: type, enum, default, description.
 */
export function propSchema(p) {
  const s = p.type === 'enum' ? { type: 'string', enum: [...p.values] } : { type: p.type };
  const d = p.default;
  if ((p.type === 'boolean' && typeof d === 'boolean') || (p.type === 'number' && typeof d === 'number' && Number.isFinite(d)) || ((p.type === 'string' || p.type === 'enum') && typeof d === 'string')) s.default = d;
  if (p.note) s.description = p.note;
  return s;
}
/** The schemas' key for a catalog entry: its tag, or `pattern-<id>`. */
export const entryKey = (e) => e.tag ?? `pattern-${e.id}`;
/**
 * A JSON Schema for one component, block or shell, from its catalog entry: `{ tag, attributes, children }`, the attributes by name with their type and values, the required ones, any `aria-*` or `data-*`, the global attributes the
 * validator allows and no other; `children` items name a part (`part`, one of the declared names). A model's constrained output or a tool's input schema; the validator is the full check (it also reads the rules and the nesting).
 */
export function entrySchema(entry) {
  const props = {}, required = [], parts = entry.children.map((c) => c.part).filter(Boolean);
  for (const p of entry.props) { const a = propAttribute(p); if (a) { props[a] = propSchema(p); if (p.required) required.push(a); } }
  for (const g of GLOBAL_ATTRS) props[g] ??= {};
  if ((entry.kinds ?? []).includes('form-control')) for (const g of FORM_GLOBAL_ATTRS) props[g] ??= {};
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: `@affine-ui/catalog/schemas/${entry.tag}.schema.json`,
    title: entry.tag,
    description: entry.summary,
    type: 'object',
    properties: {
      tag: { const: entry.tag },
      attributes: { type: 'object', properties: props, ...(required.length ? { required } : {}), patternProperties: { '^(aria|data)-[a-z0-9-]+$': { type: 'string' } }, additionalProperties: false },
      children: { type: 'array', items: { type: 'object', properties: parts.length ? { part: { type: 'string', enum: parts } } : {} } },
    },
    required: ['tag'],
  };
}
/**
 * The instance an element of markup is for `entry`'s schema: `{ tag, attributes, children }`, an attribute read by its prop's type (a boolean present as "" or its own name is true, a number a number when it reads as one, else the text
 * as written, so the schema refuses it), a child that carries `data-part` as `{ part }`. `node` is a parsed element (scripts/validate.mjs `parse`).
 */
export function schemaInstance(entry, node) {
  const attributes = {};
  for (const a of node.attrs) {
    const p = entry.props.find((q) => propAttribute(q) === a.name);
    attributes[a.name] = !p ? a.value : p.type === 'boolean' ? (a.value === '' || a.value.toLowerCase() === a.name ? true : a.value) : p.type === 'number' ? (a.value.trim() !== '' && Number.isFinite(Number(a.value)) ? Number(a.value) : a.value) : a.value;
  }
  const children = node.children.filter((n) => n.type === 'element' && n.attrs.some((a) => a.name === 'data-part')).map((n) => ({ part: n.attrs.find((a) => a.name === 'data-part').value }));
  return { tag: node.tag, attributes, children };
}
/** The problems of `value` against `schema`, for the keywords `entrySchema` emits: type (one name), enum, const, properties, required, patternProperties, additionalProperties (false), items. Not a general validator. Empty list: it conforms. */
export function jsonSchemaProblems(schema, value, path = '$') {
  const out = [], type = (v) => (Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v);
  if ('const' in schema && value !== schema.const) out.push(`${path}: not ${JSON.stringify(schema.const)}`);
  if (schema.enum && !schema.enum.includes(value)) out.push(`${path}: ${JSON.stringify(value)} is not one of ${schema.enum.join(', ')}`);
  if (schema.type && !(schema.type === 'number' ? type(value) === 'number' : type(value) === schema.type)) { out.push(`${path}: a ${type(value)}, not a ${schema.type}`); return out; }
  if (schema.type === 'object') {
    for (const k of schema.required ?? []) if (!(k in value)) out.push(`${path}: ${k} is required`);
    for (const [k, v] of Object.entries(value)) {
      const own = schema.properties?.[k], pat = Object.entries(schema.patternProperties ?? {}).find(([re]) => new RegExp(re).test(k));
      if (own) out.push(...jsonSchemaProblems(own, v, `${path}.${k}`));
      else if (pat) out.push(...jsonSchemaProblems(pat[1], v, `${path}.${k}`));
      else if (schema.additionalProperties === false) out.push(`${path}: ${k} is not allowed`);
    }
  }
  if (schema.type === 'array' && schema.items) value.forEach((v, i) => out.push(...jsonSchemaProblems(schema.items, v, `${path}[${i}]`)));
  return out;
}
/** The validator's ids a per-element schema can refuse: an attribute that is not a prop, a value off its type or its values, a required one missing. Every other id is about nesting, names or text, which only the validator reads. */
export const SCHEMA_IDS = ['unknown-attribute', 'enum-value', 'number-value', 'boolean-value', 'missing-prop'];
/** A catalog with every `load` as `@affine-ui/kit/...` and `@affine-ui/tokens/...` specifiers (the files of those packages), in a copy: what the catalog package ships, since a repo path names no file of an installed runtime. */
export function withSpecifiers(cat) {
  const walk = (v) => (Array.isArray(v) ? v.map(walk) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'load' ? Object.fromEntries(Object.entries(x).map(([n, p]) => [n, Array.isArray(p) ? p.map(runtimeSpecifier) : runtimeSpecifier(p)])) : walk(x)])) : v);
  return walk(cat);
}
/** The layers of a catalog as a list of `{ kind, entry, key }`, the components, patterns, blocks and shells. */
export const catalogEntries = (cat) => [...cat.components.map((e) => ({ kind: 'component', entry: e })), ...cat.patterns.map((e) => ({ kind: 'pattern', entry: e })), ...cat.blocks.map((e) => ({ kind: 'block', entry: e })), ...cat.shells.map((e) => ({ kind: 'shell', entry: e }))].map((x) => ({ ...x, key: entryKey(x.entry) }));
/** The shortest example of an entry: the one that fits a prompt. */
const shortExample = (e) => e.examples.map((x) => x.markup).sort((a, b) => a.length - b.length)[0] ?? '';
/**
 * The prompt-sized index (schema 1): one row per component, pattern, block and shell with its tag (or selector), `use`, props (attribute, type, values, a default unless it is empty or false), part names, its shortest example, and the files of its full entry and schema.
 * A model reads this, then fetches one entry by its file.
 */
export function packageIndex(cat) {
  const items = catalogEntries(cat).map(({ kind, entry: e, key }) => ({
    key, kind, [kind === 'pattern' ? 'selector' : 'tag']: kind === 'pattern' ? e.selector : e.tag, status: e.status, use: e.use,
    ...(e.props ? { props: e.props.filter((p) => propAttribute(p)).map((p) => ({ name: propAttribute(p), type: p.type, ...(p.values ? { values: p.values } : {}), ...(p.default !== '' && p.default !== false && p.default !== undefined ? { default: p.default } : {}), ...(p.required ? { required: true } : {}) })) } : {}),
    parts: e.children.map((c) => c.part).filter(Boolean),
    example: shortExample(e),
    entry: `entries/${key}.json`,
    ...(kind === 'pattern' ? {} : { schema: `schemas/${key}.schema.json` }),
  }));
  return { schema: 1, version: cat.version, items };
}
/** Each entry's own file text, by key: the entry with its kind and the corrections its tag owns. */
export function packageEntries(cat) {
  return new Map(catalogEntries(cat).map(({ kind, entry, key }) => [key, { kind, ...entry, ...(cat.corrections[entry.selector ?? entry.tag] ? { corrections: cat.corrections[entry.selector ?? entry.tag] } : {}) }]));
}
/** Each component's, block's and shell's schema, by key. */
export const packageSchemas = (cat) => new Map(catalogEntries(cat).filter((x) => x.kind !== 'pattern').map(({ entry, key }) => [key, entrySchema(entry)]));
/**
 * The loader's table (kit/core/loader.js) from the catalog (repo paths): by tag, `{ css, define?, with? }` with paths from the runtime root. A block's or shell's sheets are its used components' and patterns' first, then its private components', then its own;
 * `with` is a container's items (the components that sit within it or take a context from it) and a block's or shell's used components, so their files are ready before the first one appears. Private components are rows of their own.
 */
export function loaderTable(cat) {
  const comps = new Map(cat.components.map((c) => [c.tag, c])), pats = new Map(cat.patterns.map((p) => [p.id, p]));
  const rel = (list) => list.map(runtimePath);
  const unique = (list) => [...new Set(list)];
  const table = {};
  for (const c of cat.components) {
    const items = cat.components.filter((o) => o.tag !== c.tag && ((o.within ?? []).some((w) => w.split(/[\s>]/)[0] === c.tag) || o.needs.some((n) => n.from.includes(c.tag)))).map((o) => o.tag);
    table[c.tag] = { css: rel(c.load.css), define: runtimePath(c.load.define), ...(items.length ? { with: items } : {}) };
  }
  for (const layer of [cat.blocks, cat.shells]) for (const b of layer) {
    const used = b.uses.components.map((id) => comps.get(`ui-${id}`)).filter(Boolean);
    table[b.tag] = {
      css: unique(rel([...used.flatMap((u) => u.load.css), ...b.uses.patterns.flatMap((id) => pats.get(id)?.load.css ?? []), ...b.private.flatMap((x) => x.load.css), ...b.load.css])),
      define: runtimePath(b.load.define),
      ...(used.length ? { with: used.map((u) => u.tag) } : {}),
    };
    for (const x of b.private) table[x.tag] = { css: rel(x.load.css) };
  }
  return table;
}
/** The adapter's table (kit/core/a2ui.js `createA2ui`) as the catalog package's `a2ui.json`: kit/a2ui.ts's components and its icon names. */
export async function a2uiJson() {
  const m = await import(at('kit/a2ui.ts'));
  return { schema: 1, components: m.a2uiBasicCatalog, icons: m.materialToPhosphor };
}

// ---- the three npm packages (D123, D137): built into dist/packages/<name>/, not in git, published from there ----
/** Every repo path (posix, from the root) a package may take a file from: all of kit/ and tokens/, and the validator. Nothing else can land in a package. Read at once, so `outputs()` can list the package files without waiting. */
export function packageSourcesSync() {
  const out = ['scripts/validate.mjs', 'LICENSE'];
  for (const dir of ['kit', 'tokens']) for (const f of readdirSync(at(dir), { recursive: true })) { const p = `${dir}/${f.split('\\').join('/')}`; if (/\.[a-z0-9]+$/i.test(p) && !p.endsWith('.DS_Store')) out.push(p); }
  return out.sort();
}
export const packageSources = async () => packageSourcesSync();
/**
 * Which repo file lands where in a package, `[from, to]` each, pure over `files` (the repo paths of packageSources(), with the built token files); the landing of each is `packageLanding`.
 * tokens: reset.css, fonts.css and the built token files (geometry, color, color.srgb, motion, palettes at the root, themes in themes/); the generated all.css, groups/ and CHANGELOG.md are in packageGenerated.
 * kit: kit/**.js and .css less kit/test, as core/, components/, patterns/, blocks/ and shells/ (the `kit/` dropped, so every relative import keeps its target).
 * catalog: scripts/validate.mjs as bin/validate.mjs; the rest of it is generated (packageGenerated).
 */
export function packagePlan(name, files) {
  const licence = files.includes('LICENSE') ? [['LICENSE', 'LICENSE']] : []; // the root's MIT text (D135): npm packs a LICENSE file from the package folder by itself
  if (name === 'tokens' || name === 'kit') return [...licence, ...files.map((f) => [f, packageLanding(f)]).filter(([, l]) => l && l[0] === name).map(([f, l]) => [f, l[1]])];
  if (name === 'catalog') {
    // No .ts (L-208): Node refuses one under node_modules and a browser cannot import it. What the catalog package holds besides the validator is generated JSON and Markdown, from packageGenerated().
    return [['scripts/validate.mjs', 'bin/validate.mjs']].filter(([f]) => files.includes(f)).concat(licence);
  }
  throw new Error(`no package named ${name}`);
}
/**
 * The catalog package's `jsx.d.ts` (J5, D128): the element types of every component, block and shell, from the catalog's entries and `propSchema`'s mapping, as plain text in registry order. A script, not a module: its
 * `declare module` blocks stand for `@affine-ui/kit/core/jsx.js`, `@affine-ui/kit/jsx-runtime` and `@affine-ui/kit/jsx-dev-runtime`, which a module file could only augment. Attribute keys are `propAttribute`; a number is `number | `${number}``, an enum its values; each is
 * `Live<T>` (a value, a signal or a function); `prop:<name>` takes a value or a signal, `on:<event>` and `on<Name>` each manifest event and each HTMLElementEventMap key. No index signature on a tag or on `on:`, so `<ui-selct>` and
 * `on:submti` are errors. `Fragment` is declared as a function component, though it is a symbol at run time, because a type checker will not take a symbol as a fragment's factory. A hyphenated attribute name is exempt from TypeScript's excess-property check, so only `h()` and unhyphenated names are caught.
 */
export function jsxTypes(cat) {
  const entries = [...cat.components, ...cat.blocks, ...cat.shells];
  const q = (s) => JSON.stringify(s), key = (s) => (/^[A-Za-z_$][\w$]*$/.test(s) ? s : q(s));
  const typeOf = (p) => { if (p.type === 'files') return 'readonly File[]'; const s = propSchema(p); return s.enum ? s.enum.map(q).join(' | ') : s.type === 'boolean' ? 'boolean' : s.type === 'number' ? 'number | `${number}`' : 'string'; };
  const lines = [];
  for (const e of entries) {
    const attrs = [], props = [], events = [];
    for (const p of e.props) {
      const a = propAttribute(p);
      if (a) attrs.push(`${key(a)}?: Live<${typeOf(p)}>;`);
      props.push(`${q(`prop:${p.name}`)}?: Prop<${p.type === 'files' ? FILES_WRITE : typeOf(p)}>;`);
    }
    for (const ev of e.events ?? []) {
      const t = `EventFor<${q(ev.name)}>`;
      events.push(`${q(`on:${ev.name}`)}?: Handler<${t}>;`);
      if (/^[a-z][a-z0-9]*$/.test(ev.name)) events.push(`on${ev.name[0].toUpperCase()}${ev.name.slice(1)}?: Handler<${t}>;`);
    }
    const form = (e.kinds ?? []).includes('form-control') ? ' & { form?: Live<string> }' : '';
    const own = [...new Set(e.props.map(propAttribute).filter(Boolean))];
    lines.push(`    ${q(e.tag)}: ${own.length ? `Omit<Global, ${own.map(q).join(' | ')}>` : 'Global'} & {${[...attrs, ...props, ...events].map((l) => `\n      ${l}`).join('')}${attrs.length + props.length + events.length ? '\n    ' : ''}}${form};`);
  }
  return `// GENERATED by the affine-ui build from the manifests (kit/components, kit/blocks, kit/shells) through scripts/lib.mjs jsxTypes(). Do not edit.
// Element types for JSX: ${entries.length} tags. Reference it as \`/// <reference types="@affine-ui/catalog/jsx.d.ts" />\` or list it in tsconfig \`types\`.
// A script (no top-level import or export), so its \`declare module\` blocks define @affine-ui/kit/core/jsx.js, @affine-ui/kit/jsx-runtime and @affine-ui/kit/jsx-dev-runtime for a type checker.

declare namespace AffineJsx {
  interface Signal<T> { value: T; peek(): T }
  type Live<T> = T | Signal<T> | (() => T);
  type Prop<T> = T | Signal<T>;
  type Handler<E> = ((event: E) => void) | { handleEvent(event: E): void } | [((event: E) => void) | { handleEvent(event: E): void }, AddEventListenerOptions];
  type EventFor<N extends string> = N extends keyof HTMLElementEventMap ? HTMLElementEventMap[N] : CustomEvent<any>;
  interface Description { _jsx: true; tag: string | symbol | Function; props: Record<string, any>; children: unknown[] }
  type Any = string | number | boolean | null | undefined;
  interface Global {
    id?: Live<string>; class?: Live<string>; style?: Live<string>; title?: Live<string>; lang?: Live<string>; dir?: Live<'ltr' | 'rtl' | 'auto'>; role?: Live<string>;
    hidden?: Live<boolean | 'until-found'>; tabindex?: Live<number | \`\${number}\`>; inert?: Live<boolean>; autofocus?: Live<boolean>; draggable?: Live<boolean | 'true' | 'false'>; spellcheck?: Live<boolean | 'true' | 'false'>; translate?: Live<'yes' | 'no'>;
    accesskey?: Live<string>; popover?: Live<boolean | 'auto' | 'manual'>; popovertarget?: Live<string>; part?: Live<string>; inputmode?: Live<string>; enterkeyhint?: Live<string>; autocapitalize?: Live<string>; autocorrect?: Live<string>;
    'data-part'?: Live<string>; [name: \`aria-\${string}\`]: Live<Any>; [name: \`data-\${string}\`]: Live<Any>;
    ref?: (element: any) => void | (() => void);
    children?: unknown;
  }
  type Events = { [K in keyof HTMLElementEventMap as \`on:\${K}\`]?: Handler<HTMLElementEventMap[K]> } & { [K in keyof HTMLElementEventMap as \`on\${Capitalize<K>}\`]?: Handler<HTMLElementEventMap[K]> };
  type Open = { [name: string]: any };
  type Native = { [K in keyof HTMLElementTagNameMap | keyof SVGElementTagNameMap]: Open };
  interface Kit {
${lines.join('\n')}
  }
  interface IntrinsicElements extends Omit<Native, keyof Kit>, Kit {}
  type Wrapped = { [K in keyof Kit]: Kit[K] & Events };
  interface ForProps<T> { each: T[] | Signal<T[]> | (() => T[]); key?: (item: T, index: number) => unknown; children: (item: T, index: Signal<number>) => unknown }
}

declare namespace JSX {
  type Element = AffineJsx.Description;
  type ElementType = string | ((props: any, ns?: any) => unknown);
  interface ElementChildrenAttribute { children: {} }
  interface IntrinsicElements extends Omit<AffineJsx.Native, keyof AffineJsx.Kit>, AffineJsx.Wrapped {}
}

declare module '@affine-ui/kit/core/jsx.js' {
  export type Description = AffineJsx.Description;
  export function Fragment(props: { children?: unknown }): Description;
  export function h<K extends keyof JSX.IntrinsicElements>(tag: K, props: JSX.IntrinsicElements[K] | null, ...children: unknown[]): Description;
  export function h<P>(tag: (props: P, ns?: any) => unknown, props: P | null, ...children: unknown[]): Description;
  export function h(tag: symbol, props: null, ...children: unknown[]): Description;
  export function For<T>(props: AffineJsx.ForProps<T>, ns?: string | null): Description;
  export function mount(jsx: unknown, host: Element): () => void;
}

declare module '@affine-ui/kit/jsx-runtime' {
  export function Fragment(props: { children?: unknown }): AffineJsx.Description;
  export function jsx(tag: string | symbol | ((props: any) => unknown), props: any, key?: unknown): AffineJsx.Description;
  export const jsxs: typeof jsx;
  export namespace JSX {
    type Element = AffineJsx.Description;
    type ElementType = string | ((props: any, ns?: any) => unknown);
    interface ElementChildrenAttribute { children: {} }
    interface IntrinsicElements extends Omit<AffineJsx.Native, keyof AffineJsx.Kit>, AffineJsx.Wrapped {}
  }
}

declare module '@affine-ui/kit/jsx-dev-runtime' {
  export function Fragment(props: { children?: unknown }): AffineJsx.Description;
  export function jsxDEV(tag: string | symbol | ((props: any) => unknown), props: any, key?: unknown, isStatic?: boolean, source?: unknown, self?: unknown): AffineJsx.Description;
  export namespace JSX {
    type Element = AffineJsx.Description;
    type ElementType = string | ((props: any, ns?: any) => unknown);
    interface ElementChildrenAttribute { children: {} }
    interface IntrinsicElements extends Omit<AffineJsx.Native, keyof AffineJsx.Kit>, AffineJsx.Wrapped {}
  }
}
`;
}
/** The keys of every entry the catalog package gets a file for, from the manifest folders (synchronously, so `outputs()` can list the paths): a component `ui-<id>`, a block `block-<id>`, a shell `shell-<id>`, a pattern `pattern-<id>`; all but a pattern also have a schema. check holds the list against the index. */
export function agentKeys() {
  const out = [];
  for (const [dir, prefix, schema] of [['kit/components', 'ui-', true], ['kit/patterns', 'pattern-', false], ['kit/blocks', 'block-', true], ['kit/shells', 'shell-', true]])
    for (const e of readdirSync(at(dir), { withFileTypes: true })) if (e.isDirectory() && existsSync(at(dir, e.name, `${e.name}.manifest.ts`))) out.push({ key: `${prefix}${e.name}`, schema });
  return out;
}
/** The token groups that have a stylesheet, by folder (`tokens/<id>/<id>.manifest.ts` and `<id>.css`), read at once so `outputs()` can list the per-group files without waiting. check holds the list against the registry. */
export function tokenGroupIds() {
  return readdirSync(at('tokens'), { withFileTypes: true }).filter((e) => e.isDirectory() && existsSync(at('tokens', e.name, `${e.name}.manifest.ts`)) && existsSync(at('tokens', e.name, `${e.name}.css`))).map((e) => e.name).sort();
}
/** What the build writes into a package besides copies and the two templates, as paths from the package root. The tokens' all.css and one file per group; the kit's loader table, JSX runtimes and element types; the catalog's catalog, index, A2UI table and one entry file per key and one schema per component, block and shell; a CHANGELOG.md in each. */
export function packageGenerated(name) {
  if (name === 'tokens') return ['all.css', 'CHANGELOG.md', ...tokenGroupIds().map((id) => `groups/${id}.css`)];
  if (name === 'kit') return ['core/loader.data.js', 'jsx-runtime.js', 'jsx-dev-runtime.js', 'elements.d.ts', 'react.d.ts', 'CHANGELOG.md'];
  return ['catalog.json', 'catalog.md', 'index.json', 'a2ui.json', 'jsx.d.ts', 'CHANGELOG.md', ...agentKeys().map((k) => `entries/${k.key}.json`), ...agentKeys().filter((k) => k.schema).map((k) => `schemas/${k.key}.schema.json`)];
}
/** The text of a package's own package.json or README, from packages/<folder>/ with the repo's version in place of __VERSION__. */
export async function packageTemplate(name, file, version) { return (await read('packages', name, file)).replaceAll('__VERSION__', version); }

// ---- the token package's generated files (D137): per-group files and all.css ----
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
/** The custom properties a stylesheet declares (`--x:` or `@property --x`). */
export const declaredProps = (css) => new Set([...stripComments(css).matchAll(/(--[\w-]+)\s*:/g), ...stripComments(css).matchAll(/@property\s+(--[\w-]+)/g)].map((m) => m[1]));
/** The custom properties a stylesheet reads by `var()` with no fallback and does not declare itself: what it needs from another file to resolve. */
export const bareReads = (css) => { const own = declaredProps(css); return [...new Set([...stripComments(css).matchAll(/var\(\s*(--[\w-]+)\s*\)/g)].map((m) => m[1]))].filter((n) => !own.has(n)); };
/**
 * Each token group's stylesheet as the build writes it into a system file (`tokenFile`), and what it needs: `{ id: { css, needs } }` in registry order. `needs` is the groups, transitively, that declare a property it reads with no fallback.
 * Custom properties resolve when read, so what a group needs is a matter of presence, never of order.
 */
export async function tokenGroupSheets() {
  const groups = await tokenGroups(), css = {}, direct = {};
  for (const g of groups) { css[g.id] = ''; for (const [i, file] of g.files.entries()) css[g.id] += '\n' + (i === 0 ? await groupCss(g) : await read('tokens', g.id, file)).trimEnd() + '\n'; }
  const declares = Object.fromEntries(groups.map((g) => [g.id, declaredProps(css[g.id])]));
  for (const g of groups) { direct[g.id] = new Set(); for (const n of bareReads(css[g.id])) { const owner = groups.find((o) => o.id !== g.id && declares[o.id].has(n)); if (owner) direct[g.id].add(owner.id); } }
  const closure = (id, seen = new Set()) => { for (const n of direct[id]) if (!seen.has(n)) { seen.add(n); closure(n, seen); } return seen; };
  return Object.fromEntries(groups.map((g) => [g.id, { css: css[g.id], needs: groups.map((o) => o.id).filter((o) => closure(g.id).has(o)) }]));
}
/** groups/<id>.css: the group's stylesheet preceded by the stylesheets of the groups it needs, in registry order, so it loads alone and any combination of group files works (a repeated group repeats the same declarations). */
export async function tokenGroupFile(id, sheets) {
  const s = sheets ?? await tokenGroupSheets(), order = Object.keys(s), need = s[id].needs;
  const head = `/* GENERATED by scripts/build.mjs from tokens/${id}/. Do not edit: change the group stylesheet and run \`npm run build\`.
   The ${id} group alone. ${need.length ? `It reads properties of ${need.join(', ')}, so those groups come first below, in registry order; link this file with nothing else and it resolves.` : 'It reads no property of another group, so it resolves alone.'}
   Any combination of group files works in any order: custom properties resolve when read, so only presence matters, and a group a file repeats declares the same values again. Link the system files (geometry.css, color.css, motion.css) or all.css instead for the whole system. */\n`;
  return head + order.filter((o) => need.includes(o) || o === id).map((o) => s[o].css).join('');
}
/** The files all.css holds, in order: the three system files and the page base, as tokens/CLAUDE.md says a page links them. fonts.css (an @import), palettes and themes stay out. */
export const ALL_CSS_PARTS = ['geometry.css', 'color.css', 'motion.css', 'reset.css'];
/** all.css: ALL_CSS_PARTS concatenated, never imported (an @import must come before every rule, and a package file may not be fetched by a relative one on a CDN), each under a line naming it. */
export async function allCss() {
  const parts = { 'geometry.css': await tokenFile('geometry'), 'color.css': await tokenFile('color'), 'motion.css': await tokenFile('motion'), 'reset.css': await read('tokens/reset.css') };
  return `/* GENERATED by scripts/build.mjs: ${ALL_CSS_PARTS.join(', ')} of this package, concatenated in this order (the order tokens/CLAUDE.md gives a page), with no @import. Not in it: fonts.css, palettes.css, color.srgb.css and the themes, which a page links after it. */\n${ALL_CSS_PARTS.map((f) => `\n/* ---- ${f} ---- */\n${parts[f].trimEnd()}\n`).join('')}`;
}
/**
 * What is wrong with an all.css text (D137): it has no @import, holds each part's own text in order, and the first `@layer` statement names `base, kit` before any layer block (the order the kit's rules rely on: base below kit).
 * `parts` maps a part name to its text.
 */
export function allCssProblems(text, parts) {
  const out = [], bare = stripComments(text);
  if (/@import\b/i.test(bare)) out.push('all.css holds an @import: it is built by concatenation, and an @import after a rule is dropped');
  let at0 = -1;
  for (const f of ALL_CSS_PARTS) { const body = (parts[f] ?? '').trim().replace(/^\/\* GENERATED[^\n]*\*\/\n?/, '').trim(); const k = text.indexOf(body, at0 + 1); if (!body || k < at0 || k < 0) { out.push(`all.css does not hold ${f} in order after the part before it`); break; } at0 = k; }
  const first = /@layer\s+[^;{}]+;/.exec(bare), block = /@layer\s+[^;{}]*\{/.exec(bare);
  if (!first) out.push('all.css has no @layer statement naming the order');
  else { if (first[0].replace(/\s+/g, ' ') !== '@layer base, kit;') out.push(`the first @layer statement is "${first[0]}", not "@layer base, kit;"`); if (block && block.index < first.index) out.push('a @layer block comes before the statement that orders the layers'); }
  return out;
}

// ---- the kit package's type files (D137): the elements and React's intrinsic elements, from the manifests ----
const pascalTag = (tag) => tag.split('-').map((s) => s[0].toUpperCase() + s.slice(1)).join('');
/** The interface name of an element: `ui-date-picker` is `UiDatePickerElement`. */
export const elementTypeName = (tag) => `${pascalTag(tag)}Element`;
/** What a files prop takes on write (D144): the element takes a list of File, a FileList (an input's `files`), null and the empty string; it reads back a frozen list. */
const FILES_WRITE = "readonly File[] | FileList | null | ''";
const tsType = (p) => (p.type === 'enum' ? p.values.map((v) => JSON.stringify(v)).join(' | ') : p.type === 'files' ? 'readonly File[]' : p.type === 'boolean' ? 'boolean' : p.type === 'number' ? 'number' : 'string');
/**
 * elements.d.ts: one interface per component, block and shell, extending HTMLElement, with each prop as a property of the type its manifest gives (an enum its values, a number a number), and the global `HTMLElementTagNameMap`
 * entry for its tag, so `document.createElement('ui-button')` and `querySelector` return it. A module: reference it by `types: ["@affine-ui/kit/elements.d.ts"]` or an import. A prop named for an HTMLElement member is dropped from the
 * interface's own list and written through `Omit`, so the interface never conflicts with the DOM.
 */
export function elementTypes(cat) {
  const entries = [...cat.components, ...cat.blocks, ...cat.shells], out = [];
  for (const e of entries) {
    const props = e.props.filter((p, i, a) => a.findIndex((q) => q.name === p.name) === i);
    const clash = props.map((p) => p.name).filter((n) => DOM_MEMBERS.has(n));
    out.push(`/** <${e.tag}>: ${String(e.summary ?? '').replace(/\*\//g, '* /').replace(/\n/g, ' ')} */\nexport interface ${elementTypeName(e.tag)} extends ${clash.length ? `Omit<HTMLElement, ${clash.map((n) => JSON.stringify(n)).join(' | ')}>` : 'HTMLElement'} {${props.map((p) => `\n  ${p.note ? `/** ${p.note.replace(/\*\//g, '* /').replace(/\n/g, ' ')} */\n  ` : ''}${p.type === 'files' ? `get ${/^[A-Za-z_$][\w$]*$/.test(p.name) ? p.name : JSON.stringify(p.name)}(): ${tsType(p)};\n  set ${/^[A-Za-z_$][\w$]*$/.test(p.name) ? p.name : JSON.stringify(p.name)}(v: ${FILES_WRITE});` : `${/^[A-Za-z_$][\w$]*$/.test(p.name) ? p.name : JSON.stringify(p.name)}: ${tsType(p)};`}`).join('')}\n}`);
  }
  return `// GENERATED by the affine-ui build from the manifests (kit/components, kit/blocks, kit/shells) through scripts/lib.mjs elementTypes(). Do not edit.
// ${entries.length} element interfaces, one per tag, and the global HTMLElementTagNameMap entry of each. A module: list it in tsconfig \`types\` as "@affine-ui/kit/elements.d.ts", or import it for its side effect.

${out.join('\n\n')}

declare global {
  interface HTMLElementTagNameMap {
${entries.map((e) => `    ${JSON.stringify(e.tag)}: ${elementTypeName(e.tag)};`).join('\n')}
  }
}
`;
}
/** Property names HTMLElement (and Element, Node, GlobalEventHandlers) already have, which a manifest prop may share (title, hidden, lang, dir, id, popover, inert, …): such an interface omits them from HTMLElement first. */
const DOM_MEMBERS = new Set(['title', 'hidden', 'lang', 'dir', 'id', 'popover', 'inert', 'draggable', 'spellcheck', 'translate', 'autofocus', 'tabIndex', 'accessKey', 'contentEditable', 'inputMode', 'enterKeyHint', 'autocapitalize', 'slot', 'role', 'part', 'style', 'children', 'ariaLabel']);
/**
 * react.d.ts: React 19's `JSX.IntrinsicElements` for each tag, by augmenting 'react'. Each is React's props for an HTML element (aria-*, data-*, class, style, children, handlers) with the tag's attributes over them, each as the attribute is written in
 * markup (`propAttribute`): an enum its values, a boolean a boolean, a number a number or its text. It needs @types/react 19 (an optional peer); with none installed the file is not read.
 */
export function reactTypes(cat) {
  const entries = [...cat.components, ...cat.blocks, ...cat.shells];
  const attr = (p) => (p.type === 'enum' ? p.values.map((v) => JSON.stringify(v)).join(' | ') : p.type === 'boolean' ? 'boolean' : p.type === 'number' ? 'number | `${number}`' : 'string');
  const lines = entries.map((e) => {
    const attrs = e.props.map((p) => [propAttribute(p), p]).filter(([a]) => a).filter(([a], i, arr) => arr.findIndex(([b]) => b === a) === i);
    // a files prop has no attribute (a file list cannot be written in markup) and React 19 sets a property it does not know on a custom element: it takes what the element's setter takes (D144), so `value={input.files}` compiles
    const files = e.props.filter((p, i, arr) => p.type === 'files' && arr.findIndex((q) => q.name === p.name) === i);
    const keys = [...attrs.map(([a, p]) => [/^[A-Za-z_$][\w$]*$/.test(a) ? a : JSON.stringify(a), attr(p)]), ...files.map((p) => [p.name, FILES_WRITE])];
    return `      ${JSON.stringify(e.tag)}: El<${elementTypeName(e.tag)}, {${keys.map(([k, t]) => `\n        ${k}?: ${t};`).join('')}${keys.length ? '\n      ' : ''}}>;`;
  });
  return `// GENERATED by the affine-ui build from the manifests through scripts/lib.mjs reactTypes(). Do not edit.
// React 19's JSX.IntrinsicElements for ${entries.length} tags. List it in tsconfig \`types\` as "@affine-ui/kit/react.d.ts" (and "@affine-ui/kit/elements.d.ts" for the element interfaces); it needs @types/react 19.
import type { DetailedHTMLProps, HTMLAttributes } from 'react';
import type { ${entries.map((e) => elementTypeName(e.tag)).join(', ')} } from './elements.d.ts';

type El<E extends HTMLElement, P> = Omit<DetailedHTMLProps<HTMLAttributes<E>, E> & { class?: string }, keyof P> & P;

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
${lines.join('\n')}
    }
  }
}
`;
}
/** CHANGELOG.md of a package (D137), from site/news.mjs: one heading per version, newest first, each entry's sentence as written; a line says the versions before 0.40.0 were never published. */
export async function changelogText(name) {
  const { news } = await import('../site/news.mjs');
  return `# Changelog of ${packageName(name)}

GENERATED by the affine-ui build from site/news.mjs, the same for the three packages (they share one version, D137). Do not edit.
0.40.0 is the first version published to npm; the earlier entries are the history of the repository.

${news.map((n) => `## ${n.version}\n\n${n.what}\n`).join('\n')}`;
}
/** The rows of `outputs()` for the packages: one per file, `[dist/packages/<folder>/<path>, its text]`. `known` is the paths of the rows before them (the built token files and the catalog may not be on disk yet when the list is made), and each row reads its source when it runs, so it comes after the file it copies. */
export function packageRows(known, cat = catalog) {
  const files = [...new Set([...packageSourcesSync(), ...known.filter((p) => /^(kit|tokens)\//.test(p))])].sort();
  const rows = [];
  let data, sheets; const made = async () => (data ??= (async () => {
    const c = await cat(), plain = withSpecifiers(c);
    return { c, cat: plain, index: packageIndex(plain), entries: packageEntries(plain), schemas: packageSchemas(c), a2ui: await a2uiJson(), jsx: jsxTypes(plain), loader: loaderTable(c), md: await catalogText(plain, undefined, { packaged: true }) };
  })());
  const groupSheets = () => (sheets ??= tokenGroupSheets());
  const json = (v) => JSON.stringify(v, null, 2) + '\n';
  const text = {
    tokens: { 'all.css': () => allCss(), ...Object.fromEntries(tokenGroupIds().map((id) => [`groups/${id}.css`, async () => tokenGroupFile(id, await groupSheets())])) },
    kit: {
      'core/loader.data.js': async () => `// GENERATED by the affine-ui build from each catalog entry's \`load\`: the table kit/core/loader.js takes, by tag. Paths are from the package root. Do not edit.\nexport default ${JSON.stringify((await made()).loader, null, 1)};\n`,
      'jsx-runtime.js': async () => `// GENERATED by the affine-ui build. The automatic JSX runtime a compiler reads for \`jsxImportSource: "@affine-ui/kit"\`: it appends /jsx-runtime to the source, and the package's exports name that path. Do not edit.\nexport { Fragment, jsx, jsxs } from './core/jsx-runtime.js';\n`,
      'jsx-dev-runtime.js': async () => `// GENERATED by the affine-ui build. The development runtime (esbuild's jsxDev, Vite's dev mode, TypeScript's react-jsxdev): jsxDEV is jsx, which ignores the arguments after the key. Do not edit.\nexport { Fragment, jsx as jsxDEV } from './core/jsx-runtime.js';\n`,
      'elements.d.ts': async () => elementTypes((await made()).c),
      'react.d.ts': async () => reactTypes((await made()).c),
    },
    catalog: {
      'catalog.json': async () => json((await made()).cat), 'catalog.md': async () => (await made()).md, 'index.json': async () => JSON.stringify((await made()).index) + '\n', 'a2ui.json': async () => json((await made()).a2ui), 'jsx.d.ts': async () => (await made()).jsx,
      ...Object.fromEntries(agentKeys().map(({ key, schema }) => [`entries/${key}.json`, async () => { const e = (await made()).entries.get(key); if (!e) throw new Error(`no catalog entry ${key}: its manifest folder is not in a registry`); return json(e); }])),
      ...Object.fromEntries(agentKeys().filter((k) => k.schema).map(({ key }) => [`schemas/${key}.schema.json`, async () => { const s = (await made()).schemas.get(key); if (!s) throw new Error(`no schema ${key}`); return json(s); }])),
    },
  };
  for (const name of PACKAGES) {
    for (const [from, to] of packagePlan(name, files)) rows.push([`${PACKAGES_DIR}/${name}/${to}`, () => read(from)]);
    for (const [to, fn] of Object.entries(text[name] ?? {})) rows.push([`${PACKAGES_DIR}/${name}/${to}`, fn]);
    rows.push([`${PACKAGES_DIR}/${name}/CHANGELOG.md`, () => changelogText(name)]);
    for (const f of ['package.json', 'README.md']) rows.push([`${PACKAGES_DIR}/${name}/${f}`, async () => packageTemplate(name, f, JSON.parse(await read('package.json')).version)]);
  }
  return rows;
}
/** Writes the three packages into dist/packages/ (the same rows `build()` writes, each file only when its bytes differ) and removes the files and folders a path left. Returns { [name]: the paths written or kept }. */
export async function buildPackages() {
  const { rm } = await import('node:fs/promises');
  const rows = outputs().filter(([p]) => p.startsWith(`${PACKAGES_DIR}/`));
  const built = await build({ make: rows });
  const failed = Object.entries(built).filter(([, r]) => r.error);
  if (failed.length) throw new Error(`${failed[0][0]} does not build: ${failed[0][1].error.message}`);
  const out = {};
  // Whatever sits beside the three packages in dist/packages/ goes (a link is removed, never followed).
  for (const e of await readdir(at(PACKAGES_DIR), { withFileTypes: true }).catch(() => [])) if (!PACKAGES.includes(e.name)) await rm(at(PACKAGES_DIR, e.name), { recursive: true, force: true });
  for (const name of PACKAGES) {
    const dir = at(PACKAGES_DIR, name), want = new Set(rows.filter(([p]) => p.startsWith(`${PACKAGES_DIR}/${name}/`)).map(([p]) => p.slice(`${PACKAGES_DIR}/${name}/`.length)));
    // Every file the plan does not name goes, whatever its name (a Makefile, a dotfile): one level at a time with lstat semantics, so a symbolic link
    // (to a file or a folder, even a link out of the package) is removed itself and its target is never read or deleted; a folder the walk empties goes too.
    const prune = async (d) => {
      let empty = true;
      for (const e of await readdir(d, { withFileTypes: true }).catch(() => [])) {
        const full = join(d, e.name), p = relative(dir, full).split('\\').join('/');
        if (e.isSymbolicLink()) await rm(full, { force: true });
        else if (e.isDirectory()) { if (await prune(full)) await rm(full, { recursive: true, force: true }); else empty = false; }
        else if (!want.has(p)) await rm(full, { force: true });
        else empty = false;
      }
      return empty;
    };
    await prune(dir);
    out[name] = [...want].sort();
  }
  return out;
}

/** What a built package may not hold, by its paths (posix, from the package root): a test, a prototype, a script outside the validator, a guide, a source JSON or a built page; the tokens also no script, type file or JSON; the kit also no manifest, registry or catalog, and `.ts` only in elements.d.ts and react.d.ts; the catalog also no stylesheet or script beside its bin. Each problem names the path and the rule. */
export function packageSetProblems(name, paths) {
  const out = [], KIT_TYPES = ['elements.d.ts', 'react.d.ts'];
  for (const p of paths) {
    if (/(^|\/)(test|tests|source|node_modules)\//.test(p) || /^(prototypes|docs|site|jig|demo|dist|packages)\//.test(p)) out.push(`${p}: a test, prototype, doc, page, colour source or dependency folder is not published`);
    else if (/(^|\/)(CLAUDE\.md)$/.test(p) || /\.test\.js$/.test(p)) out.push(`${p}: a guide or a test is not published`);
    else if (/^scripts\//.test(p) || (/(^|\/)[^/]+\.mjs$/.test(p) && !(name === 'catalog' && p === 'bin/validate.mjs'))) out.push(`${p}: the only script a package holds is the catalog's bin/validate.mjs`);
    else if (name === 'catalog' && /\.ts$/.test(p) && p !== 'jsx.d.ts') out.push(`${p}: the catalog package ships JSON, not .ts (Node refuses a .ts under node_modules and a browser cannot import one); its one type file is the generated jsx.d.ts`);
    else if (/\.json$/.test(p) && !(p === 'package.json' || (name === 'catalog' && (['catalog.json', 'index.json', 'a2ui.json'].includes(p) || /^entries\/[^/]+\.json$/.test(p) || /^schemas\/[^/]+\.schema\.json$/.test(p))))) out.push(`${p}: a source JSON is not published (only package.json, and in the catalog catalog.json, index.json, a2ui.json, entries/ and schemas/)`);
    else if (name === 'tokens' && !/^(LICENSE|README\.md|CHANGELOG\.md|package\.json)$/.test(p) && !/\.css$/.test(p)) out.push(`${p}: the tokens package holds stylesheets only (no script, type file or JSON)`);
    else if (name === 'tokens' && /\.css$/.test(p) && !/^(reset|fonts|geometry|color|color\.srgb|motion|palettes|all)\.css$|^themes\/[\w-]+\.css$|^groups\/[\w-]+\.css$/.test(p)) out.push(`${p}: the tokens package holds reset, fonts, geometry, color, color.srgb, motion, palettes and all at its root, and themes/ and groups/`);
    else if (name === 'kit' && /\.(ts|md|json)$/.test(p) && !['README.md', 'CHANGELOG.md', 'package.json', ...KIT_TYPES].includes(p)) out.push(`${p}: the kit holds no manifest, registry, catalog or guide, and no type file but ${KIT_TYPES.join(' and ')}`);
    else if (name === 'kit' && /^(catalog\.|bin\/)/.test(p)) out.push(`${p}: the catalog and the validator are in @affine-ui/catalog`);
    else if (name === 'kit' && /\.css$/.test(p) && !/^(components|patterns|blocks|shells)\//.test(p)) out.push(`${p}: a token stylesheet is in @affine-ui/tokens`);
    else if (name === 'catalog' && /\.(css|js)$/.test(p)) out.push(`${p}: the catalog package holds no stylesheet or script besides bin/validate.mjs`);
    else if (name === 'catalog' && /\.md$/.test(p) && !['README.md', 'catalog.md', 'CHANGELOG.md'].includes(p)) out.push(`${p}: a guide is not published`);
  }
  return out;
}
/**
 * The ceiling of a package's file set (L-212): every file it holds is named by `expected` (derived from the sources, not from the plan) or by `allowed`, a short explicit list of [path or prefix ending in /, reason]. A file in neither is a problem, so a scratch file, a retired theme file or a stray manifest cannot ship because a glob took it; kit/core is named by imports and an explicit list, not as a folder.
 */
export function packageCeilingProblems(disk, expected, allowed) {
  const out = [];
  for (const [path, why] of allowed) if (!why || !String(why).trim()) out.push(`allowance ${path} has no reason`);
  for (const p of disk) {
    if (expected.has(p) || allowed.some(([a]) => (a.endsWith('/') ? p.startsWith(a) : p === a))) continue;
    out.push(`${p}: no source names it and no allowance covers it`);
  }
  return out;
}
const globRe = (g) => new RegExp('^' + g.replace(/^\.\//, '').replace(/[.+^${}()|[\]\\?]/g, '\\$&').replace(/\*\*\//g, '\0').replace(/\*/g, '[^/]*').replace(/\0/g, '(?:.*/)?') + '$');
/** A subpath export's target for `spec` (`./components/button/button.css`), by Node's rule: an exact key, else the longest key with one `*`, the star standing for the rest. Null when no key matches. */
export function resolveExport(pkg, spec) {
  const map = pkg.exports ?? {};
  if (typeof map[spec] === 'string') return map[spec].replace(/^\.\//, '');
  let best = null;
  for (const [key, target] of Object.entries(map)) {
    const i = key.indexOf('*'); if (i < 0 || typeof target !== 'string') continue;
    const head = key.slice(0, i), tail = key.slice(i + 1);
    if (spec.startsWith(head) && spec.endsWith(tail) && spec.length >= key.length - 1 && (!best || head.length > best.head.length)) best = { head, target, mid: spec.slice(head.length, spec.length - tail.length) };
  }
  return best ? best.target.replace('*', best.mid).replace(/^\.\//, '') : null;
}
/** Every `exports` target and `sideEffects` entry of a package.json that names no file in `paths`; a sideEffects glob that reaches a file other than a stylesheet or a define file. */
export function packageExportProblems(pkg, paths) {
  const out = [], has = (g) => { const re = new RegExp('^' + g.replace(/^\.\//, '').replace(/[.+^${}()|[\]\\?]/g, '\\$&').replace(/\*/g, '.+') + '$'); return paths.some((p) => re.test(p)); };
  for (const [key, target] of Object.entries(pkg.exports ?? {})) if (typeof target !== 'string' || !has(target)) out.push(`exports "${key}" names ${JSON.stringify(target)}, which is no file in the package`);
  const effects = pkg.sideEffects;
  if (effects !== undefined && !Array.isArray(effects)) out.push('sideEffects is not a list');
  else for (const g of effects ?? []) {
    const re = globRe(g), hit = paths.filter((p) => re.test(p));
    if (!hit.length) out.push(`sideEffects ${g} matches no file in the package`);
    for (const p of hit) if (!/\.css$|\.define\.js$/.test(p)) out.push(`sideEffects ${g} reaches ${p}: only a stylesheet or a define file has an effect`);
  }
  for (const f of pkg.files ?? []) if (!has(f) && !paths.some((p) => p.startsWith(f.replace(/\/$/, '') + '/'))) out.push(`files "${f}" matches nothing in the package`);
  for (const [k, t] of Object.entries(pkg.bin ?? {})) if (!paths.includes(String(t).replace(/^\.\//, ''))) out.push(`bin ${k} names ${t}, which is no file in the package`);
  return out;
}
/**
 * The exports a package may name other than by their file's path (D137: an export's name is its file's path, so a bundler, an import map and a CDN read one specifier). Only the two the compilers force: a JSX compiler appends
 * `/jsx-runtime` and `/jsx-dev-runtime` to `jsxImportSource` with no extension, so these keys must exist; each also has its own path-named key, which is what a page that imports the file writes.
 */
export const EXPORT_ALIASES = { kit: { './jsx-runtime': './jsx-runtime.js', './jsx-dev-runtime': './jsx-dev-runtime.js' } };
/** Every `exports` key whose name is not the path of its target, and not a listed alias of this package (`aliases`, `EXPORT_ALIASES[folder]`); a listed alias with no path-named key beside it. A wildcard key names the pattern of its target (`./core/*` for `./core/*`). */
export function exportPathProblems(pkg, aliases = {}) {
  const out = [], map = pkg.exports ?? {}, strip = (s) => String(s).replace(/^\.\//, '');
  for (const [key, target] of Object.entries(map)) {
    if (typeof target !== 'string') { out.push(`exports "${key}" is not a plain path`); continue; }
    if (strip(key) === strip(target)) continue;
    if (aliases[key] === target) { if (!(`./${strip(target)}` in map)) out.push(`exports "${key}" is a listed alias of ${target}, but ${target} has no key of its own`); continue; }
    out.push(`exports "${key}" points at ${target}: an export's name must be its file's path (D137), so a bundler, an import map and a CDN read one specifier`);
  }
  for (const k of Object.keys(aliases)) if (!(k in map)) out.push(`the alias ${k} is listed but not exported`);
  return out;
}
/** A built package.json held to the repo's: its npm name (`@affine-ui/<folder>`), the repo's version, a licence, module type, public access; the kit's exact dependency on the tokens; the catalog's optional peer on the kit at the same version. */
/** The repository every package names, as npm's provenance check compares it with the publishing workflow's (D139). */
export const REPO_URL = 'https://github.com/kimgranlund/affine-ui';
export const REPO_GIT_URL = 'git+https://github.com/kimgranlund/affine-ui.git';
export function packageManifestProblems(pkg, folder, version) {
  const out = [], name = packageName(folder);
  if (pkg.name !== name) out.push(`name is ${pkg.name}, not ${name}`);
  if (pkg.version !== version) out.push(`version is ${pkg.version}, not the repo's ${version}`);
  if (pkg.type !== 'module') out.push('type is not module');
  if (!pkg.license) out.push('no license');
  if (pkg.author !== 'Kim Granlund') out.push(`author is ${JSON.stringify(pkg.author)}, not "Kim Granlund" (D135)`);
  if (!pkg.description) out.push('no description');
  if (pkg.repository?.url !== REPO_GIT_URL || pkg.repository?.directory !== `packages/${folder}`) out.push(`repository is ${JSON.stringify(pkg.repository)}, not { url: ${REPO_GIT_URL}, directory: packages/${folder} }: npm refuses a provenance publish whose repository is not the workflow's (E422)`);
  if (pkg.private) out.push('is private: it could not be released');
  if (pkg.publishConfig?.access !== 'public') out.push('publishConfig.access is not "public": npm treats a scoped package as restricted otherwise');
  if (folder === 'kit' && pkg.dependencies?.[packageName('tokens')] !== version) out.push(`dependencies.${packageName('tokens')} is ${pkg.dependencies?.[packageName('tokens')]}, not exactly ${version}`);
  if (folder === 'catalog' && pkg.peerDependencies?.[packageName('kit')] !== version) out.push(`peerDependencies.${packageName('kit')} is ${pkg.peerDependencies?.[packageName('kit')]}, not ${version}`);
  if (folder === 'catalog' && pkg.peerDependenciesMeta?.[packageName('kit')]?.optional !== true) out.push(`peerDependenciesMeta.${packageName('kit')}.optional is not true: the validator imports nothing of the kit`);
  if (folder === 'kit' && pkg.peerDependenciesMeta?.['@types/react']?.optional !== true) out.push('peerDependenciesMeta.@types/react.optional is not true: react.d.ts is read only where React is installed, and a page without it must install nothing extra');
  if (folder === 'kit' && !pkg.peerDependencies?.['@types/react']) out.push('no peerDependencies for @types/react, which react.d.ts needs');
  if (folder === 'kit' && !pkg.sideEffects) out.push('no sideEffects: a bundler would drop the define files');
  if (folder === 'tokens' && !(Array.isArray(pkg.sideEffects) && pkg.sideEffects.some((g) => /\*\.css$/.test(g)))) out.push('sideEffects does not keep the stylesheets: a bundler would drop `import "@affine-ui/tokens/reset.css"`');
  out.push(...exportPathProblems(pkg, EXPORT_ALIASES[folder] ?? {}));
  return out;
}
/** `npm pack --dry-run --json` in `dir`: { ok, size (gzipped tarball), unpacked, count, files, error }. */
export async function packDry(dir) {
  const { spawnSync } = await import('node:child_process');
  const r = spawnSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: dir, encoding: 'utf8' });
  try { const j = JSON.parse(r.stdout)[0]; return { ok: r.status === 0, size: j.size, unpacked: j.unpackedSize, count: j.entryCount, files: j.files.map((f) => f.path).sort() }; }
  catch { return { ok: false, error: (r.stderr || r.stdout || 'no output').split('\n').find((l) => l.trim()) ?? 'no output' }; }
}

// ---- a block's view (L-244, J6, D128): what a block draws, in a module that touches no DOM, held to the validator ----
const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW_TEXT_TAGS = new Set(['script', 'style']);
/** An attribute name the HTML parser reads as one name: no white space, quote, `<`, `>`, `/`, `=` or control character. */
const VALID_TAG_NAME = /^[A-Za-z][A-Za-z0-9-]*$/;
const SAFE_ATTRIBUTE_NAME = /^[^\s"'<>\/=\u0000-\u001f\u007f-\u009f]+$/;
const escapeText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
/**
 * A description of kit/core/jsx.js as markup text, with no DOM, so the validator can read what a block draws (J6). A live value (a signal, or a function in a text,
 * attribute or boolean hole) is read once; `For` is built, its row given a signal for its index; a component function is called; `prop:`, `on…`, `on:` and `ref` are skipped
 * (they write no attribute); `bool:x` is the attribute `x` when truthy; an attribute is written as bind.js's `attributeText` says. A Node cannot be written and is an error.
 */
export function toMarkup(v) {
  const text = (x) => (isLive(x, 'text') ? bindRead(x) : x);
  const raw = (x) => {
    x = text(x);
    if (x == null || typeof x === 'boolean') return '';
    if (typeof x === 'object' && x._jsx !== true && Symbol.iterator in x) return [...x].map(raw).join('');
    if (typeof x === 'object') throw new Error('an element inside a <script> or <style>');
    return String(x);
  };
  const one = (x) => {
    x = text(x);
    if (x == null || typeof x === 'boolean') return '';
    if (typeof x === 'object' && x._jsx !== true && Symbol.iterator in x) return [...x].map(one).join('');
    if (typeof x !== 'object' || x._jsx !== true) return escapeText(x);
    const { tag, props, children } = x;
    if (tag === Fragment) return one(children);
    if (tag === For) { const rows = bindRead(props.each) ?? []; return rows.map((item, i) => one(children[0](item, signal(i)))).join(''); }
    if (typeof tag === 'function') return one(tag({ ...props, children }));
    if (typeof tag !== 'string') throw new Error(`a tag that is neither a name, Fragment nor a function: ${String(tag)}`);
    let attrs = '';
    for (const [name, value] of Object.entries(props)) {
      if (name === 'ref' || name.startsWith('on:') || /^on[A-Z]/.test(name) || name.startsWith('prop:')) continue;
      const bool = name.startsWith('bool:'), bare = bool ? name.slice(5) : name;
      const got = bindRead(value), s = bool ? (got ? '' : null) : attributeText(bare, got);
      if (s !== null && !SAFE_ATTRIBUTE_NAME.test(bare)) throw new Error(`an attribute name that cannot be written as markup: ${JSON.stringify(bare)}`);
      if (s !== null) attrs += ` ${bare}="${escapeAttr(s)}"`;
    }
    if (!VALID_TAG_NAME.test(tag)) throw new Error(`a tag name that cannot be written as markup: ${JSON.stringify(tag)}`);
    const lower = tag.toLowerCase();
    if (RAW_TEXT_TAGS.has(lower)) { // its text is not entity-decoded: written as it is, and it may not hold its own end tag, nor `<!--` in a script (the double-escaped state swallows the end tag after `<!--<script`)
      const body = raw(children);
      if (new RegExp(`</${lower}`, 'i').test(body)) throw new Error(`a <${tag}> whose text holds </${lower}`);
      if (lower === 'script' && /<!--/.test(body)) throw new Error('a <script> whose text holds <!--');
      return `<${tag}${attrs}>${body}</${tag}>`;
    }
    return VOID_TAGS.has(lower) ? `<${tag}${attrs}>` : `<${tag}${attrs}>${one(children)}</${tag}>`;
  };
  return one(v);
}

/** Source text without comments (a block comment, or a line comment that starts its line), so a word in a comment counts for nothing. */
export const withoutComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '');
/** The core modules a view may import, by the specifier it writes from kit/blocks/<id>/ (the layer rule of kit/CLAUDE.md: a view is DOM-free). */
export const VIEW_IMPORTS = ['../../core/jsx.js', '../../core/signals.js', '../../core/bind.js'];
/** A block's class or view may not build markup from a string (J6). `outerHTML` only as an assignment: reading it writes nothing. */
export const MARKUP_FROM_STRING = /\binnerHTML\b|\bouterHTML\s*=(?!=)|\binsertAdjacentHTML\b|\bcreateContextualFragment\b|\bDOMParser\b/;

/**
 * What is wrong with a block's `view` (J6); [] when it has none.
 * `m` the manifest; `files` { cls: the class's source, view: the view's source or null when the file is missing }; `load(source)` imports the view and returns its module;
 * `cat` the catalog and `check(markup, cat)` the validator's `validate(markup, cat, { fragment: true })`.
 * The view imports only jsx.js, signals.js and bind.js (no `import()`), writes no markup from a string, exports `examples`, a list of { title, build }, not empty,
 * and each `build()` goes through `toMarkup` and the validator with no error. The view is no part of the catalog.
 */
export async function viewProblems(m, files, load, cat, check) {
  if (m.view === undefined) return [];
  const p = [];
  if (typeof m.view !== 'string' || !/^[\w-]+\.view\.js$/.test(m.view)) return [`view ${JSON.stringify(m.view)} is not a file name of the form <name>.view.js beside the manifest`];
  for (const [what, src] of [['its class', files.cls], ['its view', files.view]]) if (src != null && MARKUP_FROM_STRING.test(withoutComments(src))) p.push(`${what} writes markup from a string (${withoutComments(src).match(MARKUP_FROM_STRING)[0]}): a block with a view draws through h(), never innerHTML, outerHTML=, insertAdjacentHTML, createContextualFragment or DOMParser`);
  if (files.view == null) return [...p, `view ${m.view} is not a file beside the manifest`];
  const src = withoutComments(files.view);
  const specs = [...src.matchAll(/^\s*import\s*(['"])([^'"]+)\1|^\s*(?:import|export)\b[^;'"]*?\bfrom\s*(['"])([^'"]+)\3/gm)].map((x) => x[2] ?? x[4]);
  for (const s of specs) if (!VIEW_IMPORTS.includes(s)) p.push(`the view imports ${s}: it may import only ${VIEW_IMPORTS.join(', ')}, so that it runs with no DOM`);
  if (/\bimport\s*\(/.test(src)) p.push('the view calls import(): its imports are static, and only core/jsx.js, signals.js and bind.js');
  if (p.length) return p;
  let mod;
  try { mod = await load(files.view); } catch (e) { return [`the view does not load in Node: ${e?.message ?? e}`]; }
  const ex = mod.examples;
  if (!Array.isArray(ex) || !ex.length) return ['the view exports no `examples`: a non-empty list of { title, build }'];
  const titles = new Set();
  for (const e of ex) {
    const title = e?.title;
    if (typeof title !== 'string' || !title.trim() || typeof e.build !== 'function') { p.push('an example of the view is not { title, build: () => description }'); continue; }
    if (titles.has(title)) p.push(`two examples of the view are titled "${title}"`);
    titles.add(title);
    let markup;
    try { markup = toMarkup(e.build()); } catch (x) { p.push(`view example "${title}" does not build without a DOM: ${x?.message ?? x}`); continue; }
    const r = check(markup, cat);
    if (r.errors.length) p.push(`view example "${title}" fails the validator: ${r.errors.map((x) => `${x.id} (${x.at}: ${x.message})`).join('; ')}`);
  }
  return p;
}

// ---- the README, its examples and llms.txt (L-277): pure functions, so `check` can prove each on a fixture ----
export const RAW_PREFIX = 'https://raw.githubusercontent.com/kimgranlund/affine-ui/main/';
export const CDN_BASE = 'https://cdn.jsdelivr.net/npm/';
/** What an example's address starts with where it is served from this repo; the README shows the CDN in its place. */
export const EXAMPLE_LOCAL = '../../dist/packages/';
/** An example file's text with each local package address (`../../dist/packages/kit/`) made the CDN's at `version` (`https://cdn.jsdelivr.net/npm/@affine-ui/kit@0.40.0/`). */
export const toCdnText = (text, version) => text.replace(/\.\.\/\.\.\/dist\/packages\/(tokens|kit|catalog)\//g, (_, f) => `${CDN_BASE}${packageName(f)}@${version}/`);
/** The H2 headings of the README, in order. */
export const README_HEADINGS = ['For coding agents', 'Getting started', 'Theming', 'Reference', 'Browser support', 'Changelog', 'Credits', 'License'];
const MARKER = /^<!--\s*(file|run):\s*(\S+?)(?:\s+(cdn))?\s*-->\s*$/i;

/**
 * The fenced blocks of a markdown text. A block's marker is the comment line directly before its opening fence: `<!-- file: path -->`, `<!-- file: path cdn -->` or `<!-- run: path -->` (any case, any spacing).
 * A marker not followed by a fence is an orphan; a fence that never closes is `unclosed` (its line). Lines inside a fence are never read as markers or headings.
 * @returns {{ blocks: { lang: string, body: string, line: number, marker: null | { kind: 'file' | 'run', path: string, cdn: boolean } }[], orphans: number[], unclosed: number | null, outside: { text: string, line: number }[] }}
 */
export function markdownBlocks(text) {
  const lines = text.split('\n'), blocks = [], orphans = [], outside = [];
  let open = null;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (open) {
      if (/^`{3,}\s*$/.test(l) && l.trim().length >= open.fence.length) { blocks.push({ lang: open.lang, body: open.body.join('\n'), line: open.line, marker: open.marker }); open = null; }
      else open.body.push(l);
      continue;
    }
    const m = /^(`{3,})\s*([\w-]*)\s*$/.exec(l);
    if (m) {
      const mk = MARKER.exec(lines[i - 1] ?? '');
      open = { fence: m[1], lang: m[2], body: [], line: i + 1, marker: mk ? { kind: /** @type {'file' | 'run'} */ (mk[1].toLowerCase()), path: mk[2], cdn: !!mk[3] } : null };
      continue;
    }
    if (MARKER.test(l) && !/^`{3,}/.test(lines[i + 1] ?? '')) orphans.push(i + 1);
    outside.push({ text: l, line: i + 1 });
  }
  return { blocks, orphans, unclosed: open ? open.line : null, outside };
}

/** The README's lines between `## For coding agents` and the next `## `, outside fences. */
export function agentSection(readme) {
  const lines = markdownBlocks(readme).outside, from = lines.findIndex((l) => l.text === '## For coding agents');
  if (from < 0) return [];
  const rest = lines.slice(from + 1), to = rest.findIndex((l) => /^## /.test(l.text));
  return [lines[from].text, ...(to < 0 ? rest : rest.slice(0, to)).map((l) => l.text)];
}

/** llms.txt, derived from the README: the definition, then the agent section with each relative link made an absolute raw address. */
export function llmsFromReadme(readme) {
  const one = markdownBlocks(readme).outside.find((l) => /^Affine UI is /.test(l.text))?.text ?? '';
  const body = agentSection(readme).join('\n').replace(/\]\((?!https?:|#|mailto:)([^)\s#]+)(#[^)\s]*)?\)/g, (_, p, h = '') => `](${RAW_PREFIX}${p}${h})`).replace(/\n+$/, '');
  return `# Affine UI\n\n> ${one}\n\n${body}\n`;
}

/**
 * What is wrong with the README's blocks against the example files. `files` maps a repo path to its text, `ran` a path to what the validator prints for it, `folders` the example folders.
 * A `file` block equals its file (a `cdn` one with the local address replaced by the CDN's at `version`, and the file must hold the local address); a `run` block equals the printed output; each marker is followed by a fence; each folder has a block.
 */
export function exampleProblems(readme, { files, ran, folders, version }) {
  const { blocks, orphans, unclosed } = markdownBlocks(readme), problems = [];
  if (unclosed) problems.push(`README line ${unclosed}: a code fence never closes`);
  for (const l of orphans) problems.push(`README line ${l}: a marker comment is not followed by a code fence`);
  for (const b of blocks) {
    if (!b.marker) continue;
    const { kind, path, cdn: toCdn } = b.marker, where = `README line ${b.line} (${path})`;
    let want;
    if (kind === 'file') {
      if (files[path] === undefined) { problems.push(`${where}: no such example file`); continue; }
      if (toCdn && !files[path].includes(EXAMPLE_LOCAL)) { problems.push(`${where}: marked cdn, but the file has no ${EXAMPLE_LOCAL} address to replace`); continue; }
      want = toCdn ? toCdnText(files[path], version) : files[path];
    } else {
      if (ran[path] === undefined) { problems.push(`${where}: the validator was not run on it`); continue; }
      want = ran[path];
    }
    const got = b.body.replace(/\s+$/, ''), exp = want.replace(/\s+$/, '');
    if (got !== exp) {
      const a = got.split('\n'), c = exp.split('\n'), i = a.findIndex((x, k) => x !== c[k]);
      const k = i < 0 ? Math.min(a.length, c.length) : i;
      problems.push(`${where}: the block differs from ${kind === 'run' ? 'the validator\'s output' : 'the file'} at its line ${k + 1} (block: ${JSON.stringify(a[k] ?? '(ends)')}, expected: ${JSON.stringify(c[k] ?? '(ends)')})`);
    }
  }
  for (const f of folders) if (!blocks.some((b) => b.marker?.path.startsWith(`examples/${f}/`))) problems.push(`examples/${f}/ has no block in the README`);
  // every example file is a block's file, or the README names its whole path outside a fence (a dropped marker leaves a file the README no longer holds equal)
  const prose = markdownBlocks(readme).outside.map((l) => l.text).join('\n');
  for (const path of Object.keys(files)) if (path.startsWith('examples/') && !blocks.some((b) => b.marker?.path === path) && !prose.includes(path)) problems.push(`${path} is in no block of the README and its path is named nowhere in it: restore its marker, or name the file`);
  return problems;
}

/**
 * The README's blocks with no marker that import from the kit: each imported name must be exported by the built file it comes from, and each name the block calls must be one it imported.
 * `exportsOf(specifier)` returns the names a built file exports (`default` for a default export), or null when the file does not exist.
 */
export function snippetProblems(readme, exportsOf) {
  const problems = [];
  for (const b of markdownBlocks(readme).blocks) {
    if (b.marker || !/^(js|javascript|html)$/.test(b.lang)) continue;
    const imports = [...b.body.matchAll(/import\s+(?:(\w+)|\{([^}]*)\})\s+from\s+['"](@affine-ui\/[^'"]+)['"]/g)];
    if (!imports.length) continue;
    const local = new Set();
    for (const [, def, named, spec] of imports) {
      const have = exportsOf(spec);
      if (!have) { problems.push(`README line ${b.line}: ${spec} is not a file of the built package`); continue; }
      if (def) { local.add(def); if (!have.includes('default')) problems.push(`README line ${b.line}: ${spec} has no default export`); }
      for (const n of (named ?? '').split(',').map((s) => s.trim()).filter(Boolean)) { local.add(n.split(/\s+as\s+/).pop()); if (!have.includes(n.split(/\s+as\s+/)[0])) problems.push(`README line ${b.line}: ${spec} does not export ${n}`); }
    }
    const code = b.body.replace(/^\s*import[^;]*;/gm, '');
    for (const m of code.matchAll(/(?<![\w.$])([A-Za-z_$][\w$]*)\s*\(/g)) if (!local.has(m[1]) && !/^(if|for|while|switch|catch|function)$/.test(m[1])) problems.push(`README line ${b.line}: it calls ${m[1]}(), which it does not import`);
  }
  return problems;
}

/**
 * The commands the README shows that run a tool: a line of a code fence, or a code span, that starts \`npx\` or \`npm run\` (after an optional \`cat <file> |\`) and names validate or esbuild.
 * Each is `{ cmd, tool, mode }`: mode is `alias` when it points esbuild at the built packages, `fetch` for \`npx -p\`, `clone` for \`npm run validate\`, else `project`.
 */
export function toolCommands(readme) {
  const found = new Set();
  for (const b of markdownBlocks(readme).blocks) for (const l of b.body.split('\n')) { const s = l.trim(); if (/^(?:cat \S+ \| )?(npx|npm run) .*(validat|esbuild)/.test(s)) found.add(s); }
  for (const l of markdownBlocks(readme).outside) for (const m of l.text.matchAll(/`((?:cat \S+ \| )?(?:npx|npm run) [^`]*(?:validat|esbuild)[^`]*)`/g)) found.add(m[1]);
  return [...found].map((cmd) => ({ cmd, tool: /esbuild/.test(cmd) ? 'esbuild' : 'validate', mode: /^npm run /.test(cmd) ? 'clone' : /--alias:/.test(cmd) ? 'alias' : /^npx -p /.test(cmd) ? 'fetch' : 'project' }));
}

/** The stylesheets an example's \`styles.css\` imports (in order) against what the catalog's \`load.css\` lists ask of each tag the app uses. \`tags\` come from the app's source. */
export function styleCoverageProblems(stylesCss, appSource, catalog) {
  const problems = [], imported = [...stylesCss.matchAll(/@import\s+(?:url\()?['"]([^'"]+)['"]/g)].map((m) => m[1]);
  for (const need of ['reset.css', 'geometry.css', 'color.css']) if (!imported.includes(`@affine-ui/tokens/${need}`)) problems.push(`styles.css does not import @affine-ui/tokens/${need}`);
  const tags = [...new Set([...appSource.matchAll(/<(ui-[a-z0-9-]+)/g)].map((m) => m[1]))];
  if (!tags.length) problems.push('the app uses no ui- tag');
  for (const tag of tags) {
    const entry = (catalog.components ?? []).find((c) => c.tag === tag);
    if (!entry) { problems.push(`${tag} is not in the catalog`); continue; }
    for (const css of entry.load?.css ?? []) if (!imported.includes(css)) problems.push(`styles.css does not import ${css}, which ${tag} needs`);
  }
  return problems;
}

/** The README's shape: length, one H1, the H2s in order, no hand-written counts, the first line of the agent section, the one-liner. */
export function readmeShapeProblems(readme, description) {
  const problems = [], { outside } = markdownBlocks(readme), n = readme.replace(/\n$/, '').split('\n').length;
  if (n < 250 || n > 350) problems.push(`the README is ${n} lines; it is held to 250 to 350: move reference to a link`);
  if (outside.filter((l) => /^# /.test(l.text)).length !== 1 || outside[0]?.text !== '# Affine UI') problems.push('the README has one H1, "# Affine UI", first');
  const h2 = outside.filter((l) => /^## /.test(l.text)).map((l) => l.text.slice(3));
  if (h2.join('|') !== README_HEADINGS.join('|')) problems.push(`the README's H2 headings are ${h2.join(', ') || 'none'}; they must be ${README_HEADINGS.join(', ')}`);
  for (const l of outside) { const m = /\b\d[\d,]*\s+(components?|patterns?|blocks?|shells?|tokens?|themes?|families|elements|tags|files|groups)\b/i.exec(l.text); if (m) problems.push(`README line ${l.line}: a hand-written count ("${m[0]}"): counts live in generated files`); }
  const section = agentSection(readme), first = section.slice(1).find((l) => l.trim());
  if (!first || !first.includes('`CLAUDE.md` is for changing Affine itself')) problems.push('the first line of "For coding agents" must say that `CLAUDE.md` is for changing Affine itself');
  if (!section.join('\n').includes(RAW_PREFIX)) problems.push(`"For coding agents" must give the raw prefix ${RAW_PREFIX}`);
  const one = outside.find((l) => /^Affine UI is /.test(l.text))?.text ?? '';
  if (!description || !one.toLowerCase().includes(description.toLowerCase())) problems.push('the README\'s "Affine UI is …" line must hold package.json\'s description');
  return problems;
}

/** Relative links of a markdown text (outside fences) that name nothing, or a generated file or folder. `exists(path)` and `generated(path)` are the caller's. */
export function readmeLinkProblems(readme, { exists, generated }) {
  const problems = [];
  for (const { text, line } of markdownBlocks(readme).outside) for (const m of text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
    const target = m[1].split('#')[0];
    if (!target || /^(https?:|mailto:)/i.test(target)) continue;
    if (!exists(target)) problems.push(`README line ${line}: the link ${target} names no file`);
    else if (generated(target)) problems.push(`README line ${line}: the link ${target} is a generated file, not in git: name it in a code span`);
  }
  return problems;
}

/**
 * Every CDN address and every package specifier the README names must be a file of the built package: `built` maps a package name to `{ pkg, disk }` (its package.json and its files).
 * The version in a CDN address is the root package's. A path is a file, a folder, or an export that resolves to a file.
 */
export function cdnProblems(readme, version, built) {
  const problems = [], seen = new Set();
  const land = (name, path) => {
    const b = built[name];
    if (!b) return `no built package ${name}`;
    if (path === '') return null;
    if (path.endsWith('/')) return b.disk.some((p) => p.startsWith(path)) ? null : `${name} has no folder ${path}`;
    if (b.disk.includes(path)) return null;
    const to = resolveExport(b.pkg, `./${path}`);
    return to && b.disk.includes(to) ? null : `${name} has no file or export ${path}`;
  };
  for (const m of readme.matchAll(/https:\/\/cdn\.jsdelivr\.net\/npm\/@affine-ui\/(tokens|kit|catalog)@([^/\s"'`)<>]+)\/([^\s"'`)<>]*)/g)) {
    const [url, name, v, path] = m;
    if (seen.has(url)) continue; seen.add(url);
    if (v !== version) problems.push(`${url}: the version is ${v}, package.json says ${version}`);
    const why = land(name, path); if (why) problems.push(`${url}: ${why}`);
  }
  for (const m of readme.matchAll(/(?<![\w/@.:-])@affine-ui\/(tokens|kit|catalog)\/([\w./-]*[\w])/g)) {
    const [spec, name, path] = m;
    if (seen.has(spec)) continue; seen.add(spec);
    const why = land(name, path); if (why) problems.push(`${spec}: ${why}`);
  }
  return problems;
}

/** A word of the old names a package README must not use: the unpublished `affine-ui` and `affine-ui-catalog` packages, the old token file names, a count of packages. */
const STALE_README = [[/\baffine-ui-catalog\b/, 'the old package name affine-ui-catalog'], [/(?<![@\w.-])affine-ui\/(?:kit|tokens|catalog)\b/, 'a path of the old unscoped package affine-ui'], [/\btokens\.(?:geometry|color|motion|palettes|theme)\b/, 'an old token file name (tokens.geometry.css is geometry.css)'], [/\b(?:two|both|2) packages\b/i, 'a count of packages that is not three'], [/\bFrom 0\.39\.0\b/, 'the "From 0.39.0" list, which lives in the CHANGELOG']];
/** Files a package README need not name: the package's own metadata and licence. */
const README_EXEMPT = ['package.json', 'README.md', 'LICENSE'];
/**
 * What is wrong with one of the three package READMEs (L-304, D141, L-310), the text as built (`text`, `__VERSION__` filled) and its template (`template`):
 * the template holds no literal version; every version in the text outside a CDN address is `version`; each `@affine-ui/...` specifier and CDN address and each `node_modules/@affine-ui/...` path names a file or export of a built package, and each
 * `@affine-ui/<name>` outside an install line is one of the three; the first cell of a table row names a file or a folder the package holds (`<x>` matches one name, `*` any text, a file's cell the whole name, a folder's what lies under it);
 * every top-level file and folder of the package is named by a code span outside a fence that is no specifier, address or `node_modules` path; an install line names only the three packages and the README installs its own; it links the repository and,
 * apart, the root README; no stale wording; and per package: the catalog names each key of its `catalog.json` and says its `load` names exactly the packages the catalog's entries do, the tokens README names each face `fonts.css` imports and the
 * rows for `themes/<id>.css` and `groups/<id>.css` list exactly the registered ids. Each rule has a message of its own, so a fixture can name one.
 * `ctx`: { name, version, template, built (a package name to { pkg, disk }), catalogKeys, loadPackages (the package names every `load` holds), fontFamilies, themeIds, groupIds }.
 */
export function packageReadmeProblems(text, ctx) {
  const { name, version, template, built, catalogKeys = [], loadPackages = [], fontFamilies = [], themeIds = [], groupIds = [] } = ctx, out = [], disk = built[name].disk;
  const { blocks, outside } = markdownBlocks(text);
  const cdn = /https:\/\/cdn\.jsdelivr\.net\/npm\/@affine-ui\/\S+/g;
  if (/\b\d+\.\d+\.\d+\b/.test(template)) out.push(`the template holds a literal version (${/\b\d+\.\d+\.\d+\b/.exec(template)[0]}): write __VERSION__, which the build fills`);
  for (const m of text.replace(cdn, '').matchAll(/(?<![\d.])v?\d+\.\d+\.\d+(?!\d)/g)) if (m[0] !== version) { out.push(`the version ${m[0]} is not package.json's ${version}`); break; }
  for (const p of cdnProblems(text, version, built)) out.push(p);
  for (const m of text.matchAll(/node_modules\/@affine-ui\/(tokens|kit|catalog)\/([\w./-]*[\w])/g)) { const b = built[m[1]]; if (!b || !b.disk.includes(m[2])) out.push(`${m[0]} is not a file of the built package`); }
  for (const l of text.split('\n').filter((x) => !/npm install/.test(x))) for (const m of l.replace(cdn, '').matchAll(/@affine-ui\/([\w-]+)/g)) if (!PACKAGES.includes(m[1])) out.push(`it names @affine-ui/${m[1]}, which is not one of the three packages`);
  const glob = (pat) => new RegExp(`^${pat.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/<[^>]+>/g, '[^/]+').replace(/\*/g, '.*')}${pat.endsWith('/') ? '' : '$'}`);
  const rows = outside.filter((l) => /^\|\s*`/.test(l.text));
  for (const { text: row } of rows) for (const m of (row.split('|')[1] ?? '').matchAll(/`([^`]+)`/g)) {
    const path = m[1].trim(); if (!/[./]/.test(path) || /\s/.test(path) || path.startsWith('<')) continue;
    const re = glob(path); if (!disk.some((p) => re.test(p))) out.push(`the table names \`${path}\`, which the built package does not hold`);
  }
  // a name counts as named by a code span of the prose or a table (a span that holds a specifier, an address or a node_modules path starts with none of a package's top-level names)
  const spans = outside.flatMap((l) => [...l.text.matchAll(/`([^`]+)`/g)].map((m) => m[1].trim()));
  const tops = [...new Set(disk.filter((p) => !README_EXEMPT.includes(p)).map((p) => (p.includes('/') ? `${p.split('/')[0]}/` : p)))];
  for (const t of tops) if (!spans.some((s) => (t.endsWith('/') ? s.startsWith(t) : s === t))) out.push(`the package holds ${t} and its README does not name it`);
  // a table cell after the first names files too: each is a file the package holds, by its path or its last part (`text-field.css` is components/text-field/text-field.css)
  for (const { text: row } of rows) for (const cell of row.split('|').slice(2)) for (const m of cell.matchAll(/`([^`]+)`/g)) {
    const path = m[1].trim(); if (!/\.(?:css|m?js|json|ts|md|html)$/.test(path) || /\s|[<*:]/.test(path) || /@affine-ui\/|node_modules\//.test(path) || path.startsWith('/')) continue;
    if (!disk.some((p) => p === path || p.endsWith(`/${path}`))) out.push(`a table cell after the first names \`${path}\`, which the built package does not hold`);
  }
  // a name a sentence says a file exports is one it exports: a file span followed by (`a`, `b`), or a row whose first cell is one file and a parenthesis in the row
  {
    const exportsOf = (rel) => { const b = built[name]; if (!b?.dir || !b.disk.includes(rel) || !/\.m?js$/.test(rel)) return null; const src = readFileSync(join(b.dir, rel), 'utf8'); return new Set([...src.matchAll(/export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([\w$]+)/g)].map((m) => m[1]).concat([...src.matchAll(/export\s*\{([^}]*)\}/g)].flatMap((m) => m[1].split(',').map((x) => x.trim().split(/\s+as\s+/).pop()).filter(Boolean)))); };
    const ids = (group) => [...group.matchAll(/`([A-Za-z_$][\w$]*)`/g)].map((m) => m[1]);
    const check = (file, group, folder, where) => {
      const cands = disk.filter((p) => (p === file || p.endsWith(`/${file}`)) && (!folder || p.startsWith(folder)));
      if (!cands.length) return;
      for (const id of ids(group)) if (!cands.some((c) => exportsOf(c)?.has(id))) out.push(`${where} says ${file} exports ${id}, which it does not`);
    };
    for (const { text: l, line } of outside) {
      const first = l.startsWith('|') ? [...(l.split('|')[1] ?? '').matchAll(/`([^`]+)`/g)].map((m) => m[1].trim()) : [], folder = first.length === 1 && first[0].endsWith('/') ? first[0] : '';
      for (const m of l.matchAll(/`([\w./-]+\.m?js)`\s*\(([^)]*)\)/g)) check(m[1], m[2], folder, `README line ${line}`);
      if (first.length === 1 && /^[\w./-]+\.m?js$/.test(first[0])) for (const g of l.split('|').slice(2).join('|').matchAll(/\(([^)]*)\)/g)) check(first[0], g[1], '', `README line ${line}`);
    }
  }
  // a JSX import source names a package with a jsx-runtime export
  for (const m of text.matchAll(/jsxImportSource:\s*"@affine-ui\/([\w-]+)"/g)) { const b = built[m[1]]; if (b && !(resolveExport(b.pkg, './jsx-runtime') && b.disk.includes(resolveExport(b.pkg, './jsx-runtime')))) out.push(`jsxImportSource names @affine-ui/${m[1]}, which has no jsx-runtime export`); }
  // a quick start that imports a component's stylesheet imports the three token files its size depends on (a ui-button is 30px at 14px text with them; 38px without geometry.css)
  for (const b of blocks) { if (b.marker || !/^(js|javascript)$/.test(b.lang) || !/@affine-ui\/kit\/components\/[\w-]+\/[\w-]+\.css/.test(b.body)) continue; for (const f of ['reset', 'geometry', 'color']) if (!b.body.includes(`@affine-ui/tokens/${f}.css`)) out.push(`the quick start at README line ${b.line} imports a component stylesheet and not @affine-ui/tokens/${f}.css`); }
  for (const m of text.matchAll(/npm install\s+(?:-\w+\s+)*([^\n`]+)/g)) for (const spec of m[1].trim().split(/\s+/).filter((x) => x.startsWith('@affine-ui/'))) if (!PACKAGES.some((n) => packageName(n) === spec)) out.push(`an install line names ${spec}, which is not one of the three packages`);
  for (const m of text.matchAll(/npm install\s+(?:-\w+\s+)*([^\n`]+)/g)) for (const spec of m[1].trim().split(/\s+/).filter((x) => /^affine-ui(?:-[\w-]+)?(?:@\S*)?$/.test(x))) out.push(`an install line names ${spec}, the old unscoped package`);
  if (!new RegExp(`npm install[^\\n]*${packageName(name).replace('/', '\\/')}(?![\\w/-])`).test(text)) out.push(`no install line names ${packageName(name)}`);
  if (!text.includes(`(${REPO_URL})`)) out.push(`it does not link the repository (${REPO_URL})`);
  if (!text.includes(`(${REPO_URL}#readme)`)) out.push(`it does not link the root README (${REPO_URL}#readme)`);
  for (const [re, what] of STALE_README) if (re.test(text)) out.push(`stale wording: ${what}`);
  /** The ids a table row's second cell lists, in backticks. */
  const listed = (first) => { const row = rows.find((l) => l.text.startsWith(`| \`${first}`))?.text; return row ? [...(row.split('|')[2] ?? '').matchAll(/`([a-z][\w-]*)`/g)].map((m) => m[1]).sort() : null; };
  if (name === 'catalog') {
    for (const k of catalogKeys) if (!new RegExp(`\`${k}\``).test(text)) out.push(`catalog.json has the key ${k} and the README does not name it`);
    const line = text.split('\n').find((l) => /`load`/.test(l)) ?? '', said = [...new Set([...line.matchAll(/@affine-ui\/(\w+)/g)].map((m) => m[1]))].sort(), want = [...loadPackages].sort();
    if (said.join() !== want.join()) out.push(`the README says a \`load\` names ${said.join(', ') || 'no package'}, and the entries' names ${want.join(', ')}`);
  }
  if (name === 'tokens') {
    const at = text.split('\n').filter((l) => /`fonts\.css`/.test(l)).join(' '); let rest = at; for (const f of [...fontFamilies].sort((x, y) => y.length - x.length)) { if (!rest.includes(f)) out.push(`fonts.css imports ${f} and the README does not name it beside fonts.css`); rest = rest.replaceAll(f, ''); }
    for (const [first, ids, what] of [['themes/<id>.css', themeIds, 'themes'], ['groups/<id>.css', groupIds, 'token groups']]) {
      const got = listed(first), want = [...ids].sort();
      if (!got) out.push(`the table has no row for ${first}`);
      else if (got.join() !== want.join()) out.push(`the ${first} row lists the ${what} ${got.join(', ')}, and the registered ones are ${want.join(', ')}`);
    }
  }
  return out;
}

/** The theming example: each name its `:root` block sets is a token the built stylesheets declare, and the theme page names a registered theme, its file, and its attribute. */
export function themingProblems(pageHtml, themeHtml, { tokenText, themeIds, themeFileFor }) {
  const problems = [];
  const style = /<style>([\s\S]*?)<\/style>/i.exec(pageHtml)?.[1] ?? '';
  const root = /:root\s*\{([^}]*)\}/.exec(style)?.[1];
  const names = [...(root ?? '').matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]);
  if (!names.length) problems.push('the page has no `:root { --name: … }` block of overrides');
  for (const n of names) if (!new RegExp(`(^|[\\s;{])${n.replace(/[-]/g, '\\-')}\\s*:`).test(tokenText)) problems.push(`${n} is overridden but no built token stylesheet declares it`);
  const id = /<html[^>]*\sdata-affine-theme="([^"]+)"/i.exec(themeHtml)?.[1];
  if (!id) problems.push('the theme page has no data-affine-theme on <html>');
  else {
    if (!themeIds.includes(id)) problems.push(`the theme page names "${id}", which is not a registered theme`);
    if (!themeHtml.includes(themeFileFor(id))) problems.push(`the theme page does not link ${themeFileFor(id)}`);
  }
  return problems;
}
