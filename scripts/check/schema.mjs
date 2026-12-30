// check.mjs's section "schema": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { pathToFileURL } from 'node:url';
import { at, read } from '../fs.mjs';
import { cssFiles } from '../build/registries.mjs';
import { stripJs } from '../strip.mjs';
import { requiresProblems, hostsNamed, createsProblems, elementsMade } from './schema-rules.mjs'; // run-time needs (D217)
import { toMarkup, viewProblems, MARKUP_FROM_STRING, phraseProblems, phraseKeyProblems, phraseLiveProblems } from './schema-rules.mjs'; // a block's view (L-244) phrases (L-228, D127); a page's script (L-251)
import { pageScriptProblem } from '../build/site-data.mjs';
import { catalogFrom } from '../build/catalog.mjs';
import { catalogText } from '../build/catalog-text.mjs';
import { GLOBAL_ATTRS, FORM_GLOBAL_ATTRS, propAttribute, catalogEntries } from '../build/package-schemas.mjs';
import { parse as parseMarkup, tree as markupTree, validate, report as markupReport, RULES, ADVICE_RULES, BUILT_IN } from '../validate.mjs';
import { section, check, same, diff } from './shared.mjs';

export default async function run(S) {
  const { cssRules, layerData, layerSheets, line1, list, stripComments } = S;
// ---- schema: each manifest on the schema of kit/manifest.ts, its examples and counter-examples through scripts/validate.mjs, kit/choices.ts; then each rule proved on a fixture ----
section('schema');
const { KINDS, PROP_TYPES } = await import(at('kit/manifest.ts'));
const kitChoices = (await import(at('kit/choices.ts'))).default;
const NEW_KEYS = ['id', 'tag', 'class', 'base', 'file', 'css', 'kinds', 'summary', 'use', 'avoid', 'status', 'requires', 'creates', 'props', 'children', 'within', 'effects', 'events', 'states', 'provides', 'consumes', 'phrases', 'tokens', 'colors', 'properties', 'a11y', 'example', 'examples', 'rules', 'counterExamples', 'behaviour', 'decisions'];
const FORMS = ['UIFormElement', 'UITextElement', 'UIToggleElement'];
/** The kinds an ARIA role implies, and the roles a kind needs (a11y.role's first word; none is a manifest with no role). */
const ROLE_KINDS = { button: ['action', 'control'], link: ['action'], textbox: ['control'], combobox: ['control'], spinbutton: ['control'], slider: ['control'], checkbox: ['control'], switch: ['control'], radio: ['option', 'control'], option: ['option'], radiogroup: ['group'], group: ['group'] };
const KIND_ROLES = { action: ['button', 'link'], control: ['button', 'textbox', 'combobox', 'spinbutton', 'slider', 'checkbox', 'switch', 'radio', 'listbox', 'menu', 'menubar', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'tablist', 'tab', 'tree', 'treeitem', 'grid', 'treegrid', 'separator'],
  option: ['option', 'radio', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'tab', 'treeitem'] };
/** Split a selector list or a complex selector at a character outside brackets, parentheses and strings. */
function splitTop(s, test) {
  const out = [];
  let depth = 0, quote = null, cur = '';
  for (const ch of s) {
    if (quote) { cur += ch; if (ch === quote) quote = null; continue; }
    if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
    if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    if (!depth && test(ch)) { out.push(cur); cur = ''; continue; }
    cur += ch;
  }
  out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}
/** Every :state() a selector puts on a tag: a compound's own type, or the plain types of a leading :is()/:where(), or (inside :not(), :is(), :where()) the tags of the compound around it. */
function selectorStates(selector, inherited, out) {
  for (const complex of splitTop(selector, (ch) => ch === ',')) {
    for (const comp of splitTop(complex, (ch) => /[\s>+~]/.test(ch))) {
      const type = /^([a-zA-Z][\w-]*|\*)/.exec(comp)?.[1]?.toLowerCase();
      const rest = comp.slice(type?.length ?? 0);
      const pseudos = [];
      for (let i = 0; i < rest.length; i++) {
        if (rest[i] === '[') { let d = 1; while (++i < rest.length && d) { if (rest[i] === '[') d++; else if (rest[i] === ']') d--; } i--; continue; }
        if (rest[i] !== ':') continue;
        const m = /^::?([\w-]+)/.exec(rest.slice(i));
        if (!m) continue;
        let j = i + m[0].length, args = null;
        if (rest[j] === '(') { let d = 1, k = j + 1; while (k < rest.length && d) { if (rest[k] === '(') d++; else if (rest[k] === ')') d--; k++; } args = rest.slice(j + 1, k - 1); j = k; }
        pseudos.push({ name: m[1].toLowerCase(), args, at: i });
        i = j - 1;
      }
      let tags = type && type !== '*' ? [type] : null;
      const lead = pseudos[0];
      if (!tags && lead?.at === 0 && ['is', 'where'].includes(lead.name)) { const ts = splitTop(lead.args, (ch) => ch === ','); if (ts.every((t) => /^[a-zA-Z][\w-]*$/.test(t))) tags = ts.map((t) => t.toLowerCase()); }
      tags ??= inherited;
      for (const p of pseudos) {
        if (p.name === 'state' && p.args) for (const t of tags) out.push({ tag: t, state: p.args.trim() });
        else if (['not', 'is', 'where'].includes(p.name) && p.args) selectorStates(p.args, tags, out);
        else if (p.name === 'has' && p.args) selectorStates(p.args, [], out);
      }
    }
  }
  return out;
}
const statesIn = (css) => cssRules(stripComments(css)).flatMap((r) => selectorStates(r.selector, [], []));
const nameOfState = (s) => (typeof s === 'string' ? s : s?.name);
/** What is wrong with a manifest's shape. ctx: { components (tags and their parts), sheets [{ file, text }], choices }. Every component manifest is on the schema. */
// ---- conformance (docs/loops/parity/plan.md, L1 and L2): a11y.apgPattern, tabStops and keymap on the schema, and the drive of a state; the browser part runs the rows ----
const { FROZEN } = await import(at('kit/test/cases.js'));
/** A role whose component takes focus and so must state its APG pattern, its tab stops and a keymap (outside FROZEN). */
const INTERACTIVE_ROLES = new Set(['button', 'link', 'checkbox', 'switch', 'radio', 'radiogroup', 'combobox', 'listbox', 'slider', 'spinbutton', 'textbox', 'searchbox', 'tab', 'tablist', 'menu', 'menubar', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'toolbar', 'tree', 'treeitem', 'grid', 'treegrid']);
const APG = 'https://www.w3.org/WAI/ARIA/apg/patterns/';
/** Each row of `a.keymap` has the KeyRow shape of kit/manifest.ts and says a line of `a.keys`, word for word. Shared by the component schema and the layer schema. */
function keymapRowProblems(a) {
  const p = [];
  const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const str = (x) => typeof x === 'string' && x.trim() !== '';
  const strs = (x) => Array.isArray(x) && x.every(str);
  const keysIn = (o, keys, what) => { for (const k of Object.keys(o ?? {})) if (!keys.includes(k)) p.push(`${what} has the unknown key ${k}`); };
  if (!Array.isArray(a.keymap)) return ['a11y.keymap is not a list of rows'];
  a.keymap.forEach((r, i) => {
    const w = `keymap row ${i + 1}`;
    if (!isObj(r)) { p.push(`${w} is not a row`); return; }
    keysIn(r, ['says', 'markup', 'start', 'before', 'keys', 'expect'], w);
    if (!(a.keys ?? []).includes(r.says)) p.push(`${w} says ${JSON.stringify(r.says)}, which is not a line of a11y.keys, word for word`);
    if (!str(r.start)) p.push(`${w} has no start (a selector, or 'tab')`);
    if (r.markup !== undefined && !str(r.markup)) p.push(`${w}: markup is not markup`);
    if (!strs(r.keys) || !r.keys.length) p.push(`${w} has no keys`);
    if (r.before !== undefined && !strs(r.before)) p.push(`${w}: before is not a list of keys`);
    if (!isObj(r.expect) || !Object.keys(r.expect).length) { p.push(`${w} expects nothing`); return; }
    keysIn(r.expect, ['focus', 'active', 'attrs', 'states', 'changes'], `${w} expect`);
    for (const k of ['focus', 'active']) if (k in r.expect && !str(r.expect[k])) p.push(`${w}: expect.${k} is not a selector`);
    if ('changes' in r.expect && !(Number.isInteger(r.expect.changes) && r.expect.changes >= 0)) p.push(`${w}: expect.changes is not a whole number`);
    if ('attrs' in r.expect && (!isObj(r.expect.attrs) || Object.values(r.expect.attrs).some((v) => !isObj(v) || Object.values(v).some((x) => x !== null && typeof x !== 'string')))) p.push(`${w}: expect.attrs is not { selector: { attribute: text or null } }`);
    if ('states' in r.expect && (!isObj(r.expect.states) || Object.values(r.expect.states).some((v) => typeof v !== 'boolean'))) p.push(`${w}: expect.states is not { state or selector: true or false }`);
  });
  return p;
}
function a11yProblems(m) {
  const p = [];
  const a = m.a11y;
  const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const str = (x) => typeof x === 'string' && x.trim() !== '';
  const strs = (x) => Array.isArray(x) && x.every(str);
  const keysIn = (o, keys, what) => { for (const k of Object.keys(o ?? {})) if (!keys.includes(k)) p.push(`${what} has the unknown key ${k}`); };
  if (!isObj(a)) return ['a11y is not { role, name, keys }'];
  keysIn(a, ['role', 'name', 'keys', 'apgPattern', 'tabStops', 'keymap'], 'a11y');
  if (!strs(a.keys)) p.push('a11y.keys is not a list of sentences');
  if (a.apgPattern !== undefined && a.apgPattern !== null) {
    if (!isObj(a.apgPattern) || !str(a.apgPattern.name) || !str(a.apgPattern.url)) p.push('a11y.apgPattern is not { name, url } or null');
    else { keysIn(a.apgPattern, ['name', 'url'], 'a11y.apgPattern'); if (!a.apgPattern.url.startsWith(APG)) p.push(`a11y.apgPattern.url ${a.apgPattern.url} is not an APG pattern page (${APG}…)`); }
  }
  if (a.tabStops !== undefined && !(Number.isInteger(a.tabStops) && a.tabStops >= 0)) p.push('a11y.tabStops is not a whole number');
  if (a.keymap !== undefined) {
    p.push(...keymapRowProblems(a));
    if (Array.isArray(a.keymap)) for (const line of a.keys ?? []) if (!a.keymap.some((r) => r?.says === line)) p.push(`the line of a11y.keys ${JSON.stringify(line)} is the says of no keymap row: write a row that proves it, or move the sentence to behaviour`);
  }
  const role = /^[a-z]+/.exec(a.role ?? '')?.[0] ?? null;
  if (!FROZEN.includes(m.id) && INTERACTIVE_ROLES.has(role)) {
    if (a.apgPattern === undefined) p.push(`a11y.role is ${role}: name its APG pattern in a11y.apgPattern ({ name, url }, or null when none covers it)`);
    if (a.tabStops === undefined) p.push(`a11y.role is ${role}: say how many Tab stops its example has in a11y.tabStops`);
    if (!Array.isArray(a.keymap) || !a.keymap.length) p.push(`a11y.role is ${role}: a keymap is required outside the frozen 18 (kit/manifest.ts, KeyRow)`);
  }
  for (const s of m.states ?? []) {
    if (!isObj(s) || s.drive === undefined) continue;
    const d = s.drive;
    if (!isObj(d) || ('keys' in d) === ('attrs' in d)) p.push(`state ${s.name}: drive is not { keys, start? } or { attrs }`);
    else if ('keys' in d) { keysIn(d, ['keys', 'start'], `state ${s.name} drive`); if (!strs(d.keys) || !d.keys.length) p.push(`state ${s.name}: drive.keys is not a list of keys`); if ('start' in d && !str(d.start)) p.push(`state ${s.name}: drive.start is not a selector`); }
    else { keysIn(d, ['attrs'], `state ${s.name} drive`); if (!isObj(d.attrs) || Object.values(d.attrs).some((v) => typeof v !== 'string')) p.push(`state ${s.name}: drive.attrs is not { attribute: text }`); }
  }
  return p;
}
function schemaProblems(m, ctx) {
  const p = [];
  const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const str = (x) => typeof x === 'string' && x.trim() !== '';
  const keysIn = (o, keys, what) => { for (const k of Object.keys(o ?? {})) if (!keys.includes(k)) p.push(`${what} has the unknown key ${k}`); };
  const declared = new Set((m.states ?? []).map(nameOfState));
  for (const sheet of ctx.sheets) for (const s of statesIn(sheet.text)) if (s.tag === m.tag && !declared.has(s.state)) p.push(`${sheet.file} styles ${m.tag}:state(${s.state}), which states does not declare`);
  for (const k of Object.keys(m)) if (!NEW_KEYS.includes(k)) p.push(k === 'level' ? 'level: kinds holds it, so delete level' : k === 'notes' ? 'notes: they move, word for word, into behaviour' : `the unknown key ${k}`);
  p.push(...phraseProblems(m));
  if (!Array.isArray(m.kinds) || !m.kinds.length) p.push('kinds is missing or not a list of kinds');
  else {
    for (const k of m.kinds) if (!KINDS.includes(k)) p.push(`the kind ${k} is not one of ${KINDS.join(', ')} (kit/manifest.ts; a new kind is asked of the user)`);
    if (new Set(m.kinds).size !== m.kinds.length) p.push('kinds names a kind twice');
    if (FORMS.includes(m.base) && !m.kinds.includes('form-control')) p.push(`its base ${m.base} is a form base, and kinds lacks form-control`);
    if (!FORMS.includes(m.base) && m.kinds.includes('form-control')) p.push(`form-control in kinds, and its base ${m.base} is not a form base`);
  }
  // kinds against the role the manifest states (a11y.role, first word): the validator's accepts, its interactive test and the native-control lines read kinds, so a kind a role implies must be there, and a kind no role backs must not.
  if (Array.isArray(m.kinds)) {
    const role = /^[a-z]+/.exec(m.a11y?.role ?? '')?.[0] ?? null;
    const implied = ROLE_KINDS[role] ?? [];
    for (const k of implied) if (!m.kinds.includes(k)) p.push(`a11y.role is ${role} and kinds lacks ${k}: a ${role} is ${implied.join(' and ')} (the validator's accepts and interactive tests read kinds; the table is ROLE_KINDS in scripts/check/schema.mjs)`);
    for (const [k, roles] of Object.entries(KIND_ROLES)) if (m.kinds.includes(k) && !roles.includes(role)) p.push(`${k} in kinds, and a11y.role is ${role ?? 'none'}: ${k} needs a role of ${roles.join(', ')} (KIND_ROLES in scripts/check/schema.mjs; a new role such as menuitem or tab goes in that table and ROLE_KINDS)`);
  }
  // A prop's purpose, where its type or name settles it (the catalog a model reads shows it): an enum is config, name is id, a form state is state, defaultValue is config.
  for (const pr of m.props ?? []) {
    const want = pr.type === 'enum' ? 'config' : pr.name === 'name' ? 'id' : ['disabled', 'required', 'checked', 'readonly'].includes(pr.name) ? 'state' : pr.name === 'defaultValue' ? 'config' : null;
    if (want && pr.purpose !== undefined && pr.purpose !== want) p.push(`prop ${pr.name} has the purpose ${pr.purpose}, and ${pr.type === 'enum' ? 'an enum' : pr.name} is ${want}`);
  }
  if (!str(m.use)) p.push('use is missing: say when to choose it');
  if (!['stable', 'experimental'].includes(m.status)) p.push('status is not stable or experimental');
  if (!Array.isArray(m.states)) p.push('states is not a list (an empty list if it has none)');
  if (!Array.isArray(m.behaviour) || m.behaviour.some((b) => typeof b !== 'string')) p.push('behaviour is not a list of sentences');
  if (!Array.isArray(m.effects)) p.push('effects is not a list (an empty list if it does nothing to what is inside)');
  for (const e of m.effects ?? []) { keysIn(e, ['on', 'does'], 'an effect'); if (e.on !== '*' && !KINDS.includes(e.on)) p.push(`an effect on ${e.on}, which is not a kind or *`); if (!str(e.does)) p.push('an effect with no does'); }
  for (const pr of m.props ?? []) {
    keysIn(pr, ['name', 'type', 'default', 'values', 'attribute', 'note', 'purpose', 'required', 'valueNotes'], `prop ${pr.name}`);
    if (!['content', 'id', 'state', 'config'].includes(pr.purpose)) p.push(`prop ${pr.name} has no purpose (content, id, state or config)`);
    if (!PROP_TYPES.includes(pr.type)) p.push(`prop ${pr.name} has the type ${pr.type}, which is not one of ${PROP_TYPES.join(', ')} (PROP_TYPES in kit/manifest.ts)`);
    if (pr.type === 'files' && pr.attribute !== false) p.push(`prop ${pr.name} is a files prop and has an attribute: a list of File cannot be written in markup, so attribute is false (no schema of attributes holds it)`);
    if ('required' in pr && typeof pr.required !== 'boolean') p.push(`prop ${pr.name}: required is not true or false`);
    if (pr.type === 'enum') { const keys = Object.keys(pr.valueNotes ?? {}); if (!pr.valueNotes || !same(keys, pr.values ?? [])) p.push(`prop ${pr.name}: valueNotes and values differ: ${diff(keys, pr.values ?? [])}`); }
    else if (pr.valueNotes) p.push(`prop ${pr.name} is not an enum and has valueNotes`);
  }
  for (const c of m.children ?? []) {
    if (c.repeats !== undefined && (c.repeats !== true || !c.part)) p.push(`part "${c.part}": repeats is true, on a named part, or left out`);
    keysIn(c, ['part', 'by', 'what', 'accepts', 'count', 'order', 'repeats'], `part "${c.part}"`);
    for (const t of c.accepts ?? []) {
      if (/^ui-/.test(t) || t.includes('-') && !KINDS.includes(t)) p.push(`part "${c.part}" accepts ${t}: a ui- tag is never in accepts; name its kind`);
      else if (!KINDS.includes(t) && t !== 'text' && !/^[a-z][a-z0-9]*$/.test(t)) p.push(`part "${c.part}" accepts ${t}, which is not a kind, text or a native tag`);
    }
    if (c.count !== undefined && !['one', 'optional', 'many'].includes(c.count)) p.push(`part "${c.part}": count ${c.count} is not one, optional or many`);
    if (c.order !== undefined && !['first', 'last', 'any'].includes(c.order)) p.push(`part "${c.part}": order ${c.order} is not first, last or any`);
  }
  for (const w of m.within ?? []) {
    const mm = /^([a-z][a-z0-9-]*)(?: > \[data-part=([\w-]+)\])?$/.exec(w);
    const host = mm && [...ctx.components, ...(ctx.blocks ?? [])].find((c) => c.tag === mm[1]);
    if (!mm) p.push(`within "${w}" is not <tag> or <tag> > [data-part=<part>]`);
    else if (!host) p.push(`within "${w}" names ${mm[1]}, which is not a kit component or block`);
    else if (mm[2] && !host.children.some((c) => c.part === mm[2])) p.push(`within "${w}": ${mm[1]} has no part ${mm[2]}`);
  }
  for (const e of m.events ?? []) keysIn(e, ['name', 'when', 'detail', 'value'], `event ${e.name}`);
  for (const s of m.states ?? []) if (!isObj(s) || !str(s.name) || !str(s.means) || !str(s.reach)) p.push(`state ${nameOfState(s)} is not { name, means, reach }`); else keysIn(s, ['name', 'means', 'reach', 'drive'], `state ${s.name}`);
  p.push(...a11yProblems(m));
  const ruleIds = (m.rules ?? []).map((r) => r.id);
  if (!Array.isArray(m.rules)) p.push('rules is not a list (an empty list if it has none)');
  for (const r of m.rules ?? []) {
    keysIn(r, ['id', 'text'], `rule ${r.id}`);
    if (BUILT_IN.includes(r.id)) p.push(`rule ${r.id} takes the id of a built-in error: every markup is checked for that already`);
    else if (!RULES.includes(r.id)) p.push(`rule ${r.id}: the validator does not implement it (scripts/validate.mjs RULES: ${RULES.join(', ')})`);
    if (!str(r.text)) p.push(`rule ${r.id} has no text`);
    if (!(m.counterExamples ?? []).some((x) => x.breaks === r.id)) p.push(`no counter-example trips rule ${r.id}: a rule nothing trips is a rule nothing enforces`);
  }
  if (!Array.isArray(m.counterExamples) || !m.counterExamples.length) p.push('no counter-example: every manifest has at least one');
  for (const x of m.counterExamples ?? []) {
    keysIn(x, ['title', 'markup', 'breaks', 'fix'], `counter-example "${x.title}"`);
    if (!BUILT_IN.includes(x.breaks) && !ruleIds.includes(x.breaks)) p.push(`counter-example "${x.title}" breaks ${x.breaks}, which is no built-in error and none of its rules`);
  }
  if (!Array.isArray(m.examples)) p.push('examples is not a list');
  for (const e of m.examples ?? []) { keysIn(e, ['title', 'markup'], 'an example'); if (!str(e.title) || !str(e.markup)) p.push('an example with no title or markup'); }
  for (const a of m.avoid ?? []) {
    keysIn(a, ['when', 'instead', 'why'], 'an avoid');
    if (a.instead === m.tag) { p.push(`avoid "${a.when}": instead is ${m.tag} itself`); continue; }
    // Every choice that holds the instead; the avoid stands when one of them also has an option for this tag (an option can sit in several choices: ui-select, ui-tabs).
    const holding = ctx.choices.filter((ch) => ch.options.some((o) => o.use === a.instead));
    const forTag = (ch) => ch.options.some((o) => o.use === m.tag || o.use.startsWith(m.tag + ' '));
    if (!holding.length) p.push(`avoid "${a.when}": instead "${a.instead}" is the use of no option in kit/choices.ts`);
    else if (!holding.some(forTag)) p.push(holding.length === 1 ? `avoid "${a.when}": the choice ${holding[0].id} has no option for ${m.tag}` : `avoid "${a.when}": no choice that holds ${a.instead} (${holding.map((ch) => ch.id).join(', ')}) has an option for ${m.tag}`);
  }
  return p;
}
/** Each example and each fix passes the validator and draws no `accepts` advice (a manifest's own markup holds only what it accepts); each counter-example fails with exactly its rule. */
function exampleProblems(m, cat) {
  const p = [];
  const say = (r) => r.errors.map((e) => `${e.id} (${e.at}: ${e.message})`).join('; ');
  const unaccepted = (r) => r.advice.filter((a) => a.id === 'accepts').map((a) => `${a.at}: ${a.message}`).join('; ');
  for (const [title, markup] of [['example', m.example], ...(m.examples ?? []).map((e) => [`example "${e.title}"`, e.markup])]) {
    const r = validate(markup, cat, { fragment: true });
    if (r.errors.length) p.push(`its ${title} fails: ${say(r)}`);
    if (unaccepted(r)) p.push(`its ${title} holds what its parts do not accept (accepts advice): ${unaccepted(r)}`);
  }
  for (const x of m.counterExamples ?? []) {
    const r = validate(x.markup, cat);
    const advised = ADVICE_RULES.includes(x.breaks); // a rule of advice (L-077): the counter-example draws that advice and no error
    const ids = advised ? [...new Set(r.advice.filter((a) => a.id === x.breaks).map((a) => a.id))] : [...new Set(r.errors.map((e) => e.id))];
    if (advised && r.errors.length) p.push(`counter-example "${x.title}" fails with ${say(r)}, and ${x.breaks} is advice: it must draw no error`);
    else if (ids.length !== 1 || ids[0] !== x.breaks) p.push(`counter-example "${x.title}" fails with ${ids.join(', ') || 'nothing'}, not ${x.breaks} alone${r.errors.length ? `: ${say(r)}` : ''}`);
    const f = validate(x.fix, cat);
    if (f.errors.length) p.push(`the fix of counter-example "${x.title}" fails: ${say(f)}`);
    if (advised && f.advice.some((a) => a.id === x.breaks)) p.push(`the fix of counter-example "${x.title}" still draws the advice ${x.breaks}`);
    if (unaccepted(f)) p.push(`the fix of counter-example "${x.title}" holds what its parts do not accept (accepts advice): ${unaccepted(f)}`);
  }
  return p;
}
const kitSheets = [];
for (const o of list) for (const file of cssFiles(o)) if (!kitSheets.some((s) => s.file === file)) kitSheets.push({ file, text: await read('kit/components', file).catch(() => '') });
for (const file of layerSheets) kitSheets.push({ file, text: await read(file).catch(() => '') });
const kitCatalog = S.derived.cat;
/** The scripts a component's folder ships (its .js files, tests aside), for requiresProblems. */
const folderScripts = async (m) => { const dir = at('kit/components', m.id); const { readdir } = await import('node:fs/promises'); return Promise.all((await readdir(dir)).filter((f) => f.endsWith('.js') && !f.endsWith('.test.js')).map(async (f) => ({ file: `kit/components/${m.id}/${f}`, text: await read('kit/components', m.id, f) }))); };
for (const m of list) {
  const bad = [...schemaProblems(m, { components: list, blocks: layerData.blocks, sheets: kitSheets, choices: kitChoices }), ...requiresProblems(m, await folderScripts(m)), ...createsProblems(m.creates, await folderScripts(m))];
  check(!bad.length, `kit/${m.id}: the manifest holds to the schema`, bad.join('; '));
  const exBad = exampleProblems(m, kitCatalog);
  check(!exBad.length, `kit/${m.id}: its examples pass the validator and each counter-example fails for its rule alone`, `${exBad.join('; ')} (npm run validate -- --fresh <file> prints the same; scripts/validate.mjs's header says what each id means)`);
}
{
  // pattern-not-loaded (D218), on the kit's own catalog (the fixture catalog has no patterns): a document that links a tokens or kit stylesheet and uses a pattern is red, green when its
  // sheet is linked or a loader starts; a commented-out start and a pattern in a template are red; a page that links no kit file, and a fragment, are not judged
  const rows = [
    ['pattern-not-loaded', '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@affine-ui/tokens@0.45.0/reset.css"><span class="badge">New</span>', {}, ['pattern-not-loaded']],
    ['pattern-not-loaded: its sheet linked', '<link rel="stylesheet" href="tokens/reset.css"><link rel="stylesheet" href="kit/patterns/badge/badge.css"><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: the loader started with patterns', '<link rel="stylesheet" href="tokens/reset.css"><script type="module">startLoader(table, { patterns: true });</script><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: the loader started without patterns (L-461)', '<link rel="stylesheet" href="tokens/reset.css"><script type="module">startLoader(table);</script><span class="badge">New</span>', {}, ['pattern-not-loaded']],
    ['pattern-not-loaded: the loader started with patterns false', '<link rel="stylesheet" href="tokens/reset.css"><script type="module">startLoader(table, { patterns: false });</script><span class="badge">New</span>', {}, ['pattern-not-loaded']],
    ['pattern-not-loaded: patterns: true only in a comment', '<link rel="stylesheet" href="tokens/reset.css"><script type="module">startLoader(table /* , { patterns: true } */);</script><span class="badge">New</span>', {}, ['pattern-not-loaded']],
    // L-467 (the review of L-461): a start is patterns-off only where the parse proves it; any other spelling of the option leaves the page unjudged
    ['pattern-not-loaded: the option quoted', '<link rel="stylesheet" href="tokens/reset.css"><script type="module">startLoader(table, { "patterns": true });</script><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: the option single-quoted', '<link rel="stylesheet" href="tokens/reset.css"><script type="module">startLoader(table, { \'patterns\': true });</script><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: the option as !0', '<link rel="stylesheet" href="tokens/reset.css"><script type="module">startLoader(table,{patterns:!0});</script><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: the option shorthand', '<link rel="stylesheet" href="tokens/reset.css"><script type="module">const patterns = true; startLoader(table, { patterns });</script><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: the option from a name', '<link rel="stylesheet" href="tokens/reset.css"><script type="module">startLoader(table, { patterns: on });</script><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: the option as 1', '<link rel="stylesheet" href="tokens/reset.css"><script type="module">startLoader(table, { patterns: 1 });</script><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: the options from a variable', '<link rel="stylesheet" href="tokens/reset.css"><script type="module">startLoader(table, window.loaderOptions);</script><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: options with no patterns key', '<link rel="stylesheet" href="tokens/reset.css"><script type="module">startLoader(table, { root: document.body });</script><span class="badge">New</span>', {}, ['pattern-not-loaded']],
    ['pattern-not-loaded: the option as !1', '<link rel="stylesheet" href="tokens/reset.css"><script type="module">startLoader(table, { patterns: !1 });</script><span class="badge">New</span>', {}, ['pattern-not-loaded']],
    ['pattern-not-loaded: a page\'s own components/ module is no kit file', '<link rel="stylesheet" href="tokens/reset.css"><script type="module">import \'./components/app.js\';</script><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: an @import with no space', '<link rel="stylesheet" href="tokens/reset.css"><style>@import"kit/patterns/badge/badge.css";</style><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: a minified import', '<link rel="stylesheet" href="tokens/reset.css"><script type="module">import{a}from"./app.js";a();</script><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: a commented-out start', '<link rel="stylesheet" href="tokens/reset.css"><script type="module">/* startLoader(table, { patterns: true }); */</script><span class="badge">New</span>', {}, ['pattern-not-loaded']],
    ['pattern-not-loaded: in a template', '<link rel="stylesheet" href="tokens/reset.css"><template><span class="badge">New</span></template>', {}, ['pattern-not-loaded']],
    ['pattern-not-loaded: a page that links no kit file', '<link rel="stylesheet" href="site.css"><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: an external module script may start the loader', '<link rel="stylesheet" href="tokens/reset.css"><script type="module" src="./app.js"></script><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: a bundle stylesheet may hold the pattern', '<link rel="stylesheet" href="tokens/reset.css"><link rel="stylesheet" href="dist/main.css"><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: a reset.css that is no tokens file', '<link rel="stylesheet" href="css/reset.css"><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: the loader imported under another name', '<link rel="stylesheet" href="tokens/reset.css"><script type="module">import { startLoader as go } from \'@affine-ui/kit/core/loader.js\'; go(t, { patterns: true });</script><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: a theme file under tokens/ is a tokens file', '<link rel="stylesheet" href="dist/packages/tokens/themes/affine.css"><span class="badge">New</span>', {}, ['pattern-not-loaded']],
    ['pattern-not-loaded: a fragment', '<link rel="stylesheet" href="tokens/reset.css"><span class="badge">New</span>', { fragment: true }, []],
    // What a parse can see of a page that loads CSS another way (L-460, the review of PR 7): an inline style's @import and a preloaded style are links; an inline script that
    // imports a module that is not the kit's, or makes a link, may load the sheet, so the page is not judged
    ['pattern-not-loaded: an inline style @imports its sheet', '<link rel="stylesheet" href="tokens/reset.css"><style>@import url("kit/patterns/badge/badge.css");</style><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: an inline style @imports its sheet by a bare string', '<link rel="stylesheet" href="tokens/reset.css"><style>@import "kit/patterns/badge/badge.css" layer(kit);</style><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: an inline style @imports another kit sheet', '<link rel="stylesheet" href="tokens/reset.css"><style>@import url("kit/patterns/table/table.css");</style><span class="badge">New</span>', {}, ['pattern-not-loaded']],
    ['pattern-not-loaded: an inline style @imports a bundle', '<link rel="stylesheet" href="tokens/reset.css"><style>@import url("dist/main.css");</style><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: a commented-out @import', '<link rel="stylesheet" href="tokens/reset.css"><style>/* @import url("kit/patterns/badge/badge.css"); */</style><span class="badge">New</span>', {}, ['pattern-not-loaded']],
    ['pattern-not-loaded: a style preloaded and switched on load', '<link rel="stylesheet" href="tokens/reset.css"><link rel="preload" as="style" href="kit/patterns/badge/badge.css" onload="this.rel=\'stylesheet\'"><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: an inline module imports the page\'s own file', '<link rel="stylesheet" href="tokens/reset.css"><script type="module">import \'./app.js\';</script><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: an inline module imports by import()', '<link rel="stylesheet" href="tokens/reset.css"><script type="module">import(\'./app.js\');</script><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: an inline script makes a link', '<link rel="stylesheet" href="tokens/reset.css"><script>const l = document.createElement(\'link\'); l.rel = \'stylesheet\'; l.href = h; document.head.append(l);</script><span class="badge">New</span>', {}, []],
    ['pattern-not-loaded: an inline module imports only a kit define file', '<link rel="stylesheet" href="tokens/reset.css"><script type="module">import \'@affine-ui/kit/components/button/button.define.js\';</script><span class="badge">New</span>', {}, ['pattern-not-loaded']],
    ['pattern-not-loaded: an inline module imports a kit define file from a pinned CDN address', '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@affine-ui/tokens@0.45.0/reset.css"><script type="module">import \'https://cdn.jsdelivr.net/npm/@affine-ui/kit@0.45.0/components/button/button.define.js\';</script><span class="badge">New</span>', {}, ['pattern-not-loaded']],
    ['pattern-not-loaded: an import in a comment', '<link rel="stylesheet" href="tokens/reset.css"><script type="module">// import \'./app.js\';\n</script><span class="badge">New</span>', {}, ['pattern-not-loaded']],
  ];
  const miss = rows.filter(([, m, o, want]) => validate(m, kitCatalog, o).errors.map((e) => e.id).join() !== want.join()).map(([w, m, o]) => `${w}: got ${validate(m, kitCatalog, o).errors.map((e) => e.id).join() || 'nothing'}`);
  check(!miss.length, 'validator: pattern-not-loaded fails a page that links the kit by <link>, starts no loader and uses a pattern whose stylesheet it does not link, templates included, a commented-out loader too; a linked sheet, a loader start that is not proven patterns-off (any spelling of the option, or options the parse cannot read; by name or by its module), a page that links any other stylesheet or loads a script from a file, and a fragment pass; an @import in an inline style and a preloaded style count as links, and an inline script that imports a module that is not a kit file or makes a link leaves the page unjudged (39 fixtures)', miss.join('; '));
}
{
  // creates: the kit elements a script makes, both ways; a pattern's from its script, a block's or shell's held to its `uses` and its private components
  const js = (text) => [{ file: 'f.js', text }], bad = [];
  for (const m of layerData.patterns) for (const p of createsProblems(m.creates, m.script ? [{ file: m.script, text: await read(m.script) }] : [])) bad.push(`${m.selector}: ${p}`);
  const { readdir } = await import('node:fs/promises');
  for (const layer of ['blocks', 'shells']) for (const m of layerData[layer]) for (const f of (await readdir(at('kit', layer, m.id), { recursive: true })).filter((x) => x.endsWith('.js') && !x.endsWith('.test.js'))) {
    for (const t of elementsMade(await read('kit', layer, m.id, f))) if (!m.uses.components.includes(t.replace(/^ui-/, '')) && !t.startsWith(`${m.tag}`)) bad.push(`${m.tag}: ${f} makes ${t}, which \`uses\` does not name`);
  }
  const cases = [
    ['one made and not named', undefined, "const c = document.createElement('ui-x');", 'makes ui-x'], ['one made by a helper', undefined, "el('ui-x'); h('ui-y', {})", 'makes ui-x, ui-y'], ['one written as markup', undefined, "this.innerHTML = '<ui-x></ui-x>';", 'makes ui-x'],
    ['one named and not made', ['ui-x'], "// document.createElement('ui-x')", 'no script makes'], ['a list that is none', 'ui-x', '', 'is not a list'],
  ];
  const miss = cases.filter(([, creates, text, want]) => !createsProblems(creates, js(text)).join().includes(want)).map(([n]) => n);
  if (createsProblems(undefined, js("el.closest('ui-x'); // <ui-y>\nx.id = `ui-x-${1}`; when('ui-x')")).length) miss.push('an element looked up, not made, was refused');
  check(!bad.length && !miss.length, `creates: each kit element a component's or a pattern's script makes is named, and only those, and a block's or shell's is in its \`uses\`; ${cases.length} faults are caught and an element only looked up passes, on fixtures`, [...bad, ...miss].join('; '));
}
{
  // requires (D217): the shape and the hosts both ways, each fault on a fixture alone
  const js = (text) => [{ file: 'f.js', text }], net = (host) => ({ network: [{ host, what: 'Fetches a thing.' }] });
  const want = [
    ['a host a script fetches from, undeclared', {}, js("const u = 'https://cdn.example.com/a';"), /does not declare/],
    ['a declared host no script names', { requires: net('cdn.example.com') }, js('const u = 1;'), /no shipped script/],
    ['a declared host only a comment names', { requires: net('cdn.example.com') }, js("// const u = 'https://cdn.example.com/a';"), /no shipped script/],
    ['an upper-case address, undeclared', {}, js("const u = 'HTTPS://CDN.EXAMPLE.COM/a';"), /does not declare/],
    ['an entry with no what', { requires: { network: [{ host: 'cdn.example.com' }] } }, js(''), /not \{ host, what \}/],
    ['a key besides network', { requires: { network: [], csp: 'x' } }, js(''), /is not \{ network/],
  ];
  const miss = want.filter(([, m, f, re]) => { const got = requiresProblems(m, f); return got.length !== 1 || !re.test(got[0]); }).map(([w, m, f]) => `${w}: ${requiresProblems(m, f).join(' | ') || 'nothing'}`);
  if (requiresProblems({ requires: net('cdn.example.com') }, js("const u = 'https://cdn.example.com/a';")).length) miss.push('a declared host its script names was flagged');
  // only a component, which can declare it, may fetch: a host any other shipped kit script names (core, patterns, blocks, shells; tests aside) fails
  const { readdir } = await import('node:fs/promises');
  const others = [];
  for (const dir of ['kit/core', 'kit/patterns', 'kit/blocks', 'kit/shells']) for (const f of (await readdir(at(dir), { recursive: true })).map((x) => String(x).split('\\').join('/')).filter((x) => x.endsWith('.js') && !x.endsWith('.test.js') && !x.includes('/test/'))) {
    const hosts = hostsNamed(await read(dir, f)); if (hosts.length) others.push(`${dir}/${f} fetches from ${hosts.join(', ')}, and only a component's manifest can declare a host: move the fetch into a component and declare it`);
  }
  if (!hostsNamed("fetch('https://example.com/a')").length) miss.push('a host in a script outside a component was not found');
  miss.push(...others);
  check(!miss.length, 'requires (D217): no kit script outside a component names an external host; a component declares each external host a shipped script of its folder fetches from, and only those; an undeclared host, one only a comment names, an upper-case address and two malformed shapes each fail (fixtures)', miss.join('; '));
}
/** What is wrong with an option's `use`: a kit tag, a registered pattern's selector (D219) or "a native <…>", and nothing else. */
const optionUseProblems = (c, o, comps, pats) => {
  const p = [], tag = /^(ui-[a-z-]+)(?:\s|$)/.exec(o.use ?? '')?.[1], selector = /^[a-z][a-z0-9]*\.[\w-]+$/.test(o.use ?? '') ? o.use : null;
  if (tag && !comps.some((m) => m.tag === tag)) p.push(`choice ${c.id}: ${tag} is not a kit component`);
  if (selector && !pats.some((m) => m.selector === selector)) p.push(`choice ${c.id}: ${selector} is not a kit pattern's selector`);
  if (!tag && !selector && !/^a native </.test(o.use ?? '')) p.push(`choice ${c.id}: "${o.use}" is neither a kit tag, a pattern's selector (D219) nor "a native <…>"`);
  return p;
};
{
  const p = [];
  const ids = kitChoices.map((c) => c.id);
  if (new Set(ids).size !== ids.length) p.push('two choices share an id');
  for (const c of kitChoices) {
    for (const k of Object.keys(c)) if (!['id', 'question', 'options'].includes(k)) p.push(`choice ${c.id} has the unknown key ${k}`);
    if (!c.question?.trim() || !Array.isArray(c.options) || c.options.length < 2) p.push(`choice ${c.id} needs a question and two options or more`);
    for (const o of c.options ?? []) {
      if (!o.when?.trim() || !o.use?.trim()) p.push(`choice ${c.id}: an option has no when or use`);
      p.push(...optionUseProblems(c, o, list, layerData.patterns));
    }
  }
  check(!p.length, 'kit/choices.ts: each choice has a question and options that name a kit tag, a pattern\'s selector or a native element (each avoid is checked against it in its manifest\'s schema line)', p.join('; '));
}
// Every choice is named by some manifest's avoid: an avoid names a choice when its instead is the use of one of the choice's options and
// the choice has an option for the manifest's own tag (the schema line's rule), so a consumer who reaches for the wrong option is told.
// UNNAMED_CHOICES: a choice left with no avoid on purpose, by id, each with its reason in a comment. None since L-028.
const UNNAMED_CHOICES = [];
/** The ids of the choices no avoid of `manifests` names, but those in `except`. */
const unnamedChoices = (choices, manifests, except = []) => choices.filter((ch) => !except.includes(ch.id) && !manifests.some((m) => { const own = m.tag ?? m.selector; return (m.avoid ?? []).some((a) => a.instead !== own
  && ch.options.some((o) => o.use === a.instead) && ch.options.some((o) => o.use === own || o.use.startsWith(own + ' '))); })).map((ch) => ch.id); // a pattern by its selector (D219)
{
  // the option rule and the naming rule on patterns (D219): a selector no pattern has is red, a registered one green; a pattern's avoid names a choice by its selector, and one with no option in it does not
  const ch = { id: 'fx', question: 'Which?', options: [{ when: 'a', use: 'span.badge' }, { when: 'b', use: 'span.tag' }] };
  const miss = [];
  if (optionUseProblems(ch, { use: 'span.nope' }, list, layerData.patterns).length !== 1) miss.push('span.nope was not refused');
  if (optionUseProblems(ch, { use: 'span.badge' }, list, layerData.patterns).length) miss.push('span.badge was refused');
  if (optionUseProblems(ch, { use: 'span' }, list, layerData.patterns).length !== 1) miss.push('a bare element was not refused');
  const pat = (selector, instead) => ({ selector, avoid: [{ when: 'x', instead, why: 'y' }] });
  if (unnamedChoices([ch], [pat('span.badge', 'span.tag')]).length) miss.push('a pattern\'s avoid naming the choice by its selector was not counted');
  if (!unnamedChoices([ch], [pat('span.count', 'span.tag')]).length) miss.push('a pattern with no option in the choice was counted');
  check(!miss.length, 'kit/choices.ts: an option may name a registered pattern\'s selector and no other, and a pattern\'s avoid names a choice by its selector only when it has an option there (D219; 5 fixtures)', miss.join('; '));
}
{
  const left = unnamedChoices(kitChoices, [...list, ...layerData.patterns], UNNAMED_CHOICES);
  check(!left.length, 'kit/choices.ts: every choice is named by the avoid of a manifest that has an option in it', `no avoid names ${left.join(', ')}: add one to the manifest of the option a consumer would wrongly reach for, its instead the right option's use word for word, or list the choice in UNNAMED_CHOICES in scripts/check/schema.mjs with the reason`);
  const faults = [];
  const fixture = { id: 'fixture', question: 'Which?', options: [{ when: 'a', use: 'ui-avatar' }, { when: 'b', use: 'ui-spinner' }] };
  const avatar = (instead) => ({ tag: 'ui-avatar', avoid: [{ when: 'x', instead, why: 'y' }] });
  for (const [what, choices, manifests, except, want] of [
    ['a choice no avoid of the kit names', [fixture], list, [], ['fixture']],
    ['an avoid whose instead is in the choice, on a tag with no option in it', [fixture], [{ tag: 'ui-button', avoid: [{ when: 'x', instead: 'ui-spinner', why: 'y' }] }], [], ['fixture']],
    ['an avoid whose instead is its own tag', [fixture], [avatar('ui-avatar')], [], ['fixture']],
    ['an avoid whose instead is in another choice only', [fixture], [avatar('ui-select')], [], ['fixture']],
    ['an avoid that names it', [fixture], [avatar('ui-spinner')], [], []],
    ['a choice listed as an exception', [fixture], [], ['fixture'], []],
  ]) { const got = unnamedChoices(choices, manifests, except); if (JSON.stringify(got) !== JSON.stringify(want)) faults.push(`${what}: expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); }
  check(!faults.length, 'kit/choices.ts: the every-choice-named line catches each fault in its fixtures (6 fixtures)', faults.join('; '));
}
// kit/a2ui.ts (L-086): the A2UI basic catalog mapped to Affine markup is plain data nothing reads, so this line ties it to the kit: every ui-, block-
// or shell- tag and every pattern selector it names in an `affine` field exists, so a rename or a removal cannot leave the table stale.
/** The names in `table` (A2uiComponent[]) that are no tag or selector of `known`. */
const a2uiUnknown = (table, known) => table.flatMap((c) => (c.affine.match(/\b(?:ui|block|shell)-[a-z-]+|\b[a-z]+\.[a-z-]+/g) ?? []).filter((n) => !known.has(n)).map((n) => `${c.a2ui}: ${n}`));
{
  const { a2uiBasicCatalog } = await import(at('kit/a2ui.ts'));
  const layerTags = [];
  for (const reg of ['kit/blocks/registry.ts', 'kit/shells/registry.ts']) layerTags.push(...((await import(at(reg))).default ?? []).map((m) => m.tag));
  const selectors = ((await import(at('kit/patterns/registry.ts'))).default ?? []).map((m) => m.selector);
  const known = new Set([...list.map((m) => m.tag), ...layerTags, ...selectors]);
  const bad = a2uiUnknown(a2uiBasicCatalog, known);
  check(!bad.length && a2uiBasicCatalog.length === 18, 'kit/a2ui.ts: the 18 A2UI basic components each map to a tag or pattern the kit holds', bad.length ? `names no kit element: ${bad.join(', ')}` : `${a2uiBasicCatalog.length} entries, not 18`);
  const faults = [];
  for (const [what, table, want] of [
    ['a renamed tag', [{ a2ui: 'Text', affine: 'ui-texty', props: [] }], ['Text: ui-texty']],
    ['a missing pattern', [{ a2ui: 'Divider', affine: 'hr.rule', props: [] }], ['Divider: hr.rule']],
    ['a known tag with its attribute', [{ a2ui: 'Row', affine: 'ui-stack row', props: [] }], []],
  ]) { const got = a2uiUnknown(table, known); if (JSON.stringify(got) !== JSON.stringify(want)) faults.push(`${what}: expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); }
  check(!faults.length, 'kit/a2ui.ts: the mapping line catches a renamed tag and a missing pattern (3 fixtures)', faults.join('; '));
  // L-208: the machine-readable half of the table, which kit/core/a2ui.js reads. Each `tags` entry is a kit tag or pattern selector; each `attr` is an attribute of one of those tags (a prop, by propAttribute); a `values` map is held to the prop's enum.
  const a2uiTies = (table, byTag) => table.flatMap((c) => {
    const out = [];
    if (!c.tags?.length) out.push(`${c.a2ui}: no tags`);
    for (const t of c.tags ?? []) if (!known.has(t)) out.push(`${c.a2ui}: tag ${t} is no kit tag or selector`);
    for (const p of c.props) if (p.attr) {
      const owners = (c.tags ?? []).map((t) => byTag.get(t)).filter(Boolean), prop = owners.flatMap((e) => e.props).find((q) => propAttribute(q) === p.attr);
      if (!prop) out.push(`${c.a2ui}: ${p.from} sets ${p.attr}, which no tag of ${(c.tags ?? []).join(', ')} has`);
      else if (prop.type === 'enum') for (const v of Object.values(p.values ?? {})) if (!prop.values.includes(v)) out.push(`${c.a2ui}: ${p.from} maps to ${v}, not one of ${prop.values.join(', ')}`);
    }
    return out;
  });
  {
    // locale-not-between (L-230, L-261): a ui-locale inside a kit element hides what it wraps from it; one holding only its phrases script hides nothing
    const real = JSON.parse(await read('kit/catalog.json')), F = { fragment: true };
    const ids = (m) => validate(m, real, F).errors.map((e) => e.id);
    const only = ids('<ui-select aria-label="S"><ui-locale><script type="application/json" data-part="phrases">{}</script></ui-locale><ui-option value="a">A</ui-option></ui-select>');
    const holds = ids('<ui-select aria-label="S"><ui-locale><ui-option value="a">A</ui-option></ui-locale></ui-select>');
    check(!only.includes('locale-not-between') && holds.includes('locale-not-between'), 'validate: a ui-locale inside a kit element is between only when it holds more than its script (2 fixtures)', `script only: [${only}]; an option inside: [${holds}]: the rule in scripts/validate.mjs reads the locale's element children other than script`);
  }
  const byTagKit = new Map(catalogEntries(JSON.parse(await read('kit/catalog.json'))).filter((x) => x.entry.tag).map((x) => [x.entry.tag, x.entry]));
  const ties = a2uiTies(a2uiBasicCatalog, byTagKit);
  const tied = [
    ['no tags', [{ a2ui: 'Text', tags: [], props: [] }], 'no tags'],
    ['an unknown tag', [{ a2ui: 'Text', tags: ['ui-texty'], props: [] }], 'ui-texty is no kit tag'],
    ['an attribute no tag has', [{ a2ui: 'Text', tags: ['ui-text'], props: [{ from: 'x', attr: 'nosuch' }] }], 'sets nosuch'],
    ['a value outside the enum', [{ a2ui: 'Text', tags: ['ui-text'], props: [{ from: 'variant=h1', attr: 'variant', values: { h1: 'giant' } }] }], 'maps to giant'],
  ].filter(([, table, want]) => !a2uiTies(table, byTagKit).some((m) => m.includes(want))).map(([what]) => what);
  check(!ties.length && !tied.length, 'kit/a2ui.ts: each component lists its `tags` (kit tags or selectors) and each `attr` and `values` row names an attribute of one of them and a value of its enum; a table with no tags, an unknown tag, an attribute no tag has or a value off the enum is refused (4 fixtures)', `${ties.slice(0, 4).join('; ')}${tied.length ? `; the fixtures did not fail: ${tied.join(', ')}` : ''}`);
  // scripts/build/package-schemas.mjs keeps its own copy of the validator's global attributes (the two cannot import each other): the copies are equal
  const validator = await import('../validate.mjs');
  check(isDeepStrictEqual([...validator.GLOBAL].sort(), [...GLOBAL_ATTRS].sort()) && isDeepStrictEqual([...validator.FORM_GLOBAL], [...FORM_GLOBAL_ATTRS]) && !isDeepStrictEqual([...validator.GLOBAL].sort(), [...GLOBAL_ATTRS, 'nosuch'].sort()), "scripts/build/package-schemas.mjs: the global attributes its schemas allow (GLOBAL) are the validator's own (GLOBAL and FORM_GLOBAL of scripts/validate.mjs); a copy with one more is not equal (fixture)", 'update the list in scripts/build/package-schemas.mjs to match validate.mjs');
}
// The validator proved on a fixture catalog, made in memory by catalogFrom from fixture manifests on the schema (THE TABLE's rows, trimmed), so it does not move as the real manifests change.
const fx = (id, kinds, o = {}) => ({ id, tag: `ui-${id}`, class: 'X', base: o.base ?? 'UIElement', file: `${id}.js`, css: `${id}.css`, kinds, status: o.status ?? 'stable', summary: id, use: id, props: o.props ?? [], children: o.children ?? [],
  ...(o.within ? { within: o.within } : {}), effects: [], events: [], states: [], provides: o.provides ?? [], consumes: o.consumes ?? [], tokens: [], colors: [], properties: [], a11y: { role: null, name: '', keys: [] },
  example: `<ui-${id}></ui-${id}>`, examples: [], rules: (o.rules ?? []).map((r) => ({ id: r, text: r })), counterExamples: [], behaviour: [] });
const str = (name, purpose = 'content') => ({ name, type: 'string', default: '', purpose });
const bool = (name) => ({ name, type: 'boolean', default: false, purpose: 'state' });
const en = (name, values) => ({ name, type: 'enum', default: values[0], values, purpose: 'config', valueNotes: Object.fromEntries(values.map((v) => [v, v])) });
const part = (p, by, accepts, more = {}) => ({ part: p, by, what: p || 'content', ...(accepts ? { accepts } : {}), ...more });
const fixtureComponents = [
  fx('icon', ['icon', 'part'], { props: [str('name', 'id'), en('size', ['md', 'sm', 'lg'])], children: [part('glyph', 'element'), part('', 'author', ['svg'], { count: 'optional' })] }),
  fx('button', ['action', 'form-control', 'control'], { base: 'UIFormElement', props: [str('name', 'id'), bool('disabled'), en('variant', ['default', 'primary', 'quiet']), en('type', ['button', 'submit', 'reset']), en('size', ['md', 'sm'])], children: [part('', 'author', ['text', 'icon']), part('submit', 'element')], rules: ['icon-only-needs-name'] }),
  fx('field', ['field'], { props: [str('label'), str('help'), en('layout', ['auto', 'stacked', 'inline', 'hidden'])], children: [part('label', 'element', ['text']), part('', 'author', ['form-control', 'input', 'select', 'textarea']), part('message', 'author', ['text'], { repeats: true }), part('help', 'element', ['text'])], rules: ['field-needs-label', 'field-one-control'] }),
  fx('input', ['form-control', 'control'], { base: 'UITextElement', props: [str('name', 'id'), str('placeholder'), { name: 'maxlength', type: 'number', default: -1, purpose: 'config' }, bool('disabled')], children: [part('', 'author', ['icon', 'text', 'action', 'form-control']), part('text', 'element', [])], rules: ['needs-name', 'nests-small-controls'] }),
  fx('select', ['form-control', 'control'], { base: 'UIFormElement', provides: ['SelectContext'], props: [str('name', 'id'), str('placeholder')], children: [part('', 'author', ['icon'], { count: 'optional', order: 'first' }), part('list', 'author', ['option']), part('value', 'element'), part('chevron', 'element')], rules: ['needs-name'] }),
  fx('option', ['option', 'part'], { consumes: ['SelectContext'], within: ['ui-select > [data-part=list]'], props: [str('value', 'id'), bool('disabled')], children: [part('', 'author', ['text', 'icon']), part('label', 'author', ['text']), part('end', 'author', ['text'])], rules: ['needs-text', 'option-label-in-part'] }),
  { ...fx('card', ['surface'], { props: [str('heading')], children: [part('heading', 'element', ['text']), part('description', 'author', ['text']), part('', 'author'), part('actions', 'author', ['action', 'a'])] }),
    counterExamples: [{ title: 'An input among the actions', markup: '<ui-card heading="x"><div data-part="actions"><ui-input aria-label="E"></ui-input></div></ui-card>', breaks: 'accepts', fix: '<ui-card heading="x"><ui-input aria-label="E"></ui-input><div data-part="actions"><ui-button>Go</ui-button></div></ui-card>' }] },
  fx('join', ['group'], { children: [part('', 'author', ['form-control'])], rules: ['join-needs-joinable'] }),
  fx('radio-group', ['group', 'form-control'], { base: 'UIFormElement', provides: ['RadioContext'], props: [str('name', 'id'), str('value', 'state')], children: [part('', 'author', ['option', 'group'])], rules: ['needs-name'] }),
  fx('radio', ['option', 'control'], { consumes: ['RadioContext'], props: [{ ...str('value', 'id'), required: true }, bool('disabled')], children: [part('mark', 'element'), part('', 'author', ['text', 'icon'])], rules: ['needs-text'] }),
  fx('beta', ['surface'], { status: 'experimental' }),
  fx('checkbox', ['form-control', 'control'], { base: 'UIToggleElement', props: [str('name', 'id'), bool('disabled'), en('size', ['md', 'sm', 'lg'])], children: [part('mark', 'element'), part('', 'author', ['text', 'icon'])], rules: ['needs-text'] }),
  fx('pair', ['surface'], { children: [part('', 'author', ['action'], { count: 'one', order: 'last' }), part('body', 'author', ['text'])] }), // fixture only: count one, order last
  fx('image', ['part'], { props: [str('src'), str('alt'), en('variant', ['medium-feature', 'header'])], children: [part('image', 'element')], rules: ['needs-alt'] }),
];
const fixtureCss = { button: 'ui-button { border-radius: VAR( --radius-start, 1px); }', input: 'ui-input { border-radius: var(--radius-start, 1px) var(--radius-end); }', select: '/* var(--radius-start) */ ui-select { color: red; }' };
const fixtureCatalog = (comps = fixtureComponents) => catalogFrom({ components: comps, choices: kitChoices, kinds: KINDS, version: '0.0.0', css: (m) => fixtureCss[m.id] ?? '' });
// The parser forms, each with the tree it must give. The browser line holds each engine's <template> parse to the same trees.
const PARSER_FORMS = [
  ['a comment', '<!-- a note --><ui-button>Save</ui-button>', [{ comment: ' a note ' }, ['ui-button', [], ['Save']]]],
  ['an upper-case tag and attribute', '<UI-BUTTON VARIANT="primary">Save</UI-BUTTON>', [['ui-button', [['variant', 'primary']], ['Save']]]],
  ['unquoted and bare attributes', '<ui-button variant=primary disabled>Save</ui-button>', [['ui-button', [['variant', 'primary'], ['disabled', '']], ['Save']]]],
  ['a <br>', '<ui-button>Save<br>now</ui-button>', [['ui-button', [], ['Save', ['br', [], []], 'now']]]],
  ['& and &amp;', '<ui-button aria-label="Save &amp; close">Fish & chips &lt;3&#33;</ui-button>', [['ui-button', [['aria-label', 'Save & close']], ['Fish & chips <3!']]]],
  ['> inside quotes', '<ui-button aria-label="a > b">x</ui-button>', [['ui-button', [['aria-label', 'a > b']], ['x']]]],
  ['a <p> closed by a <div>', '<ui-card><p data-part="description">a<div>b</div></ui-card>', [['ui-card', [], [['p', [['data-part', 'description']], ['a']], ['div', [], ['b']]]]]],
  ['a duplicate attribute', '<ui-button variant="quiet" variant="primary">x</ui-button>', [['ui-button', [['variant', 'quiet']], ['x']]]],
  ['an svg of the author\'s own, self-closed and camel-cased', '<ui-icon><svg viewBox="0 0 256 256"><path d="M0 0h256v256z"/><linearGradient id="g"></linearGradient></svg></ui-icon>', [['ui-icon', [], [['svg', [['viewBox', '0 0 256 256']], [['path', [['d', 'M0 0h256v256z']], []], ['linearGradient', [['id', 'g']], []]]]]]]],
  ['li, dt, dd and option with their end tags left out', '<ul><li>a<li>b</ul><dl><dt>x<dd>y</dl><select><option>a<option>b</select>', [['ul', [], [['li', [], ['a']], ['li', [], ['b']]]], ['dl', [], [['dt', [], ['x']], ['dd', [], ['y']]]], ['select', [], [['option', [], ['a']], ['option', [], ['b']]]]]],
  ['a <p> left open at its parent\'s end', '<ui-card><ul><li>a</ul><p>text</ui-card>', [['ui-card', [], [['ul', [], [['li', [], ['a']]]], ['p', [], ['text']]]]]],
  ['a table, its tbody left out', '<table><tr><td>a<td>b</table>', [['table', [], [['tbody', [], [['tr', [], [['td', [], ['a']], ['td', [], ['b']]]]]]]]]],
];
{
  const cat = fixtureCatalog();
  const D = {}, F = { fragment: true }, U = { upgraded: true, fragment: true };
  const opt = '<div data-part="list"><ui-option value="eu">Europe</ui-option></div>';
  // [what, markup, mode, the error ids exactly, advice ids it must hold]
  const cases = [
    ['parse: an unclosed tag', '<ui-button>Save', D, ['parse']], ['parse: green', '<ui-button>Save</ui-button>', D, []],
    ['parse: a self-closed custom element', '<ui-button>Save<ui-icon name="x"/></ui-button>', D, ['parse']],
    ['parse: an end tag that closes nothing', '<ui-button>Save</ui-button></div>', D, ['parse']],
    ['parse: an unclosed tag still validates the rest', '<ui-button variant="big">', D, ['parse', 'enum-value']],
    ['unknown-tag', '<ui-nope></ui-nope>', D, ['unknown-tag']],
    ['unknown-attribute', '<ui-button colour="red">Save</ui-button>', D, ['unknown-attribute']], ['unknown-attribute: on*', '<ui-button onclick="go()">Save</ui-button>', D, ['unknown-attribute']],
    ['unknown-attribute: green, globals', '<ui-button id="s" class="x" style="" title="t" lang="en" dir="ltr" hidden tabindex="0" inert autofocus role="button" aria-pressed="true" data-x="1">Save</ui-button>', D, []],
    ['enum-value', '<ui-button variant="big">Save</ui-button>', D, ['enum-value']], ['enum-value: green', '<ui-button variant="primary">Save</ui-button>', D, []],
    ['boolean-value', '<ui-button disabled="false">Save</ui-button>', D, ['boolean-value']], ['boolean-value: green', '<ui-button disabled="DISABLED">Save</ui-button><ui-button disabled="">Save</ui-button>', D, []],
    ['number-value', '<ui-input maxlength="ten" aria-label="Name"></ui-input>', D, ['number-value']], ['number-value: green', '<ui-input maxlength=" 10 " aria-label="Name"></ui-input>', D, []],
    ['missing-prop', '<ui-radio-group name="plan" aria-label="Plan"><ui-radio>Free</ui-radio></ui-radio-group>', D, ['missing-prop']], ['missing-prop: green', '<ui-radio-group name="plan" aria-label="Plan"><ui-radio value="free">Free</ui-radio></ui-radio-group>', D, []],
    ['unknown-part', '<ui-card><div data-part="footer"></div></ui-card>', D, ['unknown-part']], ['unknown-part: green', '<ui-card><div data-part="actions"><ui-button>Go</ui-button></div></ui-card>', D, []],
    ['part-twice: a part that repeats, twice', '<ui-field label="A"><ui-input name="a"></ui-input><span data-part="message" data-match="valueMissing">x</span><span data-part="message" data-match="tooShort">y</span></ui-field>', D, []],
    ['part-twice: a part of it that does not repeat, twice', '<ui-field label="A"><ui-input name="a"></ui-input><div data-part="help">x</div><div data-part="help">y</div></ui-field>', D, ['part-twice']],
    ['part-twice', '<ui-card><p data-part="description">a</p><p data-part="description">b</p></ui-card>', D, ['part-twice']],
    ['count', `<ui-select aria-label="Region"><ui-icon name="a"></ui-icon><ui-icon name="b"></ui-icon>${opt}</ui-select>`, D, ['count']], ['count: green', `<ui-select aria-label="Region"><ui-icon name="a"></ui-icon>${opt}</ui-select>`, D, []],
    ['accepts: a button in a button is an error', '<ui-button><ui-button>Inner</ui-button>Outer</ui-button>', D, ['accepts']],
    ['accepts: a card in a field is advice', '<ui-field label="Email"><ui-card heading="x"></ui-card><ui-input name="e"></ui-input></ui-field>', D, [], ['accepts']],
    ['accepts: a ui-input in a card\'s actions (THE TABLE\'s counter-example)', '<ui-card heading="x"><div data-part="actions"><ui-input aria-label="E"></ui-input></div></ui-card>', D, ['accepts']],
    ['accepts: a native button in a card\'s actions is an error', '<ui-card><div data-part="actions"><button>Go</button></div></ui-card>', D, ['accepts']],
    ['accepts: a part that accepts nothing', '<ui-input aria-label="Name"><span data-part="text"><ui-button size="sm">x</ui-button></span></ui-input>', D, ['accepts']],
    ['accepts: kind option, not the native <option>', '<ui-select aria-label="R"><div data-part="list"><option>A</option></div></ui-select>', D, [], ['accepts']],
    ['within: an option outside a select is an error (context not reported with it)', '<div><ui-option value="eu">Europe</ui-option></div>', D, ['within']],
    ['within: the same as a fragment passes', '<div><ui-option value="eu">Europe</ui-option></div>', F, []],
    ['within: nested in the list passes, with advice', '<ui-select aria-label="R"><div data-part="list"><div><ui-option value="eu">Europe</ui-option></div></div></ui-select>', D, [], ['accepts']],
    ['context: a radio alone', '<ui-radio value="a">A</ui-radio>', D, ['context']], ['context: a radio alone as a fragment', '<ui-radio value="a">A</ui-radio>', F, []],
    ['native-control', '<ui-input aria-label="Name"><span><input></span></ui-input>', D, ['native-control']], ['native-control: green in a field', '<ui-field label="Email"><input name="e"></ui-field>', D, []],
    ['created-part', '<ui-card heading="x"><p data-part="description" data-created>d</p></ui-card>', U, ['created-part']],
    ['created-part: green', '<ui-card heading="x"><h2 data-part="heading" data-created>x</h2></ui-card><ui-button type="submit">Go<button data-part="submit" data-created hidden type="submit"></button></ui-button>', U, []],
    ['created-part: not upgraded', '<ui-card heading="x"><p data-part="description" data-created>d</p></ui-card>', D, []],
    ['icon-only-needs-name', '<ui-button><ui-icon name="trash"></ui-icon></ui-button>', D, ['icon-only-needs-name']], ['icon-only-needs-name: green', '<ui-button aria-label="Delete"><ui-icon name="trash"></ui-icon></ui-button>', D, []],
    ['needs-name', '<ui-input name="email"></ui-input>', D, ['needs-name']], ['needs-name: as a fragment', '<ui-input name="email"></ui-input>', F, []],
    ['needs-name: green when hidden from the accessibility tree', '<ui-input name="x" aria-hidden="true"></ui-input>', D, []], ['needs-name: aria-hidden="false" hides nothing', '<ui-input name="x" aria-hidden="false"></ui-input>', D, ['needs-name']],
    ['needs-name: green by field, label for and aria-label', '<ui-field label="Email"><ui-input name="e"></ui-input></ui-field><label for="q">Q</label><ui-input id="q"></ui-input><ui-input aria-label="R"></ui-input>', D, []],
    ['needs-text', `<ui-select aria-label="Region"><div data-part="list"><ui-option value="eu"> </ui-option></div></ui-select>`, D, ['needs-text']], ['needs-text: green', `<ui-select aria-label="Region">${opt}</ui-select>`, D, []],
    ['option-label-in-part: bare text beside an end part is advice, no error', '<ui-select aria-label="R"><div data-part="list"><ui-option value="a">Save<span data-part="end">Ctrl S</span></ui-option></div></ui-select>', D, [], ['option-label-in-part']],
    ['option-label-in-part: an unmarked span is bare text too', '<ui-select aria-label="R"><div data-part="list"><ui-option value="a"><span>Save</span><span data-part="end">Ctrl S</span></ui-option></div></ui-select>', D, [], ['option-label-in-part']],
    ['option-label-in-part: green with the label in its part, an icon before it', '<ui-select aria-label="R"><div data-part="list"><ui-option value="a"><ui-icon name="x"></ui-icon><span data-part="label">Save</span><span data-part="end">Ctrl S</span></ui-option></div></ui-select>', D, [], { exact: [] }],
    ['option-label-in-part: green with no end part', `<ui-select aria-label="R">${opt}</ui-select>`, D, [], { exact: [] }],
    ['option-label-in-part: the advice also in a fragment', '<ui-option value="a">Save<span data-part="end">Ctrl S</span></ui-option>', F, [], ['option-label-in-part']],
    // needs-alt (L-079): an absent alt is an error, in a document and in a fragment; alt="" (decorative, written bare or empty) passes; aria-hidden="true" hides it from everyone.
    ['needs-alt: no alt', '<ui-image src="a.png"></ui-image>', D, ['needs-alt']], ['needs-alt: no alt, in a fragment too', '<ui-image src="a.png"></ui-image>', F, ['needs-alt']],
    ['needs-alt: green with alt=""', '<ui-image src="a.png" alt=""></ui-image><ui-image src="b.png" alt></ui-image>', D, []], ['needs-alt: green with its text', '<ui-image src="a.png" alt="A cat"></ui-image>', D, []],
    ['needs-alt: an aria-label is no alt', '<ui-image src="a.png" aria-label="A cat"></ui-image>', D, ['needs-alt']], ['needs-alt: green when hidden from the accessibility tree', '<ui-image src="a.png" aria-hidden="true"></ui-image>', D, []],
    ['needs-alt: ALT in upper case is the same attribute', '<UI-IMAGE SRC="a.png" ALT=""></UI-IMAGE>', D, []],
    ['field-needs-label', '<ui-field><ui-input name="e"></ui-input></ui-field>', D, ['field-needs-label']], ['field-needs-label: green with its own label', '<ui-field><label data-part="label">Email</label><ui-input name="e"></ui-input></ui-field>', D, []],
    ['field-one-control', '<ui-field label="Name"><ui-input name="a"></ui-input><ui-input name="b" aria-label="B"></ui-input></ui-field>', D, ['field-one-control']],
    ['field-one-control: green, a control nested in the control and a button', '<ui-field label="Name"><ui-input name="a"><ui-button size="sm">Go</ui-button></ui-input></ui-field>', D, []],
    ['nests-small-controls', '<ui-input aria-label="Q"><ui-button>Go</ui-button></ui-input>', D, ['nests-small-controls']], ['nests-small-controls: green', '<ui-input aria-label="Q"><ui-button size="sm">Go</ui-button></ui-input>', D, []],
    ['join-needs-joinable', `<ui-join><ui-input aria-label="E"></ui-input><ui-select aria-label="R">${opt}</ui-select></ui-join>`, D, ['join-needs-joinable']], ['join-needs-joinable: green', '<ui-join><ui-input aria-label="E"></ui-input><ui-button>Go</ui-button></ui-join>', D, []],
    ['order: an icon after the list is advice', `<ui-select aria-label="R">${opt}<ui-icon name="globe"></ui-icon></ui-select>`, D, [], ['order']],
    ['stray-part', '<div><p data-part="description">x</p></div>', D, [], ['stray-part']],
    ['experimental', '<ui-beta></ui-beta>', D, [], ['experimental']],
    ...PARSER_FORMS.filter(([w]) => !/duplicate|closed by/.test(w)).map(([w, markup]) => [`parser: ${w}`, markup, D, []]),
    ['parser: an upper-case enum is still checked', '<UI-BUTTON VARIANT="big">Save</UI-BUTTON>', D, ['enum-value']], ['parser: an unquoted enum is still checked', '<ui-button variant=big>Save</ui-button>', D, ['enum-value']],
    // the parser: what the browser accepts is no error; a <p> left open is advice until something lands inside it by mistake
    ['parse: a <p> left open at its parent\'s end is advice', '<ui-card><p>text</ui-card>', D, [], { exact: ['parse'] }],
    ['parse: content after an end tag the browser ignored', '<ui-card><p>text</ui-card><ui-button>Go</ui-button>', D, ['parse']],
    ['parse: an end tag ignored because a <div> is open', '<ui-button><div>x</ui-button>', D, ['parse']],
    ['parse: an HTML tag inside an svg ends it', '<ui-icon><svg><p>x</p></svg></ui-icon>', D, ['parse']],
    ['parse: a table is no error, a cell outside one is advice', '<ui-card><table><thead><tr><th>h<tbody><tr><td>a</table></ui-card><td>x</td>', D, [], ['parse']],
    // the review of 2026-11-23: the kit's own markup
    ['nests-small-controls: an icon is no control', '<ui-input aria-label="E"><ui-icon name="x"></ui-icon></ui-input>', D, []],
    // A mark keeps its default size, md, inside an input (L-039): unsized, md and sm fit; lg is the largest and fails; a button at md, its default and its largest, fails.
    ['nests-small-controls: an unsized mark is md and fits', '<ui-input aria-label="E"><span data-part="text"></span><ui-checkbox aria-label="x"></ui-checkbox></ui-input>', D, []],
    ['nests-small-controls: a mark at md fits', '<ui-input aria-label="E"><span data-part="text"></span><ui-checkbox size="md" aria-label="x"></ui-checkbox></ui-input>', D, []],
    ['nests-small-controls: a mark at sm fits', '<ui-input aria-label="E"><span data-part="text"></span><ui-checkbox size="sm" aria-label="x"></ui-checkbox></ui-input>', D, []],
    ['nests-small-controls: a mark at lg', '<ui-input aria-label="E"><span data-part="text"></span><ui-checkbox size="lg" aria-label="x"></ui-checkbox></ui-input>', D, ['nests-small-controls']],
    ['nests-small-controls: a button at md, written', '<ui-input aria-label="E"><span data-part="text"></span><ui-button size="md">Go</ui-button></ui-input>', D, ['nests-small-controls']],
    ['field-needs-label: a field with no control, a row of actions', '<ui-field><div class="bar"><ui-button type="submit">Save</ui-button></div></ui-field>', D, []],
    ['needs-text: a checkbox named by aria-label', '<ui-checkbox aria-label="Exact"></ui-checkbox>', D, []], ['needs-text: a checkbox with neither', '<ui-checkbox></ui-checkbox>', D, ['needs-text']],
    ['needs-text: an option is its text alone', '<ui-select aria-label="R"><div data-part="list"><ui-option value="a" aria-label="A"></ui-option></div></ui-select>', D, ['needs-text']],
    ['needs-text: a radio is its text alone', '<ui-radio-group name="p" aria-label="P"><ui-radio value="a" aria-label="A"></ui-radio></ui-radio-group>', D, ['needs-text']],
    ['needs-text: in a fragment too', '<ui-option value="eu"> </ui-option>', F, ['needs-text']],
    ['unknown-attribute: what a text control mirrors', '<ui-input aria-label="x" inputmode="numeric" enterkeyhint="go" autocapitalize="off" autocorrect="off" spellcheck="true"></ui-input>', D, []],
    ['unknown-attribute: HTML globals, and form on a form control', '<ui-button form="f" popovertarget="m" translate="no" accesskey="s" draggable="false" popover part="p">Go</ui-button>', D, []],
    ['unknown-attribute: form on what is no form control', '<ui-card form="f"></ui-card>', D, ['unknown-attribute']],
    ['accepts: a button in a button through a span', '<ui-button><span><ui-button>in</ui-button></span>out</ui-button>', D, ['accepts']],
    ['accepts: a link in a button through a span', '<ui-button><span><a href="/x">in</a></span>out</ui-button>', D, ['accepts']],
    ['nests-small-controls: through a span', '<ui-input aria-label="q"><span><ui-button>Go</ui-button></span></ui-input>', D, ['nests-small-controls']],
    ['icon-only-needs-name: through a span', '<ui-button><span><ui-icon name="trash"></ui-icon></span></ui-button>', D, ['icon-only-needs-name']],
    ['nested-interactive: a ui-button in a native a', '<a href="/x"><ui-button>in</ui-button></a>', D, ['nested-interactive']],
    ['nested-interactive: a ui-button in a native button, through a span', '<button><span><ui-button>in</ui-button></span></button>', D, ['nested-interactive']],
    ['nested-interactive: green, a label holds its control', '<label>Name <ui-input name="n"></ui-input></label>', D, []],
    ['accepts: a link among a card\'s actions', '<ui-card><div data-part="actions"><a href="/x">More</a><ui-button>Go</ui-button></div></ui-card>', D, []],
    // each line below holds a branch the cases above leave free
    ['count: none of one', '<ui-pair></ui-pair>', D, ['count']], ['count: two of one', '<ui-pair><ui-button>a</ui-button><ui-button>b</ui-button></ui-pair>', D, ['count']],
    ['order: last, green', '<ui-pair><span data-part="body">x</span><ui-button>a</ui-button></ui-pair>', D, [], { exact: [] }], ['order: last', '<ui-pair><ui-button>a</ui-button><span data-part="body">x</span></ui-pair>', D, [], ['order']],
    ['created-part: a created element that is no part', '<ui-card heading="x"><span data-created>x</span></ui-card>', U, ['created-part']],
    ['accepts: text in a part that accepts text is no advice', '<ui-card heading="x"><span data-part="description">Some <b>bold</b> text</span></ui-card>', D, [], { exact: [] }],
    ['needs-name: green by aria-labelledby', '<ui-input aria-labelledby="l"></ui-input>', D, []],
    ['needs-name: a field names its first control only', '<ui-field label="x"><ui-input name="a"></ui-input><ui-input name="b"></ui-input></ui-field>', D, ['field-one-control', 'needs-name']],
    ['field-one-control: a hidden input and a button are no control', '<ui-field label="x"><input type="hidden" name="t"><ui-input name="a"></ui-input><ui-button>Go</ui-button></ui-field>', D, []],
    ['native-control: not reported beside accepts', '<ui-button><input>x</ui-button>', D, ['accepts']],
    ['native-control: in a group that is a form control', '<ui-radio-group name="p" aria-label="P"><span><input></span></ui-radio-group>', D, ['native-control']],
    ['within: a part of that name under another tag', '<ui-card><div data-part="list"><ui-option value="a">A</ui-option></div></ui-card>', D, ['unknown-part', 'within']],
    ['accepts: a native a is interactive', '<ui-button><a href="/x">x</a></ui-button>', D, ['accepts']],
    ['accepts: kind option is interactive', '<ui-button><ui-option value="a">A</ui-option></ui-button>', F, ['accepts']],
    ['number-value: empty', '<ui-input maxlength="" aria-label="N"></ui-input>', D, ['number-value']],
    ['accepts: no part "" on the schema accepts nothing unmarked', '<ui-beta><ui-button>x</ui-button></ui-beta>', D, ['accepts']],
    // A <template>'s content is a fragment of its own (L-047): still read, in either mode and at any depth, but nothing in it looks up past it and nothing above reaches into it.
    ['template: a wrong element inside is still read', '<div><template><ui-button variant="big">Save</ui-button></template></div>', D, ['enum-value']],
    ['template: a nested one is read too', '<template><div><template><ui-button variant="big">Save</ui-button></template></div></template>', D, ['enum-value']],
    ['template: its content is a fragment (an unnamed input, a bare option, a lone radio)', '<template><ui-input></ui-input><div><ui-option value="eu">Europe</ui-option></div><ui-radio value="a">A</ui-radio></template>', D, []],
    ['template: a correct example inside passes', '<template><ui-select aria-label="R"><div data-part="list"><ui-option value="eu">Europe</ui-option></div></ui-select></template>', D, []],
    ['template: the document around it is still a document', '<ui-input></ui-input><template><ui-input></ui-input></template>', D, ['needs-name']],
    ['template: a kit control above does not hold its native control', '<ui-button><template><input></template>x</ui-button>', D, []],
    ['template: a native a above does not hold its button', '<a href="#x"><template><button>x</button></template>x</a>', D, []],
    ['template: upgraded mode stops at it (a data-created element inside is no created part)', '<ui-button><template><ui-button><span data-created="">x</span></ui-button></template>x</ui-button>', U, []],
  ];
  const faults = [];
  {
    const n = validate('<ui-input></ui-input><template><ui-input></ui-input></template>', cat).errors.filter((e) => e.id === 'needs-name').length;
    if (n !== 1) faults.push(`template: the unnamed input outside a template is one needs-name and the one inside none; got ${n}`);
  }
  for (const [what, markup, mode, want, wantAdvice = []] of cases) {
    let r;
    try { r = validate(markup, cat, mode); } catch (e) { faults.push(`${what}: threw ${line1(e)}`); continue; }
    const ids = [...new Set(r.errors.map((e) => e.id))].sort();
    if (JSON.stringify(ids) !== JSON.stringify([...want].sort())) faults.push(`${what}: expected errors [${want.join(', ')}], got [${ids.join(', ')}]${r.errors.length ? ` (${r.errors.map((e) => e.message).join(' | ')})` : ''}`);
    if (!Array.isArray(wantAdvice)) { if (JSON.stringify(r.advice.map((x) => x.id)) !== JSON.stringify(wantAdvice.exact)) faults.push(`${what}: expected advice exactly [${wantAdvice.exact.join(', ')}], got [${r.advice.map((x) => `${x.id}: ${x.message}`).join(' | ')}]`); continue; }
    for (const a of wantAdvice) if (!r.advice.some((x) => x.id === a)) faults.push(`${what}: expected advice ${a}, got [${r.advice.map((x) => x.id).join(', ')}]`);
  }
  {
    // needs-name: a label element and a field name a form control only, so a group that is none (a toggle group) is unnamed by either, and the message does not send it to a field.
    const group = fx('toggles', ['group'], { children: [part('', 'author', ['action'])], rules: ['needs-name'] });
    const gcat = fixtureCatalog([...fixtureComponents.map((m) => (m.id === 'field' ? { ...m, children: m.children.map((c) => (c.part === '' ? { ...c, accepts: [...c.accepts, 'group'] } : c)) } : m)), group]);
    const g = '<ui-button>L</ui-button>';
    for (const [what, markup, want] of [
      ['in a field', `<ui-field label="A"><ui-toggles>${g}</ui-toggles></ui-field>`, true], ['by a label for its id', `<label for="t">A</label><ui-toggles id="t">${g}</ui-toggles>`, true],
      ['inside a label', `<label>A <ui-toggles>${g}</ui-toggles></label>`, true], ['by aria-label', `<ui-toggles aria-label="A">${g}</ui-toggles>`, false],
      ['a form control inside a label', '<label>A <ui-input></ui-input></label>', false],
    ]) { const ids = validate(markup, gcat).errors.map((e) => e.id); if (ids.includes('needs-name') !== want) faults.push(`needs-name, a group that is no form control ${what}: expected ${want ? '' : 'no '}needs-name, got [${ids.join(', ')}]`); }
    const said = (markup) => validate(markup, gcat).errors.find((e) => e.id === 'needs-name')?.message ?? '';
    if (!said(`<ui-field label="A"><ui-toggles>${g}</ui-toggles></ui-field>`).includes('does not name it')) faults.push(`needs-name tells a group that is no form control to use a field: ${said(`<ui-field label="A"><ui-toggles>${g}</ui-toggles></ui-field>`)}`);
    if (!said('<ui-input></ui-input>').includes('put it in a ui-field')) faults.push(`needs-name no longer offers a field to a form control: ${said('<ui-input></ui-input>')}`);
  }
  {
    // head-holds-title (D51): a heading or a description directly in the surface is an error; inside its head part it is none, and a part inside a part the
    // kit element declares is no stray-part. A part inside a plain element, or inside a part of no kit element, still is.
    const panel = fx('panel', ['surface'], { props: [str('heading')], children: [part('head', 'element'), part('heading', 'element', ['text']), part('description', 'author', ['text']), part('', 'author')], rules: ['head-holds-title'] });
    const pcat = fixtureCatalog([...fixtureComponents, panel]);
    for (const [what, markup, mode, want, advice] of [
      ['a description directly in it', '<ui-panel heading="x"><p data-part="description">d</p></ui-panel>', {}, ['head-holds-title'], []],
      ['an author\'s heading directly in it', '<ui-panel><h2 data-part="heading">x</h2><p>b</p></ui-panel>', {}, ['head-holds-title'], []],
      ['a heading and a description in the head', '<ui-panel><div data-part="head"><h2 data-part="heading">x</h2><p data-part="description">d</p></div><p>b</p></ui-panel>', {}, [], []],
      ['upgraded: the created head and heading, the description in the head', '<ui-panel heading="x"><div data-part="head" data-created=""><strong data-part="heading" data-created="">x</strong></div><p>b</p></ui-panel>', { upgraded: true, fragment: true }, [], []],
      ['a description in a plain div of it is a stray part', '<ui-panel><div><p data-part="description">d</p></div></ui-panel>', {}, [], ['stray-part']],
      ['a head of no kit element holds a stray part', '<div data-part="head"><p data-part="description">d</p></div>', {}, [], ['stray-part', 'stray-part']],
      ['a part in the head is a part: what it does not accept', '<ui-panel><div data-part="head"><p data-part="description">d <ui-button>Go</ui-button></p></div></ui-panel>', {}, ['accepts'], []],
      ['a part in the head is a part: two of it', '<ui-panel><div data-part="head"><p data-part="description">a</p><p data-part="description">b</p></div></ui-panel>', {}, ['part-twice'], []],
      // the fixture catalog holds no pattern: a dialog with its heading directly in it is no fault here (the layer fixtures below hold the pattern's rule)
      ['a dialog in a catalog with no pattern', '<dialog class="dialog" open><h2 data-part="heading">x</h2></dialog>', {}, [], ['stray-part']],
    ]) {
      const r = validate(markup, pcat, mode), ids = [...new Set(r.errors.map((e) => e.id))].sort(), adv = r.advice.map((x) => x.id);
      if (JSON.stringify(ids) !== JSON.stringify(want) || JSON.stringify(adv) !== JSON.stringify(advice)) faults.push(`head-holds-title, ${what}: expected errors [${want}] and advice [${advice}], got [${ids}] and [${adv}]`);
    }
  }
  {
    // The layers (D55, L-046): a fixture catalog with three patterns, a block with a private component and a shell, made by catalogFrom as the real one is. A pattern is known by its element
    // and class, a block, shell or private component by its tag; inside each the validator reads on; each layer's parts and rules hold as a component's.
    const lp = (id, selector, children, rules = [], counterExamples = []) => ({ id, summary: id, use: id, status: 'experimental', element: selector.split('.')[0], selector, css: `${id}.css`, script: null, exports: [], children: children.map((c) => ({ part: c, by: 'author', what: c || 'content' })), tokens: [], colors: [], properties: [], a11y: { role: null, name: '', keys: [] }, example: `<${selector.split('.')[0]} class="${selector.split('.')[1]}"></${selector.split('.')[0]}>`, notes: [], rules: rules.map((r) => ({ id: r, text: r })), counterExamples });
    const le = (id, tag, o = {}) => ({ id, tag, class: 'X', base: 'UIElement', file: `${id}.js`, css: `${id}.css`, level: 'region', summary: id, use: id, status: 'experimental', props: o.props ?? [], children: (o.children ?? []).map((c) => ({ part: c, by: 'author', what: c || 'content' })), events: [], states: [], provides: [], consumes: [], tokens: [], colors: [], properties: [], a11y: { role: null, name: '', keys: [] }, example: `<${tag}></${tag}>`, examples: [], notes: [], rules: (o.rules ?? []).map((r) => ({ id: r, text: r })), counterExamples: o.counterExamples ?? [], ...(o.layer ? { regions: [], uses: { components: [], patterns: [] }, private: o.private ?? [] } : {}) });
    const cx = { title: 'A heading out of its head', markup: '<dialog class="dialog" aria-label="d"><h2 data-part="heading">x</h2></dialog>', breaks: 'head-holds-title', fix: '<dialog class="dialog" aria-label="d"><div data-part="head"><h2 data-part="heading">x</h2></div></dialog>' };
    const lcat = catalogFrom({ components: fixtureComponents, choices: kitChoices, kinds: KINDS, version: '0.0.0', css: (m) => fixtureCss[m.id] ?? '',
      patterns: [lp('dialog', 'dialog.dialog', ['head', 'heading', 'description', '', 'actions'], ['head-holds-title', 'needs-name'], [cx]), lp('empty', 'div.empty', ['head', 'heading', 'description'], ['head-holds-title']), lp('story', 'section.story', ['pair', 'side', 'code']), lp('table', 'table.table', [''], ['sortable-heading-holds-button'])],
      blocks: [le('x', 'block-x', { layer: true, props: [str('label'), en('place', ['end', 'start'])], children: ['handle', 'dialog', ''], rules: ['needs-name'], private: ['handle'] })],
      shells: [le('y', 'shell-y', { layer: true })],
      private: [{ layer: 'blocks', owner: 'x', list: [le('handle', 'block-x-handle', { children: ['glyph'] })] }] });
    const L = '<block-x aria-label="X">', E = '</block-x>';
    for (const [what, markup, mode, want, advice] of [
      ['a pattern by its element and class: its parts are its own, so no stray-part', '<dialog class="dialog" open aria-label="x"><div data-part="head"><h2 data-part="heading">x</h2><p data-part="description">d</p></div><form method="dialog" data-part="actions"></form></dialog>', {}, [], []],
      ['a data-part a pattern does not declare, directly in it', '<dialog class="dialog" aria-label="x"><div data-part="footer"></div></dialog>', {}, ['unknown-part'], []],
      ['the class on another element is not the pattern', '<div class="dialog"><div data-part="footer"></div></div>', {}, [], ['stray-part']],
      ['the element with a class that only starts with the pattern\'s', '<div class="emptyish"><h2 data-part="heading">x</h2></div>', {}, [], ['stray-part']],
      ['head-holds-title on a pattern, its class among others', '<div class="wide empty"><h3 data-part="heading">x</h3></div>', {}, ['head-holds-title'], []],
      ['head-holds-title on a pattern: a description directly in it', '<dialog class="dialog" aria-label="x"><div data-part="head"><h2 data-part="heading">x</h2></div><p data-part="description">d</p></dialog>', {}, ['head-holds-title'], []],
      ['head-holds-title: a pattern that does not list the rule', '<section class="story" aria-label="s"><h2 data-part="heading">x</h2></section>', {}, ['unknown-part'], []],
      // sortable-heading-holds-button (L-126)
      ['sortable-heading-holds-button: a bare heading', '<table class="table"><thead><tr><th aria-sort="none">N</th></tr></thead></table>', {}, ['sortable-heading-holds-button'], []],
      ['sortable-heading-holds-button: text beside the button', '<table class="table"><thead><tr><th aria-sort="none">N <button type="button">N</button></th></tr></thead></table>', {}, ['sortable-heading-holds-button'], []],
      ['sortable-heading-holds-button: a second element beside the button', '<table class="table"><thead><tr><th aria-sort="none"><button type="button">N</button><span>x</span></th></tr></thead></table>', {}, ['sortable-heading-holds-button'], []],
      ['sortable-heading-holds-button: a link is no button', '<table class="table"><thead><tr><th aria-sort="none"><a href="#">N</a></th></tr></thead></table>', {}, ['sortable-heading-holds-button'], []],
      ['sortable-heading-holds-button: green with the button, a plain heading and a grab-only one', '<table class="table"><thead><tr><th aria-sort="ascending"><button type="button">N</button></th><th>P</th><th data-grab>G</th></tr></thead></table>', {}, [], []],
      ['sortable-heading-holds-button: not the table pattern', '<table class="index"><thead><tr><th aria-sort="none">N</th></tr></thead></table>', {}, [], []],
      ['needs-name on a pattern, as a document', '<dialog class="dialog"><div data-part="head"><h2 data-part="heading">x</h2></div></dialog>', {}, ['needs-name'], []],
      ['needs-name on a pattern, as a fragment', '<dialog class="dialog"><div data-part="head"><h2 data-part="heading">x</h2></div></dialog>', { fragment: true }, [], []],
      ['parts through parts, at any depth', '<section class="story"><div data-part="pair"><div data-part="side"><pre data-part="code">x</pre></div></div></section>', {}, [], []],
      ['a deeper part the pattern does not declare is a stray part, no error', '<section class="story"><div data-part="pair"><b data-part="nope">x</b></div></section>', {}, [], ['stray-part']],
      ['a part under a plain element in a pattern is a stray part', '<section class="story"><div><pre data-part="code">x</pre></div></section>', {}, [], ['stray-part']],
      ['inside a block: an unknown tag', `${L}<ui-nope></ui-nope>${E}`, {}, ['unknown-tag'], []],
      ['inside a block: a component\'s own fault', `${L}<ui-button variant="big">Go</ui-button>${E}`, {}, ['enum-value'], []],
      ['inside a shell: a component\'s own fault', '<shell-y><ui-button variant="big">Go</ui-button></shell-y>', {}, ['enum-value'], []],
      ['inside a block: a pattern\'s rule', `${L}<dialog data-part="dialog" class="dialog"><div data-part="head"></div></dialog>${E}`, {}, ['needs-name'], []],
      ['a block tag the catalog lacks', '<block-nope></block-nope>', {}, ['unknown-tag'], []],
      ['a block\'s attribute that is no prop', '<block-x aria-label="X" colour="red"></block-x>', {}, ['unknown-attribute'], []],
      ['a block\'s enum', '<block-x aria-label="X" place="middle"></block-x>', {}, ['enum-value'], []],
      ['a block\'s props and globals, green', '<block-x aria-label="X" label="l" place="start" id="b" hidden data-x="1"></block-x>', {}, [], []],
      ['a block\'s unknown part', `${L}<div data-part="nope"></div>${E}`, {}, ['unknown-part'], []],
      ['a block\'s own rule', '<block-x></block-x>', {}, ['needs-name'], []],
      ['a block\'s part that is a pattern holds its own parts', `${L}<block-x-handle data-part="handle"><span data-part="glyph">+</span></block-x-handle><dialog data-part="dialog" class="dialog" aria-label="d"><div data-part="head"></div></dialog>${E}`, {}, [], []],
      ['a private component\'s unknown part', `${L}<block-x-handle data-part="handle"><span data-part="nope">+</span></block-x-handle>${E}`, {}, ['unknown-part'], []],
      // L-049: the walk goes on inside a private component, and a shell's own attributes are read as a block's
      ['inside a private component: a component\'s own fault', `${L}<block-x-handle data-part="handle"><span data-part="glyph"><ui-button variant="big">Go</ui-button></span></block-x-handle>${E}`, {}, ['enum-value'], []],
      ['a shell\'s attribute that is no prop', '<shell-y colour="red"></shell-y>', {}, ['unknown-attribute'], []],
    ]) {
      const r = validate(markup, lcat, mode), ids = [...new Set(r.errors.map((e) => e.id))].sort(), adv = r.advice.filter((x) => x.id !== 'experimental').map((x) => x.id);
      if (JSON.stringify(ids) !== JSON.stringify([...want].sort()) || JSON.stringify(adv) !== JSON.stringify(advice)) faults.push(`layers, ${what}: expected errors [${want}] and advice [${advice}], got [${ids}] and [${adv}]${r.errors.length ? ` (${r.errors.map((e) => e.message).join(' | ')})` : ''}`);
    }
    // a pattern's fault is owned by its selector, a block's by its tag, so the CLI prints that manifest's fix (the catalog's corrections hold a layer's counter-examples)
    const owned = (markup) => validate(markup, lcat).errors.map((e) => e.tag).join();
    if (owned(cx.markup) !== 'dialog.dialog') faults.push(`layers: a pattern's head-holds-title is owned by ${owned(cx.markup)}, expected dialog.dialog`);
    if (owned('<block-x></block-x>') !== 'block-x') faults.push(`layers: a block's needs-name is owned by ${owned('<block-x></block-x>')}, expected block-x`);
    const lines = markupReport(validate(cx.markup, lcat), lcat);
    if (!lines.some((l) => l.startsWith(`  fix: ${cx.title}: `))) faults.push(`layers, report: no fix: line for the pattern's counter-example, got ${lines.join(' | ')}`);
  }
  {
    // The CLI's report names the fix of the manifest that owns the fault, though it is reported on the child.
    const lines = markupReport(validate('<ui-card heading="x"><div data-part="actions"><ui-input aria-label="E"></ui-input></div></ui-card>', cat), cat);
    if (!lines.some((l) => l.startsWith('  fix: An input among the actions: '))) faults.push(`report: no fix: line for the card's accepts error, got ${lines.join(' | ')}`);
    for (const [markup, owner] of [['<ui-input aria-label="Q"><ui-button>Go</ui-button></ui-input>', 'ui-input'], ['<ui-join><ui-select aria-label="R"><div data-part="list"><ui-option>A</ui-option></div></ui-select></ui-join>', 'ui-join']]) { const e = validate(markup, cat).errors[0]; if (e?.tag !== owner) faults.push(`${e?.id}: owned by ${e?.tag}, expected ${owner}`); }
  }
  for (const [what, markup, want] of PARSER_FORMS) { const got = markupTree(parseMarkup(markup).nodes); if (JSON.stringify(got) !== JSON.stringify(want)) faults.push(`parser, ${what}: ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`); }
  {
    // A manifest's own markup holds only what its parts accept: a button whose accepts lost `icon` fails on its example's icon, which is advice and no error.
    const narrow = fixtureCatalog(fixtureComponents.map((m) => (m.id === 'button' ? { ...m, children: [part('', 'author', ['text']), part('submit', 'element')] } : m)));
    const button = { ...fixtureComponents.find((m) => m.id === 'button'), example: '<ui-button><ui-icon name="x"></ui-icon>Save</ui-button>' };
    if (!exampleProblems(button, narrow).some((x) => x.includes('accepts advice'))) faults.push('a manifest example that draws accepts advice passes its examples line');
    if (exampleProblems(button, cat).length) faults.push(`a manifest example that draws no advice fails its examples line: ${exampleProblems(button, cat).join('; ')}`);
    const withFix = { ...button, counterExamples: [{ title: 'x', markup: '<ui-button colour="red">x</ui-button>', breaks: 'unknown-attribute', fix: '<ui-button><div>x</div></ui-button>' }] };
    if (!exampleProblems(withFix, cat).some((x) => x.includes('accepts advice'))) faults.push('a counter-example fix that draws accepts advice passes its examples line');
  }
  const j = cat.components.filter((c) => c.joinable).map((c) => c.tag).join(', ');
  if (j !== 'ui-button, ui-input') faults.push(`joinable: ${j}, expected ui-button, ui-input (VAR( in upper case counts, a commented-out read does not)`);
  const need = cat.components.find((c) => c.tag === 'ui-option').needs;
  if (JSON.stringify(need) !== JSON.stringify([{ context: 'SelectContext', from: ['ui-select'] }])) faults.push(`needs of ui-option: ${JSON.stringify(need)}`);
  check(!faults.length, 'schema: the validator catches each fault in its fixtures', faults.join('; '));
}
// The line the validator reports (L-128): written out here for one source, and for 300 lines the number of the line itself. A node on the first line, on the line after blank ones, text that starts at a newline
// (its line is the one that newline ends), CRLF, a fault on the first line and one at the end of the input past the last newline.
{
  const src = '<p>\n<b>one</b>\n\ntwo</p>\n</i>\n<ui-x a=1 a=2>\n', got = [];
  const walk = (list) => { for (const n of list) { got.push(`${n.tag ?? n.type} ${n.line}`); walk(n.children ?? []); } };
  const r = parseMarkup(src); walk(r.nodes);
  const want = ['p 1', 'text 1', 'b 2', 'text 2', 'text 2', 'text 4', 'ui-x 6', 'text 6'], faults = [];
  const eqs = (what, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) faults.push(`${what}: ${JSON.stringify(a)}, want ${JSON.stringify(b)}`); };
  eqs('the nodes', got, want);
  eqs('the errors', r.errors.map((e) => e.at), ['line 5', 'line 6', 'line 7']);
  eqs('an error on the first line', parseMarkup('</i>').errors.map((e) => e.at), ['line 1']);
  eqs('an error after two blank lines', parseMarkup('\n\n</i>').errors.map((e) => e.at), ['line 3']);
  eqs('a CRLF is one line', parseMarkup('a\r\nb</i>').errors.map((e) => e.at), ['line 2']);
  // a long page, so that a search which is right on a few lines and wrong on many is found: an element on each of 300 lines, and at each the line counted again
  const many = Array.from({ length: 300 }, (_, i) => (i % 7 ? `<b>${i}</b>` : '')).join('\n'), wrong = [];
  const lines = many.split('\n').flatMap((l, i) => (l ? [i + 1] : []));
  parseMarkup(many).nodes.filter((n) => n.tag === 'b').forEach((n, i) => { if (n.line !== lines[i]) wrong.push(`${lines[i]} read as ${n.line}`); });
  if (wrong.length) faults.push(`300 lines: ${wrong.slice(0, 3).join(', ')}`);
  check(!faults.length, 'schema: the validator names the line a node or a fault is on (nodes, text that starts at a newline, CRLF, 300 lines)', `${faults.join('; ')}: lineAt in scripts/validate.mjs`);
}
{
  // The kit's own markup through the validator on the real catalog.
  // The validator reads inside a block or shell tag (D55, L-046), so a page is one document, its blocks' content included. A page with no kit element inspected fails, so the line cannot pass by reading nothing.
  const cat = kitCatalog;
  const faults = [], seen = new Map();
  const run = (where, page, markup, mode) => {
    const r = validate(markup, cat, mode);
    for (const e of r.errors) faults.push(`${where}: ${e.id} ${e.at}: ${e.message}`);
    const walk = (nodes) => { for (const n of nodes) if (n.type === 'element') { if (n.tag.startsWith('ui-')) seen.set(page, (seen.get(page) ?? 0) + 1); walk(n.children); } };
    walk(parseMarkup(markup).nodes);
  };
  for (const file of ['demo/index.html', 'demo/shell.html', 'demo/chat.html', 'jig/jig.src.html']) {
    const html = await read(file).catch(() => '');
    const body = /<body[^>]*>([\s\S]*)<\/body>/i.exec(html)?.[1];
    if (body === undefined) { faults.push(`${file}: no <body>`); continue; }
    run(file, file, body, {});
  }
  for (const m of list) for (const [title, markup] of [['example', m.example], ...(m.examples ?? []).map((e) => [`example "${e.title}"`, e.markup])]) run(`kit/${m.id} ${title}`, 'manifests', markup, { fragment: true });
  const { cases: kitCases } = await import(at('kit/test/cases.js'));
  const extra = [...new Set(list.flatMap((m) => kitCases(m).map((c) => c.html)))];
  for (const markup of extra) run(`kit/test/cases.js "${markup.slice(0, 60)}"`, 'kit/test/cases.js', markup, { fragment: true });
  for (const page of ['demo/index.html', 'demo/shell.html', 'demo/chat.html', 'jig/jig.src.html', 'manifests', 'kit/test/cases.js']) if (!seen.get(page)) faults.push(`${page}: no kit element was inspected`);
  check(!faults.length, `schema: the kit's own pages (demo, shell, chat, jig), every manifest example and kit/test/cases.js pass the validator on the real catalog`,
    `${faults.slice(0, 8).join('; ')}${faults.length > 8 ? `; and ${faults.length - 8} more` : ''}: a rule that refuses the kit's own markup is wrong, or the markup is; npm run validate -- --fresh <file> shows one page`);
}
{
  // The built pages whole (L-047): each file as one document, its head, scripts and every <template> included, each template's content a fragment of its own. The site's pages are
  // route templates, so the rules that look up (needs-name, within, context) hold its chrome only. Errors fail, advice is counted. A page with no kit element read, or a site with no
  // template content read, fails, so the line cannot pass by reading nothing; two mutations of the real site, one in a route and one in the chrome, must fail it.
  const pageFaults = (file, html) => {
    const r = validate(html, kitCatalog);
    const nodes = parseMarkup(html).nodes;
    let kitEls = 0, inTemplates = 0;
    const walk = (ns, deep) => { for (const n of ns) if (n.type === 'element') { if (n.tag.startsWith('ui-')) { kitEls++; if (deep) inTemplates++; } walk(n.children, deep || n.tag === 'template'); } };
    walk(nodes, false);
    const faults = r.errors.map((e) => `${file}: ${e.id} ${e.at}: ${e.message}`);
    if (!kitEls) faults.push(`${file}: no kit element was read`);
    if (file.startsWith('site/') && !inTemplates) faults.push(`${file}: no kit element inside a template was read`);
    return { faults, advice: r.advice };
  };
  const faults = [], counts = {};
  const pages = ['site/dist/site.html', 'demo/dist/demo.html', 'demo/shell.html', 'demo/chat.html', 'jig/dist/jig.html'];
  let siteHtml = '';
  for (const file of pages) {
    const html = await read(file).catch(() => null);
    if (html === null) { faults.push(`${file}: cannot be read (npm run build)`); continue; }
    if (file === 'site/dist/site.html') siteHtml = html;
    const r = pageFaults(file, html);
    faults.push(...r.faults);
    for (const a of r.advice) counts[a.id] = (counts[a.id] ?? 0) + 1;
  }
  const said = Object.entries(counts).sort().map(([id, n]) => `${n} ${id}`).join(', ') || 'none';
  check(!faults.length, `schema: the built pages (site, demo, shell, chat, jig) pass the validator whole, each <template>'s content as a fragment (advice: ${said})`,
    `${faults.slice(0, 8).join('; ')}${faults.length > 8 ? `; and ${faults.length - 8} more` : ''}: fix the page's source and rebuild, or the rule; npm run validate <file> shows one page`);
  // The mutations: a wrong enum on the first ui-button inside a route template (a fault in either mode), and an unnamed ui-input in the chrome, before the first route.
  const bad = [];
  const route = siteHtml.indexOf('<template data-route=');
  const inRoute = route < 0 ? '' : siteHtml.slice(0, route) + siteHtml.slice(route).replace('<ui-button ', '<ui-button variant="big" ');
  const inChrome = route < 0 ? '' : siteHtml.slice(0, route) + '<ui-input></ui-input>' + siteHtml.slice(route);
  for (const [what, html, id] of [['a wrong variant in a route', inRoute, 'enum-value'], ['an unnamed input in the chrome', inChrome, 'needs-name']]) {
    if (!html) { bad.push(`${what}: the site has no route template`); continue; }
    const got = pageFaults('site/dist/site.html', html).faults;
    if (!got.some((f) => f.includes(` ${id} `))) bad.push(`${what}: expected ${id}, got [${got.join(' | ')}]`);
  }
  check(!bad.length, 'schema: the built-pages line fails on a wrong variant inside a site route and on an unnamed input in its chrome (2 mutations of the real site)', bad.join('; '));
}
{
  // The demo shows every component: demo/index.html holds at least one element of each registered component. A component that only sits inside another (its manifest's `within`, such as ui-tab-panel
  // inside ui-tabs) is covered by its container, when the page holds a container. A tag in a comment, a `<template>` or a script's text is not an element the page holds. Blocks and shells have pages of their own (the shell page, the jig, the site).
  const tagsOf = (html) => new Set([...html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|template)\b[\s\S]*?<\/\1\s*>/gi, '').matchAll(/<(ui-[a-z0-9-]+)(?=[\s>\/])/gi)].map((m) => m[1].toLowerCase()));
  const uncovered = (html, comps) => { const held = tagsOf(html); return comps.filter((c) => !held.has(c.tag) && !(c.within ?? []).some((w) => held.has(/^(ui-[a-z0-9-]+)/.exec(w)?.[1]))).map((c) => c.tag); };
  const html = await read('demo/index.html').catch(() => '');
  const missing = uncovered(html, list);
  check(!missing.length, `demo: demo/index.html holds an element of every registered component (${list.length}; a part that only sits inside another is covered by its container)`, `no element on the demo for: ${missing.join(', ')}. Add a card for it in demo/index.html, with its define import in demo/demo.js and its stylesheet linked (read its manifest, kit/components/<id>/<id>.manifest.ts), and check the markup with npm run validate`);
  const fix = [{ tag: 'ui-a' }, { tag: 'ui-b-part', within: ['ui-b > [data-part=list]'] }, { tag: 'ui-b' }];
  const cases = [['an element missing', '<ui-b></ui-b>', ['ui-a']], ['a part whose container is held', '<ui-a></ui-a><ui-b></ui-b>', []], ['a part whose container is missing', '<ui-a></ui-a><!-- <ui-b> -->', ['ui-b-part', 'ui-b']], ['a tag only in a comment, and a longer tag name', '<!-- <ui-a> --><ui-a-more></ui-a-more><ui-b></ui-b>', ['ui-a']], ['a tag in upper case', '<UI-A></UI-A><UI-B></UI-B>', []], ['a tag only inside a template', '<template><ui-a></ui-a></template><ui-b></ui-b>', ['ui-a']], ['a tag only in a script string', '<script>const s = "<ui-a></ui-a>";</script><ui-b></ui-b>', ['ui-a']], ['a tag held beside a template and a script', '<template><ui-a></ui-a></template><script type="module">el.innerHTML = "<ui-a>";</script><ui-a></ui-a><ui-b></ui-b>', []]];
  const bad = cases.filter(([, h, want]) => JSON.stringify(uncovered(h, fix)) !== JSON.stringify(want)).map(([what, h, want]) => `${what}: expected ${JSON.stringify(want)}, got ${JSON.stringify(uncovered(h, fix))}`);
  check(!bad.length, 'demo: the every-component rule catches a missing element, a comment, a template, a script string, a longer tag name, and covers a part by its container, on fixtures', bad.join('; '));
}
{
  // The real catalog's own proofs: every named rule is used by a manifest, the user's three cases, and each pattern's examples as documents.
  const faults = [];
  const unusedRules = (manifests) => RULES.filter((id) => !manifests.some((m) => (m.rules ?? []).some((r) => r.id === id)));
  for (const id of unusedRules([...list, ...layerData.patterns])) faults.push(`the rule ${id} is implemented in scripts/validate.mjs and no manifest lists it: a rule nothing uses is dead code, so list it in a manifest's rules or delete it`);
  const cases = [
    ['a button inside a button is an error', '<ui-button><ui-button>Inner</ui-button>Outer</ui-button>', ['accepts'], []],
    ['a card inside a field is advice', '<ui-field label="Email"><ui-card heading="x"></ui-card><ui-input name="e"></ui-input></ui-field>', [], ['accepts']],
    ['an option outside a select\'s list is a within error', '<div><ui-option value="eu">Europe</ui-option></div>', ['within'], []],
  ];
  for (const [what, markup, errors, advice] of cases) {
    const r = validate(markup, kitCatalog);
    const got = [...new Set(r.errors.map((e) => e.id))];
    if (JSON.stringify(got) !== JSON.stringify(errors)) faults.push(`${what}: errors ${got.join(', ') || 'none'}, expected ${errors.join(', ') || 'none'}`);
    for (const a of advice) if (!r.advice.some((x) => x.id === a)) faults.push(`${what}: no ${a} advice`);
  }
  for (const r of layerData.patterns) {
    const v = validate(r.example, kitCatalog);
    for (const e of v.errors) faults.push(`kit/patterns/${r.id} example: ${e.id} ${e.at}: ${e.message}`);
  }
  const probe = unusedRules([{ rules: [{ id: 'needs-name' }] }]);
  if (probe.length !== RULES.length - 1 || probe.includes('needs-name')) faults.push(`the unused-rule test is wrong: ${probe.join(', ')}`);
  check(!faults.length, `schema: every named rule of the validator is used by a manifest, the three cases (a button in a button, a card in a field, an option outside a select's list) give their results on the real catalog, and each pattern's example passes as a document`, faults.join('; '));
}
{
  // The manifest checks proved on one fixture manifest on the schema (a button) in the fixture catalog: it passes as written, and each fault prints its own problem.
  const sheets = [{ file: 'button/button.css', text: '@layer kit { ui-button:state(disabled) { opacity: .5; } :is(ui-button, ui-input):state(disabled) { cursor: default; } ui-button:is([disabled], :state(disabled)) { opacity: .5; } /* ui-button:state(pressed) */ }' }];
  const good = () => ({
    id: 'button', tag: 'ui-button', class: 'UIButton', base: 'UIFormElement', file: 'button.js', css: 'button.css', kinds: ['action', 'form-control', 'control'], summary: 'A button.', use: 'An action on this page: submit, open, toggle, delete.',
    avoid: [{ when: 'It navigates', instead: 'a native <a href>', why: 'A link can be opened in a new tab, copied and announced as a link.' }], status: 'stable',
    props: [str('name', 'id'), bool('disabled'), en('variant', ['default', 'primary', 'quiet']), en('size', ['md', 'sm'])],
    children: [part('', 'author', ['text', 'icon']), part('submit', 'element')], effects: [], events: [{ name: 'click', when: 'On activation.' }],
    states: [{ name: 'disabled', means: 'Takes no activation', reach: 'the disabled attribute, or a disabled fieldset above' }], provides: [], consumes: [], tokens: [], colors: [], properties: [], a11y: { role: 'button', name: 'Its text', keys: [] },
    example: '<ui-button variant="primary">Save</ui-button>', examples: [{ title: 'Icon only', markup: '<ui-button aria-label="Delete"><ui-icon name="trash"></ui-icon></ui-button>' }],
    rules: [{ id: 'icon-only-needs-name', text: 'An icon-only button needs aria-label.' }],
    counterExamples: [{ title: 'An icon button with no name', markup: '<ui-button><ui-icon name="trash"></ui-icon></ui-button>', breaks: 'icon-only-needs-name', fix: '<ui-button aria-label="Delete"><ui-icon name="trash"></ui-icon></ui-button>' }],
    behaviour: ['A toggle button: set aria-pressed on the element.'],
  });
  const run = (m, ss = sheets) => {
    const comps = [...fixtureComponents.filter((c) => c.tag !== m.tag), m];
    return [...schemaProblems(m, { components: comps, blocks: [{ tag: 'block-fix', children: [{ part: 'rows' }] }], sheets: ss, choices: kitChoices }), ...(Array.isArray(m.kinds) && Array.isArray(m.states) ? exampleProblems(m, fixtureCatalog(comps)) : [])];
  };
  const prop = (name, f) => (m) => { m.props = m.props.map((p) => (p.name === name ? f({ ...p }) : p)); };
  const sheet = (rule) => [{ file: sheets[0].file, text: sheets[0].text.replace('/* ui-button', `${rule} /* ui-button`) }];
  // The fixture outside the frozen 18, with a pattern, tab stops and a keymap whose rows say every line of its keys, and a state with a drive.
  const goodConf = () => { const m = good(); m.id = 'x-conf'; m.a11y = { ...m.a11y, keys: ['Enter presses'], apgPattern: { name: 'Button', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/button/' }, tabStops: 1, keymap: [{ says: 'Enter presses', start: 'tab', keys: ['Enter'], expect: { changes: 1, attrs: { 'ui-button': { 'aria-pressed': null } } } }] }; m.states[0].drive = { attrs: { disabled: '' } }; return m; };
  // [what, change to the manifest (or a sheets list), a part of the problem it must print, the manifest (good unless given)]
  const faults = [
    ['an unknown kind', (m) => { m.kinds.push('widget'); }, 'the kind widget is not one of'],
    ['no kinds', (m) => { delete m.kinds; }, 'kinds is missing or not a list of kinds'],
    ['level beside kinds', (m) => { m.level = 'control'; }, 'level: kinds holds it'],
    ['no use', (m) => { delete m.use; }, 'use is missing'],
    ['no status', (m) => { delete m.status; }, 'status is not stable or experimental'],
    ['no behaviour', (m) => { delete m.behaviour; }, 'behaviour is not a list of sentences'],
    ['no effects', (m) => { delete m.effects; }, 'effects is not a list'],
    ['no rules', (m) => { delete m.rules; }, 'rules is not a list'],
    ['no states', (m) => { delete m.states; }, 'states is not a list'],
    ['a form base without form-control', (m) => { m.kinds = ['action', 'control']; }, 'is a form base, and kinds lacks form-control'],
    ['form-control on a base that is not a form base', (m) => { m.base = 'UIElement'; }, 'form-control in kinds, and its base UIElement is not a form base'],
    ['a ui- tag in accepts', (m) => { m.children[0].accepts = ['text', 'ui-icon']; }, 'accepts ui-icon: a ui- tag is never in accepts'],
    ['a stray valueNotes key', prop('variant', (p) => ({ ...p, valueNotes: { ...p.valueNotes, loud: 'x' } })), 'valueNotes and values differ: only in the first: loud'],
    ['an enum with no valueNotes', prop('size', (p) => { delete p.valueNotes; return p; }), 'prop size: valueNotes and values differ'],
    ['a prop with no purpose', prop('name', (p) => { delete p.purpose; return p; }), 'prop name has no purpose'],
    ['a prop of a type the schema does not list', prop('name', (p) => ({ ...p, type: 'list' })), 'prop name has the type list'],
    ['a files prop with an attribute', prop('name', (p) => ({ ...p, type: 'files' })), 'prop name is a files prop and has an attribute'],
    ['a button without action in kinds', (m) => { m.kinds = ['form-control', 'control']; }, 'a11y.role is button and kinds lacks action'],
    ['a button without control in kinds', (m) => { m.kinds = ['action', 'form-control']; }, 'a11y.role is button and kinds lacks control'],
    ['action in kinds with no role', (m) => { m.a11y = { ...m.a11y, role: null }; }, 'action in kinds, and a11y.role is none'],
    ['option in kinds on a button', (m) => { m.kinds = [...m.kinds, 'option']; }, 'option in kinds, and a11y.role is button'],
    ['an enum prop with the purpose content', prop('variant', (p) => ({ ...p, purpose: 'content' })), 'prop variant has the purpose content, and an enum is config'],
    ['name with the purpose config', prop('name', (p) => ({ ...p, purpose: 'config' })), 'prop name has the purpose config, and name is id'],
    ['disabled with the purpose config', prop('disabled', (p) => ({ ...p, purpose: 'config' })), 'prop disabled has the purpose config, and disabled is state'],
    ['an unimplemented rule', (m) => { m.rules.push({ id: 'needs-love', text: 'x' }); }, 'rule needs-love: the validator does not implement it'],
    ['a rule that takes a built-in id', (m) => { m.rules.push({ id: 'enum-value', text: 'x' }); }, 'takes the id of a built-in error'],
    ['a rule with no counter-example', (m) => { m.rules.push({ id: 'needs-name', text: 'x' }); }, 'no counter-example trips rule needs-name'],
    ['no counter-example at all', (m) => { m.rules = []; m.counterExamples = []; }, 'no counter-example: every manifest has at least one'],
    ['a counter-example that trips two rules', (m) => { m.counterExamples[0].markup = '<ui-button variant="big"><ui-icon name="trash"></ui-icon></ui-button>'; }, 'fails with enum-value, icon-only-needs-name, not icon-only-needs-name alone'],
    ['a counter-example that trips nothing', (m) => { m.counterExamples[0].markup = m.counterExamples[0].fix; }, 'fails with nothing, not icon-only-needs-name alone'],
    ['a counter-example that breaks an unknown id', (m) => { m.counterExamples.push({ title: 'x', markup: '<ui-button>x</ui-button>', breaks: 'nope', fix: '<ui-button>x</ui-button>' }); }, 'breaks nope, which is no built-in error'],
    ['a failing fix', (m) => { m.counterExamples[0].fix = '<ui-button><ui-icon name="trash"></ui-icon></ui-button>'; }, 'the fix of counter-example "An icon button with no name" fails'],
    ['a failing example', (m) => { m.examples[0].markup = '<ui-button variant="huge">x</ui-button>'; }, 'its example "Icon only" fails: enum-value'],
    ['an avoid with no matching choice', (m) => { m.avoid[0].instead = 'a link'; }, 'instead "a link" is the use of no option in kit/choices.ts'],
    ['an avoid that names its own tag', (m) => { m.avoid[0].instead = 'ui-button'; }, 'instead is ui-button itself'],
    ['an avoid whose choice has no option for the tag', (m) => { m.avoid[0].instead = 'ui-switch'; }, 'the choice on-off has no option for ui-button'],
    ['an avoid whose several choices have no option for the tag', (m) => { m.avoid[0].instead = 'ui-select'; }, 'no choice that holds ui-select (one-of, menu-or-select, type-or-pick, list-in-view) has an option for ui-button'],
    ['notes beside behaviour', (m) => { m.notes = ['x']; }, 'notes: they move'],
    ['an unknown key', (m) => { m.colour = 'red'; }, 'the unknown key colour'],
    ['an unknown key in a part', (m) => { m.children[0].accept = ['text']; }, 'part "" has the unknown key accept'],
    ['a bare-string state on the schema', (m) => { m.states = ['disabled']; }, 'state disabled is not { name, means, reach }'],
    ['an undeclared :state()', sheet('ui-button:state(pressed) {}'), 'styles ui-button:state(pressed), which states does not declare'],
    ['an undeclared :state() in upper case and spaced', sheet('UI-BUTTON:STATE( pressed ) {}'), 'styles ui-button:state(pressed)'],
    ['an undeclared :state() inside :not()', sheet('ui-button:not(:state(pressed)) {}'), 'styles ui-button:state(pressed)'],
    ['an undeclared :state() on a leading :is()', sheet(':is(ui-input, ui-button):state(pressed) {}'), 'styles ui-button:state(pressed)'],
    ['a bad within', (m) => { m.within = ['ui-select >> list']; }, 'within "ui-select >> list" is not <tag>'],
    ['a within on a tag that is no component', (m) => { m.within = ['ui-nope']; }, 'names ui-nope, which is not a kit component or block'],
    ['a within on a part a block lacks', (m) => { m.within = ['block-fix > [data-part=cells]']; }, 'block-fix has no part cells'],
    ['a within on a part the tag lacks', (m) => { m.within = ['ui-select > [data-part=menu]']; }, 'ui-select has no part menu'],
    // phrases (L-228, D127): the words a component says, each a key, its English default and the params its text holds
    ['a phrase text with a hole its params lack', (m) => { m.consumes = ['LocaleContext']; m.phrases = [{ key: 'next', default: 'Next {name}', params: [] }]; }, 'phrase next: {name} is not in params'],
    ['a phrase param its text never uses', (m) => { m.consumes = ['LocaleContext']; m.phrases = [{ key: 'next', default: 'Next', params: ['name'] }]; }, 'phrase next: the param name is never used'],
    ['a phrase whose plural param is not in params', (m) => { m.consumes = ['LocaleContext']; m.phrases = [{ key: 'items', default: { one: '{n} item', other: '{n} items' }, params: ['n'], plural: 'count' }]; }, 'phrase items: plural count is not in params'],
    ['a phrase key written twice with two defaults', (m) => { m.consumes = ['LocaleContext']; m.phrases = [{ key: 'next', default: 'Next' }, { key: 'next', default: 'Following' }]; }, 'phrase next is listed twice'],
    ['phrases with no LocaleContext in consumes', (m) => { m.phrases = [{ key: 'next', default: 'Next' }]; }, 'phrases are the words the element reads from the page\'s locale, so consumes must hold LocaleContext'],
    // conformance (L1, L2): a11y.apgPattern, tabStops, keymap and a state's drive
    ['an interactive role outside the frozen 18 with no pattern', (m) => { m.id = 'x-conf'; }, 'a11y.role is button: name its APG pattern'],
    ['an interactive role outside the frozen 18 with no tab stops', (m) => { m.id = 'x-conf'; }, 'say how many Tab stops'],
    ['an interactive role outside the frozen 18 with no keymap', (m) => { m.id = 'x-conf'; }, 'a keymap is required outside the frozen 18'],
    ['a keymap row that says no line of keys', (m) => { m.a11y.keymap[0].says = 'Enter submits'; }, 'says "Enter submits", which is not a line of a11y.keys', goodConf],
    ['a line of keys with no row', (m) => { m.a11y.keys.push('Space presses'); }, 'the line of a11y.keys "Space presses" is the says of no keymap row', goodConf],
    ['a row with no keys', (m) => { m.a11y.keymap[0].keys = []; }, 'keymap row 1 has no keys', goodConf],
    ['a row with no start', (m) => { delete m.a11y.keymap[0].start; }, 'keymap row 1 has no start', goodConf],
    ['a row that expects nothing', (m) => { m.a11y.keymap[0].expect = {}; }, 'keymap row 1 expects nothing', goodConf],
    ['a row with an unknown expect key', (m) => { m.a11y.keymap[0].expect.value = 'x'; }, 'keymap row 1 expect has the unknown key value', goodConf],
    ['a row whose changes is not a count', (m) => { m.a11y.keymap[0].expect.changes = 'one'; }, 'expect.changes is not a whole number', goodConf],
    ['a row whose states are not booleans', (m) => { m.a11y.keymap[0].expect.states = { on: 'yes' }; }, 'expect.states is not', goodConf],
    ['a pattern that is not an APG page', (m) => { m.a11y.apgPattern.url = 'https://example.com/button'; }, 'is not an APG pattern page', goodConf],
    ['tab stops that are not a count', (m) => { m.a11y.tabStops = 1.5; }, 'a11y.tabStops is not a whole number', goodConf],
    ['an unknown key in a11y', (m) => { m.a11y.keyMap = []; }, 'a11y has the unknown key keyMap', goodConf],
    ['a drive with both keys and attrs', (m) => { m.states[0].drive = { keys: ['Enter'], attrs: { x: '' } }; }, 'state disabled: drive is not { keys, start? } or { attrs }'],
    ['a drive with an unknown key', (m) => { m.states[0].drive = { keys: ['Enter'], via: 'x' }; }, 'state disabled drive has the unknown key via'],
    ['a drive whose attrs are not text', (m) => { m.states[0].drive = { attrs: { disabled: true } }; }, 'drive.attrs is not { attribute: text }'],
  ];
  const problems = [];
  // An instead held by several choices resolves to one that also has the tag: ui-tooltip is in over-the-page first, which has no ui-button, and in icon-words, which has one.
  const goodTwoChoices = () => { const m = good(); m.avoid.push({ when: 'The words describe a button that already has a name', instead: 'ui-tooltip', why: 'A description is read after the name.' }); return m; };
  for (const [what, make] of [['the fixture', good], ['the fixture outside the frozen 18 with a keymap', goodConf], ['the fixture with an avoid whose instead is in two choices, the second with its tag', goodTwoChoices]]) { const clean = run(make()); if (clean.length) problems.push(`${what} itself fails: ${clean.join(' | ')}`); }
  for (const [what, change, want, make = good] of faults) {
    const m = make();
    let ss = sheets;
    if (Array.isArray(change)) ss = change; else change(m);
    const got = run(m, ss);
    if (!got.some((p) => p.includes(want))) problems.push(`${what}: expected "${want}", got ${got.length ? got.join(' | ') : 'no problem'}`);
  }
  check(!problems.length, 'schema: the manifest checks catch each fault in their fixtures', problems.join('; '));
}

// ---- schema, the layers (docs/loops/schema-stages/plan.md, 4a): every pattern, block, shell and private manifest holds only its type's keys, and each field of ENVELOPE it carries has the component's shape ----
/** The fields of PatternManifest, LayerManifest (ComponentManifest's, with a layer's own) and PrivateManifest (LayerManifest's without regions, uses and private), in kit/manifest.ts. */
const PATTERN_KEYS = ['id', 'summary', 'use', 'avoid', 'status', 'element', 'selector', 'css', 'script', 'exports', 'creates', 'children', 'uses', 'tokens', 'colors', 'properties', 'phrases', 'a11y', 'example', 'examples', 'rules', 'counterExamples', 'notes', 'decisions'];
const LAYER_KEYS = [...NEW_KEYS.filter((k) => k !== 'creates'), 'notes', 'level', 'regions', 'uses', 'private', 'view'];
const PRIVATE_KEYS = LAYER_KEYS.filter((k) => !['regions', 'uses', 'private', 'view'].includes(k));
const { ENVELOPE } = await import(at('kit/manifest.ts'));
/**
 * What is wrong with a layer manifest's keys and envelope shapes. `layer`: pattern, block, shell or private. It requires `status` and `use` on all four (D52, D53, L-045; a private component takes its owner's rules), and shapes the rest only where present;
 * it requires no apgPattern, tabStops or keymap. A rule it carries (4b, D55, L-046) is one the validator implements, never a built-in id, and some counter-example trips it; a counter-example breaks a built-in id or one of its rules; none is required.
 * The browser part runs a layer's keymap where it has one (4c, L-021), and requires none.
 */
function layerSchemaProblems(m, layer) {
  const p = [];
  const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const str = (x) => typeof x === 'string' && x.trim() !== '';
  const keysIn = (o, keys, what) => { for (const k of Object.keys(o ?? {})) if (!keys.includes(k)) p.push(`${what} has the unknown key ${k}`); };
  const type = { pattern: 'PatternManifest', block: 'LayerManifest', shell: 'LayerManifest', private: 'PrivateManifest' }[layer];
  const allowed = { pattern: PATTERN_KEYS, block: LAYER_KEYS, shell: LAYER_KEYS, private: PRIVATE_KEYS }[layer];
  if (!type) return [`no layer ${layer}: pattern, block, shell or private`];
  if (!isObj(m)) return ['the manifest is not an object'];
  for (const k of Object.keys(m)) if (!allowed.includes(k)) p.push(`the unknown key ${k}: kit/manifest.ts ${type} has no such field${layer === 'pattern' && k === 'behaviour' ? ' (a pattern keeps notes)' : ''}${layer === 'private' && ['regions', 'uses', 'private'].includes(k) ? ' (a private component has no regions, uses or private of its own)' : ''}`);
  if (layer === 'shell' && 'view' in m) p.push('the unknown key view: only a block has a view (J6, D128)');
  p.push(...phraseProblems(m, { needsContext: layer !== 'pattern' }));
  // required on every layer since L-045 (D52: experimental until the user promotes one; D53: the builder's sentence stands unless the user objects)
  for (const k of ['status', 'use']) if (!(k in m)) p.push(`${k} is missing: kit/manifest.ts ${type} requires it${k === 'status' ? ' ("experimental" until the user promotes it, D52)' : ' (when to choose it, D53)'}`);
  // the envelope, each field where present
  if ('id' in m && !str(m.id)) p.push('id is not a name');
  if ('summary' in m && !str(m.summary)) p.push('summary is not a sentence');
  if ('status' in m && !['stable', 'experimental'].includes(m.status)) p.push(`status ${JSON.stringify(m.status)} is not stable or experimental`);
  if ('use' in m && !str(m.use)) p.push('use is not a sentence');
  if ('avoid' in m) {
    if (!Array.isArray(m.avoid)) p.push('avoid is not a list');
    else for (const a of m.avoid) { if (!isObj(a)) { p.push('an avoid is not { when, instead, why }'); continue; } keysIn(a, ['when', 'instead', 'why'], 'an avoid'); if (!str(a.when) || !str(a.instead) || !str(a.why)) p.push('an avoid lacks a when, an instead or a why'); }
  }
  if ('a11y' in m) {
    const a = m.a11y;
    if (!isObj(a)) p.push('a11y is not { role, name, keys }');
    else {
      keysIn(a, layer === 'pattern' ? ['role', 'name', 'keys'] : ['role', 'name', 'keys', 'apgPattern', 'tabStops', 'keymap'], 'a11y');
      if (a.role !== null && typeof a.role !== 'string') p.push('a11y.role is not text or null');
      if (typeof a.name !== 'string') p.push('a11y.name is not text');
      if (!Array.isArray(a.keys) || !a.keys.every(str)) p.push('a11y.keys is not a list of sentences');
      if (a.apgPattern !== undefined && a.apgPattern !== null) {
        if (!isObj(a.apgPattern) || !str(a.apgPattern.name) || !str(a.apgPattern.url)) p.push('a11y.apgPattern is not { name, url } or null');
        else { keysIn(a.apgPattern, ['name', 'url'], 'a11y.apgPattern'); if (!a.apgPattern.url.startsWith(APG)) p.push(`a11y.apgPattern.url ${a.apgPattern.url} is not an APG pattern page (${APG}…)`); }
      }
      if (a.tabStops !== undefined && !(Number.isInteger(a.tabStops) && a.tabStops >= 0)) p.push('a11y.tabStops is not a whole number');
      if (a.keymap !== undefined) p.push(...keymapRowProblems(a));
    }
  }
  if ('example' in m && typeof m.example !== 'string') p.push('example is not markup');
  if ('examples' in m) {
    if (!Array.isArray(m.examples)) p.push('examples is not a list');
    else for (const e of m.examples) {
      if (!isObj(e)) { p.push('an example is not { title, markup }'); continue; }
      keysIn(e, ['title', 'markup', 'state'], 'an example');
      if (!str(e.title) || !str(e.markup)) p.push('an example with no title or markup');
      if ('state' in e && !['hover', 'focus-visible'].includes(e.state)) p.push(`example "${e.title}": state ${JSON.stringify(e.state)} is not hover or focus-visible`);
    }
  }
  if ('rules' in m) {
    if (!Array.isArray(m.rules)) p.push('rules is not a list');
    else for (const r of m.rules) {
      if (!isObj(r)) { p.push('a rule is not { id, text }'); continue; }
      keysIn(r, ['id', 'text'], `rule ${r.id}`);
      if (!str(r.id) || !str(r.text)) p.push(`rule ${r.id ?? '?'} lacks an id or a text`);
      if (BUILT_IN.includes(r.id)) p.push(`rule ${r.id} takes the id of a built-in error: every markup is checked for that already`);
      else if (str(r.id) && !RULES.includes(r.id)) p.push(`rule ${r.id}: the validator does not implement it (scripts/validate.mjs RULES: ${RULES.join(', ')})`);
      if (!(Array.isArray(m.counterExamples) ? m.counterExamples : []).some((x) => x?.breaks === r.id)) p.push(`no counter-example trips rule ${r.id}: a rule nothing trips is a rule nothing enforces`);
    }
  }
  if ('counterExamples' in m) {
    if (!Array.isArray(m.counterExamples)) p.push('counterExamples is not a list');
    else for (const x of m.counterExamples) {
      if (!isObj(x)) { p.push('a counter-example is not { title, markup, breaks, fix }'); continue; }
      keysIn(x, ['title', 'markup', 'breaks', 'fix'], `counter-example "${x.title}"`);
      for (const k of ['title', 'markup', 'breaks', 'fix']) if (!str(x[k])) p.push(`counter-example "${x.title ?? '?'}" has no ${k}`);
      if (str(x.breaks) && !BUILT_IN.includes(x.breaks) && !(Array.isArray(m.rules) ? m.rules : []).some((r) => r?.id === x.breaks)) p.push(`counter-example "${x.title}" breaks ${x.breaks}, which is no built-in error and none of its rules`);
    }
  }
  return p;
}
{
  const bad = [];
  const every = [...layerData.patterns.map((m) => ['pattern', m]), ...layerData.blocks.map((m) => ['block', m]), ...layerData.shells.map((m) => ['shell', m]), ...layerData.private.flatMap((x) => (x.list ?? []).map((m) => ['private', m]))];
  for (const [layer, m] of every) { const got = layerSchemaProblems(m, layer); if (got.length) bad.push(`${layer} ${m.id}: ${got.join('; ')}`); }
  check(!bad.length && every.length > 0, `schema: every pattern, block, shell and private manifest holds only its type's keys, in their shapes (kit/manifest.ts, ENVELOPE: ${ENVELOPE.join(', ')})`, bad.join(' | ') || 'no layer manifest was read');
}
{
  // The layers' own markup on the real catalog (D55, L-046): each example and examples[].markup passes as a fragment with no accepts advice, each counter-example fails as a document with
  // exactly its rule and its fix passes, as a component's (exampleProblems). A counter-example is checked where one is written; none is required.
  const every = [...layerData.patterns, ...layerData.blocks, ...layerData.shells, ...layerData.private.flatMap((x) => x.list ?? [])];
  const bad = every.flatMap((m) => exampleProblems(m, kitCatalog).map((x) => `${m.selector ?? m.tag}: ${x}`));
  const count = every.reduce((n, m) => n + (m.counterExamples ?? []).length, 0);
  check(!bad.length && count > 0, `schema: every pattern, block, shell and private manifest's examples pass the validator and each of its ${count} counter-examples fails for its rule alone`, `${bad.join('; ') || 'no layer has a counter-example'} (npm run validate -- --fresh <file> prints the same)`);
  // the line's rule on the real dialog pattern: a counter-example that trips nothing, one that trips two, and a failing fix are each caught
  const dialog = layerData.patterns.find((m) => m.id === 'dialog'), miss = [];
  const edit = (f) => { const m = structuredClone(dialog); f(m.counterExamples[0]); return exampleProblems(m, kitCatalog); };
  if (!dialog?.counterExamples?.length || exampleProblems(dialog, kitCatalog).length) miss.push('the dialog pattern has no counter-example, or its own fail');
  else {
    if (!edit((x) => { x.markup = x.fix; }).some((p) => p.includes('fails with nothing'))) miss.push('a counter-example that trips nothing passed');
    if (!edit((x) => { x.markup = x.markup.replace('</dialog>', '<ui-button variant="huge">x</ui-button></dialog>'); }).some((p) => p.includes('not head-holds-title alone'))) miss.push('a counter-example that trips two passed');
    if (!edit((x) => { x.fix = x.markup; }).some((p) => p.includes('the fix of counter-example'))) miss.push('a failing fix passed');
  }
  check(!miss.length, 'schema: the layers\' counter-example line catches one that trips nothing, one that trips two and a failing fix (3 fixtures on the dialog pattern)', miss.join('; '));
}
{
  // A block's view (L-244, J6, D128): the module of what a block draws, with no DOM, each example through toMarkup and the validator; the lines below are the proof, since no block has a view yet.
  const coreUrl = pathToFileURL(at('kit/core/') ).href;
  const loadText = (src) => import(`data:text/javascript,${encodeURIComponent(src.replaceAll("'../../core/", `'${coreUrl}`))}`);
  // a block's class draws through h() whether or not it names a view (L-264); viewProblems reads a class only when a view is named, so a block with none is read here
  const blockProblems = async (m, files, load) => [...(m.view === undefined && files.cls != null && MARKUP_FROM_STRING.test(stripJs(files.cls)) ? [`its class writes markup from a string (${stripJs(files.cls).match(MARKUP_FROM_STRING)[0]}): a block draws through h(), never innerHTML, outerHTML=, insertAdjacentHTML, createContextualFragment or DOMParser`] : []), ...await viewProblems(m, files, load, kitCatalog, (md, c) => validate(md, c, { fragment: true }))];
  const run = (m, view, cls = 'class X {}') => blockProblems(m, { cls, view }, loadText);
  const GOOD = "import { h } from '../../core/jsx.js';\nimport { signal } from '../../core/signals.js';\nconst busy = signal(false);\nexport const examples = [{ title: 'Save', build: () => h('ui-button', { variant: 'primary', disabled: busy }, 'Save') }];\n";
  const withEx = (build, extra = '') => `import { h } from '../../core/jsx.js';\n${extra}export const examples = [{ title: 'One', build: () => ${build} }];\n`;
  const m = { ...layerData.blocks[0], id: 'x', tag: 'block-x', file: 'x.js', view: 'x.view.js' };
  const cases = [
    ['a view that imports only jsx.js, signals.js and bind.js, with a DOM-free example', await run(m, GOOD), null],
    ['a block with no view and a clean class passes', await run({ ...m, view: undefined }, null), null],
    ['a block with no view and an innerHTML in its class is refused', await run({ ...m, view: undefined }, null, 'el.innerHTML = x'), /its class writes markup from a string \(innerHTML\)/],
    ['a block with no view and innerHTML only in a comment passes', await run({ ...m, view: undefined }, null, '// el.innerHTML = x\nclass X {}'), null],
    ['innerHTML in a comment of the class and the view counts for nothing', await run(m, `// el.innerHTML = 1\n/* insertAdjacentHTML */\n${GOOD}`, '// innerHTML\nclass X {}'), null],
    ['a view that imports element.js', await run(m, GOOD.replace("import { signal }", "import { UIElement } from '../../core/element.js';\nimport { signal }")), /imports \.\.\/\.\.\/core\/element\.js/],
    ['a view that imports a component', await run(m, GOOD + "import '../../components/button/button.js';\n"), /imports \.\.\/\.\.\/components\/button\/button\.js/],
    ['a view that re-exports from another module', await run(m, GOOD + "export { html } from '../../core/html.js';\n"), /imports \.\.\/\.\.\/core\/html\.js/],
    ['a view that calls import()', await run(m, GOOD + "const late = () => import('../../core/html.js');\n"), /calls import\(\)/],
    ['an example with a wrong enum value', await run(m, withEx("h('ui-button', { variant: 'huge' }, 'x')")), /enum-value/],
    ['an example with an unknown part', await run(m, withEx("h('ui-card', null, h('div', { 'data-part': 'nope' }, 'x'))")), /unknown-part/],
    ['an example with an unknown tag', await run(m, withEx("h('ui-selct', null)")), /unknown-tag/],
    ['a class that keeps innerHTML', await run(m, GOOD, 'class X { f() { this.innerHTML = "<b>"; } }'), /its class writes markup from a string \(innerHTML\)/],
    ['a class that keeps insertAdjacentHTML', await run(m, GOOD, 'x.insertAdjacentHTML("beforeend", s)'), /insertAdjacentHTML/],
    ['a class that assigns outerHTML', await run(m, GOOD, 'x.outerHTML = s'), /outerHTML/],
    ['a class that only compares outerHTML', await run(m, GOOD, 'if (x.outerHTML == s) y()'), null],
    ['a view that keeps createContextualFragment', await run(m, GOOD + 'range.createContextualFragment(s);\n'), /its view writes markup from a string \(createContextualFragment\)/],
    ['a view that keeps DOMParser', await run(m, GOOD + 'new DOMParser();\n'), /writes markup from a string \(DOMParser\)/],
    ['a view that exports no examples', await run(m, "import { h } from '../../core/jsx.js';\nexport const view = h('div');\n"), /exports no `examples`/],
    ['a view with an empty list of examples', await run(m, "import { h } from '../../core/jsx.js';\nexport const examples = [];\n"), /exports no `examples`/],
    ['an example with no build', await run(m, "import { h } from '../../core/jsx.js';\nexport const examples = [{ title: 'x' }];\n"), /not \{ title, build/],
    ['two examples with one title', await run(m, GOOD + "examples.push({ title: 'Save', build: () => null });\n"), /two examples .* "Save"/],
    ['an example that touches the DOM', await run(m, withEx("document.createElement('ui-button')")), /does not build without a DOM/],
    ['a view file that is missing', await run(m, null), /is not a file beside the manifest/],
    ['a view named like a script', await run({ ...m, view: 'x.js' }, GOOD), /<name>\.view\.js/],
  ];
  const wrong = cases.filter(([, got, want]) => (want ? !got.some((x) => want.test(x)) : got.length)).map(([what, got]) => `${what}: ${got.join('; ') || 'passed'}`);
  // toMarkup: what a description writes, with no DOM
  const { h, For, Fragment } = await import(at('kit/core/jsx.js'));
  const { signal } = await import(at('kit/core/signals.js'));
  const tm = [
    ['a live attribute read once, a function in a text hole called', toMarkup(h('p', { title: signal('a') }, () => 'b', signal(3))), '<p title="a">b3</p>'],
    ['aria false written, other false removed, true written empty', toMarkup(h('i', { 'aria-pressed': false, hidden: false, inert: true })), '<i aria-pressed="false" inert=""></i>'],
    ['prop:, on…, on: and ref skipped, bool: by its truth', toMarkup(h('i', { 'prop:value': 1, onClick() {}, 'on:x-y'() {}, ref() {}, 'bool:open': 1, 'bool:busy': 0 })), '<i open=""></i>'],
    ['For built with each row\'s index, a Fragment, a component function and text escaped', toMarkup(h(Fragment, null, h(For, { each: signal(['a', 'b']) }, (x, i) => h('b', null, x, ':', i)), h(({ children }) => h('u', null, children), null, '<&>'))), '<b>a:0</b><b>b:1</b><u>&lt;&amp;&gt;</u>'],
    ['void elements and nothing for null, false and true', toMarkup([h('br'), null, false, true, undefined]), '<br>'],
    ['an upper-case void tag written as a void element', toMarkup([h('BR'), h('INPUT', { type: 'text' })]), '<BR><INPUT type="text">'],
    ['a quote in an attribute escaped', toMarkup(h('i', { title: 'a"b&c' })), '<i title="a&quot;b&amp;c"></i>'],
    ['a script\'s text raw, a style\'s too, a title\'s escaped', toMarkup([h('script', { type: 'application/json' }, '{"a":"<b>&"}'), h('style', null, 'a>b{}'), h('title', null, '<b>')]), '<script type="application/json">{"a":"<b>&"}</script><style>a>b{}</style><title>&lt;b&gt;</title>'],
    ['a script text holding its end tag refused', (() => { try { return toMarkup(h('script', null, 'x</SCRIPT>')); } catch { return 'refused'; } })(), 'refused'],
    ['an element inside a script refused', (() => { try { return toMarkup(h('script', null, h('b'))); } catch { return 'refused'; } })(), 'refused'],
    ['an attribute name that breaks out refused', (() => { try { return toMarkup(h('i', { 'a b="c" onclick': 'x' })); } catch { return 'refused'; } })(), 'refused'],
    ['a script text holding <!-- refused, in any case', ['<!--<script>', '<!--', 'x<!--y'].map((t) => { try { return toMarkup(h('script', null, t)); } catch { return 'refused'; } }).join(), 'refused,refused,refused'],
    ['a style holding <!-- is written as it is', toMarkup(h('style', null, 'a<!--b')), '<style>a<!--b</style>'],
    ['a tag name that breaks out refused', ['i onclick=x', 'i>', 'i/', '', '1a', 'a<b', 'a\u0001'].map((n) => { try { return toMarkup(h(n)); } catch { return 'refused'; } }).join(), 'refused,refused,refused,refused,refused,refused,refused'],
    ['an upper-case script is raw, and holds no end tag, as a lower-case one', [toMarkup(h('SCRIPT', null, '{"a":"<b>"}')), (() => { try { return toMarkup(h('SCRIPT', null, 'x</script>')); } catch { return 'refused'; } })(), toMarkup(h('STYLE', null, 'a>b'))].join('|'), '<SCRIPT>{"a":"<b>"}</SCRIPT>|refused|<STYLE>a>b</STYLE>'],
    ['a control character in an attribute name refused', ['a\u0000b', 'a\u0001b', 'a\u001fb', 'a\u007fb', 'a\u0085b'].map((n) => { try { return toMarkup(h('i', { [n]: 'x' })); } catch { return 'refused'; } }).join(), 'refused,refused,refused,refused,refused'],
    ['a quote, an angle and an equals in a name refused', ['a"b', 'a>b', 'a=b', 'a/b', 'a<b', "a'b", 'a b', ''].map((n) => { try { return toMarkup(h('i', { [n]: 'x' })); } catch { return 'refused'; } }).join(), 'refused,refused,refused,refused,refused,refused,refused,refused'],
  ].filter(([, got, want]) => got !== want).map(([what, got, want]) => `${what}: ${got} is not ${want}`);
  // the schema: only a block has a view, and it is a name
  const schema = [['a shell with a view', layerSchemaProblems({ id: 'y', tag: 'shell-y', view: 'y.view.js' }, 'shell'), /only a block has a view/], ['a private component with a view', layerSchemaProblems({ id: 'z', tag: 'block-x-z', view: 'z.view.js' }, 'private'), /unknown key view/]].filter(([, got, want]) => !got.some((x) => want.test(x))).map(([what]) => `${what} passed the schema`);
  // the real blocks
  const real = [];
  for (const b of layerData.blocks) {
    const dir = `kit/blocks/${b.id}`, cls = await readFile(at(dir, b.file), 'utf8'), view = b.view && existsSync(at(dir, b.view)) ? await readFile(at(dir, b.view), 'utf8') : null;
    for (const x of await blockProblems(b, { cls, view }, () => import(pathToFileURL(at(dir, b.view)).href))) real.push(`${b.tag}: ${x}`);
  }
  const withView = layerData.blocks.filter((b) => b.view).length;
  check(!wrong.length && !tm.length && !schema.length && !real.length, `blocks: a block's view imports only core/jsx.js, signals.js and bind.js, builds each example with no DOM, passes the validator, and every block's class, with or without a view, and each view write no markup from a string (${withView} of ${layerData.blocks.length} blocks have one; ${cases.length} view fixtures, 16 toMarkup fixtures, 2 schema fixtures)`, `${[...wrong, ...tm, ...schema, ...real].slice(0, 6).join(' | ')}`);
}
{
  // Each layer-schema rule proved on fixtures: a pattern, a block with a keymap, a shell and a private component that pass as written; each fault changes one and must print its own problem.
  const a11y = () => ({ role: null, name: '', keys: [] });
  const pattern = () => ({ id: 'note', summary: 'A note.', use: 'For a note.', status: 'experimental', element: 'aside', selector: 'aside.note', css: 'note.css', script: null, exports: [], children: [], tokens: [], colors: [], properties: [], a11y: a11y(), example: '<aside class="note"></aside>', examples: [{ title: 'focused', markup: '<aside class="note"></aside>', state: 'focus-visible' }], notes: [] });
  const element = (id, tag) => ({ id, tag, class: 'X', base: 'UIElement', file: `${id}.js`, css: `${id}.css`, level: 'region', summary: 'An element.', use: 'For an element.', status: 'experimental', props: [], children: [], events: [], states: [], provides: [], consumes: [], tokens: [], colors: [], properties: [], a11y: a11y(), example: `<${tag}></${tag}>`, examples: [], notes: [] });
  const block = () => ({ ...element('x', 'block-x'), regions: [], uses: { components: [], patterns: [] }, private: [],
    a11y: { role: 'group', name: 'Its aria-label', keys: ['Enter opens it.'], keymap: [{ says: 'Enter opens it.', start: 'tab', keys: ['Enter'], expect: { states: { open: true } } }] },
    rules: [{ id: 'needs-name', text: 'It carries aria-label.' }], counterExamples: [{ title: 'No name', markup: '<block-x></block-x>', breaks: 'needs-name', fix: '<block-x aria-label="X"></block-x>' }] });
  const shell = () => ({ ...element('y', 'shell-y'), level: 'page', regions: [{ part: 'main', required: true, what: 'main' }], uses: { components: [], patterns: [] }, private: ['bar'] });
  const priv = () => element('bar', 'shell-y-bar');
  const makers = { pattern, block, shell, private: priv };
  // [what, layer, change, a part of the problem it must print]
  const faults = [
    ['a pattern with colour', 'pattern', (m) => { m.colour = 'x'; }, 'the unknown key colour: kit/manifest.ts PatternManifest has no such field'],
    ['a pattern with behaviour', 'pattern', (m) => { m.behaviour = ['x']; }, 'the unknown key behaviour'],
    ['a pattern with kinds', 'pattern', (m) => { m.kinds = ['surface']; }, 'the unknown key kinds'],
    ['a block with status beta', 'block', (m) => { m.status = 'beta'; }, 'status "beta" is not stable or experimental'],
    ['a block whose keymap row says no line of its keys', 'block', (m) => { m.a11y.keymap[0].says = 'Enter opens the panel.'; }, 'keymap row 1 says "Enter opens the panel.", which is not a line of a11y.keys'],
    ['a pattern example with the state active', 'pattern', (m) => { m.examples[0].state = 'active'; }, 'state "active" is not hover or focus-visible'],
    ['a block counter-example with no fix', 'block', (m) => { delete m.counterExamples[0].fix; }, 'counter-example "No name" has no fix'],
    ['a private manifest with regions', 'private', (m) => { m.regions = []; }, 'the unknown key regions: kit/manifest.ts PrivateManifest has no such field'],
    // L-045: status and use required on every layer
    ['a pattern with no status', 'pattern', (m) => { delete m.status; }, 'status is missing: kit/manifest.ts PatternManifest requires it'],
    ['a pattern with no use', 'pattern', (m) => { delete m.use; }, 'use is missing: kit/manifest.ts PatternManifest requires it'],
    ['a block with no status', 'block', (m) => { delete m.status; }, 'status is missing: kit/manifest.ts LayerManifest requires it'],
    ['a shell with no use', 'shell', (m) => { delete m.use; }, 'use is missing: kit/manifest.ts LayerManifest requires it'],
    ['a private manifest with no status', 'private', (m) => { delete m.status; }, 'status is missing: kit/manifest.ts PrivateManifest requires it'],
    ['a pattern with status beta', 'pattern', (m) => { m.status = 'beta'; }, 'status "beta" is not stable or experimental'],
    ['a pattern avoid with no why', 'pattern', (m) => { m.avoid = [{ when: 'x', instead: 'ui-card' }]; }, 'an avoid lacks a when, an instead or a why'],
    // L-228: a layer's phrases, as a component's; a pattern has no consumes, so only its text is read
    ['a block phrase text with a hole its params lack', 'block', (m) => { m.consumes = ['LocaleContext']; m.phrases = [{ key: 'go', default: 'Go {where}', params: [] }]; }, 'phrase go: {where} is not in params'],
    ['a block phrase param its text never uses', 'block', (m) => { m.consumes = ['LocaleContext']; m.phrases = [{ key: 'go', default: 'Go', params: ['where'] }]; }, 'phrase go: the param where is never used'],
    ['a block phrase with a plural param not in params', 'block', (m) => { m.consumes = ['LocaleContext']; m.phrases = [{ key: 'go', default: { one: 'a', other: 'b' }, params: [] }]; }, 'phrase go: plural count is not in params'],
    ['a block phrase key written twice', 'block', (m) => { m.consumes = ['LocaleContext']; m.phrases = [{ key: 'go', default: 'Go' }, { key: 'go', default: 'Away' }]; }, 'phrase go is listed twice'],
    ['a block with phrases and no LocaleContext', 'block', (m) => { m.phrases = [{ key: 'go', default: 'Go' }]; }, 'consumes must hold LocaleContext'],
    ['a shell with phrases and no LocaleContext', 'shell', (m) => { m.phrases = [{ key: 'go', default: 'Go' }]; }, 'consumes must hold LocaleContext'],
    ['a pattern phrase text with a hole its params lack', 'pattern', (m) => { m.phrases = [{ key: 'copy', default: 'Copy {what}' }]; }, 'phrase copy: {what} is not in params'],
    ['a pattern phrase with an unknown key', 'pattern', (m) => { m.phrases = [{ key: 'copy', default: 'Copy', colour: 'x' }]; }, 'phrase copy has the unknown key colour'],
    // L-046 (D55): a layer's rules and counter-examples, as a component's
    ['a pattern rule the validator does not implement', 'pattern', (m) => { m.rules = [{ id: 'needs-colour', text: 'x' }]; m.counterExamples = [{ title: 'c', markup: 'x', breaks: 'needs-colour', fix: 'y' }]; }, 'rule needs-colour: the validator does not implement it'],
    ['a pattern rule with a built-in id', 'pattern', (m) => { m.rules = [{ id: 'unknown-part', text: 'x' }]; m.counterExamples = [{ title: 'c', markup: 'x', breaks: 'unknown-part', fix: 'y' }]; }, 'rule unknown-part takes the id of a built-in error'],
    ['a pattern rule nothing trips', 'pattern', (m) => { m.rules = [{ id: 'needs-name', text: 'x' }]; }, 'no counter-example trips rule needs-name'],
    ['a block rule no counter-example trips', 'block', (m) => { m.counterExamples[0].breaks = 'unknown-part'; }, 'no counter-example trips rule needs-name'],
    ['a block counter-example breaking a rule it does not list', 'block', (m) => { m.rules = []; }, 'breaks needs-name, which is no built-in error and none of its rules'],
  ];
  const problems = [];
  for (const [layer, make] of Object.entries(makers)) { const clean = layerSchemaProblems(make(), layer); if (clean.length) problems.push(`the ${layer} fixture itself fails: ${clean.join(' | ')}`); }
  for (const [what, layer, change, want] of faults) {
    const m = makers[layer]();
    change(m);
    const got = layerSchemaProblems(m, layer);
    if (!got.some((x) => x.includes(want))) problems.push(`${what}: expected "${want}", got ${got.length ? got.join(' | ') : 'no problem'}`);
  }
  check(!problems.length, 'schema: the layer-manifest rules catch each fault in their fixtures', problems.join('; '));
}
{
  // L-228 (D127): LocaleContext is ambient, a phrase key has one default across the kit, the catalog prints phrases and says "Reads the page's locale", and an entry with none is byte for byte what it was.
  const loc = (id, extra = {}) => ({ ...fx(id, ['surface'], { consumes: ['LocaleContext'] }), ...extra });
  const phr = [{ key: 'next', default: 'Next {name}', params: ['name'] }, { key: 'items', default: { one: '{count} item', other: '{count} items' }, params: ['count'], plural: 'count', note: 'Counted' }];
  const miss = [];
  const catWith = (...comps) => catalogFrom({ components: comps, choices: kitChoices, kinds: KINDS, version: '0.0.0', css: () => '' });
  const withPhrases = catWith(loc('lx', { phrases: phr }), fx('plain', ['surface']));
  const mdWith = await catalogText(withPhrases);
  const entry = withPhrases.components.find((c) => c.tag === 'ui-lx');
  if (entry.needs.length) miss.push(`needs of a consumer of LocaleContext is ${JSON.stringify(entry.needs)}, not empty`);
  if (/Sits under/.test(mdWith.split('### ui-lx')[1].split('### ui-plain')[0])) miss.push('a consumer of LocaleContext prints a "Sits under" line');
  if (/under\s+\|/.test(mdWith) || mdWith.includes('under  ')) miss.push('the "What goes inside what" table prints "under" with no tag for LocaleContext');
  if (!mdWith.includes('Reads the page\'s locale')) miss.push('no "Reads the page\'s locale" line');
  if (!mdWith.includes('Phrases:') || !mdWith.includes('`next`') || !mdWith.includes('`items`')) miss.push('no Phrases line with both keys');
  if (!entry.phrases || entry.phrases.length !== 2 || entry.phrases[1].plural !== 'count') miss.push('catalog.json has no phrases on the item');
  if (!withPhrases.phraseKeys || withPhrases.phraseKeys.length !== 2 || withPhrases.phraseKeys[0].key !== 'items' || withPhrases.phraseKeys[0].by.join() !== 'ui-lx') miss.push(`the key table is ${JSON.stringify(withPhrases.phraseKeys)}`);
  // the validator reads needs: with the context skipped, a consumer with no provider stays valid anywhere
  const noOne = validate('<ui-lx></ui-lx>', withPhrases, { fragment: false });
  if (noOne.errors.some((e) => e.id === 'context')) miss.push('the validator wants a provider of LocaleContext above ui-lx');
  // entries with no phrases are byte for byte the same with or without the field's machinery
  const bare = catWith(fx('plain', ['surface'])), bareEmpty = catWith({ ...fx('plain', ['surface']), phrases: [] });
  if (JSON.stringify(bare) !== JSON.stringify(bareEmpty)) miss.push('an item with phrases: [] changed the catalog');
  if ('phraseKeys' in bare) miss.push('a catalog with no phrases has a key table');
  if (JSON.stringify(bare.components[0]) !== JSON.stringify(withPhrases.components.find((c) => c.tag === 'ui-plain'))) miss.push('an item with no phrases changed beside one that has them');
  const mdBare = await catalogText(bare);
  if (/Phrases|Reads the page/.test(mdBare)) miss.push('a catalog with no phrases prints a Phrases or locale line');
  check(!miss.length, 'catalog: LocaleContext is skipped in needs and in the Sits under lines, phrases print per item and in a key table, and an entry with none is unchanged (9 fixtures)', miss.join('; '));
}
{
  // A phrase key means one phrase across the kit (a page's table is keyed by key alone), and the live class against the manifest (L-228).
  const A = { name: 'ui-a', phrases: [{ key: 'close', default: 'Close' }] }, B = { name: 'ui-b', phrases: [{ key: 'close', default: 'Close' }, { key: 'open', default: 'Open' }] };
  const keyCase = (what, items, want) => { const got = phraseKeyProblems(items); return (want ? got.some((x) => x.includes(want)) : !got.length) ? null : `${what}: ${got.join(' | ') || 'no problem'}`; };
  const liveCase = (what, manifest, got, want) => { const r = phraseLiveProblems(manifest, got); return (want ? r.some((x) => x.includes(want)) : !r.length) ? null : `${what}: ${r.join(' | ') || 'no problem'}`; };
  const miss = [
    keyCase('two items saying one key the same way', [A, B], null),
    keyCase('one key with two defaults', [A, { name: 'ui-c', phrases: [{ key: 'close', default: 'Dismiss' }] }], 'phrase close: ui-a says "Close", ui-c says "Dismiss"'),
    keyCase('one key with two param lists', [A, { name: 'ui-c', phrases: [{ key: 'close', default: 'Close', params: [] }, { key: 'x', default: '{n}', params: ['n'] }] }, { name: 'ui-d', phrases: [{ key: 'x', default: '{n}', params: ['n', 'm'] }] }], 'phrase x: ui-c and ui-d name different params'),
    keyCase('items with no phrases', [{ name: 'ui-e' }], null),
    liveCase('a class with the manifest\'s words', [{ key: 'close', default: 'Close' }], { close: { default: 'Close' } }, null),
    liveCase('a key the class lacks', [{ key: 'close', default: 'Close' }, { key: 'open', default: 'Open' }], { close: { default: 'Close' } }, 'the manifest lists the phrase open, which the class lacks'),
    liveCase('a key the manifest lacks', [{ key: 'close', default: 'Close' }], { close: { default: 'Close' }, open: { default: 'Open' } }, 'the class has the phrase open, which the manifest lacks'),
    liveCase('a differing default', [{ key: 'close', default: 'Close' }], { close: { default: 'Shut' } }, 'phrase close: the manifest says "Close", the class "Shut"'),
    liveCase('a differing plural param', [{ key: 'n', default: { one: 'a', other: 'b' }, params: ['count'] }], { n: { default: { one: 'a', other: 'b' }, plural: 'num' } }, 'phrase n: plural is count in the manifest, num in the class'),
    liveCase('a function default is not compared', [{ key: 'n', default: 'x' }], { n: { default: null, fn: true } }, null),
    liveCase('a key a base class has, listed on the subclass', [{ key: 'close', default: 'Close' }], { close: { default: 'Close' } }, null),
  ].filter(Boolean);
  // the real kit passes the same two rules: every item's keys together, and the live class (the browser part) is the live line
  const items = [...list.map((m) => ({ name: m.tag, phrases: m.phrases })), ...[...layerData.patterns.map((m) => ({ name: m.selector, phrases: m.phrases })), ...layerData.blocks.map((m) => ({ name: m.tag, phrases: m.phrases })), ...layerData.shells.map((m) => ({ name: m.tag, phrases: m.phrases })), ...layerData.private.flatMap((x) => (x.list ?? []).map((m) => ({ name: m.tag, phrases: m.phrases })))]];
  const real = phraseKeyProblems(items);
  check(!miss.length, `schema: a phrase key has one default in the whole kit, and the live class is held to the manifest's phrases (${11} fixtures)`, miss.join('; '));
  check(!real.length, `schema: each phrase key of the kit has one default, one param list and one plural param across every manifest (${new Set(items.flatMap((i) => (i.phrases ?? []).map((p) => p.key))).size} keys)`, real.join('; '));
}
{
  // A site page may show a JSON data script (ui-locale's phrases, L-230), never one that runs (L-251): siteHtml() inlines every page template in site.html.
  const cases = [
    ['a page with no script', '<template data-route="/a"><p>x</p></template>', false],
    ['a JSON data script', '<template data-route="/a"><ui-locale><script type="application/json" data-part="phrases">{}</script></ui-locale></template>', false],
    ['two JSON data scripts, single quotes', "<template><script type='application/json'>{}</script><script type=\"application/json\">{}</script></template>", false],
    ['a script that runs', '<template><script>alert(1)</script></template>', true],
    ['a module script', '<template><script type="module">x()</script></template>', true],
    ['a stray </script', '<template><p>&lt;</p></script></template>', true],
    ['a data- attribute named type', '<template><script data-type="application/json">x()</script></template>', true],
    ['a decoy in another attribute', `<template><script type="module" data-x='type="application/json"'>x()</script></template>`, true],
    ['the first type wins', '<template><script type="text/javascript" type="application/json">x()</script></template>', true],
    ['the first type wins, JSON first', '<template><script type="application/json" type="text/javascript">{}</script></template>', false],
    ['a charset parameter', '<template><script type="application/json; charset=utf-8">{}</script></template>', false],
    ['an upper-case name and an unquoted value', '<template><script TYPE=application/json>{}</script></template>', false],
    ['a no-break space is part of a name, not white space', '<template><script x\u00a0type="application/json" type="module">x()</script></template>', true],
    ['an upper-case value', '<template><script type="Application/JSON">{}</script></template>', false],
    ['no type among other attributes', '<template><script async data-part="x">x()</script></template>', true],
  ];
  const miss = cases.filter(([, t, bad]) => !!pageScriptProblem(t) !== bad).map(([what, , bad]) => `${what}: ${bad ? 'passed' : 'refused: ' + pageScriptProblem(cases.find((c) => c[0] === what)[1])}`);
  check(!miss.length, `site: a page template may hold a JSON data script and no other (pageScriptProblem, ${cases.length} fixtures)`, miss.join('; '));
}
{
  // A layer's avoid (L-045, kit/manifest.ts LayerAvoid): kit/choices.ts has no option for a layer, so its instead names, word for word, something that exists: an option's use, a component's, block's or shell's tag, or a pattern's selector, and never the manifest itself.
  /** What is wrong with the avoids of a layer manifest `m`, against `d` ({ components, patterns, blocks, shells }) and `choices`. */
  const layerAvoidProblems = (m, d, choices) => {
    const own = m.tag ?? m.selector, names = new Set([...choices.flatMap((ch) => ch.options.map((o) => o.use)), ...d.components.map((c) => c.tag), ...d.patterns.map((r) => r.selector), ...d.blocks.map((b) => b.tag), ...d.shells.map((b) => b.tag)]);
    return (m.avoid ?? []).flatMap((a) => (a.instead === own ? [`avoid "${a.when}": instead is ${own} itself`] : names.has(a.instead) ? [] : [`avoid "${a.when}": instead "${a.instead}" is no option's use in kit/choices.ts and no tag or pattern selector of the kit`]));
  };
  const every = [...layerData.patterns, ...layerData.blocks, ...layerData.shells, ...layerData.private.flatMap((x) => x.list ?? [])];
  const bad = every.flatMap((m) => layerAvoidProblems(m, layerData, kitChoices).map((x) => `${m.tag ?? m.selector}: ${x}`));
  check(!bad.length, `schema: each avoid of a pattern, block, shell or private manifest names as instead an option's use, a kit tag or a pattern selector, not itself (${every.reduce((n, m) => n + (m.avoid ?? []).length, 0)} avoids)`, bad.join('; '));
  const pat = { selector: 'aside.note', avoid: [{ when: 'x', instead: 'ui-card', why: 'y' }] };
  const faults = [['an instead that names nothing', { ...pat, avoid: [{ ...pat.avoid[0], instead: 'ui-nothing' }] }, 'is no option\'s use'], ['an instead that is the pattern itself', { ...pat, avoid: [{ ...pat.avoid[0], instead: 'aside.note' }] }, 'instead is aside.note itself'], ['a block whose instead is its own tag', { tag: 'block-x', avoid: [{ when: 'x', instead: 'block-x', why: 'y' }] }, 'instead is block-x itself']];
  const d = { components: [{ tag: 'ui-card' }], patterns: [{ selector: 'aside.note' }], blocks: [{ tag: 'block-x' }], shells: [] };
  const miss = [];
  if (layerAvoidProblems(pat, d, kitChoices).length) miss.push(`the fixture itself fails: ${layerAvoidProblems(pat, d, kitChoices).join(' | ')}`);
  if (layerAvoidProblems({ ...pat, avoid: [{ ...pat.avoid[0], instead: kitChoices[0].options[0].use }] }, d, kitChoices).length) miss.push('an instead that is an option\'s use failed');
  for (const [what, m, want] of faults) if (!layerAvoidProblems(m, d, kitChoices).some((x) => x.includes(want))) miss.push(`${what} was not caught`);
  check(!miss.length, `schema: the layer-avoid rule passes an option's use and a kit tag and catches an instead that names nothing and one that names itself (${faults.length + 2} fixtures)`, miss.join('; '));
}
  Object.assign(S, { FROZEN, kitCatalog, PARSER_FORMS });
}
