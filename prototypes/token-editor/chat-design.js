// The chat's pure parts: what a tool call changes in a design, what an answer changed, its undo, the tool's schema and the prompt. No page and no fetch.
// A design is tokens/design.js's own ({ F, scheme, theme, colors, masters, values }), and every limit is its `read`'s: nothing here tests a value itself.
import { COLORS, MASTERS, SCHEMES, SIZE } from '../../tokens/design.js';

export const TOOL = 'change_design', SHOW = 'show_on_page';
const NAMED = ['F', 'scheme', 'theme'];

/** Every key a design takes, in the order a file lists them. */
export const keysOf = (sys) => [...NAMED, ...COLORS, ...Object.keys(MASTERS), ...sys.defaults.keys()];

/** Where a key is held: the map, or null for F, the scheme and the theme. */
const mapOf = (design, key) => (COLORS.includes(key) ? design.colors : Object.hasOwn(MASTERS, key) ? design.masters : NAMED.includes(key) ? null : design.values);

/** What the design itself holds for a key: undefined where the default or the theme stands. F is always held. */
export function own(design, key) {
  const map = mapOf(design, key);
  return map ? map.get(key) : design[key] === '' ? undefined : design[key];
}
export function put(design, key, value) {
  const map = mapOf(design, key);
  if (!map) design[key] = value ?? (key === 'F' ? SIZE.start : '');
  else if (value === undefined) map.delete(key);
  else map.set(key, value);
}

/** A key's value in words, as it stands in this design. */
export function shown(sys, design, key) {
  if (key === 'F') return `${design.F}px`;
  const held = own(design, key);
  if (held !== undefined) return String(held);
  if (sys.defaults.has(key)) return String(sys.effective(design, key));
  if (key === 'scheme') return 'system';
  return key === 'theme' || !design.theme ? 'default' : 'from the theme';
}

/**
 * One tool call merged into a design, which it changes: null puts a key back; a value `sys.read` faults is skipped, with read's own reason.
 * → { applied: [{ key, before, after, was, now }], skipped: [string], notes: [string] }
 */
export function applyInput(sys, design, input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || !Object.keys(input).length) {
    return { applied: [], skipped: ['the input (send an object of at least one key and its value)'], notes: [] };
  }
  const known = new Set(keysOf(sys)), skipped = [], notes = [], sets = [];
  for (const [key, raw] of Object.entries(input)) {
    if (!known.has(key)) { skipped.push(`${key} (no such constant)`); continue; }
    if (raw === null) { sets.push([key, undefined]); continue; }
    if (typeof raw !== 'string' && typeof raw !== 'number') { skipped.push(`${key} (use a string, a number or null)`); continue; }
    const { design: read, faults } = sys.read({ ...(design.profile ? { profile: design.profile } : {}), [key]: raw });
    if (faults.length) { skipped.push(...faults); continue; }
    // read drops a constant that equals the default, which here may still be a change from the design's own value
    sets.push([key, sys.defaults.has(key) ? String(raw).trim() : own(read, key)]);
  }
  // the theme and the whole-set keys first: what a constant is measured against depends on them
  sets.sort(([a], [b]) => Number(sys.defaults.has(a)) - Number(sys.defaults.has(b)));
  const applied = [];
  for (const [key, value] of sets) {
    const before = own(design, key), was = shown(sys, design, key);
    if (value !== undefined && sys.defaults.has(key)) sys.keep(design, key, value); else put(design, key, value);
    const after = own(design, key);
    if (after !== before) applied.push({ key, before, after, was, now: shown(sys, design, key) });
  }
  for (const id of Object.keys(MASTERS)) {
    if (!(id in input) || !design.masters.has(id)) continue;
    const held = Object.keys(MASTERS[id].set(1)).filter((name) => design.values.has(name));
    if (held.length) notes.push(`${held.join(', ')} ${held.length === 1 ? 'is' : 'are'} set on ${held.length === 1 ? 'its' : 'their'} own and ${held.length === 1 ? 'wins' : 'win'} over ${id}: put null there to let ${id} set ${held.length === 1 ? 'it' : 'them'}.`);
  }
  return { applied, skipped, notes };
}

/** Adds a call's changes to an answer's (key → { before, after, was, now }). A key someone else moved in between starts again from there. */
export function record(changes, applied) {
  for (const { key, ...next } of applied) {
    const held = changes.get(key);
    if (!held || held.after !== next.before) changes.set(key, next);
    else if (next.after === held.before) changes.delete(key);
    else Object.assign(held, { after: next.after, now: next.now });
  }
}

/**
 * Takes an answer back, key by key: only a key that still holds what the answer put there. `later` are the answers after it that still stand:
 * one that started from this answer's value starts from the earlier one now, so its undo does not bring this answer back.
 */
export function undo(design, changes, later = []) {
  const restored = [], left = [];
  for (const [key, { before, after, was }] of changes) {
    if (own(design, key) === after) { put(design, key, before); restored.push(key); continue; }
    left.push(key);
    const next = later.find((c) => c.has(key));
    if (next && next.get(key).before === after) Object.assign(next.get(key), { before, was });
  }
  return { restored, left };
}

/** A design's own values as a plain object, to tell later what moved. */
export const snapshot = (sys, design) => Object.fromEntries(keysOf(sys).map((k) => [k, own(design, k)]).filter(([, v]) => v !== undefined));
/** What moved between two snapshots, as the tool would be told it: a key and its new value, null where it went back. */
export const moved = (from, to) => Object.fromEntries([...new Set([...Object.keys(from), ...Object.keys(to)])].filter((k) => from[k] !== to[k]).map((k) => [k, to[k] ?? null]));

/** WCAG contrast of two colors, each [r, g, b] in 0 to 255 of sRGB. */
export function contrast(a, b) {
  const light = (rgb) => rgb.map((x) => x / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((sum, x, i) => sum + x * [0.2126, 0.7152, 0.0722][i], 0);
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

export function toolSchema(sys) {
  const nullable = (type, more = {}) => ({ type: [...[type].flat(), 'null'], ...more });
  const oneOf = (values) => nullable('string', { enum: [...values, null] });
  const colour = nullable('string', { description: '"#rrggbb" or the name of a family' });
  const properties = {
    F: nullable(['string', 'number'], { description: `The font size, ${SIZE.min}px to ${SIZE.max}px` }),
    scheme: oneOf(SCHEMES),
    theme: oneOf(sys.themes.map((t) => t.id)),
    ...Object.fromEntries(COLORS.map((c) => [c, colour])),
    ...Object.fromEntries(Object.entries(MASTERS).map(([id, m]) => [id, nullable('number', { minimum: m.min, maximum: m.max, multipleOf: m.step })])),
    ...Object.fromEntries([...sys.kinds].map(([name, kind]) => [name, kind.choices ? oneOf(kind.choices) : nullable(kind.number && !kind.unit ? ['string', 'number'] : 'string')])),
  };
  return {
    name: TOOL,
    description: 'Changes the design the person sees, at once. Name only the keys to change: every other key keeps its value. null puts a key back to the default, or to the theme\'s. The result says what was applied, what was skipped and why, the sizes and contrasts that follow, and the design as it now stands.',
    input_schema: { type: 'object', properties },
  };
}

/** The tool that works the page and changes no design. `places`: { items, sections, constants }, the names the page can go to. */
export function showSchema({ items, sections, constants }) {
  return {
    name: SHOW,
    description: 'Shows the person a place on the page; it changes nothing in the design. Give one key, or several to do them together.',
    input_schema: {
      type: 'object',
      properties: {
        item: { type: 'string', enum: items, description: 'Scrolls the kit to this component, pattern, block or shell and marks it' },
        section: { type: 'string', enum: sections, description: 'Scrolls the kit to the start of this part' },
        filter: { type: 'string', description: 'Shows only the items whose name holds this text; "" shows the whole kit again' },
        view: { type: 'string', enum: ['controls', 'tokens'], description: 'The sidebar\'s tab: the constants to edit by hand, or the finished CSS and JSON to copy' },
        constant: { type: 'string', enum: constants, description: 'Opens the controls at this constant and marks its row' },
      },
    },
  };
}

/** The system prompt: `body` is the editor's own account of keys, colors, themes and constants (its agent instructions less the parts written for a paste). */
export const systemPrompt = (body) => `# Change the design in the Affine UI token editor

You are the chat beside the token editor. The person describes what they want (a brand, a mood, another design system, "tighter"), and you change the design with the ${TOOL} tool, which they see drawn at once. Each message of theirs comes with the design as it stands.

## How to change it

The input is one flat object: every key is one listed below, and every value is a string, a number or null. It is merged into the present design, so name only what changes. null puts a key back to the default, or to the theme's. Where the text below says to leave a key out to get the default, here that means null if the key is set, and nothing if it is not.

Make an answer's changes in one call where you can. Read the result: if a key was skipped, correct it and call again with that key alone. Check the sizes and the contrasts it reports (4.5 or more for text on the accent, 3 or more for the accent against the page), and put right what you broke.

Then answer in one to three short plain sentences on what you changed and why. The page already lists every old and new value, so do not repeat them. Change nothing when the person only asks a question.

## How to show it

With the ${SHOW} tool you can scroll the kit to an item or a part, filter it by name, switch the sidebar between its controls and its tokens, and open a constant's row. Use it when the person asks to see, find, open or go to something ("scroll to ui-select", "show the controls", "where are my tokens?"), and after a change to one kind of item, to show it. Never say you cannot scroll or show a part of the page these reach. After only showing something, answer in one short sentence.

${body}`;

/** The person's words with the design they are about, and what they moved since the last answer. */
export function userMessage(text, design, hand) {
  const lines = [text, '', 'The design as it stands:', JSON.stringify(design)];
  if (hand && Object.keys(hand).length) lines.push('', 'Changed by the person since your last answer, by hand or with Undo (null: back to the default or the theme\'s):', JSON.stringify(hand));
  return lines.join('\n');
}

/** Requests one answer may take: a change, a correction of what was skipped, and the closing words, twice over. */
export const MAX_TURNS = 6;
/** What the public server is sent of the earlier messages, since it takes a short request: characters, and messages. Its limit of 60 messages also holds the new question and the two each further request of the answer adds. */
const PUBLIC_CHARACTERS = 20000, PUBLIC_MESSAGES = 60 - 1 - 2 * (MAX_TURNS - 1);
/** The latest questions with their answers that fit. Settled once an answer starts: the model signs its thinking for the messages before it. @param {{ role: string, content: string }[]} history */
export function latest(history) {
  let from = history.length, size = 0;
  while (from > 0 && history.length - from + 2 <= PUBLIC_MESSAGES && (size += history[from - 1].content.length + history[from - 2].content.length) <= PUBLIC_CHARACTERS) from -= 2;
  return history.slice(from);
}
