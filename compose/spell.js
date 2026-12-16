// @ts-check
/**
 * spell.js: the text spelling. One compose line is one act: `words positionals preposition value key=value +on -off --flag -- why`.
 * It imports document.js. It knows no command: `parse` and `spell` read a table (commands.js), so the parser, the printer and `describe` cannot drift apart.
 *
 *   split(text) → { stages, why }           a line cut at `;` (then) and `|` (pipe) outside quotes and brackets; everything after ` -- ` is the why, uncut
 *   tokens(text) → Token[]                  refuses an unclosed quote or bracket
 *   parse(text, table) → { command, args }  one stage; refuses, before anything runs, a command, flag, key or value the table does not declare
 *   spell(command, args, table) → string    the canonical line: parse(spell(c, a)) is { command: c, args: a }
 *   word(value) / value(v)                  a string as a bare word where that is safe, else quoted; any JSON value
 *
 * Tokens: `@id` an id · `$name` a handle (a named set of ids) · `"…"` text, JSON's escapes · `key=value` a pair (value bare, quoted, or JSON in
 * {} or []) · `+name` a bare attribute on · `-name` an attribute off · `--flag` or `--flag=value` · `{…}` `[…]` JSON · any other run a word.
 * A target is a set of nodes: `@id`, `$handle`, `@scope >> tag[attr=value]` (the elements below a node or a screen that match; `*` any scope
 * or any tag) joined by `+` (either), `&` (both) and `-` (the first without the second), read left to right.
 *
 * A table row declares: `words` (what the line starts with), `params` (positionals in order, each `{ name, kind, optional? }`, kind one of
 * word, id, target, text, value), `preps` (`{ in: { name, kind } }`: a word and the value after it), `keys` (declared pairs), `rest` (the
 * name that takes every other pair, +name and -name: attributes), `flags` (`{ name: 'boolean' | 'word' | 'handle' }`).
 */
import { refuse } from './document.js';

/** @typedef {{ kind: 'word' | 'id' | 'handle' | 'text' | 'pair' | 'on' | 'off' | 'flag' | 'json', text: string, key?: string, value?: any, quoted?: boolean }} Token */

const KEY = /^[A-Za-z_][\w:.-]*$/;
const BARE = /^[A-Za-z0-9_.:/#%-]+$/;

/** Where a quoted string that starts at `i` ends (the index after its closing quote). @param {string} s @param {number} i */
function quoteEnd(s, i) {
  for (let j = i + 1; j < s.length; j++) { if (s[j] === '\\') j++; else if (s[j] === '"') return j + 1; }
  return refuse('parse', `a quote opened at column ${i + 1} is never closed: ${s.slice(i, i + 24)}`);
}
/** Where a bracketed run that starts at `i` ends. @param {string} s @param {number} i */
function bracketEnd(s, i) {
  /** @type {string[]} */ const open = [];
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (c === '"') { j = quoteEnd(s, j) - 1; continue; }
    if (c === '{' || c === '[') open.push(c === '{' ? '}' : ']');
    else if (c === '}' || c === ']') { if (open.pop() !== c) refuse('parse', `${c} at column ${j + 1} closes nothing`); if (!open.length) return j + 1; }
  }
  return refuse('parse', `a bracket opened at column ${i + 1} is never closed: ${s.slice(i, i + 24)}`);
}
/** The end of the run that starts at `i`: up to white space, or to `stop`, outside quotes and brackets. @param {string} s @param {number} i @param {(c: string, j: number) => boolean} [stop] */
function runEnd(s, i, stop = () => false) {
  let j = i;
  while (j < s.length && !/\s/.test(s[j]) && !stop(s[j], j)) j = s[j] === '"' ? quoteEnd(s, j) : s[j] === '{' || s[j] === '[' ? bracketEnd(s, j) : j + 1;
  return j;
}
/** @param {string} raw the text after a `=`: quoted, JSON, or bare */
function pairValue(raw) {
  if (raw.startsWith('"')) { try { return { value: JSON.parse(raw), quoted: true }; } catch { refuse('parse', `${raw} is not a quoted string: escape a quote inside it as \\"`); } }
  if (raw.startsWith('{') || raw.startsWith('[')) { try { return { value: JSON.parse(raw), json: true }; } catch { refuse('parse', `${raw.slice(0, 40)} is not JSON`); } }
  return { value: raw, quoted: false };
}

/** @param {string} text @returns {Token[]} */
export function tokens(text) {
  /** @type {Token[]} */ const out = [];
  for (let i = 0; i < text.length;) {
    if (/\s/.test(text[i])) { i++; continue; }
    const end = runEnd(text, i), raw = text.slice(i, end);
    i = end;
    const eq = raw.indexOf('=');
    if (raw.startsWith('"')) { if (quoteEnd(raw, 0) !== raw.length) refuse('parse', `${raw.slice(0, 40)}: put a space after the closing quote`); out.push({ kind: 'text', text: raw, value: /** @type {any} */ (pairValue(raw)).value }); }
    else if (raw.startsWith('{') || (raw.startsWith('[') && bracketEnd(raw, 0) === raw.length)) out.push({ kind: 'json', text: raw, value: /** @type {any} */ (pairValue(raw)).value });
    else if (/^--[A-Za-z]/.test(raw)) { const k = eq < 0 ? raw.slice(2) : raw.slice(2, eq); out.push({ kind: 'flag', text: raw, key: k, value: eq < 0 ? true : /** @type {any} */ (pairValue(raw.slice(eq + 1))).value }); }
    else if (raw.startsWith('@') && raw.length > 1 && !raw.includes('[')) out.push({ kind: 'id', text: raw, value: raw.slice(1) });
    else if (/^\$[\w-]+$/.test(raw)) out.push({ kind: 'handle', text: raw, value: raw.slice(1) });
    else if (eq > 0 && KEY.test(raw.slice(0, eq))) { const v = /** @type {any} */ (pairValue(raw.slice(eq + 1))); out.push({ kind: 'pair', text: raw, key: raw.slice(0, eq), value: v.value, quoted: v.quoted === true || v.json === true }); }
    else if (/^\+[A-Za-z_][\w:.-]*$/.test(raw)) out.push({ kind: 'on', text: raw, key: raw.slice(1) });
    else if (/^-[A-Za-z_][\w:.-]*$/.test(raw)) out.push({ kind: 'off', text: raw, key: raw.slice(1) });
    else out.push({ kind: 'word', text: raw, value: raw });
  }
  return out;
}

/** @param {string} text @returns {{ stages: { text: string, pipe: boolean }[], why: string }} `pipe`: the stage reads the one before it as `$_` */
export function split(text) {
  /** @type {{ text: string, pipe: boolean }[]} */ const stages = [];
  let from = 0, pipe = false, why = '';
  const push = (/** @type {number} */ to) => { const t = text.slice(from, to).trim(); if (t) stages.push({ text: t, pipe }); else if (pipe || stages.length) refuse('parse', 'a ; or | has nothing after it or before it'); };
  let i = 0;
  for (; i < text.length; i++) {
    const c = text[i];
    if (c === '"') { i = quoteEnd(text, i) - 1; continue; }
    if (c === '{' || c === '[') { i = bracketEnd(text, i) - 1; continue; }
    if (c === '-' && text[i + 1] === '-' && (i === 0 || /\s/.test(text[i - 1])) && (i + 2 === text.length || /\s/.test(text[i + 2]))) { why = text.slice(i + 2).trim(); break; }
    if (c === ';' || c === '|') { push(i); from = i + 1; pipe = c === '|'; }
  }
  const t = text.slice(from, i).trim();
  if (t) stages.push({ text: t, pipe }); else if (stages.length || pipe) refuse('parse', 'a ; or | has nothing after it');
  return { stages, why };
}

/** A string as the shortest spelling a parser reads back as that string in a pair or a word place. @param {string} s */
export const word = (s) => (BARE.test(s) && !s.startsWith('--') ? s : JSON.stringify(s));
/** Any JSON value, as `value` kind reads it back. @param {unknown} v */
export const value = (v) => JSON.stringify(v);

/** @typedef {{ name: string, kind: 'word' | 'id' | 'target' | 'text' | 'value', optional?: boolean }} Param */
/** @typedef {{ name: string, words: string[], params?: Param[], preps?: Record<string, { name: string, kind: Param['kind'] }>, keys?: Record<string, string>, rest?: string, flags?: Record<string, 'boolean' | 'word' | 'handle'>, example: string }} Row */

/** The row a stage's first words name: the longest match. @param {Token[]} toks @param {Row[]} table */
function rowFor(toks, table) {
  const words = []; for (const t of toks) { if (t.kind !== 'word') break; words.push(t.text); }
  const hits = table.filter((r) => r.words.every((w, i) => words[i] === w)).sort((a, b) => b.words.length - a.words.length);
  if (hits.length) return hits[0];
  const first = words[0] ?? toks[0]?.text ?? '';
  const group = table.filter((r) => r.words[0] === first);
  if (group.length) refuse('unknown-command', `${first} is followed by one of ${group.map((r) => r.words[1]).join(', ')}, not ${JSON.stringify(words[1] ?? toks[1]?.text ?? 'nothing')}`, group[0].example);
  const near = table.filter((r) => r.words.some((w) => w.startsWith(first.slice(0, 3)) || first.startsWith(w.slice(0, 3)))).map((r) => r.words.join(' '));
  return refuse('unknown-command', `${JSON.stringify(first)} is no command${near.length ? `; near it: ${[...new Set(near)].join(', ')}` : ''}; list them with: describe`, table[0].example);
}

const TARGET_JOIN = ['+', '&', '-', '>>'];
/** One value of a kind from the tokens at `i`. Returns [value, next index], or null when the token is not of that kind. @param {Token[]} toks @param {number} i @param {Param['kind']} kind @returns {[any, number] | null} */
function take(toks, i, kind) {
  const t = toks[i];
  if (!t) return null;
  if (kind === 'id') return t.kind === 'id' ? [t.value, i + 1] : null;
  if (kind === 'text') return t.kind === 'text' ? [t.value, i + 1] : null;
  if (kind === 'word') return t.kind === 'word' ? [t.value, i + 1] : null;
  if (kind === 'value') return t.kind === 'text' || t.kind === 'json' ? [t.value, i + 1] : t.kind === 'word' ? [/^(?:-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null)$/.test(t.text) ? JSON.parse(t.text) : t.text, i + 1] : t.kind === 'off' ? [t.text, i + 1] : null;
  // a target: terms joined by + & - and, inside a term, scope >> selector
  const isTerm = (/** @type {Token | undefined} */ x) => x && (x.kind === 'id' || x.kind === 'handle' || (x.kind === 'word' && x.text === '*'));
  if (!isTerm(t)) return null;
  /** @type {any[]} */ const parts = [];
  let j = i;
  for (;;) {
    const a = toks[j];
    if (!isTerm(a)) refuse('parse', `a target is @id, $handle or @scope >> tag[attr=value]; ${JSON.stringify(a?.text ?? 'the end of the line')} is none of them`);
    /** @type {any} */ let term = a.kind === 'id' ? { id: a.value } : a.kind === 'handle' ? { handle: a.value } : { all: true };
    j++;
    if (toks[j]?.kind === 'word' && toks[j].text === '>>') {
      const sel = toks[j + 1];
      if (!sel || sel.kind !== 'word') refuse('parse', '>> is followed by a selector: a tag, or *, with [attr] or [attr=value] after it', '@checkout >> ui-button[variant=primary]');
      term = { scope: term, select: selector(sel.text) };
      j += 2;
    } else if (term.all) refuse('parse', '* alone names nothing: write * >> tag for every element of that tag in the document', '* >> ui-button');
    parts.push(term);
    const join = toks[j];
    if (join?.kind === 'word' && ['+', '&', '-'].includes(join.text) && isTerm(toks[j + 1])) { parts.push(join.text); j++; } else break;
  }
  return [parts, j];
}
/** `tag[attr=value][attr]` as { tag, tests }. @param {string} text */
export function selector(text) {
  const m = /^(\*|[A-Za-z][\w-]*)((?:\[[^\]]*\])*)$/.exec(text);
  if (!m) refuse('parse', `${JSON.stringify(text)} is not a selector: a tag, or *, with [attr] or [attr=value] after it`, 'ui-button[variant=primary]');
  const tests = [...m[2].matchAll(/\[([^\]]*)\]/g)].map((x) => { const eq = x[1].indexOf('='); const name = eq < 0 ? x[1] : x[1].slice(0, eq); if (!KEY.test(name)) refuse('parse', `[${x[1]}] is not a test: write [attr] or [attr=value]`); return eq < 0 ? { name } : { name, value: x[1].slice(eq + 1).startsWith('"') ? JSON.parse(x[1].slice(eq + 1)) : x[1].slice(eq + 1) }; });
  return { tag: m[1], tests };
}
/** A target as text. @param {any[]} parts @returns {string} */
export function spellTarget(parts) {
  /** @param {any} t @returns {string} */
  const term = (t) => (t.scope ? `${term(t.scope)} >> ${t.select.tag}${t.select.tests.map((/** @type {any} */ x) => (x.value === undefined ? `[${x.name}]` : `[${x.name}=${BARE.test(x.value) ? x.value : JSON.stringify(x.value)}]`)).join('')}` : t.id !== undefined ? `@${t.id}` : t.handle !== undefined ? `$${t.handle}` : '*');
  return parts.map((p) => (typeof p === 'string' ? p : term(p))).join(' ');
}

/** @param {string} text one stage @param {Row[]} table @returns {{ command: string, args: Record<string, any> }} */
export function parse(text, table) {
  const toks = tokens(text);
  if (!toks.length) refuse('parse', 'an empty line names no command');
  const row = rowFor(toks, table), params = row.params ?? [], preps = row.preps ?? {}, keys = row.keys ?? {}, flags = row.flags ?? {};
  /** @type {Record<string, any>} */ const args = {};
  const teach = `as in: ${row.example}`;
  let at = 0; // the next positional to fill
  for (let i = row.words.length; i < toks.length;) {
    const t = toks[i];
    if (t.kind === 'flag') {
      const k = /** @type {string} */ (t.key);
      if (!Object.hasOwn(flags, k)) refuse('unknown-flag', `${row.words.join(' ')} has no --${k}${Object.keys(flags).length ? `: it has ${Object.keys(flags).map((f) => '--' + f).join(', ')}` : ': it has no flags'}; ${teach}`, row.example);
      if (flags[k] === 'boolean' && t.value !== true) refuse('unknown-flag', `--${k} takes no value`, row.example);
      if (flags[k] !== 'boolean' && t.value === true) refuse('unknown-flag', `--${k} needs a value: --${k}=${flags[k] === 'handle' ? '$name' : 'value'}`, row.example);
      if (flags[k] === 'handle') { if (typeof t.value !== 'string' || !/^\$[\w-]+$/.test(t.value) || t.value === '$_') refuse('unknown-flag', `--${k} names a handle: --${k}=$name ($_ is the pipe's own)`, row.example); args[k] = t.value.slice(1); }
      else args[k] = t.value;
      i++; continue;
    }
    if (t.kind === 'word' && Object.hasOwn(preps, t.text) && (at > 0 || !params.length || params[0].kind !== 'word')) {
      const p = preps[t.text], got = take(toks, i + 1, p.kind);
      if (!got) refuse('parse', `${t.text} is followed by ${p.kind === 'id' ? 'an @id' : `a ${p.kind}`}, not ${JSON.stringify(toks[i + 1]?.text ?? 'the end of the line')}; ${teach}`, row.example);
      if (Object.hasOwn(args, p.name)) refuse('parse', `${t.text} is given twice`, row.example);
      args[p.name] = got[0]; i = got[1]; continue;
    }
    if (t.kind === 'pair' && Object.hasOwn(keys, /** @type {string} */ (t.key))) { args[keys[/** @type {string} */ (t.key)]] = t.value; i++; continue; }
    if (t.kind === 'pair' || t.kind === 'on' || t.kind === 'off') {
      if (row.rest) {
        const k = /** @type {string} */ (t.key);
        if (t.kind === 'pair' && typeof t.value !== 'string') refuse('parse', `${k} takes text, not JSON: ${k}="…"`, row.example);
        (args[row.rest] ??= {})[k] = t.kind === 'pair' ? t.value : t.kind === 'on' ? true : null;
        i++; continue;
      }
      // not an attribute here: a value place may still take it (token set slot-offset -6px)
      const p = params[at];
      if (!(t.kind === 'off' && p?.kind === 'value')) refuse('unknown-key', `${row.words.join(' ')} takes no ${t.text}${Object.keys(keys).length ? `: its keys are ${Object.keys(keys).join(', ')}` : ''}; ${teach}`, row.example);
    }
    let filled = false;
    while (at < params.length) {
      const p = params[at], got = take(toks, i, p.kind);
      if (got) { args[p.name] = got[0]; i = got[1]; at++; filled = true; break; }
      if (!p.optional) refuse('parse', `${row.words.join(' ')} needs ${p.kind === 'id' ? `an @id for ${p.name}` : p.kind === 'text' ? `quoted text for ${p.name}` : `a ${p.kind} for ${p.name}`} where ${JSON.stringify(t.text)} is; ${teach}`, row.example);
      at++;
    }
    if (!filled) refuse('parse', `${row.words.join(' ')} does not take ${JSON.stringify(t.text)} there; ${teach}`, row.example);
  }
  for (const p of params.slice(at)) if (!p.optional) refuse('parse', `${row.words.join(' ')} needs ${p.name}; ${teach}`, row.example);
  return { command: row.name, args };
}

/** @param {string} command @param {Record<string, any>} args @param {Row[]} table @returns {string} */
export function spell(command, args, table) {
  const row = table.find((r) => r.name === command);
  if (!row) return refuse('unknown-command', `${JSON.stringify(command)} is no command`);
  const out = [...row.words];
  /** @param {Param['kind']} kind @param {any} v */
  const show = (kind, v) => (kind === 'id' ? `@${v}` : kind === 'text' ? JSON.stringify(v) : kind === 'value' ? value(v) : kind === 'target' ? spellTarget(v) : String(v));
  for (const p of row.params ?? []) if (args[p.name] !== undefined) out.push(show(p.kind, args[p.name]));
  for (const [w, p] of Object.entries(row.preps ?? {})) if (args[p.name] !== undefined && args[p.name] !== null) out.push(w, show(p.kind, args[p.name]));
  for (const [k, name] of Object.entries(row.keys ?? {})) if (args[name] !== undefined) out.push(`${k}=${typeof args[name] === 'string' ? word(args[name]) : value(args[name])}`);
  if (row.rest) for (const [k, v] of Object.entries(args[row.rest] ?? {})) out.push(v === true ? `+${k}` : v === null ? `-${k}` : `${k}=${word(v)}`);
  for (const [k, kind] of Object.entries(row.flags ?? {})) if (args[k] !== undefined && args[k] !== false) out.push(kind === 'boolean' ? `--${k}` : `--${k}=${kind === 'handle' ? '$' + args[k] : word(String(args[k]))}`);
  return out.join(' ');
}
