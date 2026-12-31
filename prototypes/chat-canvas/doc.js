// The document side of the trial: the world a Compose session stands in, the generated screen it starts from, and how the page names what is in it.
// Loaded by app.js. compose/ and scripts/validate.mjs are this prototype's written exception (prototypes/CONTEXT.md, D215).
import { createSession } from '../../compose/session.js';
import { validate, parse } from '../../scripts/validate.mjs';

/** The world: the kit's catalog (built by `npm run build`) and its validator, so the gate judges markup as a person's markup is judged. */
export async function loadWorld() {
  const res = await fetch(new URL('../../kit/catalog.json', import.meta.url));
  if (!res.ok) throw new Error(`kit/catalog.json answered ${res.status}: run npm run build`);
  const catalog = await res.json();
  return { catalog, validate, parse, version: catalog.version };
}

/** The screen a first message generated: 15 lines. */
export const FIXTURE = `screen add @checkout "Checkout"
add ui-card @order in @checkout heading="Checkout"
add ui-stack @summary in @order gap=field
add ui-text @line-shirt "Linen shirt × 1 · €38.00" in @summary
add ui-text @line-tote "Canvas tote × 2 · €36.00" in @summary
add ui-text @line-ship "Shipping · €10.50" in @summary variant=caption
add ui-stack @form in @order
add ui-field @email-field in @form label="Email"
add ui-input @email in @email-field name=email type=email
add ui-field @card-field in @form label="Card number"
add ui-input @card-number in @card-field name=card inputmode=numeric
add ui-checkbox @save-card "Save this card for next time" in @form
add div @actions in @order data-part=actions
add ui-button @back "Back" in @actions variant=quiet
add ui-button @pay "Pay €84.50" in @actions variant=primary`;
export const FIRST_ASK = 'Make a checkout screen: the order lines, email and card, and a Pay button.';
export const FIRST_SAY = 'Made the Checkout screen: three order lines, two fields, a checkbox and two buttons.';
export const SCREEN = 'checkout';
export const ROOT = 'order';

/** The person's session: the record of the document. `base` is where Undo stops (the generated screen). */
export function makeSession(world) {
  const s = createSession({ world, surface: 'cli' });
  const r = s.run(FIXTURE);
  const bad = r.find((x) => !x.ok);
  if (bad) throw new Error(`the fixture did not apply: ${bad.error.message}`);
  s.base = s.history().length;
  return s;
}

/** The person's session made again from its script, or null where it no longer comes to the same document (another version of the kit or of Compose, a broken value). */
export function restoreSession(world, { script, digest }) {
  try {
    const s = createSession({ world, surface: 'cli', script });
    if (s.digest() !== digest) return null;
    s.base = makeSession(world).base;
    return s.history().length < s.base ? null : s;
  } catch { return null; }
}

/** A session for one answer of the model: the agent caller over a replay of the person's script, so the kernel's policy (D211) judges each act as an agent's. */
export const agentSession = (world, s) => createSession({ world, caller: 'agent', surface: 'cli', script: s.script() });

const NAMES = { order: 'Checkout card', summary: 'Order lines', form: 'Form', actions: 'Buttons row', checkout: 'Checkout screen' };
export const KIND = { 'ui-button': 'button', 'ui-field': 'field', 'ui-input': 'input', 'ui-checkbox': 'checkbox', 'ui-stack': 'group', 'ui-card': 'card', 'ui-text': 'text', 'ui-switch': 'switch', div: 'row' };
export const CONTAINERS = new Set(['ui-card', 'ui-stack', 'div']);

export const node = (s, id) => s.doc.nodes[id];
export function textOf(s, id) { const n = node(s, id); if (!n) return ''; if ('text' in n) return n.text; return (n.children || []).map((c) => textOf(s, c)).join(' ').trim(); }
export function nameOf(s, id) {
  if (NAMES[id]) return NAMES[id];
  const n = node(s, id);
  if (!n) return `@${id}`;
  if ('text' in n) return 'text';
  const kind = KIND[n.tag] || n.tag.replace(/^ui-/, '');
  let label = n.attrs.label || n.attrs.heading || textOf(s, id);
  if (label.length > 18) label = `${label.slice(0, 16).trim()}…`;
  return label ? `${label} ${kind}` : kind;
}
export const parentOf = (s, id) => node(s, id)?.parent;
export function isInside(s, id, anc) { for (let p = id; p; p = parentOf(s, p)) if (p === anc) return true; return false; }
export const topmost = (s, ids) => ids.filter((id) => !ids.some((o) => o !== id && isInside(s, id, o)));
export const siblings = (s, id) => { const p = parentOf(s, id); return node(s, p)?.children ?? s.doc.screens.find((x) => x.id === p)?.children ?? []; };
export function descendants(s, id) { const n = node(s, id); return n && n.children ? n.children.flatMap((c) => [c, ...descendants(s, c)]) : []; }
export const summary = (s, ids) => (ids.length === 0 ? 'Nothing selected' : ids.length === 1 ? nameOf(s, ids[0]) : `${ids.length} elements`);
export const mint = (s, base) => { let id = base; for (let i = 2; node(s, id); i++) id = `${base}-${i}`; return id; };
export const textChild = (s, id) => (node(s, id)?.children ?? []).find((c) => 'text' in (node(s, c) ?? {}));
/** A value quoted for a line. */
export const q = (v) => `"${String(v).replace(/"/g, "'")}"`;

/** The ids a result added, moved or changed. */
export const touched = (results) => results.flatMap((r) => (r.diff ? [...r.diff.nodes.added.map((n) => n.id), ...r.diff.nodes.moved.map((n) => n.id), ...r.diff.nodes.changed.map((n) => n.id)] : []));
/** The element ids a result added. */
export const addedIds = (s, results) => results.flatMap((r) => r.diff?.nodes.added.map((n) => n.id) ?? []).filter((id) => node(s, id) && 'tag' in node(s, id));

/** The properties a tree item opens to (spec, behaviour 9): editable ones from the manifest, and the rest of its attribute props shown disabled. */
const LOCKED = new Set(['name', 'value', 'type', 'level', 'pattern', 'readonly', 'required', 'defaultValue']);
export function propsOf(catalog, tag) {
  const c = catalog.components.find((x) => x.tag === tag);
  if (!c) return { edit: [], locked: [] };
  const attr = c.props.filter((p) => p.attribute !== false);
  const edit = attr.filter((p) => ['content', 'config', 'state'].includes(p.purpose) && ['enum', 'boolean', 'string'].includes(p.type) && !LOCKED.has(p.name)).slice(0, 5);
  const locked = attr.filter((p) => LOCKED.has(p.name));
  return { edit, locked };
}
