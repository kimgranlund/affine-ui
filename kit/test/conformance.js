// The conformance gate, as a page module (it imports only the kit's own top-modal helper, kit/core/modal.js, which imports nothing; it keeps its own record of the order modals were shown in, for focus in none): what scripts/check.mjs runs, per engine, for every component, block and private component whose
// manifest has `a11y.keymap` (kit/manifest.ts, KeyRow), and what kit/test/conformance.test.js proves on fixtures.
//
//   frame(host)                              a stop before and a stop after the host (spans with tabindex 0, data-conf), made once.
//   runRow(manifest, row, { host, drive, disabled })
//                                            mounts row.markup (else the example) in the host, focuses row.start ('tab': a Tab from the stop
//                                            before), presses row.before, then row.keys, through drive (trusted keys), and judges row.expect.
//                                            → { keys: [], roles: [], focus: [], marked }, each a list of faults. With `disabled`, the root gets the
//                                            attribute first and `keys` instead says what changed, opened or fired; roles and focus are not judged.
//                                            The root is the mount's outermost element (for an item component, its container), which must hold the tag.
//   roles(host)                              faults: an element whose role needs a name and is shown has none (aria-labelledby, aria-label, a label,
//                                            or its text for a role named by content; never title); a required owner or owned role is missing;
//                                            an aria-controls, -activedescendant, -describedby or -labelledby id does not resolve. With
//                                            { mark: true } it also marks each such shown element data-conf-ax="<n>" and returns { faults, marked },
//                                            so check.mjs can read the name from Chromium's tree as well.
//   tabStops(host, drive)                    the number of Tab stops inside the host, counted with trusted Tab from the stop before.
//   focusShown(host)                         a fault when focus is in the host and neither it nor an ancestor inside the host draws an outline,
//                                            and no :state(active) element is where focus is: the focused element, an ancestor of it, or the
//                                            element its or an ancestor's aria-activedescendant names; else null. The field of an element with
//                                            :state(caret-focus) passes when it holds focus: its first text part ([data-part="text"], input or
//                                            textarea), editable, draws its focus as the caret (block-command's field); any other element does not.

import { topModal } from '../core/modal.js';

/** Roles whose name the author must give, or that come from content (ARIA 1.2, "name required"). */
export const NEEDS_NAME = new Set(['button', 'checkbox', 'combobox', 'dialog', 'alertdialog', 'grid', 'link', 'listbox', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'option', 'radio', 'radiogroup', 'slider', 'spinbutton', 'switch', 'tab', 'tabpanel', 'textbox', 'tree', 'treegrid', 'treeitem']);
/** Roles named from their content when the author gives no name. */
const BY_CONTENT = new Set(['button', 'checkbox', 'link', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'option', 'radio', 'switch', 'tab', 'treeitem', 'gridcell', 'row']);
/** Required owner of a role: the nearest ancestor with a role, passing over group, rowgroup, none, presentation and no role. A treeitem inside a group
 *  inside a treeitem is owned by that item's tree (ARIA 1.2: a treeitem's context is a tree or a group), so its walk also passes the parent item. */
export const OWNER = { option: ['listbox'], tab: ['tablist'], menuitem: ['menu', 'menubar'], menuitemcheckbox: ['menu', 'menubar'], menuitemradio: ['menu', 'menubar'], treeitem: ['tree'], row: ['grid', 'treegrid', 'table'], gridcell: ['row'] };
/** What an owner must hold at least one of. */
export const OWNED = { listbox: ['option'], tablist: ['tab'], menu: ['menuitem', 'menuitemcheckbox', 'menuitemradio'], menubar: ['menuitem', 'menuitemcheckbox', 'menuitemradio'], tree: ['treeitem'], grid: ['row'], treegrid: ['row'] };
const PASS_OVER = new Set(['group', 'rowgroup', 'none', 'presentation', null]);
const IDREFS = ['aria-controls', 'aria-activedescendant', 'aria-describedby', 'aria-labelledby'];

const later = async (host) => {
  await Promise.all([...host.querySelectorAll('*')].map((e) => e.settled));
  for (let n = 0; n < 3; n++) await new Promise((r) => setTimeout(r, 0)); // not rAF: WebKit runs none in a frame that is off screen
};

export function roleOf(el) {
  const own = el.getAttribute('role')?.trim().split(/\s+/)[0];
  if (own) return own;
  if (el.internals?.role) return el.internals.role;
  if (el.localName === 'button') return 'button';
  if (el.localName === 'a' && el.hasAttribute('href')) return 'link';
  return null;
}

const hiddenText = (el) => el.getAttribute('aria-hidden') === 'true' || el.hidden;
const textOf = (el) => {
  let t = '';
  const walk = (n) => { for (const c of n.childNodes) { if (c.nodeType === 3) t += c.textContent; else if (c.nodeType === 1 && !hiddenText(c)) walk(c); } };
  walk(el);
  return t.replace(/\s+/g, ' ').trim();
};
// An element outside the top open modal dialog is out of the accessibility tree (Chromium ignores it), as one in [inert] is (L-092). The top one, not the
// first in document order: of two stacked modals the lower is inert under the upper, so its faults are hidden and the upper's shown. topModal takes the
// innermost open modal that holds focus (the browser moves focus into the one it opens), else the last open one in document order.
// With focus in none of them, topModal falls back to document order, which is not the top layer's: no API reads that order, so the gate keeps its own record of the
// order dialogs were shown in, one MutationObserver per document on `open` (an attribute added is a show, by showModal(), show() or a command), taken at every read.
const shownOrder = new WeakMap();
const orderOf = (doc) => {
  let o = shownOrder.get(doc);
  if (!o) {
    const order = [];
    const note = (records) => { for (const r of records) if (r.target.localName === 'dialog' && r.oldValue === null && r.target.hasAttribute('open')) { const i = order.indexOf(r.target); if (i >= 0) order.splice(i, 1); order.push(r.target); } };
    o = { order, note, seen: new MutationObserver(note) };
    o.seen.observe(doc, { attributes: true, attributeFilter: ['open'], attributeOldValue: true, subtree: true });
    shownOrder.set(doc, o);
  }
  o.note(o.seen.takeRecords());
  return o.order;
};
if (typeof document !== 'undefined') orderOf(document); // from import: a dialog shown before the first read is recorded too
/** The top open modal: topModal's holder of focus, else the open modal shown last (by the record), else topModal's last in document order (one shown before the record began). */
const topShown = (doc) => {
  const top = topModal(doc);
  if (!top || top.contains(doc.activeElement)) return top;
  return orderOf(doc).findLast((d) => d.isConnected && d.ownerDocument === doc && d.matches(':modal')) ?? top;
};
const blockedByModal = (el) => { const modal = topShown(el.ownerDocument); return !!modal && !modal.contains(el); };
const shown = (el) => el.checkVisibility({ visibilityProperty: true }) && !el.closest('[aria-hidden="true"], [inert]') && !blockedByModal(el);

/** The accessible name, by the accname order as far as the kit needs it: aria-labelledby, aria-label, labels, then content for a role named by it. Never title. */
export function nameOf(el) {
  const doc = el.getRootNode();
  const ids = (el.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean);
  const by = ids.map((id) => doc.getElementById?.(id)).filter(Boolean).map(textOf).join(' ').trim();
  if (by) return by;
  const own = el.getAttribute('aria-label')?.trim();
  if (own) return own;
  let labels = [];
  try { labels = [...(el.labels ?? el.internals?.labels ?? [])]; } catch { /* not labelable */ }
  const lt = labels.map(textOf).join(' ').trim();
  if (lt) return lt;
  return BY_CONTENT.has(roleOf(el)) ? textOf(el) : '';
}

export function roles(host, { mark = false } = {}) {
  const faults = [];
  let marked = 0;
  const all = [...host.querySelectorAll('*')].filter((el) => !el.hasAttribute('data-conf'));
  const label = (el) => `<${el.localName}${el.id ? `#${el.id}` : ''}${el.getAttribute('value') != null ? ` value=${el.getAttribute('value')}` : ''}> (${roleOf(el)})`;
  for (const el of all) {
    const role = roleOf(el);
    if (role && NEEDS_NAME.has(role) && shown(el)) {
      if (mark) el.setAttribute('data-conf-ax', String(marked++));
      if (!nameOf(el)) faults.push(`${label(el)} has no name`);
    }
    if (role && OWNER[role]) {
      let up = el.parentElement;
      let grouped = false;
      while (up && host.contains(up) && (PASS_OVER.has(roleOf(up)) || (role === 'treeitem' && grouped && roleOf(up) === 'treeitem'))) { if (roleOf(up) === 'group') grouped = true; else if (roleOf(up) === 'treeitem') grouped = false; up = up.parentElement; }
      const owner = up && host.contains(up) ? roleOf(up) : null;
      const byOwns = !!el.id && all.some((o) => OWNER[role].includes(roleOf(o)) && (o.getAttribute('aria-owns') ?? '').split(/\s+/).includes(el.id));
      if (!OWNER[role].includes(owner) && !byOwns) faults.push(`${label(el)} is not owned by ${OWNER[role].join(' or ')}`);
    }
    if (role && OWNED[role] && !all.some((o) => el.contains(o) && o !== el && OWNED[role].includes(roleOf(o)))) faults.push(`${label(el)} owns no ${OWNED[role].join(' or ')}`);
    for (const a of IDREFS) for (const id of (el.getAttribute(a) ?? '').split(/\s+/).filter(Boolean)) if (!el.getRootNode().getElementById?.(id)) faults.push(`${label(el)}'s ${a} names ${id}, which is not in the document`);
  }
  return mark ? { faults, marked } : faults;
}

export function frame(host) {
  const doc = host.ownerDocument;
  const stop = (where) => { let s = where === 'before' ? host.previousElementSibling : host.nextElementSibling; if (!s?.hasAttribute('data-conf')) { s = doc.createElement('span'); s.tabIndex = 0; s.setAttribute('data-conf', where); host[where](s); } return s; };
  return { before: stop('before'), after: stop('after') };
}

async function tabIn(host, drive) {
  const { before } = frame(host);
  before.focus();
  await drive([{ press: 'Tab' }]);
  await later(host);
}

export async function tabStops(host, drive) {
  const { before, after } = frame(host);
  const doc = host.ownerDocument;
  before.focus();
  let n = 0, last = null;
  for (let i = 0; i < 40; i++) {
    await drive([{ press: 'Tab' }]);
    await later(host);
    const a = doc.activeElement;
    if (a === after || !host.contains(a)) break;
    if (a !== last) n++;
    last = a;
  }
  return n;
}

export function focusShown(host) {
  const doc = host.ownerDocument;
  const a = doc.activeElement;
  if (!a || !host.contains(a)) return null;
  for (let el = a; el && host.contains(el); el = el.parentElement) { const st = getComputedStyle(el); if (st.outlineStyle !== 'none' && parseFloat(st.outlineWidth) > 0) return null; }
  // An active item draws focus only where focus is: the focused element, an ancestor of it (a row whose cell has focus), or the item an aria-activedescendant names.
  const named = new Set();
  for (let el = a; el && host.contains(el); el = el.parentElement) for (const id of (el.getAttribute('aria-activedescendant') ?? '').split(/\s+/).filter(Boolean)) named.add(id);
  if ([...host.querySelectorAll(':state(active)')].some((x) => x === a || x.contains(a) || (x.id && named.has(x.id)))) return null;
  // The caret draws the focus of the state's field only: its first text part, editable. Another editable inside the state draws nothing.
  const caret = a.parentElement?.closest(':state(caret-focus)');
  if (caret && host.contains(caret) && (a.isContentEditable || a.matches('input, textarea')) && caret.querySelector('[data-part="text"], input, textarea') === a) return null;
  return `focus is on <${a.localName}>, which draws no outline, and no :state(active) element is where focus is`;
}

/** The faults of `expect` against the mount now. `changes` is the count heard during the keys. */
function judge(expect, host, root, changes, after) {
  const f = [];
  const doc = host.ownerDocument, a = doc.activeElement;
  if ('focus' in expect) {
    if (expect.focus === 'next') { if (a !== after) f.push(`focus is on <${a?.localName}>, not past the mount`); }
    else if (!(a && host.contains(a) && a.matches(expect.focus))) f.push(`focus is on <${a?.localName}${a?.getAttribute?.('value') != null ? ` value=${a.getAttribute('value')}` : ''}>, not ${expect.focus}`);
  }
  if ('active' in expect) {
    const act = [...host.querySelectorAll(':state(active)')], want = [...host.querySelectorAll(expect.active)];
    if (act.length !== want.length || act.some((e) => !want.includes(e))) f.push(`:state(active) is on ${act.map((e) => `<${e.localName}${e.getAttribute('value') != null ? ` value=${e.getAttribute('value')}` : ''}>`).join(', ') || 'nothing'}, not ${expect.active}`);
  }
  for (const [sel, attrs] of Object.entries(expect.attrs ?? {})) {
    const els = [...host.querySelectorAll(sel)];
    if (!els.length) f.push(`no element matches ${sel}`);
    for (const el of els) for (const [k, v] of Object.entries(attrs)) if (el.getAttribute(k) !== v) f.push(`${sel} [${k}] is ${JSON.stringify(el.getAttribute(k))}, not ${JSON.stringify(v)}`);
  }
  for (const [k, v] of Object.entries(expect.states ?? {})) {
    const got = k.includes(':') || k.includes('[') ? !!host.querySelector(k) : root.matches(`:state(${k})`);
    if (got !== v) f.push(`${k.includes(':') || k.includes('[') ? k : `:state(${k})`} is ${got}, not ${v}`);
  }
  if ('changes' in expect && changes !== expect.changes) f.push(`${changes} change events, not ${expect.changes}`);
  return f;
}

export async function runRow(manifest, row, { host, drive, disabled = false, mark = false }) {
  const out = { keys: [], roles: [], focus: [], marked: 0 };
  host.querySelectorAll('[data-conf-ax]').forEach((e) => e.removeAttribute('data-conf-ax'));
  const { after } = frame(host);
  host.innerHTML = row.markup ?? manifest.example;
  await later(host);
  // The root is the mount's outermost element: the component itself, or for an item (a tab, a menu item) the container its rows mount.
  const root = host.firstElementChild;
  if (!root || !(root.matches(manifest.tag) || root.querySelector(manifest.tag))) { out.keys.push(`the mount has no ${manifest.tag}`); return out; }
  if (disabled) { root.setAttribute('disabled', ''); await later(host); }
  else out.roles.push(...roles(host).map((x) => `before the keys: ${x}`));
  if (row.start === 'tab') await tabIn(host, drive);
  else { const s = host.querySelector(row.start); if (!s) { out.keys.push(`start ${row.start} matches nothing`); return out; } s.focus(); await later(host); }
  // Disabled, a Tab may pass the component by: focus it by script too, so the keys reach it if anything in it can still take focus.
  if (disabled && !host.contains(host.ownerDocument.activeElement)) { (root.querySelector('[tabindex]') ?? root).focus(); await later(host); }
  if (row.before?.length) { await drive(row.before.map((k) => ({ press: k }))); await later(host); }
  const heard = [];
  const hear = (e) => { if (e.target === root || root.contains(e.target)) heard.push(e.type); };
  const types = ['change', 'input', 'beforechange'];
  for (const t of types) host.addEventListener(t, hear, true);
  const shot = () => JSON.stringify([host.innerHTML, root.value ?? null, root.checked ?? null, (manifest.states ?? []).map((s) => (typeof s === 'string' ? s : s.name)).filter((s) => root.matches(`:state(${s})`)), host.querySelectorAll(':popover-open').length]);
  const isOpen = () => root.matches(':state(open)') || !!host.querySelector(':popover-open');
  const wasOpen = isOpen(); // a row may mount it open: disabled, only a change counts
  const pre = disabled ? shot() : judge(row.expect, host, root, 0, after);
  try {
    await drive(row.keys.map((k) => ({ press: k })));
    await later(host);
  } finally { for (const t of types) host.removeEventListener(t, hear, true); }
  if (disabled) {
    if (heard.length) out.keys.push(`disabled, the keys fired ${heard.join(', ')}`);
    if (!wasOpen && isOpen()) out.keys.push('disabled, the keys opened it');
    if (shot() !== pre) out.keys.push('disabled, the keys changed the mount (its markup, value, states or open popovers)');
    return out;
  }
  if (!pre.length) out.keys.push(`its expect already holds before the keys, so the row proves nothing`);
  out.keys.push(...judge(row.expect, host, root, heard.filter((t) => t === 'change').length, after));
  const after2 = roles(host, { mark: true });
  out.marked = mark ? after2.marked : 0;
  if (!mark) host.querySelectorAll('[data-conf-ax]').forEach((e) => e.removeAttribute('data-conf-ax'));
  out.roles.push(...after2.faults.map((x) => `after the keys: ${x}`));
  const fv = focusShown(host);
  if (fv) out.focus.push(fv);
  return out;
}
