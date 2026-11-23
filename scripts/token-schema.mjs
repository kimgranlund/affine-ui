// The token schema's lines and the vocabulary's, as pure functions over data, so scripts/check.mjs runs each on the tree and on fixtures that break it.
// No Node import: kit/test/type-roles.test.js imports `roleSizes` in the browser. The schema: tokens/manifest.ts. The vocabulary: docs/vocabulary.json.

const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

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
 * The envelope of every group: a valid `system`; `layers` from the stack, in order; `guidance` that names the group's tokens once each, in a layer the group declares;
 * in the type and colour groups every token has guidance and a semantic one has `what` and `use`; an `avoid.instead` is a token of the same system; `decision` and `question` exist.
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
    const layers = g.layers ?? [];
    const ids = layers.map((l) => l.id);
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
      for (const a of guide.avoid ?? []) if (!bySystem.get(g.system).has(a.instead)) out.push(`${at}: ${label}: avoid names ${a.instead} instead, which is no token of the ${g.system} system`);
      if (guide.decision !== undefined && !decisions.includes(guide.decision)) out.push(`${at}: ${label}: decision ${guide.decision} is not in docs/decisions.md`);
      if (guide.question !== undefined && !open.includes(guide.question)) out.push(`${at}: ${label}: question ${guide.question} is not open in docs/STATE.md`);
    }
    if (['type', 'color'].includes(g.system)) { const missing = [...mine].filter((n) => !seen.has(n)); if (missing.length) out.push(`${at}: no guidance for ${missing.join(', ')}: in the ${g.system} system every token has a layer`); }
  }
  return out;
}

/**
 * Colour: every `pairs` entry is a pair of `contrast` that names the token as fg or ground, and every pair is listed by its fg and its ground; both are roles (or the ring);
 * every role and the ring take part in a pair; the ground of each pair a token is the fg of is in its `on`.
 */
export function colourPairProblems(group) {
  const out = [];
  const guide = guideOf(group);
  const key = (p) => `${p.fg} on ${p.ground}`;
  const pairs = new Map((group.contrast ?? []).map((p) => [key(p), p]));
  for (const [t, g] of guide) {
    for (const k of g.pairs ?? []) {
      const p = pairs.get(k);
      if (!p) out.push(`${t}: pairs lists "${k}", which is not an entry of contrast`);
      else if (p.fg !== t && p.ground !== t) out.push(`${t}: pairs lists "${k}", which does not name it`);
      else if (p.fg === t && !(g.on ?? []).includes(p.ground)) out.push(`${t}: sits on ${p.ground} in "${k}", which its on does not list`);
    }
    if (['role', 'ring'].includes(g.kind) && !(g.pairs ?? []).length) out.push(`${t}: a ${g.kind} with no pair of contrast`);
  }
  for (const [k, p] of pairs) for (const side of ['fg', 'ground']) {
    const g = guide.get(p[side]);
    if (!g || !['role', 'ring'].includes(g.kind)) out.push(`contrast "${k}": its ${side} ${p[side]} is not a role or the ring`);
    else if (!(g.pairs ?? []).includes(k)) out.push(`contrast "${k}": the pairs of ${p[side]} do not list it`);
  }
  return out;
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
 * its weights the ones fonts.css imports, and its usedBy the roles and modifiers that render in it with fonts.css. `css` is { roles, fonts, reset } (stylesheet texts), `body` the --font-body default.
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
  const bodyFace = faceByToken.get('--font-body');
  for (const r of roles) {
    const d = group.derived.find((x) => x.name === r.size?.token);
    if (!d) out.push(`${r.id}: its size ${r.size?.token} is not a derived entry`);
    else if (d.line !== r.size.line) out.push(`${r.id}: its line is ${r.size.line}, ${d.name}'s is ${d.line}`);
    const w = plain[r.class]?.['font-weight'] ?? '400', wf = fonts[r.class]?.['font-weight'] ?? w;
    if (r.weight?.plain !== w || r.weight?.fonts !== wf) out.push(`${r.id}: weight ${JSON.stringify(r.weight)}, the stylesheets give ${w} without fonts.css and ${wf} with it`);
    if ((r.tracking ?? null) !== (plain[r.class]?.['letter-spacing'] ?? null)) out.push(`${r.id}: tracking ${r.tracking ?? 'none'}, type-roles.css sets ${plain[r.class]?.['letter-spacing'] ?? 'none'}`);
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
  for (const f of faces) {
    const declared = f.token === '--font-body' ? body : f.token ? rootDecl(css.fonts, f.token) : /var\(--font-body,\s*([^)]+)\)/.exec(css.reset)?.[1].trim();
    if (f.family !== declared) out.push(`face ${f.id}: family ${f.family}, its file declares ${declared}`);
    const first = /^"?([^",]+)/.exec(f.family)?.[1];
    if (JSON.stringify(f.weights) !== JSON.stringify(f.token ? weightsOf(first) : [])) out.push(`face ${f.id}: weights ${JSON.stringify(f.weights)}, fonts.css imports ${JSON.stringify(weightsOf(first))}`);
    const users = [...roles.filter((r) => r.face?.fonts === f.id), ...mods.filter((m) => m.sets?.face === f.id)].map((x) => x.id);
    if (JSON.stringify([...f.usedBy].sort()) !== JSON.stringify(users.sort())) out.push(`face ${f.id}: usedBy ${f.usedBy.join(', ') || 'none'}, the roles and modifiers say ${users.join(', ') || 'none'}`);
  }
  return out;
}

/** Component stylesheets that read a colour alias or a scale step: [file, name][]. `files` is [path, text][], `steps` every name of tokens.palettes.css. */
export function aliasReads(files, steps) {
  const step = new Set(steps);
  const out = [];
  for (const [f, text] of files) for (const m of stripComments(text).matchAll(/var\(\s*(--[\w-]+)/gi)) { const n = m[1].toLowerCase(); if (/^--(neutral|accent)-\d+$/.test(n) || step.has(n)) out.push([f, n]); }
  return out;
}

const KEYS = ['id', 'prefLabel', 'altLabel', 'hiddenLabel', 'definition', 'scopeNote', 'excludes', 'broader', 'narrower', 'related', 'scheme', 'evidence', 'deprecated', 'replacedBy', 'schema', 'rename'];
const norm = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();
/**
 * docs/vocabulary.json is well formed: known keys; ids unique and lowercase-hyphenated; a definition, a declared scheme and evidence on each; every link names an id;
 * no label accepted (prefLabel or altLabel) by two concepts, and no retired label equal to another's accepted one; every evidence path exists, and its line is in the file.
 * `lines(path)` is the number of lines of a file, or null when it does not exist.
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
      const n = lines(path);
      if (n === null) out.push(`${c.id}: evidence ${path} does not exist`);
      else if (line && +line > n) out.push(`${c.id}: evidence ${e}: the file has ${n} lines`);
    }
    if (c.rename && !(c.rename.status === 'in use, to be renamed' && c.rename.from && c.rename.to && c.rename.touches?.every((t) => t.query && t.pattern && Number.isInteger(t.total)))) out.push(`${c.id}: a rename needs status "in use, to be renamed", from, to and touches with query, pattern and total`);
  }
  for (const c of cs) for (const l of c.hiddenLabel ?? []) { const owner = accepted.get(norm(l)); if (owner && owner !== c.id) out.push(`${c.id}: the retired label "${l}" is accepted by ${owner}`); }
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
