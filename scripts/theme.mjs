// A jig change set as a theme's stylesheet (D75, D171): the one place the repo's theme path and the tokens package's bin `affine-ui-theme` share their code.
// It holds the elevation casts, a theme's stylesheet (`themeCss`), its faces and the change set as a theme (`themeFromChangeSet`), moved here from the old scripts/lib.mjs (L-284); and `themeFromSet`/`themeCli`,
// the bin's rules: the same functions over `data` (the token groups' constants, as `themeData()` in scripts/build/themes.mjs writes them), so an installed package needs no `.ts` and no repo (Node refuses a `.ts` under node_modules).
// `build` bundles this file with token-schema.mjs into the tokens package's `bin/theme.mjs`; it imports no Node module, so the bin gives it the file reader and the two streams.
import { themeProblems } from './token-schema.mjs';
import { stripCss } from './strip.mjs';

/**
 * The elevation group's casts (L-061, D82), after massimo-v4's packages/ui/src/shadows.ts: generated from the group's constants (`constants`, the manifest's, which `check` holds to elevation.css), never typed.
 * q = unit-share x M. A cast at height h (scale s, N key layers) is a contact layer, drop contact-drop x q, blur contact-blur x q, alpha contact / (1 + s), then key layers k = 1 to N,
 * drop y_k = 2s x q x ratio^(k - N), blur blur x y_k, spread -spread x y_k, alpha budget x (1 - decay) x decay^(k - 1) / (1 - decay^N), so the key alphas sum to the budget at every height.
 * A recess (inset-1, inset-2) is N inset layers, drop s x q x ratio^(k - N), blur blur x y_k, no spread, from the inset budget and decay. Every alpha is a light-dark() pair over the scheme's shade.
 * A length is `calc(<coefficient> * var(--control-margin))`; a coefficient and an alpha are printed at CAST_DIGITS significant digits (L-064): a shadow is paint and may be fractional (D82), and a double's own shortest form prints float noise (0.39999999999999997 for 0.4).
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
  const len = (k) => (k === 0 ? '0' : `calc(${fig(k)} * var(--control-margin))`);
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
 * `origin` (a bin that writes the file, not the build) replaces the header's first sentence; every other byte is the same. `faces` is that stylesheet's text (`themeFile` reads it). A theme with no override is its header alone. `groups` is `tokenGroups()`, `src` `colorSource()`.
 * Throws on a family or a step the source lacks, on faces whose text is not given, and on a face stylesheet with a relative `@import` or a nested rule.
 */
export function themeCss(theme, { groups, src, faces = null, origin = null }) {
  const sel = themeSelector(theme.id);
  const note = (s) => String(s).replaceAll('*/', '* /');
  let out = `/* ${origin ?? `GENERATED by scripts/build.mjs from tokens/themes/${theme.id}.theme.ts: ${note(theme.name)}. ${note(theme.sentence)} Do not edit: change the theme file and run \`npm run build\`.`}\n   Link it after the token files and put ${Object.entries(themeAttributes(theme)).map(([k, v]) => `${k}="${v}"`).join(' ')} on the root. It sets only what the theme overrides, each value a literal; the scheme stays data-theme. */\n`;
  const face = theme.faces ? themeFaces(theme, faces) : null;
  if (face) out += `${face.imports.map((i) => `${i}\n`).join('')}`;
  const decls = [];
  for (const [scale, f] of Object.entries(theme.colour ?? {})) {
    for (const step of THEME_STEPS) {
      const group = /^a/.test(step) ? 'alpha' : 'steps', key = group === 'alpha' ? step : Number(step);
      const l = src?.[f.light]?.[group]?.[key]?.light?.css, d = src?.[f.dark]?.[group]?.[key]?.dark?.css;
      if (!l || !d) throw new Error(`theme ${theme.id}: the source has no ${group === 'alpha' ? step : `step ${step}`} for ${f.light} light or ${f.dark} dark`);
      decls.push([`--color-${scale}-${step}`, `light-dark(${l}, ${d})`, step === '1' ? `${scale}: ${f.light} | ${f.dark}, ${f.reason}` : null]);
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
/**
 * A theme's face stylesheet as its built file carries it (L-067): `{ imports, rules }`. The stylesheet is flat, as tokens/fonts.css is: `@import`s of absolute URLs (a relative one cannot be followed
 * where a page inlines the file), `@font-face` rules, and style rules. Each style rule's selectors go under `themeSelector(id)`: `:root` (or `html`) becomes it, any other selector `<it> <selector>`.
 */
export function themeFaces(theme, css) {
  if (typeof css !== 'string') throw new Error(`theme ${theme.id}: the text of its faces (${theme.faces?.stylesheet}) was not given`);
  const sel = themeSelector(theme.id), text = stripCss(css);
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
export function themeFromChangeSet(set, { id, name, sentence, reason } = {}, groups, themes = []) {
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
    if (!g) throw new Error(`the change ${ch.path ?? ch.label ?? prop}: its home ${JSON.stringify(ch.home)} names no constant of a token group`);
    const def = g.constants.find((c) => c.name === prop).default;
    const value = typeof ch.to === 'number' ? `${ch.to}${/px$/.test(def) ? 'px' : ''}` : String(ch.to);
    const field = g.id === 'elevation' ? 'elevation' : 'constants';
    if (named && value === def) { if (theme[field]) delete theme[field][prop]; if (theme[field] && !Object.keys(theme[field]).length) delete theme[field]; continue; }
    (theme[field] ??= {})[prop] = { value, reason: why.trim() };
  }
  return theme;
}
// ---- the bin (D171): a change set made under Affine as the CSS of its changed constants ----
/** The one sentence the bin gives a theme it names: a change set carries no name or sentence of its own. */
export const BIN_SENTENCE = 'A theme of your own, made from a jig change set.';
/** The bin's first header sentence (it replaces the build's: this file is not made by `npm run build`). */
export const binOrigin = (id, version) => `GENERATED by affine-ui-theme (@affine-ui/tokens ${version}) from a jig change set: ${id}. ${BIN_SENTENCE} Do not edit: make the change set again in the jig and run the bin again.`;
/** The value a change's number or text is, written as the constant's default is written (a `px` when its default is, as `themeFromChangeSet` writes `to`). */
const valueOf = (v, def) => (typeof v === 'number' ? `${v}${/px$/.test(def) ? 'px' : ''}` : String(v));
/**
 * The theme a change set makes in the bin, or an Error whose message is the sentence to print. `data` is `{ groups }` (each `{ id, constants: [{ name, default }], derived: [{ name }] }`), `version` the tokens package's,
 * `id` the theme's id. Refused: no id, a set that is not a change set, one made against another version (`base.version`) or under a theme other than Affine (the base would be that theme's file, which the bin does not read),
 * overrides, a change with no `from` or a `from` that is not the constant's default (the set was made on other values), a missing note, a change whose home names no constant, and whatever `themeProblems` refuses of the result.
 */
export function themeFromSet(set, { id, version, data }) {
  if (!id || typeof id !== 'string') throw new Error('give the theme an id: --id <id> (lower-case words joined by hyphens), the value of data-affine-theme on your page');
  if (!set || typeof set !== 'object' || Array.isArray(set) || !Array.isArray(set.changes)) throw new Error('the file is not a jig change set: it has no list of changes (jig.changeset/1)');
  if (set.base?.version !== version) throw new Error(`the change set was made against ${set.base?.version === undefined ? 'a base with no version' : `version ${set.base.version}`} and these tokens are ${version}: make it again in the jig of ${version}`);
  const under = set.context?.theme;
  if (under !== undefined && under !== 'affine') throw new Error(`the change set was made under the theme ${JSON.stringify(under)}: the bin writes changes over Affine's own values, so make the set again in the jig under Affine`);
  const groups = data.groups;
  for (const ch of set.changes) {
    if (ch?.from !== undefined && String(ch.from) === String(ch.to)) continue; // D105: it moved nothing
    const prop = String(ch?.home ?? '').trim().split(/\s+/).at(-1), g = groups.find((x) => x.constants.some((c) => c.name === prop));
    if (!g) continue; // themeFromChangeSet names it
    const def = g.constants.find((c) => c.name === prop).default;
    if (ch.from === undefined) throw new Error(`the change ${ch.path ?? ch.label ?? prop} has no from, so the bin cannot tell whether the set was made on these values`);
    if (valueOf(ch.from, def) !== def) throw new Error(`the change ${ch.path ?? ch.label ?? prop} says ${prop} was ${valueOf(ch.from, def)}, and in these tokens it is ${def}: the set was made on other values, so make it again in the jig`);
  }
  let theme;
  try { theme = themeFromChangeSet(set, { id, name: id, sentence: BIN_SENTENCE }, groups); } catch (e) { throw new Error(e.message); }
  const affine = { id: 'affine', name: 'Affine', sentence: 'Today\'s inputs, with no override.', status: 'stable', colour: {}, material: 'flat' };
  const problems = themeProblems([affine, theme], { groups, families: [], scales: [], MATERIALS: ['flat'], files: ['affine.theme.ts', `${id}.theme.ts`], exists: () => false });
  if (problems.length) throw new Error(`the result is no theme the system accepts:\n${problems.map((p) => `  ${p}`).join('\n')}`);
  return theme;
}
/** The bin's CSS for a change set: `themeCss` of `themeFromSet`, with the bin's header. */
export const themeFromSetCss = (set, { id, version, data }) => themeCss(themeFromSet(set, { id, version, data }), { groups: data.groups, src: null, origin: binOrigin(id, version) });
const USAGE = 'affine-ui-theme <change-set.json> --id <id>\n  Writes the CSS of the constants a jig change set changed (and the elevation casts) to the standard output.\n  Link it after the token files and put data-affine-theme="<id>" on the root.';
/**
 * The bin: `argv` its arguments, `io` { data, version, readText(path), out(text), err(text) }. Returns the exit code: 0 the CSS is written, 1 a refusal (a sentence on `err`).
 */
export function themeCli(argv, { data, version, readText, out, err }) {
  let id, file, help = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') help = true;
    else if (a === '--id') { id = argv[++i]; if (id === undefined) { err('--id needs a value: --id <id>\n'); return 1; } }
    else if (a.startsWith('--id=')) id = a.slice(5);
    else if (a.startsWith('-') && a !== '-') { err(`affine-ui-theme has no ${a}\n${USAGE}\n`); return 1; }
    else if (file === undefined) file = a;
    else { err(`one change set at a time: ${a} is a second file\n`); return 1; }
  }
  if (help) { out(`${USAGE}\n`); return 0; }
  if (file === undefined) { err(`give the change set's file\n${USAGE}\n`); return 1; }
  let set;
  try { set = JSON.parse(readText(file)); } catch (e) { err(`cannot read ${file} as JSON: ${e.code ?? e.message}\n`); return 1; }
  try { out(themeFromSetCss(set, { id, version, data })); } catch (e) { err(`${e.message}\n`); return 1; }
  return 0;
}
