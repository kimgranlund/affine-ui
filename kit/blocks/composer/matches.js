// @ts-check
/**
 * matches.js: the composer's list of matches (D257), one behaviour of <block-composer>, mounted when it has a part data-part="matches". The contract is composer.manifest.ts's.
 *
 *   const list = matchList(host, { list, input, edited });
 *   list.key(event)      true when the open list took the keydown (Down, Up, Enter, Tab).
 *   list.typed(event)    after each input of the text: opens, narrows or closes the list.
 *   list.close()         closes it: the host has moved, and the browser has hidden the list with no event.
 *   list.press(button)   a press of a bar button marked data-trigger: opens the list of its character at the caret, or closes it.
 *
 * The author writes the list: `ui-option` rows in div role="group" elements, each marked data-trigger with the one character that shows it. The characters that open the list are those marks, read as they are now.
 * The word before the caret decides: it opens the list when its first character is a mark, so a mark inside a word ("and/or", "a@b.c") opens nothing, and white space ends it. What follows the mark narrows the rows
 * (optionMatches, ../../components/option/context.js, the combobox's own test). Only typing or erasing opens it: not a paste, an Undo or a caret that moves, though each of them narrows or closes an open one.
 * Opened by a button nothing is written in the text: the letters typed after the caret narrow it, and Escape leaves no mark behind.
 * A pick takes the mark and its letters out by the browser's own delete, so Undo gives them back (a script's write is not on the undo stack), closes the list, and then fires `pick`, so a page may write the text in its handler.
 * Escape closes it and it stays closed for that word: the one mark in the one text, so a send, a text the page writes, or typing over a selection that holds the mark ends it, wherever the next mark stands. A composition is left alone: the rows keep what they were, and are read again when it ends.
 * The active row is the one in use (aria-selected="true", the author's) as a list opens whole, if one may be picked, else the first; with letters typed, the first match with a word that begins with them, else the first match; then the keys or a pointer that moved.
 * The text part is a textbox that says a list may come (aria-autocomplete, aria-haspopup, aria-controls); while the list is open it is a combobox (aria-expanded, aria-activedescendant), a role with no several lines, so aria-multiline goes and comes back with it.
 * The list is a manual popover over the box, as wide (matches' CSS), placed by the select's sidePopup; what clips the box (the nearest ancestor that does not let its content run out) bounds it as the window does.
 */
import { signal, untracked } from '../../core/signals.js';
import { anchorPopup, showPopup } from '../../core/popup.js';
import { dismissable } from '../../core/dismiss.js';
import { disabledOf, drawnIn } from '../../core/roving.js';
import { reveal } from '../../core/fit.js';
import { sidePopup } from '../../components/select/side.js';
import { SelectContext, groupNamer, labelOver, markGroups, optionLabel, optionMatches, optionValue } from '../../components/option/context.js';

let serial = 0;
/** @param {Element} el @param {string} name @param {string | null} value */
const put = (el, name, value) => { if (el.getAttribute(name) !== value) { if (value === null) el.removeAttribute(name); else el.setAttribute(name, value); } };

/** Whether a word of `text` begins with `query`, both in lower case. @param {string} text @param {string} query */
const begins = (text, query) => { for (let i = text.indexOf(query); i >= 0; i = text.indexOf(query, i + 1)) if (!i || !/[\p{L}\p{N}]/u.test(text[i - 1])) return true; return false; };

/** The text before a collapsed caret, or before the start of what is selected when `selected`; each line break one "\n", and where each text node of it starts; null with no such caret in the part. @param {HTMLElement} part @param {boolean} [selected] */
const beforeCaret = (part, selected = false) => {
  const at = part.ownerDocument.getSelection();
  if (!at?.rangeCount || at.isCollapsed === selected) return null;
  const { startContainer: focusNode, startOffset: focusOffset } = at.getRangeAt(0);
  if (!part.contains(focusNode)) return null;
  let text = '';
  const nodes = /** @type {{ node: Text, start: number }[]} */ ([]);
  /** @param {Node} node @returns {boolean} true once the caret is reached */
  const walk = (node) => {
    if (node instanceof Text) {
      nodes.push({ node, start: text.length });
      text += node === focusNode ? node.data.slice(0, focusOffset) : node.data;
      return node === focusNode;
    }
    if (node.nodeName === 'BR') { text += '\n'; return false; }
    const kids = [...node.childNodes];
    for (let i = 0; i < kids.length; i++) { if (node === focusNode && i === focusOffset) return true; if (walk(kids[i])) return true; }
    return node === focusNode;
  };
  walk(part);
  return { text, nodes };
};

/** The nearest ancestor that clips what runs out of it, the page itself left out. @param {Element} el */
const clipOf = (el) => {
  for (let a = el.parentElement; a && a !== el.ownerDocument.body && a !== el.ownerDocument.documentElement; a = a.parentElement) if (getComputedStyle(a).overflowY !== 'visible') return a;
  return null;
};

/** The fewest rows worth keeping inside what clips the box: with less room than this above it, the list takes the window's. */
const LEAST = 3;

/** @typedef {{ trigger: string, from: number, before: string, query: string, nodes: { node: Text, start: number }[] }} Word The mark, where what a pick takes out starts, the text before it, and the letters typed. */

/**
 * @param {import('../../core/element.js').UIElement & { disabled: boolean }} host
 * @param {{ list: HTMLElement, input: () => any, edited: () => void }} options `edited` is told after a pick has changed the text, and after the list was hidden by others.
 */
export function matchList(host, { list, input, edited }) {
  const doc = host.ownerDocument;
  /** The character whose rows show; null while closed. */
  const open = signal(/** @type {string | null} */ (null));
  const active = signal(/** @type {HTMLElement | null} */ (null));
  /** Bumped when a row is added, removed, relabelled, or marked. */
  const tick = signal(0);
  /** What this hid, a group or a row: only that is shown again. @type {Set<HTMLElement>} */
  const mine = new Set();
  /** Opened by a button: its character and where the caret was. @type {{ trigger: string, start: number } | null} */
  let held = null;
  /** The word Escape closed, which stays closed: the text before its mark, and the whole text as the person's last edit left it (another text is a send's or the page's). @type {{ before: string, text: string } | null} */
  let shut = null;
  /** Places the open list at once: what it holds, or the box, has changed. @type {(() => void) | null} */
  let place = null;
  let last = '', composing = false, pasting = false, picking = false, tabbed = false, px = NaN, py = NaN;
  /** The press that closed the list, and the character it closed: a press of the button that opened it does not open it again. @type {Event | null} */
  let closer = null;
  let closed = '', skip = '';

  /** @returns {HTMLElement | null} */
  const part = () => input()?.querySelector(':scope > [data-part="text"]') ?? null;
  const editable = () => !host.disabled && !!input()?.editable;
  const groups = () => /** @type {HTMLElement[]} */ ([...list.querySelectorAll('[role="group"][data-trigger]')]);
  const all = () => /** @type {HTMLElement[]} */ ([...list.querySelectorAll('ui-option')]);
  const buttons = () => /** @type {HTMLElement[]} */ ([...host.querySelectorAll(':scope > [data-part="bar"] > ui-button[data-trigger]')]);
  const marked = (/** @type {Element} */ o) => o.getAttribute('aria-selected') === 'true';

  /** The word the caret ends, when it asks for the list. @returns {Word | null} */
  const read = () => {
    const el = part(), before = el && beforeCaret(el);
    if (!before) return null;
    const { text, nodes } = before;
    if (held) {
      const query = text.slice(held.start);
      return text.length < held.start || /\s/.test(query) ? null : { trigger: held.trigger, from: held.start, before: text.slice(0, held.start), query, nodes };
    }
    let from = text.length;
    while (from > 0 && !/\s/.test(text[from - 1])) from--;
    const trigger = text[from];
    return trigger && groups().some((g) => g.dataset.trigger === trigger) ? { trigger, from, before: text.slice(0, from), query: text.slice(from + 1), nodes } : null;
  };

  /** @param {HTMLElement} el @param {boolean} keep */
  const show = (el, keep) => {
    if (keep) { if (mine.delete(el)) el.hidden = false; } else if (!el.hidden) { mine.add(el); el.hidden = true; }
  };
  const showAll = () => { for (const el of mine) el.hidden = false; mine.clear(); };
  /** Hides the other characters' groups and the rows the letters leave out; what is left, in order. @param {Word} word */
  const narrow = (word) => {
    for (const g of groups()) show(g, g.dataset.trigger === word.trigger);
    const query = word.query.toLowerCase();
    for (const o of all()) show(o, optionMatches(o, query));
    // Drawn for the reading, which is over before a frame: WebKit keeps an old display on what is in a list not drawn, so a row shown again since would read as hidden.
    const away = !list.matches(':popover-open');
    if (away) list.style.setProperty('display', 'block', 'important');
    markGroups(list);
    const shown = rows();
    if (away) list.style.removeProperty('display');
    return shown;
  };
  const rows = () => all().filter((o) => drawnIn(list, o));

  const close = () => { held = null; last = ''; if (open.peek() === null) return; open.value = null; active.value = null; showAll(); };

  /** Reads the word again: opens (only when `opens`), narrows or closes. @param {boolean} opens */
  const refresh = (opens) => {
    if (composing || picking) return;
    const word = editable() ? read() : null;
    if (!word) { shut = null; close(); return; }
    if (!held && shut?.before === word.before) { close(); return; }
    if (!held) shut = null;
    if (open.peek() === null && !opens) return;
    const shown = narrow(word);
    if (!shown.length) { showAll(); close(); return; }
    const may = shown.filter((o) => !disabledOf(o)), now = `${word.trigger}${word.query}`, was = active.peek();
    if (now !== last || !was || !may.includes(was)) active.value = may.find(word.query ? (o) => begins(optionLabel(o).toLowerCase(), word.query.toLowerCase()) : marked) || may[0] || null;
    last = now;
    open.value = word.trigger;
    place?.();
    const row = active.peek();
    if (row) seen(row);
  };

  /** Scrolls the list, and only it, to show a row, and the label over a group's first. @param {HTMLElement} row */
  const seen = (row) => {
    if (!list.matches(':popover-open')) return;
    const label = labelOver(row);
    if (label) reveal(label, { box: list, axis: 'y', clear: 'padding' });
    reveal(row, { box: list, axis: 'y', clear: 'padding' });
  };

  /** Takes the mark and its letters out, up to the caret, as the person's own delete. @param {Word} word */
  const cut = (word) => {
    const first = word.nodes.findLast((n) => n.start <= word.from), at = doc.getSelection();
    if (!first || !at?.focusNode) return;
    const range = doc.createRange();
    range.setStart(first.node, word.from - first.start);
    range.setEnd(at.focusNode, at.focusOffset);
    if (range.collapsed) return;
    at.removeAllRanges();
    at.addRange(range);
    doc.execCommand('delete');
  };

  /** @param {HTMLElement} row */
  const pick = (row) => {
    const trigger = open.peek();
    if (trigger === null || !editable() || disabledOf(row)) return;
    const word = read(), value = optionValue(row);
    // The caret is in the text while the list is open; a script that took it away leaves the text as it is.
    if (word) { picking = true; try { cut(word); } finally { picking = false; } }
    close();
    edited();
    if (doc.activeElement !== part()) input().focus();
    host.emit('pick', { trigger, value });
  };

  /** What bounds the list besides the window: what clips the box, unless that leaves too few rows on either side of it. */
  const within = () => {
    const clip = clipOf(host), row = rows()[0];
    if (!clip || !row) return null;
    const c = clip.getBoundingClientRect(), b = host.getBoundingClientRect();
    return Math.max(b.top - c.top, c.bottom - b.bottom) >= Math.min(LEAST, rows().length) * row.getBoundingClientRect().height ? clip : null;
  };

  list.setAttribute('role', 'listbox');
  list.setAttribute('popover', 'manual');
  if (!list.id) list.id = `block-composer-matches-${++serial}`;
  const name = groupNamer(list);
  name();
  host.observe(list, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'disabled', 'value', 'aria-selected', 'data-trigger', 'class', 'style'] },
    (records) => {
      if (records.some((r) => r.type === 'childList')) name();
      // The list's own style is the placing's, not the author's.
      if (records.every((r) => r.target === list && r.type === 'attributes')) return false;
      refresh(false);
      return true;
    }, { count: tick });

  host.provide(SelectContext, {
    isSelected: (option) => { tick.value; return marked(option); },
    active,
    disabled: host.computed(() => host.disabled),
    pick,
    // As the select's: only a pointer that moved, not a list that opened or scrolled under a still one.
    activate: (option, x, y, still) => {
      const moved = !still && (x !== px || y !== py);
      px = x; py = y;
      if (moved && open.peek() !== null && !disabledOf(option) && active.peek() !== option) active.value = option;
    },
  });
  // Several rows in use, one of each group (a model and an effort), are several selected options.
  host.effect(() => { tick.value; put(list, 'aria-multiselectable', all().filter(marked).length > 1 ? 'true' : null); });
  host.effect(() => { if (host.disabled) untracked(close); });

  // The text part and the buttons, from the list's state. The part is made by the text area, which may be upgraded after this block.
  const say = () => {
    const el = part(), on = open.value !== null, row = active.value;
    if (el) {
      put(el, 'aria-autocomplete', 'list');
      put(el, 'aria-haspopup', 'listbox');
      put(el, 'aria-controls', list.id);
      put(el, 'role', on ? 'combobox' : 'textbox');
      put(el, 'aria-multiline', on ? null : 'true');
      put(el, 'aria-expanded', on ? 'true' : null);
      put(el, 'aria-activedescendant', on && row?.id ? row.id : null);
    }
    for (const b of buttons()) { put(b, 'aria-haspopup', 'listbox'); put(b, 'aria-controls', list.id); put(b, 'aria-expanded', String(open.value === b.dataset.trigger)); }
  };
  host.effect(say);
  host.hold(customElements.whenDefined('ui-textarea').then(() => { if (host.isConnected) untracked(say); }));

  host.effect(() => {
    if (open.value === null) return undefined;
    return untracked(() => {
      const box = input(), release = anchorPopup(list, host);
      host.hold(showPopup(list).catch(() => {}));
      if (!list.matches(':popover-open')) { release(); close(); return undefined; }
      const unside = sidePopup(list, host, close, { above: true, wide: true, within });
      place = unside.place;
      const row = active.peek();
      if (row) seen(row);
      const undismiss = dismissable(list, { anchor: box, onDismiss: (reason, event) => {
        const word = reason === 'escape' && !held ? read() : null;
        shut = word && { before: word.before, text: part()?.textContent ?? '' };
        closer = event;
        closed = open.peek() ?? '';
        close();
      } });
      return () => { undismiss(); place = null; unside(); if (list.matches(':popover-open')) list.hidePopover(); release(); };
    });
  });
  host.effect(() => () => close());

  // The page or the browser hid the list: the record follows. A list taken out or put elsewhere in one task fires no toggle in time in any engine, so the block's children are watched too.
  const follow = () => { if (open.peek() !== null && !list.matches(':popover-open')) { close(); edited(); } };
  host.listen(list, 'toggle', follow);
  host.observe(host, { childList: true }, follow);
  // Before an edit: a text that is not the one the last edit left, or a selection that holds the mark, and the word Escape closed is gone.
  host.listen(host, 'beforeinput', () => {
    const el = shut && part();
    if (!shut || !el) return;
    const at = beforeCaret(el, true);
    if (el.textContent !== shut.text || (at && at.text.length <= shut.before.length)) shut = null;
  }, { capture: true });
  // A press in the list, or on a button that opens it, leaves the focus in the text.
  host.listen(list, 'mousedown', (/** @type {MouseEvent} */ event) => event.preventDefault());
  host.listen(host, 'mousedown', (/** @type {MouseEvent} */ event) => { if (buttons().some((b) => b.contains(/** @type {Node} */ (event.target)))) event.preventDefault(); });
  // The stack of dismiss layers hears a press first (on the document), so the button knows it has just closed its own list.
  host.listen(host, 'pointerdown', (/** @type {PointerEvent} */ event) => { skip = closer === event ? closed : ''; }, { capture: true });
  host.listen(host, 'paste', () => { pasting = true; }, { capture: true });
  host.listen(host, 'paste', () => { pasting = false; });
  host.listen(host, 'compositionstart', () => { composing = true; });
  host.listen(host, 'compositionend', () => { composing = false; refresh(true); });
  host.listen(host, 'keyup', (/** @type {KeyboardEvent} */ event) => { if (event.key === 'Tab') tabbed = false; });
  // The caret moved with no input (a key, a press in the text): an open list follows it.
  host.listen(doc, 'selectionchange', () => { if (open.peek() !== null) refresh(false); });

  return {
    close,
    /** @param {InputEvent} event */
    typed(event) {
      const types = !pasting && /^(insert(?!FromDrop|FromPaste)|delete)/.test(event.inputType ?? '');
      const byButton = !!held;
      if (shut) shut.text = part()?.textContent ?? '';
      refresh(types);
      // What was typed after a button's list matches nothing there: it may still be a word that asks for one.
      if (byButton && !held) refresh(types);
    },
    /** @param {KeyboardEvent} event */
    key(event) {
      const { key } = event;
      if (key === 'Tab' && event.repeat && tabbed) { event.preventDefault(); return true; }
      if (open.peek() === null || composing || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return false;
      const row = active.peek();
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        event.preventDefault();
        const may = rows().filter((o) => !disabledOf(o)), at = row ? may.indexOf(row) : -1;
        if (!may.length) return true;
        const to = key === 'ArrowDown' ? may[(at + 1) % may.length] : may[at <= 0 ? may.length - 1 : at - 1];
        active.value = to;
        seen(to);
        return true;
      }
      if (key === 'Enter') {
        // Held since the button that opened the list, it neither picks nor sends. With no row to pick it is the composer's, as with no match.
        if (!event.repeat && !row) { close(); return false; }
        event.preventDefault();
        if (row && !event.repeat) pick(row);
        return true;
      }
      if (key === 'Tab' && row) { event.preventDefault(); tabbed = true; pick(row); return true; }
      return false;
    },
    /** @param {HTMLElement} button @param {MouseEvent} event */
    press(button, event) {
      const trigger = button.dataset.trigger ?? '', was = event.detail > 0 ? skip : '';
      skip = '';
      const el = part();
      if (was === trigger || !el || !editable()) return;
      if (open.peek() !== null) close();
      // The caret the text had, when it still has one: focus would put it at the end.
      const at = doc.getSelection(), kept = at?.rangeCount && el.contains(at.focusNode) ? at.getRangeAt(0).cloneRange() : null;
      if (doc.activeElement !== el) input().focus();
      if (kept) { kept.collapse(false); at?.removeAllRanges(); at?.addRange(kept); }
      const before = beforeCaret(el);
      if (!before) return;
      held = { trigger, start: before.text.length };
      refresh(true);
    },
  };
}
