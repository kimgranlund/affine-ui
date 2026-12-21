// @ts-check
/**
 * gate.js: what the kit says of a document. It imports print.js and document.js. Reads only.
 *
 *   findings(doc, world, { screens? }) → Finding[]     every screen (or those named) in every state, through the markup validator and the binds
 *   added(before, after, world, touched) → Finding[]   the errors `after` has that `before` had not: what a transaction is refused for
 *   touchedScreens(before, after) → string[]           the screens whose markup may differ between two documents
 *
 * A Finding is `{ severity: 'error' | 'advice', code, screen, state, node, tag, message, fixes }`: `code` the validator's id (enum-value,
 * unknown-attribute, field-needs-label, …) or `binding`; `node` the element at fault, by id, or null where the validator's line names none;
 * `fixes` the catalog's corrections for that tag and rule, each `{ title, fix }`, markup that passes.
 * `world` gives `validate(markup, catalog, options)` and `catalog`: scripts/validate.mjs and kit/catalog.json, built from the manifests, so
 * a tag, a prop, a part or a nesting is legal here exactly when it is legal in markup a person writes. With no `world.validate` only binds are read.
 * A screen is validated as a document: it is all there is, so a name or a provider it lacks is a fault.
 * A transaction is judged on what it adds: an error the document already had does not refuse a later step, so an imported draft can be mended a step at a time.
 */
import { print } from './print.js';

/** @typedef {import('./document.js').Doc} Doc */
/** @typedef {{ severity: 'error' | 'advice', code: string, screen: string, state: string, node: string | null, tag: string, message: string, fixes: { title: string, fix: string }[] }} Finding */
/** @typedef {import('./ops.js').World & { validate?: (markup: string, catalog: any, options?: object) => { errors: any[], advice: any[] }, catalog?: any }} World */

/** @param {Doc} doc @param {World} world @param {{ screens?: string[] }} [options] @returns {Finding[]} */
export function findings(doc, world, { screens } = {}) {
  /** @type {Finding[]} */ const out = [];
  for (const s of doc.screens) {
    if (screens && !screens.includes(s.id)) continue;
    for (const state of ['base', ...Object.keys(s.states)]) {
      const { markup, lines, problems } = print(doc, s.id, { state });
      for (const p of problems) out.push({ severity: 'error', code: p.code, screen: s.id, state, node: p.node, tag: /** @type {any} */ (doc.nodes[p.node])?.tag ?? '', message: p.message, fixes: [] });
      if (!world.validate || !world.catalog) continue;
      const result = world.validate(markup, world.catalog, {});
      /** @param {any} f @param {'error' | 'advice'} severity */
      const add = (f, severity) => {
        const line = Number(/^line (\d+)/.exec(f.at ?? '')?.[1]), named = /<([^>\s]+)>/.exec(f.at ?? '')?.[1];
        const here = (lines[line - 1] ?? []).map((id) => id.replace(/:text$/, '')), node = here.find((id) => /** @type {any} */ (doc.nodes[id])?.tag === (named ?? f.tag)) ?? here[0] ?? null;
        out.push({ severity, code: f.id, screen: s.id, state, node, tag: f.tag ?? '', message: f.message, fixes: severity === 'error' ? (world.catalog.corrections?.[f.tag]?.[f.id] ?? []).map((/** @type {any} */ c) => ({ title: c.title, fix: c.fix })) : [] });
      };
      for (const e of result.errors) add(e, 'error');
      for (const a of result.advice) add(a, 'advice');
    }
  }
  return out;
}

/** @param {Finding} f */
const key = (f) => [f.screen, f.state, f.code, f.node, f.tag, f.message].join('\u0001');

/** @param {Doc} before @param {Doc} after */
export function touchedScreens(before, after) {
  if (before.data !== after.data) return after.screens.map((s) => s.id);
  const was = new Map(before.screens.map((s) => [s.id, s]));
  /** @param {Doc} doc @param {import('./document.js').Screen} s */
  const same = (doc, s) => { const o = was.get(s.id); if (!o || o.states !== s.states || o.children !== s.children) return false; const stack = [...s.children]; while (stack.length) { const id = /** @type {string} */ (stack.pop()), n = doc.nodes[id]; if (n !== before.nodes[id]) return false; if ('children' in n) stack.push(...n.children); } return true; };
  return after.nodes === before.nodes && after.screens === before.screens ? [] : after.screens.filter((s) => !same(after, s)).map((s) => s.id);
}

/** @param {Doc} before @param {Doc} after @param {World} world @returns {Finding[]} */
export function added(before, after, world) {
  const screens = touchedScreens(before, after);
  if (!screens.length) return [];
  const had = new Set(findings(before, world, { screens }).filter((f) => f.severity === 'error').map(key));
  return findings(after, world, { screens }).filter((f) => f.severity === 'error' && !had.has(key(f)));
}
