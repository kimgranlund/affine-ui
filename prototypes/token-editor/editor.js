// The token editor: reads every constant from the token groups' own stylesheets and lets a reader change them on main,
// the kit's own scope, where every example of the catalog is drawn. The sidebar, the editor itself, keeps the system's defaults.
// Nothing is written back to the repo.
// What a design is, what it takes and the stylesheet it makes are tokens/design.js, which the command `affine-ui-theme` uses too.
import { COLORS as COLOUR_NAMES, GREYS, IMPORT, MASTERS as SETS, SIZE as F, STEPS, designSystem, emptyDesign, isHex, readPair } from '../../tokens/design.js';
import { hexOf } from '../../tokens/scale.js';
import { startChat } from './chat.js';
import { chatWindow } from './chat-window.js';
const ROOT = '../../';
const $ = (id) => document.getElementById(id);
const kit = $('kit');
const items = $('kit-items');
const text = (url) => fetch(url).then((r) => (r.ok ? r.text() : ''));
const minus = (s) => String(s).replace('-', '\u2212');

/** Items not drawn, with the reason. */
const SKIP = { 'block-jig': 'the jig is a tuning panel for a whole page, and its example throws outside one' };
/** Examples that open in the top layer as soon as they are in the page: each is put in when asked for. */
const onDemand = (tag, markup) => tag === 'block-trigger' || (tag === 'block-nav-menu' && /<ui-disclosure[^>]* open/.test(markup));

const TITLES = { small: 'Small controls', levels: 'Container spacing', tiers: 'Page kinds', page: 'Page grid' };
const NAMES = { '--control-mg': 'Margin factor', '--control-icon-md-blend': 'Medium icon', '--radius-slope': 'Corner slope', '--radius-offset': 'Corner offset', '--type-step': 'Size step', '--type-floor': 'Smallest text', '--tiers-base': 'Product', '--page-factor': 'Margin factor', '--elevation-unit-share': 'Unit' };
const sentence = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const nameOf = (id, token) => NAMES[token] ?? sentence(token.slice(id.length + 3).replaceAll('-', ' ').replace(/^h(\d)/, 'height $1').replace(/^(light|dark) (.*)/, '$2, $1'));
/** A constant's note without what only the repo's records need: decision ids, dates and who confirmed it. */
const plain = (why) => sentence(why.replace(/ the user's input of [\d-]+ \((.*)\)$/, ' $1').replace(/\s*\([^()]*(?:rule N|\b[DL]-?\d{2,}|the user|\d{4}-\d\d)[^()]*\)/g, '').replace(/,? ?\b[DL]-?\d{2,3}\b/g, '').replace(/\s+([.,;:])/g, '$1').replace(/^x /, '\u00d7 ').trim());

/** The group ids, in load order, read from tokens/registry.ts. Colour has inputs of its own (COLOURS) and materials come from the theme. */
async function groupIds() {
  const src = await text(`${ROOT}tokens/registry.ts`);
  return [...src.matchAll(/[f]rom '\.\/([\w-]+)\/\1\.manifest\.ts'/g)].map((m) => m[1]).filter((id) => id !== 'color' && id !== 'materials');
}

/** A group's constants: each declaration of its first `:root {` rule whose value is a literal, with the manifest's note as the reason. */
async function constantsOf(id) {
  const [css, manifest] = await Promise.all([text(`${ROOT}tokens/${id}/${id}.css`), text(`${ROOT}tokens/${id}/${id}.manifest.ts`)]);
  const notes = new Map([...manifest.matchAll(/name: "(--[\w-]+)", default: .*?note: ("(?:[^"\\]|\\.)*")/g)].map((m) => [m[1], JSON.parse(m[2])]));
  const block = css.match(/^:root \{\n([\s\S]*?)^\}/m)?.[1] ?? '';
  const out = [];
  for (const line of block.split('\n')) {
    const m = line.match(/^\s*(--[\w-]+):\s*([^;]+);/);
    if (!m || /var\(|calc\(|max\(|min\(|clamp\(/.test(m[2])) continue;
    out.push({ name: m[1], value: m[2].trim(), why: plain(notes.get(m[1]) ?? '') });
  }
  return out;
}

/** A theme's faces on the public site are the site's own, addressed from the token files, with what was asked for after the `?`. This page draws with those; a stylesheet for a reader's project asks where the repo's does, which the site writes in the page's `fonts-origin` tag. */
const facesHere = (css) => css.replaceAll('"../fonts/', `"${ROOT}fonts/`);
const facesThere = (css) => { const from = document.querySelector('meta[name="fonts-origin"]').content; return from ? css.replace(/"\.\.\/fonts\/[^"?]*\?/g, `"${from}?`) : css; };
/** A stylesheet whose root rules are moved onto main, so its tokens resolve there and not on the page. @imports go first. */
function scopedSheet(css) {
  const imports = [...css.matchAll(IMPORT)].map((m) => facesHere(m[0]));
  const style = document.createElement('style');
  style.textContent = `${imports.join('\n')}\n${css.replace(IMPORT, '').replaceAll(':root', '#kit')}`;
  return style;
}

/** The themes, read from tokens/themes/registry.ts: each one's built stylesheet and its sentence. */
async function themes() {
  const src = await text(`${ROOT}tokens/themes/registry.ts`);
  const ids = [...src.matchAll(/[f]rom '\.\/([\w-]+)\.theme\.ts'/g)].map((m) => m[1]);
  return Promise.all(ids.map(async (id) => {
    const [css, manifest] = await Promise.all([text(`${ROOT}tokens/tokens.theme-${id}.css`), text(`${ROOT}tokens/themes/${id}.theme.ts`)]);
    const about = plain((manifest.match(/sentence: (['"])((?:\\.|(?!\1).)*)\1/)?.[2] ?? '').replace(/\\(.)/g, '$1'));
    return { id, css, about };
  }));
}

/** The controls that move a whole set at once. Density and depth are one constant each, so they are that constant under another scale.
    Spacing and curvature have none: each works out several, which sit over the theme's values and under the reader's own. */
const MASTERS = {
  density: { title: 'Density', min: -4, max: 4, step: 1, token: '--control-margin-offset', to: (d) => `${-1 - d}px`, from: (v) => -1 - parseFloat(v),
    show: (d) => (d > 0 ? `+${d}` : minus(d)), why: 'Pixels taken off the margin. It moves control heights, gutters, the gaps between controls and the shadows. Right is tighter' },
  spacing: { ...SETS.spacing, title: 'Spacing', lead: '--levels-surface-factor', from: Number, show: (s) => `${s}\u00d7`,
    why: 'Multiplies the room between fields and inside cards, dialogs, sidebars and the page. The gap between fields takes whole steps, so it stays on whole pixels' },
  curvature: { ...SETS.curvature, title: 'Curvature', lead: '--radius-slope', from: Number, show: (c) => (c === 0 ? 'Square' : c === 2 ? 'Pill' : `${c}\u00d7`),
    why: 'Multiplies the corners of controls, cards and dialogs. A card stops growing at 1, and 2 makes every control a pill' },
  depth: { title: 'Depth', min: 0, max: 3, step: 0.25, token: '--elevation-unit-share', to: (d) => String(0.75 * d), from: (v) => Number(v) / 0.75,
    show: (d) => (d === 0 ? 'Flat' : `${round(d)}\u00d7`), why: 'Multiplies the length of every shadow' },
};
/** The six colour scales. Each takes one value, a family's name or #rrggbb, and tokens/design.js works out its steps, which sit over the theme's. */
const COLOURS = {
  neutral: ['Neutral', 'Grounds, lines and text. Keeps its lightness and takes a tint of the colour'],
  accent: ['Accent', 'Primary buttons, links, what is chosen and the focus ring'],
  critical: ['Critical', 'Errors and what cannot be undone'],
  warning: ['Warning', 'A risk that has not failed'],
  success: ['Success', 'Something finished as asked'],
  information: ['Information', 'A neutral fact worth notice'],
};
const colourRows = new Map(); // scale -> { row, select, swatch, own }
let colourDefaults = new Map(); // tokens.color.css's own declarations
/** The colour a scale stands at, as #rrggbb: the reader's own, else its step 9 in light. */
function colourAt(scale) {
  const v = state.colors.get(scale), nine = `--color-${scale}-9`;
  if (v && isHex(v)) return v;
  return hexOf(readPair(v ? sys.families.get(v).css[9] : themeNow()?.values.get(nine) ?? colourDefaults.get(nine))[0]);
}
const masterRows = new Map(); // id -> { row, slider, out }

let sys; // tokens/design.js over this repo's constants, palettes and themes
let state = emptyDesign();
const ABOUT = new Map(); // theme -> its sentence
const grids = []; // the three grids of cards
const fields = new Map(); // name -> { row, field, input, kind, title, why, group }
const themeNow = () => sys.themeOf(state);
const themed = (name) => sys.themed(state, name);
const masterOf = (name) => sys.masterOf(state, name);
const base = (name) => sys.base(state, name);
const effective = (name) => sys.effective(state, name);
const keep = (name, value) => sys.keep(state, name, value);
/** Where a master stands: where it was put, else where its constant is. */
const standing = (id) => { const m = MASTERS[id]; return m.token ? m.from(effective(m.token)) : state.masters.get(id) ?? (state.profile === 'linked' ? 1 : m.from(themed(m.lead))); };
const masterMoved = (id) => (MASTERS[id].token ? isChanged(MASTERS[id].token) : state.masters.has(id));
const isChanged = (name) => state.values.has(name) && state.values.get(name) !== base(name);
const changedNames = () => [...sys.defaults.keys()].filter(isChanged);

const castSheet = document.createElement('style'); // its id is doubled: a theme's casts sit under #kit[data-affine-theme], which outranks #kit
function applyCasts() {
  castSheet.textContent = sys.castsMoved(state) ? `#kit#kit, #kit#kit .scope, #kit#kit ui-tier { ${sys.casts(state).map(([k, v]) => `${k}: ${v};`).join(' ')} }` : '';
}

/** The sizes shown above the kit, each measured at F, F + 1 and F + 2, since a line such as 4F - 26 holds only at the default constants. */
const SIZES = [['Height H', '--control-height'], ['Slot S', '--control-slot'], ['Margin M', '--control-margin'], ['Corner', '--radius-control'], ['Field gap', '--levels-group-gap'], ['Card padding', '--levels-surface-padding'], ['Heading', '--type-heading']];
const round = (n) => Math.round(n * 100) / 100;
function buildSizes() {
  for (let i = 0; i < 3; i++) $('kit-probes').append(el('div', { class: 'scope' }, ...SIZES.map(([, token]) => el('div', { style: `width: var(${token})` }))));
  for (const [title] of SIZES) $('kit-sizes').append(el('div', {}, el('dt', {}, title), el('dd', {}, el('span', {}), el('span', { 'data-line': '' }))));
  // WebKit applies no rule while any stylesheet is still loading, and buildKit's are when the page first measures: it measures again when the probes change size.
  const again = new ResizeObserver(() => showSizes());
  for (const probe of $('kit-probes').firstElementChild.children) again.observe(probe);
}
function showSizes() {
  const probes = [...$('kit-probes').children];
  probes.forEach((p, i) => { p.style.fontSize = `${state.F + i}px`; });
  SIZES.forEach((_, i) => {
    const [a, b, c] = probes.map((p) => p.children[i].getBoundingClientRect().width);
    const slope = round(b - a), offset = round(a - slope * state.F), dd = $('kit-sizes').children[i].lastElementChild;
    const line = `${slope === 1 ? '' : slope}F${offset ? ` ${offset < 0 ? '\u2212' : '+'} ${Math.abs(offset)}` : ''}`;
    dd.firstElementChild.textContent = `${round(a)}px`;
    dd.lastElementChild.textContent = Math.abs(c - b - (b - a)) > 0.05 ? 'at its limit' : slope === 0 ? 'fixed' : line;
  });
}

function fault(name, message) {
  const f = fields.get(name);
  f.bad = !!message;
  if (message) f.field.setAttribute('error', message); else f.field.removeAttribute('error');
}
const shown = (kind, value) => (kind.number ? String(parseFloat(value)) : value);

function applyAll() {
  const linked = state.profile === 'linked';
  if (state.profile) kit.dataset.profile = state.profile; else delete kit.dataset.profile;
  kit.style.fontSize = `${state.F}px`;
  for (const name of sys.defaults.keys()) if (effective(name) !== themed(name)) kit.style.setProperty(name, effective(name)); else kit.style.removeProperty(name);
  for (const scale of COLOUR_NAMES) {
    const steps = state.colors.has(scale) ? sys.stepsOf(state, scale) : null;
    for (const step of STEPS) if (steps) kit.style.setProperty(`--color-${scale}-${step}`, steps[step]); else kit.style.removeProperty(`--color-${scale}-${step}`);
  }
  if (state.scheme) kit.dataset.theme = state.scheme; else delete kit.dataset.theme;
  const t = themeNow();
  if (t) kit.dataset.affineTheme = t.id; else delete kit.dataset.affineTheme;
  if (t?.material) kit.dataset.material = t.material; else delete kit.dataset.material;
  applyCasts();

  const changed = new Set(changedNames()), only = $('ed-changed').checked;
  for (const [name, f] of fields) {
    f.row.toggleAttribute('data-changed', changed.has(name) || !!f.bad);
    f.row.hidden = only && !changed.has(name) && !f.bad;
    const want = shown(f.kind, effective(name));
    if (!f.bad && !f.input.matches(':focus-within') && f.input.value !== want) f.input.value = want;
  }
  for (const [scale, r] of colourRows) {
    const v = state.colors.get(scale) ?? '', at = colourAt(scale);
    r.row.toggleAttribute('data-changed', !!v);
    r.row.hidden = only && !v;
    if (r.swatch.value !== at) r.swatch.value = at;
    // a colour that is no family is an option of its own, so the select can say it
    if (isHex(v)) { if (r.own.value !== v) { r.own.value = v; r.own.textContent = v; } if (!r.own.isConnected) r.list.append(r.own); }
    else r.own.remove();
    if (r.select.value !== v) r.select.value = v;
  }
  $('ed-colours').hidden = only && !state.colors.size;
  $('ed-colours').querySelector('.count').textContent = state.colors.size ? `${state.colors.size} of ${colourRows.size}` : `${colourRows.size}`;
  for (const [id, r] of masterRows) {
    const at = standing(id);
    if (id === 'spacing') {
      const range = linked ? { min: 0.75, max: 1.25, step: 0.25 } : MASTERS.spacing;
      for (const key of ['min', 'max', 'step']) r.slider.setAttribute(key, String(range[key]));
      r.row.querySelector('ui-field').help = linked ? 'Multiplies the space outside controls. A local layout factor takes priority.' : MASTERS.spacing.why;
    }
    r.row.toggleAttribute('data-changed', masterMoved(id));
    r.out.textContent = MASTERS[id].show(at);
    if (Number(r.slider.value) !== at) r.slider.value = String(at);
  }
  for (const d of $('ed-groups').children) {
    const rows = [...d.querySelectorAll('.ed-row')], c = rows.filter((r) => changed.has(r.dataset.name)).length;
    d.querySelector('.count').textContent = c ? `${c} of ${rows.length}` : `${rows.length}`;
    d.hidden = rows.every((r) => r.hidden);
  }
  $('ed-none').hidden = !only || state.masters.size > 0 || state.colors.size > 0 || [...$('ed-groups').children].some((d) => !d.hidden);
  $('ed-reset').disabled = !state.profile && !changed.size && !state.masters.size && !state.colors.size && !state.scheme && !state.theme && state.F === F.start && ![...fields.values()].some((f) => f.bad);
  if (!$('ed-json').matches(':focus-within')) $('ed-json').value = JSON.stringify(sys.json(state), null, 2);
  drawCss();
  if (!$('ed-f').matches(':focus-within')) $('ed-f').value = String(state.F);
  if ($('ed-f-slider').value !== String(state.F)) $('ed-f-slider').value = String(state.F);
  if ($('ed-scheme').value !== (state.scheme || 'system')) $('ed-scheme').value = state.scheme || 'system';
  if ($('ed-theme').value !== state.theme) $('ed-theme').value = state.theme;
  showSizes();
  grids.forEach(repack);
}
let frame = 0;
const applySoon = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(applyAll); };

/** Reads JSON into the design, and says what did not fit. An agent's reply often has a fence or a sentence around the object. */
function fromJson(src) {
  const { design, faults } = sys.read(JSON.parse(src.match(/\{[\s\S]*\}/)?.[0] ?? src));
  resetState();
  state = design;
  return faults;
}

/** What a constant takes, in words an agent can follow; the same limits the design is read by. */
function takes(name, kind) {
  if (kind.choices) return kind.choices.map((c) => `"${c}"`).join(' or ');
  if (kind.number) return `${kind.whole ? 'whole number, ' : ''}${kind.min}${kind.unit} to ${kind.max}${kind.unit}`;
  return /-shade$/.test(name) ? 'rgb(r g b), 0 to 255 each' : /easing$/.test(name) ? 'a CSS easing' : 'a CSS font-family list; no font is loaded for you, so end with a generic family';
}

/** What a design may hold and how it works, for an agent or for the chat: made from the page's own constants, limits and themes, so it cannot fall behind. */
function briefBody() {
  const master = (id) => { const m = MASTERS[id]; return `${m.min} to ${m.max} in steps of ${m.step}`; };
  const sets = (id) => Object.keys(MASTERS[id].set(1)).join(', ');
  const themeLine = (t) => {
    const own = [...sys.defaults.keys()].filter((k) => t.values.has(k) && t.values.get(k) !== sys.defaults.get(k)).map((k) => `${k}: ${t.values.get(k)}`);
    return `- "${t.id}": ${ABOUT.get(t.id)}${own.length ? ` Sets ${own.join('; ')}.` : ''}`;
  };
  const groups = [...$('ed-groups').children].map((d) => {
    const rows = [...d.querySelectorAll('.ed-row')].map(({ dataset: { name } }) => {
      const f = fields.get(name);
      return `- ${name} (default ${sys.defaults.get(name)}; ${takes(name, f.kind)})${f.why ? `: ${f.why}` : ''}`;
    });
    return `### ${d.querySelector('[data-part="summary"]').firstChild.textContent.trim()}\n${rows.join('\n')}`;
  });
  return `## Keys that are not constants

- "F": the font size every length derives from, ${F.min}px to ${F.max}px. Default "${F.start}px".
- "scheme": "light" or "dark". Leave it out to follow the reader's system.
- "theme": one of the themes below. Leave it out for the default look.
- "spacing": ${master('spacing')}, default 1. Multiplies the room between fields and inside cards, dialogs, sidebars and the page. It sets ${sets('spacing')}.
- "curvature": ${master('curvature')}, default 1. 0 is square, 2 makes every control a pill. It sets ${sets('curvature')}.

## Colours

Each key sets one scale of twelve steps for light and dark, and takes a colour as "#rrggbb" or the name of a family. Leave one out to keep the theme's.

${COLOUR_NAMES.map((c) => `- "${c}": ${COLOURS[c][1]}. Now ${colourAt(c)}${state.colors.has(c) ? '' : ', from the theme or the default'}.`).join('\n')}

Families: ${[...sys.families].map(([id, f]) => `${id} ${hexOf(f.light[8])}`).join(', ')}.

- A brand colour goes in "accent" as it is: it becomes the ground of a primary button, unchanged, with white or black text chosen for it. The other steps, for tints, hovers and text, are worked out from it. Only a colour too near the page's ground (almost white in light, very dark in dark) is moved in that scheme, so that a button still shows.
- The accent also draws thin things straight on the page: a slider's track, a progress bar, a spinner, a chosen checkbox or switch. In a light scheme a light colour (amber, lime, mint, sky, yellow, or anything as light) all but vanishes there. If the brand has a darker colour as well, put that one in "accent"; if the light colour is the only one, or has to be on the buttons, use "scheme": "dark". Say which you did.
- There is one accent and no key for a second brand colour. Leave the second one out, or let it tint "neutral" if its hue suits the page, and say so; do not put it in "information" or another status, where it would mean something it does not.
- "neutral" takes only a tint: its lightness stays, and a strong colour is toned down. The families that fit it are ${GREYS.join(', ')}, and all of them are close to grey. For grounds that read as warm, or as leaning toward any hue, give a colour of that hue instead: "#a16207" gives cream, "#b45309" peach. A light brand colour that is not the accent can go here, as a tint of the whole page.
- Leave critical red, warning amber or orange and success green unless I ask, and keep the accent clear of them.
- Do not write a single step such as "--color-accent-9": it is skipped.

## Which value wins

A constant you write wins over "spacing" and "curvature", which win over the theme, which wins over the default. A colour you write wins over the theme's. So do not write a constant that "spacing" or "curvature" already sets, unless you mean to depart from it.

## How the sizes work

At the defaults, in pixels: icon slot S = 2F - 8, margin M = F - 9, control height H = S + 2M = 4F - 26, control corner = F - 6 (never more than H / 2). At F = 14 that is S 20, M 5, H 30, corner 8.

- Set the look in this order: F, theme, colours, spacing, curvature, density, depth. Reach for a single constant only for what is still wrong.
- Density is --control-margin-offset: "-1px" is the default, and each pixel less takes 2px off every control's height. Stay between "-5px" (tight) and "3px" (roomy).
- Font size and density add up: H = 4F - 24 + 2 x (--control-margin-offset in px). Work it out before you answer and keep H at 24 or more, the smallest comfortable target for a pointer. At F = 12 that means no less than "0px"; at F = 13, "-2px"; at F = 14, "-4px".
- Depth is --elevation-unit-share: 0.75 is the default, 0 is flat, 2.25 is three times as deep.
- Nothing is rounded. Prefer values that give whole pixels at your F. A whole step of curvature always does; a step between may leave a corner on part of a pixel.

## Themes

${sys.themes.map(themeLine).join('\n')}

## Constants

Write each value with the unit its default has. "\u00d7" in a note means "times".

${groups.join('\n\n')}

## Example

\`\`\`json
${JSON.stringify({ F: '16px', scheme: 'light', accent: '#0f766e', neutral: 'sage', spacing: 2, curvature: 0.5, '--control-margin-offset': '-3px' }, null, 2)}
\`\`\`
`;
}

/** The instructions another agent needs to write JSON that Apply takes. */
function agentBrief() {
  return `# Write a design for the Affine UI token editor

Turn the design I describe (a brand, a mood, a screenshot, another design system) into one JSON object that I will paste into the token editor. If I have not described one, ask me for it first.

## What to return

Return one JSON object, and after it at most three short sentences on what you chose or left out. It is flat: every key is one listed below, and every value is a string or a number. No comments, no nesting, no other keys. Leave out whatever stays at its default.

The object replaces everything in the editor; it is not merged with what is there. A key or a value that does not fit is skipped and listed on the page; if I send you that list, return the whole object again, corrected.

${briefBody()}
## What the editor holds now

Start from this if I ask for a change to it.

\`\`\`json
${JSON.stringify(sys.json(state), null, 2)}
\`\`\`
`;
}

function resetState() {
  state = emptyDesign();
  for (const name of fields.keys()) fault(name, '');
}

function say(message, tone, box = $('ed-msg')) {
  box.querySelector('[data-part="description"]').textContent = message;
  box.dataset.tone = tone;
  box.hidden = false;
}

async function copyBrief(box, field) {
  field.value = agentBrief();
  try { await navigator.clipboard.writeText(field.value); field.hidden = true; say('Instructions copied. Give them to an agent with the look you want, then paste its JSON under Controls and apply it.', 'success', box); }
  catch { field.hidden = false; say('The clipboard was refused: select the instructions below and copy them by hand.', 'warning', box); }
}

/** The colors the kit draws the accent with, as [r, g, b], in each scheme: the system names no contrast, so it is measured. */
function accentColours() {
  const probe = el('div', {}), paint = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  $('kit-probes').append(probe);
  const rgb = (token) => {
    probe.style.color = `var(${token})`;
    paint.fillStyle = getComputedStyle(probe).color;
    paint.fillRect(0, 0, 1, 1);
    return [...paint.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  };
  const out = Object.fromEntries(['light', 'dark'].map((scheme) => {
    probe.style.colorScheme = scheme;
    return [scheme, { accent: rgb('--color-accent-9'), onAccent: rgb('--color-accent-contrast'), page: rgb('--color-mid') }];
  }));
  probe.remove();
  return state.scheme ? { [state.scheme]: out[state.scheme] } : out;
}

/** The sizes that follow at this F, measured on the kit's own scope. */
function chatSizes() {
  const probe = $('kit-probes').firstElementChild;
  const of = (token) => round(probe.children[SIZES.findIndex(([, t]) => t === token)].getBoundingClientRect().width);
  return { F: state.F, S: of('--control-slot'), M: of('--control-margin'), H: of('--control-height'), corner: of('--radius-control') };
}

function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  e.append(...children);
  return e;
}

function rowOf(id, c) {
  const kind = sys.kinds.get(c.name), title = nameOf(id, c.name), value = shown(kind, c.value);
  const input = kind.choices ? el('ui-select', { value }, el('div', { 'data-part': 'list' }, ...kind.choices.map((v) => el('ui-option', { value: v }, sentence(v)))))
    : kind.number ? el('ui-number', { value, min: kind.min, max: kind.max, step: kind.step, unit: kind.unit || false })
      : el('ui-input', { value, spellcheck: 'false' });
  const reset = el('ui-button', { variant: 'quiet', 'aria-label': `Reset ${title}` }, el('ui-icon', { name: 'arrow-counter-clockwise' }));
  const field = el('ui-field', { label: title, layout: 'inline', help: `${c.why} (${c.name})` }, input);
  const row = el('div', { class: 'ed-row', 'data-name': c.name }, field, reset);
  const read = () => {
    const typed = String(input.value ?? '').trim(), v = kind.number && typed ? typed + kind.unit : typed, wrong = kind.test(v);
    fault(c.name, wrong);
    if (!wrong) keep(c.name, v);
    applySoon();
  };
  input.addEventListener('input', read);
  reset.addEventListener('click', () => { state.values.delete(c.name); fault(c.name, ''); input.value = shown(kind, base(c.name)); applyAll(); input.focus(); });
  fields.set(c.name, { row, field, input, kind, why: c.why });
  return row;
}

function buildColours() {
  for (const scale of COLOUR_NAMES) {
    const [title, why] = COLOURS[scale], own = el('ui-option', { value: '' });
    const list = el('div', { 'data-part': 'list' }, el('ui-option', { value: '' }, 'Default'), ...sys.familiesFor(scale).map((id) =>
      el('ui-option', { value: id }, sentence(id), el('span', { 'data-part': 'end' }, el('span', { class: 'ed-dot', style: `background: ${hexOf(sys.families.get(id).light[8])}` })))));
    const select = el('ui-select', { value: '' }, list);
    const swatch = el('input', { type: 'color', class: 'ed-swatch', 'aria-label': `${title}, any colour` });
    const reset = el('ui-button', { variant: 'quiet', 'aria-label': `Reset ${title}` }, el('ui-icon', { name: 'arrow-counter-clockwise' }));
    const row = el('div', { class: 'ed-row ed-colour', 'data-colour': scale }, el('ui-field', { label: title, layout: 'inline', help: why }, select), swatch, reset);
    const put = (v) => { if (v) state.colors.set(scale, v); else state.colors.delete(scale); };
    select.addEventListener('input', () => { put(select.value ?? ''); applyAll(); });
    swatch.addEventListener('input', () => { put(swatch.value); applySoon(); });
    reset.addEventListener('click', () => { put(''); applyAll(); swatch.focus(); });
    colourRows.set(scale, { row, select, swatch, own, list });
    $('ed-colour-rows').append(row);
  }
}

function buildMasters() {
  for (const [id, m] of Object.entries(MASTERS)) {
    const slider = el('ui-slider', { min: m.min, max: m.max, step: m.step, value: standing(id) }), out = el('span', { class: 'ed-out' });
    const reset = el('ui-button', { variant: 'quiet', 'aria-label': `Reset ${m.title}` }, el('ui-icon', { name: 'arrow-counter-clockwise' }));
    const row = el('div', { class: 'ed-row ed-master', 'data-master': id }, el('ui-field', { label: m.title, layout: 'inline', help: m.why }, slider), out, reset);
    slider.addEventListener('input', () => {
      const n = Number(slider.value);
      if (m.token) { fault(m.token, ''); keep(m.token, m.to(n)); } else state.masters.set(id, n);
      applySoon();
    });
    reset.addEventListener('click', () => { if (m.token) { fault(m.token, ''); state.values.delete(m.token); } else state.masters.delete(id); applyAll(); slider.focus(); });
    masterRows.set(id, { row, slider, out });
    $('ed-masters').append(row);
  }
}

function help(event) {
  const scale = event.target.closest?.('.ed-colour')?.dataset.colour;
  if (scale) {
    $('help-name').textContent = `--color-${scale}-1 to 12`;
    $('help-why').textContent = `${COLOURS[scale][1]}. ${state.colors.has(scale) ? 'You set' : themeNow()?.values.has(`--color-${scale}-9`) ? 'The theme sets' : 'Default'} ${colourAt(scale)}.`;
    return;
  }
  const master = MASTERS[event.target.closest?.('.ed-master')?.dataset.master];
  if (master) {
    $('help-name').textContent = master.token ?? Object.keys(master.set(1)).join(', ');
    $('help-why').textContent = `${master.why}.`;
    return;
  }
  const name = event.target.closest?.('.ed-row')?.dataset.name;
  if (!name) return;
  $('help-name').textContent = name;
  $('help-why').textContent = `${fields.get(name).why}. ${masterOf(name) ? `${MASTERS[masterOf(name)].title} sets` : themeNow()?.values.has(name) ? 'The theme sets' : 'Default'} ${minus(base(name))}.`.replace('..', '.');
}

/** The group ids with their constants, and the design system over them, the palettes and the themes. */
async function loadSystem() {
  const [groups, colour, palettes, themeList] = await Promise.all([
    groupIds().then((ids) => Promise.all(ids.map(async (id) => ({ id, constants: await constantsOf(id) })))),
    text(`${ROOT}tokens/tokens.color.css`), text(`${ROOT}tokens/tokens.palettes.css`), themes()]);
  colourDefaults = new Map([...colour.matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)].map((m) => [m[1], m[2].trim()]));
  for (const t of themeList) ABOUT.set(t.id, t.about);
  sys = designSystem({ constants: groups.flatMap((g) => g.constants).map((c) => ({ name: c.name, default: c.value })), palettes, themes: themeList });
  return { groups, colour };
}

function buildEditor(groups) {
  for (const g of groups) {
    if (!g.constants.length) continue;
    $('ed-groups').append(el('ui-disclosure', { open: g.id === 'control' },
      el('h3', {}, el('span', { 'data-part': 'summary' }, `${TITLES[g.id] ?? sentence(g.id)} `, el('span', { class: 'count' }, String(g.constants.length)))),
      el('div', { 'data-part': 'panel' }, el('ui-stack', { gap: 'group' }, ...g.constants.map((c) => rowOf(g.id, c))))));
  }
}

function buildThemes(colour) {
  // the colour tokens again, moved onto main, so a theme or a scheme set there resolves there alone
  document.head.append(scopedSheet(colour));
  const list = $('ed-theme').querySelector('[data-part="list"]');
  for (const t of sys.themes) {
    document.head.append(scopedSheet(t.css));
    list.append(el('ui-option', { value: t.id }, sentence(t.id.replace('-', ' '))));
  }
  document.head.append(castSheet); // after the themes, which set casts of their own
}

/** Every item of the catalog, with the files each one loads: its private parts' stylesheets first, then its own. */
async function buildKit() {
  const catalog = JSON.parse(await text(`${ROOT}kit/catalog.json`));
  const layers = [['Components', catalog.components, (x) => x.tag], ['Patterns', catalog.patterns, (x) => x.selector ?? x.id], ['Blocks', catalog.blocks, (x) => x.tag]];
  const css = new Set(), js = new Set();
  // the shells' files load too: the page is one
  for (const it of [...layers.flatMap(([, list]) => list), ...(catalog.shells ?? [])]) {
    for (const f of [...(it.private ?? []).flatMap((p) => p.load?.css ?? []), ...(it.load?.css ?? [])]) css.add(f);
    for (const f of [it.load?.define, it.load?.script]) if (f) js.add(f);
  }
  const before = document.querySelector('link[href="editor.css"]');
  for (const f of css) document.head.insertBefore(el('link', { rel: 'stylesheet', href: ROOT + f }), before);
  const failed = [];
  await Promise.all([...js].map((f) => import(ROOT + f).catch(() => failed.push(f))));
  return { layers, failed };
}

/** One example. Its markup is the catalog's own, from this repo; autofocus goes, so no example takes the page's focus and scroll. */
function exampleOf(tag, ex) {
  const specimen = el('div', { 'data-part': 'specimen' });
  const fill = () => {
    specimen.innerHTML = ex.markup.replace(/ autofocus(="[^"]*")?(?=[\s>])/g, '');
  };
  const head = el('header', {}, el('ui-text', { variant: 'caption' }, ex.title));
  if (!onDemand(tag, ex.markup)) fill();
  else {
    const button = el('ui-button', { size: 'sm' }, 'Show');
    button.addEventListener('click', () => {
      if (specimen.childElementCount) specimen.textContent = ''; else fill();
      button.textContent = specimen.childElementCount ? 'Hide' : 'Show';
    });
    head.append(button);
  }
  return el('div', { class: 'kit-ex' }, head, specimen);
}

/** The columns that fit, by the stylesheet's own rule (22em each): the computed list also counts a column a card was given before. */
const columnsOf = (grid) => { const s = getComputedStyle(grid), gap = parseFloat(s.columnGap) || 0; return Math.max(1, Math.floor((grid.clientWidth + gap) / (22 * parseFloat(s.fontSize) + gap))); };
/** Gives each shown card the column that is shortest so far. */
function pack(grid) {
  const columns = columnsOf(grid), tall = Array(columns).fill(0);
  for (const card of grid.children) {
    if (card.hidden) continue;
    const c = tall.indexOf(Math.min(...tall));
    card.style.gridColumn = String(c + 1);
    tall[c] += card.offsetHeight;
  }
}
const sizes = new ResizeObserver((entries) => {
  const gap = parseFloat(getComputedStyle(grids[0]).columnGap) || 0;
  for (const { target } of entries) target.style.gridRowEnd = `span ${Math.ceil((target.offsetHeight + gap) / 4)}`;
});
/** Packs a grid again when the number of columns that fit has changed: the window's width, F or a gap moved. */
function repack(grid) {
  const n = String(columnsOf(grid));
  if (grid.dataset.columns !== n) { grid.dataset.columns = n; pack(grid); }
}
const widths = new ResizeObserver((entries) => entries.forEach((e) => repack(e.target)));

function drawKit({ layers, failed }) {
  items.textContent = '';
  for (const [title, list, name] of layers) {
    const drawn = list.filter((it) => !SKIP[name(it)]);
    const grid = el('div', { class: 'kit-grid' });
    for (const it of drawn) grid.append(el('ui-card', { heading: name(it), 'data-find': `${name(it)} ${it.id ?? ''}`.toLowerCase(), 'data-item': name(it) }, ...(it.examples ?? []).map((ex) => exampleOf(name(it), ex))));
    const count = el('span', { class: 'count' }, String(drawn.length));
    const section = el('section', { class: 'kit-layer', 'aria-label': title }, el('header', {}, el('ui-text', { variant: 'heading' }, title), count), grid);
    const jump = el('ui-button', { variant: 'quiet' }, title);
    jump.addEventListener('click', () => section.scrollIntoView({ block: 'start' }));
    $('kit-jump').append(jump);
    items.append(section);
    grids.push(grid);
    Object.assign(grid, { section, count, jump, title });
    for (const card of grid.children) sizes.observe(card);
    widths.observe(grid);
  }
  items.append(el('ui-text', { id: 'kit-none', variant: 'caption', hidden: true }, 'No item has that name.'));
  if (failed.length) { say(`Could not load: ${failed.join(', ')}`, 'critical'); $('ed-views').value = 'tokens'; }
}

function filterKit() {
  const want = String($('kit-filter').value ?? '').trim().toLowerCase();
  let total = 0;
  for (const grid of grids) {
    let n = 0;
    for (const card of grid.children) { card.hidden = !card.dataset.find.includes(want); n += card.hidden ? 0 : 1; }
    grid.count.textContent = String(n);
    grid.section.hidden = !n;
    grid.jump.disabled = !n;
    total += n;
    pack(grid);
  }
  $('kit-none').hidden = total > 0;
  kit.scrollTop = 0;
}

const kitFiles = buildKit();
const loaded = await loadSystem();
buildEditor(loaded.groups);
buildThemes(loaded.colour);
buildSizes();
buildColours();
buildMasters();
applyAll();

const setF = (value) => { const n = parseFloat(value); if (n >= F.min && n <= F.max) { state.F = n; applySoon(); } };
$('ed-f').addEventListener('input', (e) => setF(e.currentTarget.value));
$('ed-f').addEventListener('focusout', () => requestAnimationFrame(applyAll)); // a size out of range goes back to the last good one
$('ed-f-slider').addEventListener('input', (e) => setF(e.currentTarget.value));
$('ed-scheme').addEventListener('beforechange', (e) => { if (!e.detail?.value) e.preventDefault(); }); // one scheme is always chosen
$('ed-scheme').addEventListener('input', (e) => { const v = e.currentTarget.value; state.scheme = v === 'system' ? '' : v; applyAll(); });
$('ed-theme').addEventListener('input', (e) => { state.theme = e.currentTarget.value ?? ''; applyAll(); });
$('ed-changed').addEventListener('input', () => { if ($('ed-changed').checked) for (const d of $('ed-groups').children) if (d.querySelector('[data-changed]')) d.open = true; applyAll(); });
$('ed-reset').addEventListener('click', () => { resetState(); applyAll(); });
$('ed-body').addEventListener('focusin', help);
$('ed-body').addEventListener('pointerover', help);
$('ed-open').addEventListener('click', () => { const side = document.querySelector('shell-app-sidebar'); $('ed-open').setAttribute('aria-expanded', String(side.toggleAttribute('data-open'))); });
$('ed-apply').addEventListener('click', () => {
  try {
    const skipped = fromJson($('ed-json').value);
    applyAll();
    $('ed-json').value = JSON.stringify(sys.json(state), null, 2);
    say(skipped.length ? `Applied, but skipped ${skipped.join(', ')}.` : 'Applied.', skipped.length ? 'warning' : 'success');
  } catch (err) { say(`Not applied: ${err.message}`, 'critical'); }
});
$('ed-copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('ed-json').value); say('Copied.', 'success'); }
  catch { say('The clipboard was refused: select the text and copy it by hand.', 'warning'); }
});
$('ed-agent').addEventListener('click', () => copyBrief($('ed-msg'), $('ed-brief')));
/** The stylesheet as it stands, written while its tab is shown; a name that cannot be used is said at the name and leaves the last one standing. */
function drawCss() {
  if ($('ed-views').value !== 'tokens') return false;
  const name = String($('ed-name').value ?? '').trim(), wrong = sys.nameFault(name);
  if (wrong) { $('ed-name-field').setAttribute('error', wrong); return false; }
  $('ed-name-field').removeAttribute('error');
  $('ed-css-text').value = facesThere(sys.css(state, name, 'made in the token editor'));
  return true;
}
$('ed-name').addEventListener('input', drawCss);
$('ed-css').addEventListener('click', async () => {
  if (!drawCss()) return;
  const name = String($('ed-name').value).trim(), box = $('ed-css-msg');
  const how = `Save it as ${name}.css, link it after the token files, and write <html ${sys.rootAttributes(state, name)}>.`;
  try { await navigator.clipboard.writeText($('ed-css-text').value); say(`Copied. ${how}`, 'success', box); }
  catch { say(`The clipboard was refused: select the text and copy it by hand. ${how}`, 'warning', box); }
});
$('kit-filter').addEventListener('input', filterKit);
// an example's links and forms go nowhere, and a dialog closed by its own button is drawn open again
kit.addEventListener('click', (e) => { if (e.target.closest?.('a[href^="#"]')) e.preventDefault(); });
kit.addEventListener('submit', (e) => { if (e.target.getAttribute('method') !== 'dialog') e.preventDefault(); });
kit.addEventListener('close', (e) => { const d = e.target; if (d.parentElement?.dataset.part === 'specimen' && d.matches('dialog')) setTimeout(() => d.setAttribute('open', ''), 400); }, true);

// the sidebar's second view is what the design comes to, to take away; the help at its foot belongs to the first
const viewed = () => { document.querySelector('shell-app').dataset.view = $('ed-views').value; drawCss(); };
$('ed-views').addEventListener('change', (e) => { if (e.target === $('ed-views')) viewed(); });

const win = chatWindow();

/** Marks one thing on the page as the one just shown. */
function mark(e) {
  for (const old of document.querySelectorAll('[data-shown]')) delete old.dataset.shown;
  e.dataset.shown = '';
}
/** What the chat may show, by name. */
const places = () => ({ items: grids.flatMap((g) => [...g.children].map((c) => c.dataset.item)), sections: grids.map((g) => g.title), constants: [...fields.keys()] });
/** The chat's hand on the page: a tab, a constant's row, the filter, then a place in the kit. It changes no design. */
function showOnPage(input) {
  const shown = [], skipped = [], ask = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const { item, section, filter, view, constant } = ask;
  if (view === 'controls' || view === 'tokens') { $('ed-views').value = view; viewed(); shown.push(`the ${view} tab`); }
  else if (view !== undefined) skipped.push(`view ${view} (controls or tokens)`);
  const row = fields.get(constant)?.row;
  if (row) {
    $('ed-views').value = 'controls';
    viewed();
    if (row.hidden) { $('ed-changed').checked = false; applyAll(); }
    document.querySelector('shell-app-sidebar').setAttribute('data-open', '');
    $('ed-open').setAttribute('aria-expanded', 'true');
    row.closest('ui-disclosure').open = true;
    mark(row);
    setTimeout(() => row.scrollIntoView({ block: 'center' }), 400); // once its group has opened
    shown.push(constant);
  } else if (constant !== undefined) skipped.push(`constant ${constant} (no such constant)`);
  if (typeof filter === 'string') { $('kit-filter').value = filter; filterKit(); shown.push(filter ? `items named ${filter}` : 'the whole kit'); }
  const card = grids.flatMap((g) => [...g.children]).find((c) => c.dataset.item === item), part = grids.find((g) => g.title === section)?.section;
  if (item !== undefined && !card) skipped.push(`item ${item} (not in the kit shown here)`);
  if (section !== undefined && !part) skipped.push(`section ${section} (no such part)`);
  const to = card ?? part;
  if (to) {
    if (to.hidden || to.closest('.kit-layer').hidden) { $('kit-filter').value = ''; filterKit(); }
    if (card) mark(card);
    requestAnimationFrame(() => to.scrollIntoView({ block: 'start' }));
    shown.push(card ? item : section);
  }
  if (!shown.length && !skipped.length) skipped.push('the input (name at least one place)');
  return { shown, skipped };
}

drawKit(await kitFiles);
startChat({
  sys,
  design: () => state,
  /** Draws a design the chat changed: a row's typed fault goes with the value that replaces it. */
  draw: (keys) => { for (const name of keys) if (fields.has(name)) fault(name, ''); cancelAnimationFrame(frame); applyAll(); },
  /** Takes the design a reload brought back whole. */
  adopt: (design) => { state = design; applyAll(); },
  /** What the page says of a reload: whether this tab keeps the design and the chat. */
  kept(ok) {
    $('ed-kept').textContent = ok ? 'It is kept until you close this tab' : 'Nothing is saved, and a reload clears it';
    $('chat-kept').textContent = ok ? 'This chat and your changes stay until you close this tab.' : 'This browser keeps nothing for the page: a reload clears this chat and your changes.';
    if (ok) delete $('chat-kept').dataset.tone; else $('chat-kept').dataset.tone = 'critical';
  },
  brief: briefBody,
  sizes: chatSizes,
  colours: accentColours,
  copyBrief,
  status: win.status,
  places,
  show: showOnPage,
});
