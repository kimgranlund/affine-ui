// The token schema's lines and the vocabulary's, as pure functions over data, so scripts/check.mjs runs each on the tree and on fixtures that break it.
// No Node import: kit/test/type-roles.test.js imports `roleSizes` in the browser. The schema: tokens/manifest.ts. The vocabulary: docs/vocabulary.json.
import { stripCss as stripComments } from './strip.mjs'; // pure, so the browser test may import this file too

/** A step of one of color.css's six semantic scales (D74): `--color-neutral-3`, `--color-critical-a9`, `--color-accent-contrast`. */
export const SCALE_STEP = /^--color-(neutral|accent|critical|warning|success|information)-(a?\d+|contrast)$/;

/**
 * The size of each type role at text size F and tier, by the rules of docs/model.md ("Type"), worked out here apart from the stylesheet:
 * S = 2F − 8; Label F − 2 and Body F, never under 9px; from Title up each role is at least 2px over the one below (Display 4px); Display is tier × (2S − 10).
 * Line height is the size plus one leading, S − F of the scope.
 */
export function roleSizes(F, tier = 1) {
  const S = 2 * F - 8;
  const label = Math.max(F - 2, 9), body = Math.max(F, 9);
  const title = Math.max(F + 2, body + 2);
  const subheading = Math.max(S - 2, title + 2);
  const heading = Math.max(S, subheading + 2);
  const display = Math.max(tier * (2 * S - 10), heading + 4);
  return { label, body, title, subheading, heading, display, leading: S - F };
}

/** The guidance entry of each token name of a group: name → guide. */
export const guideOf = (group) => new Map((group.guidance ?? []).flatMap((g) => g.tokens.map((t) => [t, g])));

/**
 * The tokens whose `what` and `use` are held by name, in the geometry and motion groups. Since L-052 every token of those groups is held to an entry with what, use and scales, so this list only names
 * the thirteen every component reads in the line's message. Deleting one entry's sentences, or the entry, fails the line.
 */
export const GUIDED_BY_NAME = ['--control-height', '--control-slot', '--control-margin', '--control-gutter', '--control-border', '--control-row-gap', '--radius-control', '--radius-nested', '--radius-surface', '--radius-dialog', '--page-margin', '--motion-duration', '--motion-easing'];

/**
 * The envelope of every group: a valid `system`; `layers` declared, from the stack, in order, with every layer its tokens need (see below); `guidance` that names the group's tokens once each, in a layer the group declares;
 * in the type and colour groups every token has guidance and a semantic one has `what` and `use`; an `avoid.instead` is a token of the same system; an `on` is a token of the group; `decision` and `question` exist;
 * the tokens of GUIDED_BY_NAME have `what` and `use`; in the geometry and motion groups and the materials group every token sits in one entry, and every entry has `what`, `use` and `scales` (L-052, L-067).
 * The layers a group must declare: `implementation` always (every group is read by components' own properties); `semantic` when it has derived entries, roles or a constant guided as semantic;
 * `primitive` when it has a constant not guided as semantic, and in the colour system always (its scales, in tokens.palettes.css). `avoid` is optional: a semantic token may have none (no when-not-to has been written).
 * `schema` is { SYSTEMS, LAYERS, TOKEN_KINDS } from tokens/manifest.ts; `decisions` the D ids of docs/decisions.md; `open` the open Q ids.
 */
export function tokenSchemaProblems(groups, { SYSTEMS, LAYERS, TOKEN_KINDS }, { decisions = [], open = [] } = {}) {
  const out = [];
  const names = (g) => [...g.constants.map((c) => c.name), ...g.derived.map((d) => d.name)];
  const bySystem = new Map();
  for (const g of groups) for (const n of names(g)) { if (!bySystem.has(g.system)) bySystem.set(g.system, new Set()); bySystem.get(g.system).add(n); }
  for (const g of groups) {
    const at = `tokens/${g.id}`;
    if (!SYSTEMS.includes(g.system)) { out.push(`${at}: system is ${JSON.stringify(g.system)}, not one of ${SYSTEMS.join(', ')}`); continue; }
    if (!Array.isArray(g.layers) || !g.layers.length) { out.push(`${at}: declares no layers: every group declares its stack (${LAYERS.join(', ')}) in \`layers\``); continue; }
    const layers = g.layers;
    const ids = layers.map((l) => l.id);
    const guided = guideOf(g);
    const need = ['implementation'];
    if (g.derived.length || g.roles?.length || g.constants.some((c) => guided.get(c.name)?.layer === 'semantic')) need.push('semantic');
    if (g.system === 'color' || g.constants.some((c) => guided.get(c.name)?.layer !== 'semantic')) need.push('primitive');
    for (const id of need) if (!ids.includes(id)) out.push(`${at}: declares no ${id} layer, which its tokens need (it declares ${ids.join(', ') || 'none'})`);
    for (const l of layers) {
      if (!LAYERS.includes(l.id)) out.push(`${at}: layer ${JSON.stringify(l.id)} is not one of ${LAYERS.join(', ')}`);
      if (!l.name || !l.what) out.push(`${at}: layer ${l.id} needs a name and a what`);
      if (!l.setBy?.length || l.setBy.some((s) => !['kit', 'page', 'nobody'].includes(s))) out.push(`${at}: layer ${l.id}: setBy is kit, page or nobody`);
      if (!l.readBy?.length || l.readBy.some((s) => !['tokens', 'components', 'pages'].includes(s))) out.push(`${at}: layer ${l.id}: readBy is tokens, components or pages`);
    }
    if (new Set(ids).size !== ids.length || ids.some((id, i) => i && LAYERS.indexOf(id) < LAYERS.indexOf(ids[i - 1]))) out.push(`${at}: layers repeat or are out of stack order (${ids.join(', ')})`);
    const mine = new Set(names(g)), seen = new Set();
    for (const guide of g.guidance ?? []) {
      const label = guide.tokens.join(', ');
      for (const t of guide.tokens) {
        if (!mine.has(t)) out.push(`${at}: guidance names ${t}, which is not a token of the group`);
        if (seen.has(t)) out.push(`${at}: ${t} has guidance twice`);
        seen.add(t);
      }
      if (!ids.includes(guide.layer) || guide.layer === 'implementation') out.push(`${at}: ${label}: layer ${JSON.stringify(guide.layer)} is not a token layer the group declares (${ids.filter((i) => i !== 'implementation').join(', ') || 'none'})`);
      if (guide.kind !== undefined && !TOKEN_KINDS.includes(guide.kind)) out.push(`${at}: ${label}: kind ${JSON.stringify(guide.kind)} is not one of tokens/manifest.ts TOKEN_KINDS`);
      if (guide.scales !== undefined && !['F', 'viewport', 'fixed', 'none'].includes(guide.scales)) out.push(`${at}: ${label}: scales is F, viewport, fixed or none`);
      if (['type', 'color'].includes(g.system) && guide.layer === 'semantic' && !(guide.what?.trim() && guide.use?.trim())) out.push(`${at}: ${label}: a semantic token of the ${g.system} system needs what and use`);
      for (const o of guide.on ?? []) if (!mine.has(o)) out.push(`${at}: ${label}: on names ${o}, which is not a token of the group`);
      for (const a of guide.avoid ?? []) if (!bySystem.get(g.system).has(a.instead)) out.push(`${at}: ${label}: avoid names ${a.instead} instead, which is no token of the ${g.system} system`);
      if (guide.decision !== undefined && !decisions.includes(guide.decision)) out.push(`${at}: ${label}: decision ${guide.decision} is not in docs/decisions.md`);
      if (guide.question !== undefined && !open.includes(guide.question)) out.push(`${at}: ${label}: question ${guide.question} is not open in docs/STATE.md`);
    }
    for (const name of GUIDED_BY_NAME) if (mine.has(name)) { const gd = guided.get(name); if (!(gd?.what?.trim() && gd?.use?.trim())) out.push(`${at}: ${name} needs a guidance entry with what and use`); }
    if (['type', 'color'].includes(g.system)) { const missing = [...mine].filter((n) => !seen.has(n)); if (missing.length) out.push(`${at}: no guidance for ${missing.join(', ')}: in the ${g.system} system every token has a layer`); }
    // L-052: in geometry and motion every token sits in one entry, and every entry says what it is, how to use it and what it scales with, since the catalog and the token sheets print them
    if (['geometry', 'motion'].includes(g.system) || g.id === 'materials') { // materials (L-067): printed as geometry and motion are, so held as they are
      const missing = [...mine].filter((n) => !seen.has(n));
      if (missing.length) out.push(`${at}: no guidance entry for ${missing.join(', ')}: in the ${g.system} system every token has one, with what, use and scales`);
      for (const guide of g.guidance ?? []) { const lack = ['what', 'use', 'scales'].filter((k) => !String(guide[k] ?? '').trim()); if (lack.length) out.push(`${at}: ${guide.tokens.join(', ')}: a ${g.system} guidance entry needs ${lack.join(', ')}`); }
    }
  }
  const all = new Set(groups.flatMap(names));
  for (const name of GUIDED_BY_NAME) if (!all.has(name)) out.push(`GUIDED_BY_NAME names ${name}, which is no token of any group`);
  return out;
}

/**
 * Colour: every `pairs` entry is a pair of `contrast` that names the token as fg or ground, and every pair is listed by its fg and its ground; both are roles (or the ring);
 * every role and the ring take part in a pair; the ground of each pair a token is the fg of is in its `on`, and each ground its `on` lists is the ground of such a pair, so `on` and the list say the same.
 * With `css` (color.css): the roles are the ones the stylesheet declares, both ways, and each custom property has the kind its name says
 * (`--color-*` a role, `--color-focus-ring` the ring, a step of a semantic scale (`SCALE_STEP`) an alias, `--type-font-*` a face); a name of another shape is held to having guidance only.
 */
export function colourPairProblems(group, css) {
  const out = [];
  const guide = guideOf(group);
  if (css !== undefined) {
    const declared = [...new Set([...stripComments(css).matchAll(/(?:^|[;{}\s])(--[\w-]+)\s*:/g)].map((m) => m[1]))];
    const kindOf = (n) => (n === '--color-focus-ring' ? 'ring' : /^--color-fill(-up|-down)?$/.test(n) ? 'fill' : SCALE_STEP.test(n) ? 'alias' : /^--color-/.test(n) ? 'role' : null);
    for (const n of declared) {
      const g = guide.get(n), want = kindOf(n);
      if (!g) out.push(`${n}: color.css declares it and the manifest has no guidance for it`);
      else if (want && g.kind !== want) out.push(`${n}: color.css declares it as ${want} (by its name), the manifest says kind ${g.kind}`);
    }
    for (const [t, g] of guide) if (['role', 'ring'].includes(g.kind) && !declared.includes(t)) out.push(`${t}: the manifest has it as a ${g.kind}; color.css does not declare it`);
  }
  const key = (p) => `${p.fg} on ${p.ground}`;
  const pairs = new Map((group.contrast ?? []).map((p) => [key(p), p]));
  for (const [t, g] of guide) {
    for (const k of g.pairs ?? []) {
      const p = pairs.get(k);
      if (!p) out.push(`${t}: pairs lists "${k}", which is not an entry of contrast`);
      else if (p.fg !== t && p.ground !== t) out.push(`${t}: pairs lists "${k}", which does not name it`);
      else if (p.fg === t && !(g.on ?? []).includes(p.ground)) out.push(`${t}: sits on ${p.ground} in "${k}", which its on does not list`);
    }
    for (const o of g.on ?? []) if (!pairs.has(`${t} on ${o}`)) out.push(`${t}: its on lists ${o}, and contrast has no pair "${t} on ${o}"`);
    // a role that is transparent on the root paints nothing there: what a surface sets it to is a role with pairs of its own (D245)
    if (['role', 'ring'].includes(g.kind) && !g.aliasOf && !(g.pairs ?? []).length && (group.constants ?? []).find((c) => c.name === t)?.default !== 'transparent') out.push(`${t}: a ${g.kind} with no pair of contrast`);
  }
  for (const [k, p] of pairs) for (const side of ['fg', 'ground']) {
    const g = guide.get(p[side]);
    if (g?.aliasOf) out.push(`contrast "${k}": its ${side} ${p[side]} is an old name of ${g.aliasOf}, kept until a bump: pair ${g.aliasOf}`);
    else if (!g || !['role', 'ring'].includes(g.kind)) out.push(`contrast "${k}": its ${side} ${p[side]} is not a role or the ring`);
    else if (!(g.pairs ?? []).includes(k)) out.push(`contrast "${k}": the pairs of ${p[side]} do not list it`);
  }
  return out;
}

/** The neutral steps of a rung's value, `light-dark(var(--color-neutral-L), var(--color-neutral-D))`: [L, D], or null for any other shape. */
const rungSteps = (v) => { const m = /^light-dark\(\s*var\(--color-neutral-(\d+)\)\s*,\s*var\(--color-neutral-(\d+)\)\s*\)$/.exec((v ?? '').trim()); return m ? [Number(m[1]), Number(m[2])] : null; };

/**
 * The taxonomy (D80, D81): role families, the surface ladder, the old names kept as aliases, the fills and the container levels' ties.
 * `groups` every token group; `schema` tokens/manifest.ts (ROLE_FAMILIES, SURFACE_RUNGS, CONTAINER_LEVELS).
 * Colour: every role, ring and fill names a family of the list, and nothing else does; each rung of SURFACE_RUNGS is the `rung` of exactly one role, `--color-<rung>`, of family ground,
 * whose value is two neutral steps, the light step never darker and the dark step never lighter going up the ladder (a tie is allowed: the source has nothing past step 1);
 * an `aliasOf` names a role that is no alias itself, and the alias's value is exactly `var(<aliasOf>)`; the fills are `--color-fill`, `--color-fill-up` and `--color-fill-down`, the page level's rung and the rungs one up and one down.
 * Levels: `containers` names each container level once, in the list's order, its rung one of the ladder or null, its edge a colour role of family line or null.
 */
export function taxonomyProblems(groups, { ROLE_FAMILIES, SURFACE_RUNGS, CONTAINER_LEVELS }) {
  const out = [];
  const color = groups.find((g) => g.id === 'color'), levels = groups.find((g) => g.id === 'levels');
  if (!color || !levels) return ['the colour or the levels group is missing'];
  const guide = guideOf(color), value = new Map(color.constants.map((c) => [c.name, c.default]));
  for (const g of color.guidance ?? []) {
    const label = g.tokens.join(', ');
    const needs = ['role', 'ring', 'fill'].includes(g.kind);
    if (needs && !ROLE_FAMILIES.includes(g.family)) out.push(`${label}: a ${g.kind} needs a family, one of ${ROLE_FAMILIES.join(', ')} (it has ${g.family ?? 'none'})`);
    if (!needs && g.family !== undefined) out.push(`${label}: only a role, the ring or a fill has a family`);
    if (g.rung !== undefined && !(SURFACE_RUNGS.includes(g.rung) && g.kind === 'role' && g.family === 'ground' && g.tokens.length === 1 && g.tokens[0] === `--color-${g.rung}`)) out.push(`${label}: rung ${g.rung} is a role of family ground named --color-<rung>, one of ${SURFACE_RUNGS.join(', ')}`);
    if (g.aliasOf !== undefined) {
      const target = guide.get(g.aliasOf);
      if (!target || target.kind !== 'role' || target.aliasOf) out.push(`${label}: aliasOf names ${g.aliasOf}, which is no role, or is an alias itself`);
      for (const t of g.tokens) if (value.get(t) !== `var(${g.aliasOf})`) out.push(`${t}: an alias of ${g.aliasOf} is exactly var(${g.aliasOf}), not ${value.get(t)}`);
      if ((g.pairs ?? []).length || (g.on ?? []).length) out.push(`${label}: an alias kept until a bump has no pairs or on of its own: ${g.aliasOf} has them`);
    }
  }
  let prev = null;
  for (const r of SURFACE_RUNGS) {
    const owners = (color.guidance ?? []).filter((g) => g.rung === r);
    if (owners.length !== 1) { out.push(`rung ${r}: ${owners.length} roles name it, the ladder needs exactly one (--color-${r})`); prev = null; continue; }
    const steps = rungSteps(value.get(`--color-${r}`));
    if (!steps) { out.push(`--color-${r}: a rung is light-dark(var(--color-neutral-L), var(--color-neutral-D)), not ${value.get(`--color-${r}`)}`); prev = null; continue; }
    if (prev && (steps[0] > prev[1][0] || steps[1] < prev[1][1])) out.push(`--color-${r} (light ${steps[0]}, dark ${steps[1]}) is darker than ${prev[0]} (light ${prev[1][0]}, dark ${prev[1][1]}): over is lighter in both schemes (D81)`);
    prev = [r, steps];
  }
  const fills = (color.guidance ?? []).filter((g) => g.kind === 'fill').flatMap((g) => g.tokens);
  if (fills.join() !== '--color-fill,--color-fill-up,--color-fill-down') out.push(`the fills are --color-fill, --color-fill-up and --color-fill-down, of kind fill (found ${fills.join(', ') || 'none'})`);
  const ties = levels.containers ?? [];
  if (ties.map((t) => t.level).join() !== CONTAINER_LEVELS.join()) out.push(`tokens/levels: containers names ${ties.map((t) => t.level).join(', ') || 'nothing'}; it names each container level once, in order: ${CONTAINER_LEVELS.join(', ')}`);
  for (const t of ties) {
    if (t.rung !== null && !SURFACE_RUNGS.includes(t.rung)) out.push(`tokens/levels: ${t.level}'s rung ${t.rung} is not a rung of the ladder`);
    if (t.edge !== null && guide.get(t.edge)?.family !== 'line') out.push(`tokens/levels: ${t.level}'s edge ${t.edge} is not a colour role of family line`);
    if (!t.note?.trim()) out.push(`tokens/levels: ${t.level} needs a note saying why`);
  }
  const page = ties.find((t) => t.level === 'page')?.rung, at = SURFACE_RUNGS.indexOf(page);
  if (at >= 0) {
    const want = { '--color-fill': page, '--color-fill-up': SURFACE_RUNGS[Math.min(at + 1, SURFACE_RUNGS.length - 1)], '--color-fill-down': SURFACE_RUNGS[Math.max(at - 1, 0)] };
    for (const [n, r] of Object.entries(want)) if (value.has(n) && value.get(n) !== `var(--color-${r})`) out.push(`${n} is ${value.get(n)} on the root; the page paints ${page}, so it is var(--color-${r})`);
  } else out.push('tokens/levels: the page level names no rung of the ladder');
  return out;
}

/** The surface rung a level paints, and the fills it sets for what sits in it: { fill, up, down } as role names, the ladder's ends held. Null for a level with no rung. */
export function fillsFor(level, levels, SURFACE_RUNGS) {
  const r = (levels.containers ?? []).find((t) => t.level === level)?.rung;
  const i = SURFACE_RUNGS.indexOf(r);
  if (i < 0) return null;
  return { fill: `--color-${r}`, up: `--color-${SURFACE_RUNGS[Math.min(i + 1, SURFACE_RUNGS.length - 1)]}`, down: `--color-${SURFACE_RUNGS[Math.max(i - 1, 0)]}` };
}

/** The declarations of each `.t-<id>` class in a stylesheet, merged in order: class → { property: value }. A selector list gives each class the block. */
export function typeClassRules(css) {
  const rules = {};
  for (const m of stripComments(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const decls = Object.fromEntries([...m[2].matchAll(/([\w-]+)\s*:\s*([^;]+)/g)].map((d) => [d[1], d[2].trim()]));
    for (const sel of m[1].split(',').map((s) => s.trim())) {
      const one = /^\.(t-[\w-]+)$/.exec(sel); // the bare class only: `.t-display.sm` sets only the size of the scale
      if (one) rules[one[1]] = { ...rules[one[1]], ...decls };
    }
  }
  return rules;
}
/** Every `t-*` class a stylesheet names, in any selector. */
export const typeClasses = (css) => [...new Set([...stripComments(css).matchAll(/\.(t-[\w-]+)/g)].map((m) => m[1]))];

/**
 * Type: roles and modifiers are the `.t-*` classes of type-roles.css, both ways; a role's size is a derived entry whose line it repeats; weight, tracking and face are what
 * type-roles.css and fonts.css set; its sizes at 14px are the model's; a modifier's `sets` is its class's declarations; each face's stack is the one its file declares,
 * its weights the ones fonts.css imports, and its usedBy the roles and modifiers that render in it with fonts.css; a role's size token is the one its class's `--_s` reads, its `lineHeight` is what `.ty` sets,
 * and a face's `declaredIn` file declares its token (or, with none, its family). A role's or modifier's `elements` is judgement: no stylesheet says where a class is used.
 * `css` is { roles, fonts, reset, color } (stylesheet texts), `body` the --type-font-body default.
 */
export function typeRoleProblems(group, css, body) {
  const out = [];
  const roles = group.roles ?? [], mods = group.modifiers ?? [], faces = group.faces ?? [];
  if (roles.length !== 6) out.push(`type: ${roles.length} roles, the model has six`);
  const plain = typeClassRules(css.roles), fonts = typeClassRules(css.fonts);
  const listed = [...roles, ...mods].map((r) => r.class), inCss = typeClasses(css.roles);
  for (const c of inCss) if (!listed.includes(c)) out.push(`type-roles.css has .${c}, which is no role or modifier of the manifest`);
  for (const c of listed) if (!inCss.includes(c)) out.push(`the manifest's ${c} is not a class of type-roles.css`);
  const faceByToken = new Map(faces.filter((f) => f.token).map((f) => [f.token, f.id]));
  const faceOf = (cls, fallback) => { const v = /^var\(\s*(--[\w-]+)/.exec(fonts[cls]?.['font-family'] ?? '')?.[1]; return v ? faceByToken.get(v) ?? `a face of ${v}` : fallback; };
  const bodyFace = faceByToken.get('--type-font-body');
  const ty = /(?:^|[}\s])\.ty\s*\{([^{}]*)\}/.exec(stripComments(css.roles))?.[1] ?? '';
  const tyLine = /line-height\s*:\s*calc\(\s*var\(--_s\)\s*\+\s*var\(--type-leading\)\s*\)\s*(;|$)/.test(ty);
  for (const r of roles) {
    const d = group.derived.find((x) => x.name === r.size?.token);
    if (!d) out.push(`${r.id}: its size ${r.size?.token} is not a derived entry`);
    else if (d.line !== r.size.line) out.push(`${r.id}: its line is ${r.size.line}, ${d.name}'s is ${d.line}`);
    const w = plain[r.class]?.['font-weight'] ?? '400', wf = fonts[r.class]?.['font-weight'] ?? w;
    if (r.weight?.plain !== w || r.weight?.fonts !== wf) out.push(`${r.id}: weight ${JSON.stringify(r.weight)}, the stylesheets give ${w} without fonts.css and ${wf} with it`);
    if ((r.tracking ?? null) !== (plain[r.class]?.['letter-spacing'] ?? null)) out.push(`${r.id}: tracking ${r.tracking ?? 'none'}, type-roles.css sets ${plain[r.class]?.['letter-spacing'] ?? 'none'}`);
    const reads = /^var\(\s*(--[\w-]+)\s*\)$/.exec(plain[r.class]?.['--_s'] ?? '')?.[1];
    if (r.size?.token !== reads) out.push(`${r.id}: its size token is ${r.size?.token}, type-roles.css has .${r.class} read ${reads ?? 'none'} in --_s`);
    const made = tyLine && !plain[r.class]?.['line-height'] ? 'size + leading' : null;
    if (r.lineHeight !== made) out.push(`${r.id}: lineHeight ${JSON.stringify(r.lineHeight)}, type-roles.css makes ${JSON.stringify(made)} (\`.ty\` sets calc(var(--_s) + var(--type-leading)) and the class sets no line height)`);
    if (r.face?.plain !== bodyFace || r.face?.fonts !== faceOf(r.class, bodyFace)) out.push(`${r.id}: face ${JSON.stringify(r.face)}, the stylesheets give ${bodyFace} without fonts.css and ${faceOf(r.class, bodyFace)} with it`);
    for (const [k, F] of [['sm', 12], ['md', 14], ['lg', 16]]) if (r.sizes?.[k] !== roleSizes(F)[r.id]) out.push(`${r.id}: ${k} at 14px is ${r.sizes?.[k]}, the model gives ${roleSizes(F)[r.id]}`);
    for (const a of r.avoid ?? []) if (![...roles, ...mods].some((x) => x.id === a.instead)) out.push(`${r.id}: avoid names ${a.instead} instead, which is no role or modifier`);
  }
  if (roles.filter((r) => r.tierMultiplied).map((r) => r.id).join() !== 'display') out.push('type: Display, and only Display, is tierMultiplied');
  for (const m of mods) {
    const p = plain[m.class] ?? {};
    const want = { color: p.color, weight: p['font-weight'], tracking: p['letter-spacing'], transform: p['text-transform'], face: faceOf(m.class, undefined) };
    for (const [k, v] of Object.entries(want)) if ((m.sets?.[k] ?? undefined) !== v) out.push(`${m.id}: sets.${k} is ${m.sets?.[k] ?? 'unset'}, the stylesheets give ${v ?? 'unset'}`);
    for (const id of m.on ?? []) if (!roles.some((r) => r.id === id)) out.push(`${m.id}: on names ${id}, which is no role`);
    for (const a of m.avoid ?? []) if (![...roles, ...mods].some((x) => x.id === a.instead)) out.push(`${m.id}: avoid names ${a.instead} instead, which is no role or modifier`);
  }
  const rootDecl = (text, name) => new RegExp(`${name}\\s*:\\s*([^;]+);`).exec(stripComments(text))?.[1].trim();
  const imported = /@import url\("([^"]+)"\)/.exec(css.fonts)?.[1] ?? '';
  const weightsOf = (family) => { const m = new RegExp(`family=${family.replaceAll(' ', '\\+')}:wght@([\\d;]+)`).exec(imported); return m ? m[1].split(';').map(Number) : []; };
  const fileOf = { 'tokens/color/color.css': css.color, 'tokens/type/type.css': css.type, 'tokens/fonts.css': css.fonts, 'tokens/reset.css': css.reset };
  for (const f of faces) {
    const file = fileOf[f.declaredIn];
    if (file === undefined) out.push(`face ${f.id}: declaredIn ${f.declaredIn} is not a file the check reads (${Object.keys(fileOf).join(', ')})`);
    else if (f.token ? !new RegExp(`(^|[;{}\\s])${f.token}\\s*:`).test(stripComments(file)) : !stripComments(file).includes(f.family)) out.push(`face ${f.id}: ${f.declaredIn} does not declare ${f.token ?? f.family}`);
    const declared = f.token === '--type-font-body' ? body : f.token ? rootDecl(css.fonts, f.token) : /var\(--type-font-body,\s*([^)]+)\)/.exec(css.reset)?.[1].trim();
    if (f.family !== declared) out.push(`face ${f.id}: family ${f.family}, its file declares ${declared}`);
    const first = /^"?([^",]+)/.exec(f.family)?.[1];
    if (JSON.stringify(f.weights) !== JSON.stringify(f.token ? weightsOf(first) : [])) out.push(`face ${f.id}: weights ${JSON.stringify(f.weights)}, fonts.css imports ${JSON.stringify(weightsOf(first))}`);
    const users = [...roles.filter((r) => r.face?.fonts === f.id), ...mods.filter((m) => m.sets?.face === f.id)].map((x) => x.id);
    if (JSON.stringify([...f.usedBy].sort()) !== JSON.stringify(users.sort())) out.push(`face ${f.id}: usedBy ${f.usedBy.join(', ') || 'none'}, the roles and modifiers say ${users.join(', ') || 'none'}`);
  }
  return out;
}

/** A CSS escape in a name, decoded: `\61 ccent` is `accent`, `\-` is `-`. */
const unescape = (css) => css.replace(/\\([0-9a-fA-F]{1,6})\s?|\\([^\n])/g, (_, hex, ch) => (hex ? String.fromCodePoint(Math.min(parseInt(hex, 16) || 0xfffd, 0x10ffff)) : ch));

/**
 * Kit stylesheets (components, patterns, blocks and shells) that read or set a colour alias or a scale step: [file, name, 'reads' | 'sets'][]. `files` is [path, text][], `steps` every name of tokens.palettes.css.
 * A CSS escape in the name is decoded first. Pages (demo/, site/) are not held to this: they may read an alias.
 */
export function aliasReads(files, steps) {
  const step = new Set(steps);
  const out = [];
  const isAlias = (n) => SCALE_STEP.test(n) || step.has(n);
  for (const [f, text] of files) {
    const css = unescape(stripComments(text));
    for (const m of css.matchAll(/var\(\s*(--[\w-]+)/gi)) { const n = m[1].toLowerCase(); if (isAlias(n)) out.push([f, n, 'reads']); }
    for (const m of css.matchAll(/(?:^|[;{}\s])(--[\w-]+)\s*:/g)) { const n = m[1].toLowerCase(); if (isAlias(n)) out.push([f, n, 'sets']); }
  }
  return out;
}

/** The properties that draw a text or a mark in a colour, and the ones that draw a ground, for the role-pairing rule. A border, an outline and a shadow are neither: see `rolePairProblems`. */
export const MARK_PROPS = ['color', 'fill', 'stroke', 'caret-color', 'text-decoration-color', '-webkit-text-fill-color'];
export const GROUND_PROPS = ['background', 'background-color'];
/** The var() calls at the top of a value, each { name, fallback }: a var() inside another's fallback is that fallback's, read only when the outer name is not set. Any case, white space after `var(`. */
function topVars(value) {
  const out = [];
  const re = /(?<![\w-])var\(/gi;
  let m;
  while ((m = re.exec(value))) {
    let depth = 1, j = m.index + 4, comma = -1;
    for (; j < value.length && depth; j++) { const ch = value[j]; if (ch === '(') depth++; else if (ch === ')') depth--; else if (ch === ',' && depth === 1 && comma < 0) comma = j; }
    const end = depth ? j : j - 1;
    out.push({ name: value.slice(m.index + 4, comma < 0 ? end : comma).trim(), fallback: comma < 0 ? null : value.slice(comma + 1, end) });
    re.lastIndex = j;
  }
  return out;
}

/**
 * Role pairing (D62): no contrast is measured, since a page may swap the colours under the roles; what holds is that the kit draws a role only on a ground the colour manifest pairs it with.
 * `items` is [{ name, css: [text] }] (`readItems()`: every component, pattern, block and shell, a private component's sheets with its owner's), `group` the colour manifest, `rules` a parser
 * of a comment-free stylesheet into [{ selector, decls: [[property, value]] }] (check.mjs's `cssRules`). A name is resolved through every declaration of it in the item's stylesheets (all of
 * them: a private name a state redeclares gives each value), else through its fallback; a role or the ring ends the chain. One declaration block is judged when it sets both a ground
 * (MARK_PROPS, GROUND_PROPS) from a role and a text or mark colour from a role: each such colour on each such ground must be a pair of `contrast`.
 * It cannot see a ground set by another block or an ancestor (most text sits on an inherited ground), a border, outline or shadow, a role drawn as a `background` that is itself a mark (a radio's dot),
 * a state that combines two blocks (a pressed primary button), a read in a script or an inline style, or a page's own stylesheet. Returns { judged, items, problems }.
 */
export function rolePairProblems(items, group, rules) {
  const roles = new Set((group.guidance ?? []).filter((g) => ['role', 'ring'].includes(g.kind)).flatMap((g) => g.tokens));
  const allowed = new Set((group.contrast ?? []).map((p) => `${p.fg} on ${p.ground}`));
  const problems = [];
  let judged = 0, seenItems = 0;
  for (const it of items) {
    const rs = it.css.flatMap((t) => rules(unescape(stripComments(t)))).filter((r) => r.selector && !r.selector.startsWith('@'));
    const defs = new Map();
    for (const r of rs) for (const [p, v] of r.decls) if (p.startsWith('--')) defs.set(p, [...(defs.get(p) ?? []), v]);
    const resolve = (value, seen) => topVars(value).flatMap((c) => roles.has(c.name) ? [c.name]
      : defs.has(c.name) && !seen.includes(c.name) ? defs.get(c.name).flatMap((v) => resolve(v, [...seen, c.name]))
      : c.fallback !== null ? resolve(c.fallback, seen) : []);
    let mine = 0;
    for (const r of rs) {
      const grounds = new Set(), marks = [];
      for (const [p, v] of r.decls) {
        const prop = p.startsWith('--') ? p : p.toLowerCase();
        if (GROUND_PROPS.includes(prop)) for (const x of resolve(v, [])) grounds.add(x);
        else if (MARK_PROPS.includes(prop)) for (const x of resolve(v, [])) marks.push([x, prop]);
      }
      if (!grounds.size || !marks.length) continue;
      mine++;
      for (const [fg, prop] of marks) for (const ground of grounds) if (!allowed.has(`${fg} on ${ground}`)) problems.push(`${it.name} { ${r.selector} }: ${fg} (${prop}) on ${ground}, which the colour manifest's contrast list does not pair: draw a role the list pairs with that ground, or add the pair with the user`);
    }
    judged += mine; if (mine) seenItems++;
  }
  return { judged, items: seenItems, problems: [...new Set(problems)] };
}

const KEYS = ['id', 'prefLabel', 'altLabel', 'hiddenLabel', 'definition', 'scopeNote', 'excludes', 'broader', 'narrower', 'related', 'scheme', 'evidence', 'deprecated', 'replacedBy', 'schema', 'rename'];
const norm = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();
/**
 * docs/vocabulary.json is well formed: known keys; ids unique and lowercase-hyphenated; a definition, a declared scheme and evidence on each; every link names an id;
 * no label accepted (prefLabel or altLabel) by two concepts, and no retired label equal to another's accepted one; `replacedBy` names a concept;
 * every evidence path exists, its line is in the file, and that line shows the term (its text holds the prefLabel, an altLabel or a retired label, in any case).
 * `lines(path)` is the lines of a file, or null when it does not exist.
 */
export function vocabularyProblems(doc, lines) {
  const out = [];
  const cs = doc?.concepts;
  if (!Array.isArray(cs) || !Array.isArray(doc.schemes)) return ['it needs schemes and concepts'];
  const ids = cs.map((c) => c.id), schemes = doc.schemes.map((s) => s.id);
  const accepted = new Map();
  for (const c of cs) {
    for (const k of Object.keys(c)) if (!KEYS.includes(k)) out.push(`${c.id}: unknown field ${k}`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.id ?? '')) out.push(`${JSON.stringify(c.id)}: an id is lowercase words joined by hyphens`);
    if (ids.filter((i) => i === c.id).length > 1) out.push(`${c.id}: the id is used twice`);
    if (!c.prefLabel?.trim() || !c.definition?.trim()) out.push(`${c.id}: needs a prefLabel and a definition`);
    if (!schemes.includes(c.scheme)) out.push(`${c.id}: scheme ${c.scheme} is not declared`);
    if (!c.evidence?.length) out.push(`${c.id}: needs evidence`);
    for (const k of ['broader', 'narrower', 'related']) for (const id of c[k] ?? []) if (!ids.includes(id)) out.push(`${c.id}: ${k} names ${id}, which is no concept`);
    for (const l of [c.prefLabel, ...(c.altLabel ?? [])].filter(Boolean)) { const n = norm(l); if (accepted.has(n) && accepted.get(n) !== c.id) out.push(`the label "${l}" is accepted by ${accepted.get(n)} and ${c.id}`); accepted.set(n, c.id); }
    for (const e of c.evidence ?? []) {
      const [, path, line] = /^([^:\s]+)(?::(\d+))?$/.exec(e) ?? [];
      if (!path) { out.push(`${c.id}: evidence "${e}" is not a path or path:line`); continue; }
      const text = lines(path);
      if (text === null) out.push(`${c.id}: evidence ${path} does not exist`);
      else {
        // The term must be in the file. The line number is a hint for a reader and is not held: a rule tied to a line goes red on every edit above it.
        const labels = [c.prefLabel, ...(c.altLabel ?? []), ...(c.hiddenLabel ?? [])].filter(Boolean).map((l) => l.toLowerCase());
        const whole = text.join('\n').toLowerCase();
        if (!labels.some((l) => whole.includes(l))) out.push(`${c.id}: evidence ${e}: the file shows none of ${labels.map((l) => `"${l}"`).join(', ')}`);
      }
    }
    for (const id of [].concat(c.replacedBy ?? [])) if (!ids.includes(id)) out.push(`${c.id}: replacedBy names ${id}, which is no concept`);
    // A rename in use carries each touch's count today; a done one the counts before and after it, which nothing recounts.
    const inUse = (r) => r.status === 'in use, to be renamed' && r.touches?.every((t) => t.query && t.pattern && Number.isInteger(t.total));
    const done = (r) => r.status === 'done' && r.touches?.every((t) => t.query && t.pattern && Number.isInteger(t.before?.total) && Number.isInteger(t.after?.total));
    if (c.rename && !(c.rename.from && c.rename.to && (inUse(c.rename) || done(c.rename)))) out.push(`${c.id}: a rename needs from, to, and either status "in use, to be renamed" with touches of query, pattern and total, or status "done" with touches of query, pattern, before and after`);
  }
  for (const c of cs) for (const l of c.hiddenLabel ?? []) { const owner = accepted.get(norm(l)); if (owner && owner !== c.id) out.push(`${c.id}: the retired label "${l}" is accepted by ${owner}`); }
  return out;
}

/**
 * A rename's touches against the counter. `counted` is `countRenames()` of scripts/rename-counts.mjs: query → { pattern, total, files, byFolder }.
 * A touch whose query is unknown, or whose pattern is not the query's, cannot be counted at all, in use or done: that fails (`renameProblems`).
 * A rename in use whose figures differ from the recount is drift (`renameDrift`), printed as `stale` with the new figures to write. A done rename keeps its query and pattern, held as above, and its figures are not recounted: the retired label stays in history the rename left alone.
 */
export function renameProblems(doc, counted) {
  const out = [];
  for (const c of doc?.concepts ?? []) for (const t of c.rename?.touches ?? []) {
    const now = counted[t.query];
    if (!now) out.push(`${c.id}: rename query "${t.query}" is none of scripts/rename-counts.mjs; name one of its QUERIES`);
    else if (t.pattern !== now.pattern) out.push(`${c.id}: "${t.query}" has pattern ${t.pattern}, the query's is ${now.pattern}; write the query's pattern`);
  }
  return out;
}

export function renameDrift(doc, counted) {
  const out = [];
  for (const c of doc?.concepts ?? []) for (const t of c.rename?.touches ?? []) {
    const now = counted[t.query];
    if (!now || t.pattern !== now.pattern || c.rename.status === 'done') continue;
    if (t.total !== now.total || t.files !== now.files || JSON.stringify(t.byFolder) !== JSON.stringify(now.byFolder)) out.push(`${c.id}: "${t.query}" counts have moved: the file says ${t.total} in ${t.files} files, the tree has ${now.total} in ${now.files} files, ${JSON.stringify(now.byFolder)}`);
  }
  return out;
}

/**
 * Every field and closed value a concept's `schema` names is in the schema file it names: `Type.field` is a field of `export type Type` there (or `Type` alone, the type), and each value is a quoted literal of the file.
 * `texts` maps tokens/manifest.ts and kit/manifest.ts to their text.
 */
export function vocabularyClosure(doc, texts) {
  const out = [];
  for (const c of doc?.concepts ?? []) for (const s of c.schema ?? []) {
    const text = texts[s.file];
    if (text === undefined) { out.push(`${c.id}: schema names ${s.file}; a term names a field of tokens/manifest.ts or kit/manifest.ts`); continue; }
    const [type, ...path] = s.field.split('.');
    const start = text.search(new RegExp(`export type ${type}\\b`));
    if (start < 0) { out.push(`${c.id}: ${s.file} has no type ${type}`); continue; }
    const end = text.indexOf('\nexport ', start + 1);
    const body = text.slice(start, end < 0 ? undefined : end);
    const field = path.at(-1);
    if (field && !new RegExp(`\\b${field}\\??:`).test(body)) out.push(`${c.id}: ${s.file} ${type} has no field ${field}`);
    for (const v of s.values ?? []) if (!text.includes(`'${v}'`)) out.push(`${c.id}: ${s.file} has no value '${v}' (${s.field})`);
  }
  return out;
}

/**
 * The word rules (D80, docs/vocabulary.json's comment), where a word can be found mechanically. `texts` is [[where, text]]: entry files and manifests' `what` sentences.
 * A phrase that gives "tier" to the token stack, "level" to a shadow's height, or "layer" to a ground or a height fails; so does a value shared by two of the six closed axes,
 * or a relief or an elevation that takes a word another axis or the kit uses (ground, field, level, layer, raised, overlay, popup). It cannot read meaning: a bare "layer",
 * "level" or "tier" in prose passes, and so does the work stack's bare "layer" outside docs/loops/stack/, and the component kinds that share a word with the container levels.
 */
export const WORD_RULES = [
  [/\btiers? of the token stack\b|\btoken tiers?\b/i, '"tier" is a space tier only: the token stack has layers'],
  [/\b(?:elevation|shadow|depth|z)[ -]levels?\b|\blevels? of (?:elevation|shadow|depth)\b/i, '"level" is a container level only: a shadow\'s height is an elevation'],
  [/\b(?:surface|depth|elevation|ground)[ -]layers?\b|\blayer-0\d\b/i, '"layer" never names a ground or a height: a ground is a surface rung, a height an elevation'],
];
/**
 * The work stack's word (D80, L-067): in the texts given (the entry files that describe the stack, and scripts/stack.mjs's comments and messages), every "layer" takes its compound.
 * It passes after one of LAYER_COMPOUNDS ("stack layer", "kit layer", "cascade layer", "top-layer"), after `@`, before "of the stack" or "of the token stack", inside a code span, or quoted ("layer").
 * Anything else is a bare "layer", which the work stack's unit, a kit layer and a token layer all once wrote. Returns problems, each with its context.
 */
export const LAYER_COMPOUNDS = ['stack', 'kit', 'token', 'cascade', 'top', 'shadow', 'contact', 'key', 'far', 'inset', 'primitive', 'semantic', 'implementation'];
export function bareLayerProblems(texts) {
  const out = [];
  for (const [where, raw] of texts) {
    const text = String(raw ?? '').replace(/`[^`\n]*`/g, (m) => ' '.repeat(m.length)).replace(/"layers?"/gi, (m) => ' '.repeat(m.length));
    for (const m of text.matchAll(/\blayers?\b/gi)) {
      const before = text.slice(Math.max(0, m.index - 40), m.index), after = text.slice(m.index + m[0].length, m.index + m[0].length + 30);
      if (/@$/.test(before)) continue;
      const prev = /([A-Za-z]+)'?s?[\s-]+$/.exec(before)?.[1]?.toLowerCase();
      if (prev && LAYER_COMPOUNDS.includes(prev)) continue;
      if (/^\s+of the (?:token )?stack\b/i.test(after)) continue;
      const line = text.slice(0, m.index).split('\n').length;
      out.push(`${where}:${line}: "…${before.split('\n').at(-1).slice(-24)}${m[0]}${after.split('\n')[0].slice(0, 16)}…": a bare "layer"; write its compound (a stack layer, a kit layer, a token layer, a cascade layer; D80)`);
    }
  }
  return out;
}
/**
 * The text of a script the word rules read (L-067): its comments and the text of its string and template literals, each at its own place, with its code and a template's
 * interpolations blanked to spaces (newlines kept, so a problem's line is the source's). `q.layers` is code and is not read. A small scanner: it knows comments, quotes and
 * nested templates, not regular expression literals.
 */
export function scriptWords(source) {
  const src = String(source), out = src.replace(/[^\n]/g, ' ').split('');
  const keep = (a, b) => { for (let k = a; k < b; k++) out[k] = src[k] === '`' ? ' ' : src[k]; };
  const stack = []; // 'tpl' inside a template's text, a number: the brace depth of code inside an interpolation
  let i = 0;
  const inTemplate = () => stack.at(-1) === 'tpl';
  while (i < src.length) {
    const c = src[i], d = src[i + 1];
    if (inTemplate()) {
      if (c === '\\') { keep(i, i + 2); i += 2; continue; }
      if (c === '`') { stack.pop(); i++; continue; }
      if (c === '$' && d === '{') { stack.push(0); i += 2; continue; }
      keep(i, i + 1); i++; continue;
    }
    if (c === '/' && d === '/') { const e = src.indexOf('\n', i); const end = e < 0 ? src.length : e; keep(i, end); i = end; continue; }
    if (c === '/' && d === '*') { const e = src.indexOf('*/', i + 2); const end = e < 0 ? src.length : e + 2; keep(i, end); i = end; continue; }
    if (c === "'" || c === '"') { let k = i + 1; while (k < src.length && src[k] !== c && src[k] !== '\n') k += src[k] === '\\' ? 2 : 1; keep(i + 1, k); i = k + 1; continue; }
    if (c === '`') { stack.push('tpl'); i++; continue; }
    if (typeof stack.at(-1) === 'number') {
      if (c === '{') stack[stack.length - 1]++;
      else if (c === '}') { if (stack.at(-1) === 0) { stack.pop(); i++; continue; } stack[stack.length - 1]--; }
    }
    i++;
  }
  return out.join('');
}
export function wordRuleProblems(texts, { ROLE_FAMILIES, SURFACE_RUNGS, CONTAINER_LEVELS, RELIEFS, ELEVATIONS, MATERIALS }) {
  const out = [];
  for (const [where, text] of texts) for (const [re, why] of WORD_RULES) {
    const m = re.exec(text ?? '');
    if (m) out.push(`${where}: "${m[0]}": ${why}`);
  }
  const axes = { 'role family': ROLE_FAMILIES, 'surface rung': SURFACE_RUNGS, 'container level': CONTAINER_LEVELS, relief: RELIEFS, elevation: ELEVATIONS, material: MATERIALS };
  const owner = new Map();
  for (const [axis, list] of Object.entries(axes)) for (const value of list ?? []) {
    if (owner.has(value)) out.push(`"${value}" is a value of both ${owner.get(value)} and ${axis}: one meaning per word`);
    else owner.set(value, axis);
  }
  for (const [axis, list] of [['relief', RELIEFS], ['elevation', ELEVATIONS]]) for (const value of list ?? []) if (['ground', 'field', 'level', 'layer', 'raised', 'overlay', 'popup'].includes(value)) out.push(`the ${axis} "${value}" takes a word another axis or the kit uses`);
  return out;
}

/** A value split at its top-level comma when it is `light-dark(a, b)`: [a, b]; any other value is [value]. */
const lightDark = (v) => {
  const m = /^light-dark\(([\s\S]*)\)$/.exec(v.trim());
  if (!m) return [v.trim()];
  let d = 0;
  for (let i = 0; i < m[1].length; i++) { const ch = m[1][i]; if (ch === '(') d++; else if (ch === ')') d--; else if (ch === ',' && !d) return [m[1].slice(0, i).trim(), m[1].slice(i + 1).trim()]; }
  return [m[1].trim()];
};
/**
 * Colour passed through (D74): each expectation [name, light, dark] holds when `css` declares the name as `light-dark(light, dark)`, or as `light` alone when dark is null,
 * each side exactly the source file's `css` string. The caller builds the expectations from the source files, never from the build's output. Returns problems.
 */
export function colourSourceProblems(css, expected, file) {
  const decl = new Map([...stripComments(css).matchAll(/(?:^|[;{\s])(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  const out = [];
  for (const [name, light, dark] of expected) {
    const v = decl.get(name);
    if (v === undefined) { out.push(`${file}: ${name} is not declared`); continue; }
    const got = lightDark(v);
    if (dark === null ? !(got.length === 1 && got[0] === light) : !(got.length === 2 && got[0] === light && got[1] === dark)) out.push(`${file}: ${name} is ${v}, the source says ${dark === null ? light : `light-dark(${light}, ${dark})`}`);
  }
  return out;
}

/** A length line as the manifests write it, `2F - 8`, `F`, `-0.5F + 3`, `3`: { a, b }, or null when it is not one plain line (a floor, a fraction over a sum). */
export const parseLine = (line) => {
  const m = /^\s*(?:([+-]?\s*\d*\.?\d*)\s*F)?\s*(?:([+-])?\s*(\d+\.?\d*))?\s*$/.exec(String(line ?? ''));
  if (!m || (m[1] === undefined && m[3] === undefined)) return null;
  const a = m[1] === undefined ? 0 : (/^[+-]?\s*$/.test(m[1]) ? (m[1].includes('-') ? -1 : 1) : Number(m[1].replace(/\s/g, '')));
  const b = m[3] === undefined ? 0 : (m[2] === '-' ? -1 : 1) * Number(m[3]);
  return Number.isFinite(a) && Number.isFinite(b) ? { a, b } : null;
};
/** The top-level comma-separated parts of a CSS value: `a, rgb(1, 2), b` → three. */
export const topLevel = (value) => { const out = []; let d = 0, cur = ''; for (const ch of String(value)) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; };

/**
 * "Do not round" for a group whose lengths are generated (the elevation group, L-061), with the one exception of D82: a shadow is paint and may be fractional.
 * A derived token whose guidance kind is `shadow` is skipped for wholeness, but each of its lengths must still be a line in F: `0` or `calc(<number> * var(--control-margin))`, a multiple of M; `none` is a shadow too.
 * Any other derived token must carry a plain `line` (aF + b) that is whole at each of `sizes`; one without a line cannot be held and fails.
 */
export function wholeProblems(group, sizes = [10, 14, 22]) {
  const out = [], guide = guideOf(group);
  for (const d of group.derived ?? []) {
    const kind = guide.get(d.name)?.kind;
    if (kind === 'shadow') {
      if (d.formula === 'none') continue;
      for (const [i, layer] of topLevel(d.formula).entries()) {
        const lengths = layer.replace(/light-dark\([\s\S]*\)$/, '').replace(/^inset\s+/, '').match(/calc\([^()]*\(--[\w-]+\)\)|calc\([^()]*\)|\S+/g) ?? [];
        const bad = lengths.filter((l) => l !== '0' && !/^calc\(-?\d*\.?\d+(e-?\d+)? \* var\(--control-margin\)\)$/.test(l));
        if (bad.length) out.push(`${d.name}, layer ${i + 1}: ${bad.join(' ')} is not a multiple of M: a shadow's lengths may be fractional (D82), but each is a line in F, calc(<number> * var(--control-margin))`);
      }
      continue;
    }
    const line = parseLine(d.line);
    if (!line) { out.push(`${d.name}: not a shadow, and its line ${JSON.stringify(d.line ?? null)} is not a plain aF + b, so it cannot be held whole: give it one, or a guidance kind of shadow if it is one (D82)`); continue; }
    const off = sizes.map((F) => [F, line.a * F + line.b]).filter(([, v]) => Math.abs(v - Math.round(v)) > 1e-9);
    if (off.length) out.push(`${d.name} is ${off.map(([F, v]) => `${v}px at ${F}px`).join(', ')}: not a shadow, so a fractional pixel means a constant is wrong (Do not round)`);
  }
  return out;
}

/**
 * The casts are generated, never typed (L-061): the group stylesheet's derived block declares nothing, and the built geometry file declares each generated cast exactly as `casts` (elevationCasts over the constants) gives it, once.
 * `raw` is the derived block of tokens/elevation/elevation.css, `built` the text of tokens/tokens.geometry.css, `casts` [{ name, formula, layers }]. Also: h0 is none and each cast's layer count is what the formula holds.
 */
export function elevationProblems({ raw, built, casts }) {
  const out = [];
  const typed = [...stripComments(raw).matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]);
  if (typed.length) out.push(`tokens/elevation/elevation.css types ${typed.join(', ')} in its derived block: the casts are generated by scripts/theme.mjs (elevationCasts), so the block holds only its comment`);
  const decls = [...stripComments(built).matchAll(/(?:^|[;{\s])(--elevation-(?:h\d|inset-\d))\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]);
  for (const c of casts) {
    const found = decls.filter(([n]) => n === c.name);
    if (found.length !== 1) out.push(`tokens/tokens.geometry.css declares ${c.name} ${found.length} times, not once: run npm run build`);
    else if (found[0][1] !== c.formula) out.push(`tokens/tokens.geometry.css: ${c.name} is not what elevationCasts gives for the constants: never edit the generated file; change the constants and run npm run build`);
    const count = c.formula === 'none' ? 0 : topLevel(c.formula).length;
    if (count !== c.layers) out.push(`${c.name}: its formula holds ${count} layers, the generator says ${c.layers}`);
  }
  for (const [n] of decls) if (!casts.some((c) => c.name === n)) out.push(`tokens/tokens.geometry.css declares ${n}, which the generator does not make`);
  if (casts.find((c) => c.name === '--elevation-h0')?.formula !== 'none') out.push('--elevation-h0 is not none: h0 casts no shadow');
  return out;
}

/** The aspects a relief role names, in the order a manifest lists them. */
export const RELIEF_ASPECTS = ['ground', 'ground-hover', 'face', 'face-dark', 'edge', 'edge-hover', 'lit', 'shade', 'blend', 'solid-edge', 'solid-lit', 'solid-shade', 'solid-shadow', 'shadow', 'filter'];
/**
 * Materials (L-062, D77, D80): `css` is tokens/materials/materials.css, `group` its manifest, `schema` { RELIEFS, MATERIALS } from tokens/manifest.ts.
 * Every relief role is `--materials-relief-<relief>-<aspect>`, a relief of RELIEFS and an aspect of RELIEF_ASPECTS, `initial` on the root (unset: a surface's own value). After the `/* rules *\/` comment
 * each material of MATERIALS has exactly one block `@scope ([data-material="<id>"]) to ([data-material])` holding one rule on `:scope, .scope, ui-tier`, which sets every relief role once and
 * nothing else (no rung, no fill, no length, no property a box is laid out by), and Flat sets each to initial. Then one block for an engine with no border-area (L-118, D90): the lit materials'
 * edges in two tones, lit shade shade lit, and no blend. A material sets a relief's lit, shade and blend or none of them; with them its edge is transparent and no shadow of it (nor the well of a
 * flush part) is a line inside the edge, an inset layer with no blur: the rim is the one stroke. Nothing else follows the comment. Returns problems.
 */
export function materialProblems(css, group, { RELIEFS, MATERIALS }) {
  const out = [];
  const roles = group.constants.filter((c) => c.name.startsWith('--materials-relief-'));
  for (const c of roles) {
    const m = /^--materials-relief-([a-z]+)-([a-z]+(?:-[a-z]+)?)$/.exec(c.name);
    if (!m || !RELIEFS.includes(m[1]) || !RELIEF_ASPECTS.includes(m[2])) out.push(`${c.name}: a relief role is --materials-relief-<relief>-<aspect>, a relief of ${RELIEFS.join(', ')} and an aspect of ${RELIEF_ASPECTS.join(', ')}`);
    if (c.default !== 'initial') out.push(`${c.name} is ${c.default} on the root: a relief role is initial there, so a surface keeps its own value with no material (Flat)`);
  }
  if (!roles.length) out.push('the group declares no relief role');
  const at = css.indexOf('\n/* rules */\n');
  if (at < 0) return [...out, 'materials.css has no `/* rules */` comment before its material scopes'];
  let rest = stripComments(css.slice(at + 13));
  const seen = [], lit = new Map();
  // The two-tone block, for an engine with no border-area, taken out before the materials' own scopes are read.
  const two = [...rest.matchAll(/@supports\s+not\s+\(\s*background-clip\s*:\s*border-area\s*\)\s*\{\s*@scope\s*\(([^)]*)\)\s*to\s*\(([^)]*)\)\s*\{\s*([^{}]*?)\s*\{([^{}]*)\}\s*\}\s*\}/g)];
  for (const t of two) rest = rest.replace(t[0], '');
  // The reduced-transparency block: every material that filters its backdrop, made solid. Taken out too.
  const solid = [...rest.matchAll(/@media\s+\(\s*prefers-reduced-transparency\s*:\s*reduce\s*\)\s*\{\s*@scope\s*\(([^)]*)\)\s*to\s*\(([^)]*)\)\s*\{\s*([^{}]*?)\s*\{([^{}]*)\}\s*\}\s*\}/g)];
  for (const t of solid) rest = rest.replace(t[0], '');
  /** @type {string[]} the materials whose lifted or floating surface filters its backdrop */
  const glass = [];
  /** A shadow's layers that draw a line: inset, with no blur. */
  const linesIn = (v) => {
    const out2 = []; let depth = 0, cur = '';
    for (const ch of `${v},`) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && !depth) { out2.push(cur.trim()); cur = ''; } else cur += ch; }
    return out2.filter((l) => { if (!/^inset\s/.test(l)) return false; const parts = []; let d = 0, c = ''; for (const ch of `${l} `) { if (ch === '(') d++; if (ch === ')') d--; if (/\s/.test(ch) && !d) { if (c) parts.push(c); c = ''; } else c += ch; } const lengths = parts.slice(1).filter((x) => /^(-?[\d.]|calc\(|var\(--(border|margin)\b)/.test(x)); return !lengths[2] || lengths[2] === '0'; });
  };
  const re = /@scope\s*\(([^)]*)\)\s*to\s*\(([^)]*)\)\s*\{\s*([^{}]*?)\s*\{([^{}]*)\}\s*\}/g;
  let m;
  while ((m = re.exec(rest))) {
    const id = /^\[data-material="([^"]+)"\]$/.exec(m[1].trim())?.[1];
    const where = `@scope (${m[1].trim()})`;
    if (!id || !MATERIALS.includes(id)) { out.push(`${where}: a material scope names one of ${MATERIALS.join(', ')} as [data-material="<id>"]`); continue; }
    if (seen.includes(id)) out.push(`${id} has two scopes`);
    seen.push(id);
    if (m[2].trim() !== '[data-material]') out.push(`${id}: its scope ends at ${m[2].trim() || 'nothing'}, not at the next region naming a material, ([data-material]): the nearest material must win`);
    if (m[3].replace(/\s+/g, ' ').trim() !== ':scope, .scope, ui-tier') out.push(`${id}: its rule is on ${m[3].trim()}, not on \`:scope, .scope, ui-tier\`: a cast or a length in M resolves where it is declared, so each scope redeclares it`);
    const decls = [...m[4].matchAll(/([^:;\s][^:;]*?)\s*:\s*([^;]+);?/g)].map((d) => [d[1].trim(), d[2].trim()]);
    for (const [p, v] of decls) {
      if (!roles.some((r) => r.name === p)) out.push(`${id} sets ${p}: a material sets relief roles only, never a rung, a fill, a length or a property a box is laid out by (D80)`);
      else if (id === 'flat' && v !== 'initial') out.push(`flat sets ${p} to ${v}: Flat leaves every relief role unset (initial), so each surface draws its own`);
    }
    const d = Object.fromEntries(decls), on = (x) => d[x] !== undefined && d[x] !== 'initial';
    if (['lifted', 'floating'].some((rel) => on(`--materials-relief-${rel}-filter`))) glass.push(id);
    for (const rel of RELIEFS) for (const s of ['', 'solid-']) {
      const names = [`--materials-relief-${rel}-${s}lit`, `--materials-relief-${rel}-${s}shade`, `--materials-relief-${rel}-blend`];
      if (!roles.some((r) => r.name === names[0])) continue;
      const set = names.filter(on).length;
      if (set && set !== 3) out.push(`${id} sets ${names.filter(on).join(', ')} and not the rest of ${names.join(', ')}: a rim needs all three`);
      if (set === 3) { lit.set(id, [...(lit.get(id) ?? []), `--materials-relief-${rel}-${s}`]); if (d[`--materials-relief-${rel}-${s}edge`] !== 'transparent') out.push(`${id}: --materials-relief-${rel}-${s}edge is ${d[`--materials-relief-${rel}-${s}edge`]}, not transparent: its rim is the border`); }
    }
    if (lit.has(id)) for (const rel of ['lifted', 'flush', 'floating']) for (const n of [`--materials-relief-${rel}-shadow`, `--materials-relief-${rel}-solid-shadow`]) for (const l of linesIn(d[n] ?? '')) out.push(`${id}: ${n} draws a line inside the edge (${l.slice(0, 80)}): the border is the one stroke (D90)`);
    for (const r of roles) { const n = decls.filter(([p]) => p === r.name).length; if (n !== 1) out.push(`${id} sets ${r.name} ${n} times, not once: each material sets every relief role, a value or initial, so a nested region does not inherit its host's`); }
    rest = rest.slice(0, m.index) + ' '.repeat(m[0].length) + rest.slice(m.index + m[0].length);
    re.lastIndex = m.index + m[0].length;
  }
  for (const id of MATERIALS) if (!seen.includes(id)) out.push(`${id} has no scope in materials.css`);
  if (lit.size && two.length !== 1) out.push(`materials.css holds ${two.length} blocks \`@supports not (background-clip: border-area)\`, not one: an engine without border-area draws each rim as a two-tone border`);
  for (const t of two) {
    const ids = [...t[1].matchAll(/\[data-material="([^"]+)"\]/g)].map((x) => x[1]);
    if (ids.join() !== [...lit.keys()].join()) out.push(`the two-tone block is on ${ids.join(', ')}, not on the materials with a rim, ${[...lit.keys()].join(', ')}`);
    if (t[2].trim() !== '[data-material]' || t[3].replace(/\s+/g, ' ').trim() !== ':scope, .scope, ui-tier') out.push('the two-tone block is not a scope that ends at ([data-material]) on `:scope, .scope, ui-tier`, as a material is');
    const got = Object.fromEntries([...t[4].matchAll(/([^:;\s][^:;]*?)\s*:\s*([^;]+);?/g)].map((x) => [x[1].trim(), x[2].trim()]));
    const want = {};
    for (const stems of lit.values()) for (const s of stems) { want[`${s}edge`] = `var(${s}lit) var(${s}shade) var(${s}shade) var(${s}lit)`; want[`${s.replace('-solid-', '-')}blend`] = 'initial'; }
    for (const k of new Set([...Object.keys(want), ...Object.keys(got)])) if (got[k] !== want[k]) out.push(`the two-tone block: ${k} is ${got[k] ?? 'unset'}, not ${want[k] ?? 'for this block to set'}`);
  }
  if (glass.length && solid.length !== 1) out.push(`materials.css holds ${solid.length} blocks \`@media (prefers-reduced-transparency: reduce)\`, not one: a glass surface is solid there`);
  for (const t of solid) {
    const ids = [...t[1].matchAll(/\[data-material="([^"]+)"\]/g)].map((x) => x[1]);
    if (ids.join() !== glass.join()) out.push(`the reduced-transparency block is on ${ids.join(', ')}, not on the materials that filter their backdrop, ${glass.join(', ')}`);
    if (t[2].trim() !== '[data-material]' || t[3].replace(/\s+/g, ' ').trim() !== ':scope, .scope, ui-tier') out.push('the reduced-transparency block is not a scope that ends at ([data-material]) on `:scope, .scope, ui-tier`, as a material is');
    const got = Object.fromEntries([...t[4].matchAll(/([^:;\s][^:;]*?)\s*:\s*([^;]+);?/g)].map((x) => [x[1].trim(), x[2].trim()]));
    const L = '--materials-relief-lifted-', F = '--materials-relief-floating-';
    const want = { [`${L}ground`]: 'var(--color-over-2)', [`${L}face`]: '100%', [`${L}face-dark`]: '100%', [`${L}filter`]: 'initial', [`${F}ground`]: 'var(--color-over-2)', [`${F}filter`]: 'initial' };
    for (const k of new Set([...Object.keys(want), ...Object.keys(got)])) if (got[k] !== want[k]) out.push(`the reduced-transparency block: ${k} is ${got[k] ?? 'unset'}, not ${want[k] ?? 'for this block to set'}`);
  }
  if (rest.trim()) out.push(`materials.css holds something after its rules comment that is not a material scope: ${rest.trim().slice(0, 60)}`);
  return out;
}

/**
 * D90: a rim's shade never reads stronger than its light. `materials` and `color` are the groups' stylesheets. For each material scope, scheme and pair of stops (--materials-relief-<relief>-[solid-]lit and -shade),
 * each stop is laid over each ground a rim can have (mid, over-1 and over-2, a glass face lying between two of them; a solid part's is the accent), and how strongly it reads is how far it moves the ground's
 * lightness (CIE L*), as painted pixels were read for D90. The grounds are the default palette's (the rule is the materials' stops, D62 judges no pair of roles). Returns { read: the comparisons made, problems }.
 */
export function shadeProblems(materials, color) {
  const problems = [], declared = new Map();
  for (const text of [color, materials]) for (const m of stripComments(text.split('\n/* rules */\n')[0]).matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) if (!declared.has(m[1])) declared.set(m[1], m[2].trim());
  const clamp = (v) => Math.min(1, Math.max(0, v));
  /** A value in one scheme as [r, g, b, alpha], 0 to 1, gamma encoded; null when it is not a colour this reads. */
  const colour = (value, scheme, own = new Map(), depth = 0) => {
    const v = value.trim(); let m;
    if (depth > 12) return null;
    if ((m = /^light-dark\((.*)\)$/s.exec(v))) { const two = topLevel(m[1]); return two.length === 2 ? colour(two[scheme === 'light' ? 0 : 1], scheme, own, depth + 1) : null; }
    if ((m = /^var\(\s*(--[\w-]+)\s*(?:,.*)?\)$/s.exec(v))) { const next = own.get(m[1]) ?? declared.get(m[1]); return next === undefined ? null : colour(next, scheme, own, depth + 1); }
    if (v === 'transparent') return [0, 0, 0, 0];
    if ((m = /^rgb\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+)\s*)?\)$/.exec(v))) return [m[1] / 255, m[2] / 255, m[3] / 255, m[4] === undefined ? 1 : Number(m[4])];
    if ((m = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/.exec(v))) {
      const L = Number(m[1]), h = (m[3] * Math.PI) / 180, a = m[2] * Math.cos(h), b = m[2] * Math.sin(h);
      const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, n = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
      const enc = (x) => { const c = clamp(x); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
      return [enc(4.0767416621 * l - 3.3077115913 * n + 0.2309699292 * s), enc(-1.2684380046 * l + 2.6097574011 * n - 0.3413193965 * s), enc(-0.0041960863 * l - 0.7034186147 * n + 1.707614701 * s), 1];
    }
    return null;
  };
  const over = ([r, g, b, a], f) => [r, g, b].map((v, i) => v * a + f[i] * (1 - a));
  const lightness = (c) => { const [r, g, b] = c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)), y = 0.2126 * r + 0.7152 * g + 0.0722 * b; return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y; };
  let read = 0;
  for (const m of stripComments(materials.slice(Math.max(0, materials.indexOf('\n/* rules */\n')))).matchAll(/@scope\s*\(\s*\[data-material="([^"]+)"\]\s*\)\s*to\s*\([^)]*\)\s*\{\s*[^{}]*\{([^{}]*)\}/g)) {
    const own = new Map([...m[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((d) => [d[1], d[2].trim()]));
    for (const [name, value] of own) {
      const stem = /^(--materials-relief-[a-z]+-(?:solid-)?)lit$/.exec(name)?.[1];
      if (!stem || value === 'initial') continue;
      for (const scheme of ['light', 'dark']) for (const ground of stem.endsWith('solid-') ? ['--color-accent'] : ['--color-mid', '--color-over-1', '--color-over-2']) {
        const lit = colour(value, scheme, own), shade = colour(own.get(`${stem}shade`) ?? '', scheme, own), face = colour(`var(${ground})`, scheme, own);
        if (!lit || !shade || !face) { problems.push(`${m[1]}, ${scheme}: ${stem}lit, ${stem}shade or ${ground} is not a colour this reads: ${value}, ${own.get(`${stem}shade`)}, ${declared.get(ground)}`); continue; }
        const at = lightness(face.slice(0, 3)), [a, b] = [lit, shade].map((c) => Math.abs(lightness(over(c, face)) - at));
        read++;
        if (b > a) problems.push(`${m[1]}, ${scheme}: ${stem}shade reads stronger than ${stem}lit on ${ground}: it moves the ground's lightness by ${b.toFixed(1)}, the light by ${a.toFixed(1)} (D90)`);
      }
    }
  }
  return { read, problems };
}

/** The kind of a literal input, as a constant's default is written (tokens/manifest.ts): a number, a px length, a time, or another keyword. A theme's value must be of its default's kind. */
export const inputKind = (v) => { const s = String(v ?? '').trim(); return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? 'number' : /^-?(\d+\.?\d*|\.\d+)px$/.test(s) ? 'px' : /^-?(\d+\.?\d*|\.\d+)m?s$/.test(s) ? 'time' : /^[a-z][\w-]*(\([^;{}]*\))?$/i.test(s) ? 'keyword' : 'other'; };
/** The keys a theme may hold (tokens/themes/theme.ts): only inputs (D75). */
export const THEME_KEYS = ['id', 'name', 'sentence', 'status', 'colour', 'material', 'materialReason', 'elevation', 'faces', 'constants'];
/**
 * Themes (L-063, D75, D76, D77, D81): `themes` the registry's list, `ctx` { groups (tokenGroups()), families (the source's family names), scales (COLOUR_SCALES), MATERIALS, files (the `*.theme.ts` names in tokens/themes/), exists (a path from the root → boolean) }.
 * Each theme holds only THEME_KEYS; an id of lower-case words, its file `<id>.theme.ts` and the registry listing every file once; a name, a sentence and a status; the first is `affine`, with no override.
 * Colour: a scale of `scales`, a family of the source in light and in dark (both schemes, D76), a reason. The material one of MATERIALS, with a reason unless Flat. Elevation: constants of the elevation group.
 * Constants: a constant (never a derived token) of a group that is not colour (a role or a step: the colour field's, D75), materials' relief roles (a material's, D77) or elevation (its own field); faces through `faces`.
 * Every override names an existing input, has a value of its default's kind that differs from the default, and a reason. Faces: a stylesheet under tokens/ that exists. Returns problems.
 */
export function themeProblems(themes, { groups, families, scales, MATERIALS, files, exists }) {
  const out = [], ids = themes.map((t) => t?.id);
  const constantOf = new Map(groups.flatMap((g) => g.constants.map((c) => [c.name, { group: g.id, c }])));
  const derivedOf = new Map(groups.flatMap((g) => g.derived.map((d) => [d.name, g.id])));
  const filesFor = new Set(themes.map((t) => `${t?.id}.theme.ts`));
  for (const f of files) if (!filesFor.has(f)) out.push(`tokens/themes/${f} is not in tokens/themes/registry.ts: add it, or delete the file`);
  for (const f of filesFor) if (!files.includes(f)) out.push(`tokens/themes/registry.ts lists ${f.slice(0, -9)}, which has no file tokens/themes/${f}`);
  if (ids[0] !== 'affine') out.push(`the first theme is ${ids[0] ?? 'none'}: Affine, today's inputs, comes first`);
  const override = (t, where, name, o, want) => {
    if (!o || typeof o !== 'object' || typeof o.value !== 'string') { out.push(`${t.id}: ${where} ${name} is not { value, reason }`); return; }
    if (!o.reason?.trim()) out.push(`${t.id}: ${where} ${name} has no reason (D27: an input names its reason)`);
    const def = want.c.default;
    if (inputKind(o.value) !== inputKind(def)) out.push(`${t.id}: ${name} is ${o.value}, a ${inputKind(o.value)}; its default ${def} is a ${inputKind(def)}`);
    else if (o.value.trim() === def) out.push(`${t.id}: ${name} is its default ${def}: a theme sets only what it overrides`);
  };
  for (const t of themes) {
    if (!t || typeof t !== 'object') { out.push('a theme is not an object'); continue; }
    for (const k of Object.keys(t)) if (!THEME_KEYS.includes(k)) out.push(`${t.id}: holds ${k}, which is no input: a theme holds only ${THEME_KEYS.join(', ')} (D75)`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(t.id ?? '')) out.push(`${JSON.stringify(t.id)}: an id is lower-case words joined by hyphens`);
    if (ids.filter((i) => i === t.id).length > 1) out.push(`${t.id}: the registry lists it twice`);
    if (!t.name?.trim() || !t.sentence?.trim()) out.push(`${t.id}: needs a name and a sentence`);
    if (!['experimental', 'stable'].includes(t.status)) out.push(`${t.id}: status ${JSON.stringify(t.status)} is not experimental or stable`);
    if (!t.colour || typeof t.colour !== 'object') out.push(`${t.id}: has no colour field ({} for none)`);
    for (const [scale, f] of Object.entries(t.colour ?? {})) {
      if (!scales.includes(scale)) { out.push(`${t.id}: colour names ${scale}, which is no role scale (${scales.join(', ')}); a role or a step is the system's (D75)`); continue; }
      for (const s of ['light', 'dark']) if (!families.includes(f?.[s])) out.push(`${t.id}: ${scale} in ${s} is ${JSON.stringify(f?.[s])}, ${f?.[s] ? 'no family of tokens/color/source/radix/' : 'missing: every theme has both schemes (D76)'}`);
      if (!f?.reason?.trim()) out.push(`${t.id}: ${scale}'s families have no reason`);
    }
    if (!MATERIALS.includes(t.material)) out.push(`${t.id}: material ${JSON.stringify(t.material)} is none of ${MATERIALS.join(', ')} (D77)`);
    else if (t.material !== 'flat' && !t.materialReason?.trim()) out.push(`${t.id}: material ${t.material} has no materialReason`);
    for (const [name, o] of Object.entries(t.elevation ?? {})) {
      const want = constantOf.get(name);
      if (!want || want.group !== 'elevation') out.push(`${t.id}: elevation names ${name}, which is no constant of tokens/elevation`);
      else override(t, 'elevation', name, o, want);
    }
    for (const [name, o] of Object.entries(t.constants ?? {})) {
      const want = constantOf.get(name);
      if (!want) { out.push(`${t.id}: constants names ${name}, ${derivedOf.has(name) ? `a derived token of tokens/${derivedOf.get(name)}: a theme sets inputs, never a formula's result (D75)` : 'which is no constant of any token group'}`); continue; }
      if (want.group === 'color') { out.push(`${t.id}: constants names ${name}, of the colour group: a role, a step or a face is the system's or its own field's (colour, faces; D75)`); continue; }
      if (want.group === 'elevation') { out.push(`${t.id}: constants names ${name}: an elevation constant goes in the elevation field, whose casts are generated again`); continue; }
      if (/^--materials-relief-/.test(name)) { out.push(`${t.id}: constants names ${name}, a relief role: a material sets those (D77)`); continue; }
      override(t, 'constants', name, o, want);
    }
    if (t.faces !== undefined) {
      const p = t.faces?.stylesheet ?? '';
      if (!/^tokens\/[\w./-]+\.css$/.test(p) || p.includes('..') || !exists(p)) out.push(`${t.id}: faces names ${JSON.stringify(p)}: a stylesheet under tokens/ that exists`);
      if (!t.faces?.reason?.trim()) out.push(`${t.id}: its faces have no reason`);
    }
  }
  const a = themes.find((t) => t?.id === 'affine');
  if (a && (Object.keys(a.colour ?? {}).length || Object.keys(a.constants ?? {}).length || Object.keys(a.elevation ?? {}).length || a.faces || a.material !== 'flat')) out.push('affine overrides an input: Affine is today\'s inputs, with no override');
  return out;
}
/**
 * A built theme file against its theme, read apart from the generator: `css` the text of tokens/tokens.theme-<id>.css, `src` the colour source (colorSource()).
 * Under `:root[data-affine-theme="<id>"]` it declares exactly each overridden scale's 24 steps, each `light-dark(<light family's css>, <dark family's css>)` from the JSON, and each constant and elevation override as written;
 * nothing outside a rule of that selector but comments, the elevation casts' rule and the faces. A theme with no override declares nothing. Returns problems.
 * Faces (L-067): `faceCss` is the text of the theme's face stylesheet. The built file holds its `@import`s first, each as written and absolute, and each of its rules under the theme's selector
 * (`:root` as the selector, any other selector inside it), read here apart from `themeFaces` in scripts/theme.mjs; a face rule left out, left unscoped or imported by a relative URL is a problem.
 */
export function themeBuiltProblems(theme, css, src, faceCss = null) {
  const out = [], file = `tokens/tokens.theme-${theme.id}.css`, sel = `:root[data-affine-theme="${theme.id}"]`;
  let text = stripComments(css);
  const IMPORT = /@import\s+(?:url\(\s*(?:"[^"]*"|'[^']*'|[^)]*)\s*\)|"[^"]*"|'[^']*')[^;]*;/gi;
  const norm = (x) => x.replace(/\s+/g, ' ').replace(/\s*([{};:,])\s*/g, '$1').trim();
  const imports = [...text.matchAll(IMPORT)].map((m) => [m.index, m[0].trim()]);
  const firstRule = text.search(/[{]/);
  if (theme.faces) {
    if (typeof faceCss !== 'string') out.push(`${file}: the text of its faces (${theme.faces.stylesheet}) was not read`);
    const face = stripComments(faceCss ?? '');
    const wantImports = [...face.matchAll(IMPORT)].map((m) => m[0].trim());
    for (const i of wantImports) {
      if (!/^@import\s+(?:url\(\s*)?["']?(?:https?:)?\/\//i.test(i)) out.push(`${file}: its faces import ${i}, a relative URL, which a page that inlines its sheets cannot follow`);
      const at = imports.find(([, x]) => x === i);
      if (!at) out.push(`${file} does not carry its faces' ${i.slice(0, 60)}`);
      else if (firstRule >= 0 && at[0] > firstRule) out.push(`${file}: its faces' @import comes after a rule, where a browser ignores it`);
    }
    for (const [, x] of imports) if (!wantImports.includes(x)) out.push(`${file} imports ${x.slice(0, 60)}, which its faces do not`);
    for (const m of face.replace(IMPORT, '').matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
      const head = m[1].trim();
      const want = /^@font-face$/i.test(head) ? '@font-face' : head.split(',').map((x) => x.trim()).map((x) => (/^(?::root|html)$/i.test(x) ? sel : /^(?::root|html)\b/i.test(x) ? sel + x.replace(/^(?::root|html)/i, '') : `${sel} ${x}`)).join(', ');
      const rule = `${want}{${norm(m[2])}}`, flat = norm(text);
      const k = flat.indexOf(norm(rule));
      if (k < 0) { out.push(`${file} lacks its faces' rule ${head.slice(0, 40)} under ${sel}: a face rule applies under its theme only`); continue; }
      const cut = new RegExp(`${want.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s*').replace(/,/g, '\\s*,\\s*')}\\s*\\{[^{}]*\\}`, 'g'); // every block of the selector: a theme's own overrides may come before its :root face rule
      text = text.replace(cut, (x) => (norm(x) === norm(rule) ? '' : x)); // the face rule read, the rest of the file is held below as before
    }
  } else if (imports.length) out.push(`${file} imports ${imports[0][1].slice(0, 60)}, but ${theme.id} has no faces`);
  text = text.replace(IMPORT, '');
  const want = new Map();
  for (const [scale, f] of Object.entries(theme.colour ?? {})) {
    for (let n = 1; n <= 12; n++) want.set(`--color-${scale}-${n}`, `light-dark(${src?.[f.light]?.steps?.[n]?.light?.css}, ${src?.[f.dark]?.steps?.[n]?.dark?.css})`);
    for (let n = 1; n <= 12; n++) want.set(`--color-${scale}-a${n}`, `light-dark(${src?.[f.light]?.alpha?.[`a${n}`]?.light?.css}, ${src?.[f.dark]?.alpha?.[`a${n}`]?.dark?.css})`);
  }
  for (const [n, o] of [...Object.entries(theme.elevation ?? {}), ...Object.entries(theme.constants ?? {})]) want.set(n, o.value);
  const blocks = [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2]]);
  const got = new Map();
  for (const [s, body] of blocks) {
    const decls = [...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]);
    if (s === sel) { for (const [n, v] of decls) { if (got.has(n)) out.push(`${file} declares ${n} twice`); got.set(n, v); } }
    else if (s === `${sel}, ${sel} .scope, ${sel} ui-tier` && Object.keys(theme.elevation ?? {}).length) { for (const [n] of decls) if (!/^--elevation-(h\d|inset-\d)$/.test(n)) out.push(`${file}: its casts' rule declares ${n}, which is no cast`); }
    else out.push(`${file} has a rule on ${s.slice(0, 60)}: a theme sets its inputs on ${sel} only`);
  }
  for (const [n, v] of want) if (got.get(n) !== v) out.push(`${file}: ${n} is ${got.get(n) ?? 'not declared'}, the theme and the source say ${v}`);
  for (const n of got.keys()) if (!want.has(n)) out.push(`${file} declares ${n}, which ${theme.id} does not override: a theme sets only its inputs (D75)`);
  return out;
}

/**
 * The Compose terms (the `compose` scheme of docs/vocabulary.json): in Compose's own text, "primitive" is always "primitive step", because a bare
 * "primitive" is the primitive token layer. `texts` is `[where, text]`; code in backticks is not read. Returns problems, each with its context.
 * What it cannot read: a bare "state" (a screen state, or an ARIA or component state), "document" (a compose document, or a document under docs/)
 * and "line" (a compose line, or the geometry's line of F): those are held by their scope notes and by review.
 */
export function composeWordProblems(texts) {
  const out = [];
  for (const [where, raw] of texts) {
    const text = String(raw ?? '').replace(/`[^`\n]*`/g, (m) => ' '.repeat(m.length));
    for (const m of text.matchAll(/\bprimitives?\b(?!\s+steps?\b)/gi)) out.push(`${where}: "${text.slice(Math.max(0, m.index - 30), m.index + 30).replace(/\s+/g, ' ').trim()}": write "primitive step" (a bare "primitive" is the primitive token layer)`);
  }
  return out;
}
