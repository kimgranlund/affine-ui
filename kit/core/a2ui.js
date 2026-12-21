// @ts-check
/**
 * a2ui.js: an A2UI adapter (L-208): A2UI basic-catalog component JSON in, Affine markup out. The markup is what `@affine-ui/catalog`'s validator reads; a page inserts it and the loader (loader.js) brings each tag's files. It imports media.js.
 *
 *   const { toMarkup } = createA2ui(mapping);          // mapping: @affine-ui/catalog/a2ui.json, `{ components, icons }`, built from kit/a2ui.ts
 *   const { markup, notes } = toMarkup('root', list);  // a component (an object) or an id in `list`, the flat list of components
 *
 * The input is A2UI's flat form: `{ id, component: 'Column', children: ['a', 'b'] }`; a child may also be a nested component object, and `child`, `trigger`, `content` and `tabs[].child` name one the same way.
 * A value that is a binding (`{ path }`, a function call) is not data this adapter has: the property is left out and said in `notes`, as is every property the mapping marks `none`.
 * A TextField number's `min`, `max` and `step` are read the same way: a number or a string is written, a binding is left out and said.
 * An item that is not an object (a `null` option, a `null` tab) is left out and said, and a component that contains itself (a reference cycle) is left out where it comes round again and said; the adapter never throws on its input.
 * A value is looked up in the table's rows and the icon table by its own keys only, so `variant: 'constructor'` is written as given and not as a function's source.
 * Text and attribute values are escaped; a URL goes through `mediaUrl` and is left out when refused. Nothing is rounded, nothing is executed.
 * The mapping's `attr` and `values` rows say which property sets which attribute; the elements each component may write are its `tags`. Structure the table cannot say (a field around a control, a tab list) is code here.
 * Picks, not confirmed: the flat input form and its property names are read from the table's `from` column, not from A2UI's schema files; a Button's child that is a Text becomes the button's text, an Icon its icon; a missing name becomes a plain label ("Tabs", "Dialog", "Video"); a null item and a cycle are skipped with a note rather than refused with an error, since every other fault of the input is said and none thrown.
 */
import { mediaUrl } from './media.js';

/** @param {unknown} s */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** @param {unknown} s */
const escAttr = (s) => esc(s).replace(/"/g, '&quot;');
/** Attributes as markup: a string is written quoted (the empty one too), `true` bare, `false`, null and undefined not at all. @param {Record<string, unknown>} a */
const attrs = (a) => Object.entries(a).filter(([, v]) => v !== undefined && v !== null && v !== false).map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${escAttr(v)}"`)).join('');
/** @param {string} tag @param {Record<string, unknown>} a @param {string} [inner] */
const el = (tag, a, inner = '') => (tag === 'hr' ? `<hr${attrs(a)}>` : `<${tag}${attrs(a)}>${inner}</${tag}>`);
/** The same element with one more attribute on its first tag. @param {string} markup @param {string} name @param {string} value */
const withAttr = (markup, name, value) => markup.replace(/^<([a-z][a-z0-9-]*)/, `<$1 ${name}="${escAttr(value)}"`);
/** @param {unknown} v */
const isBinding = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
/** @param {string} s */
const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/[_\s]+/g, '-').toLowerCase();

/**
 * @param {{ components: Array<{ a2ui: string, tags: string[], props: Array<{ from: string, attr?: string, values?: Record<string, string>, none?: true }> }>, icons?: Record<string, string> }} mapping
 */
export function createA2ui(mapping) {
  const byName = new Map(mapping.components.map((c) => [c.a2ui, c]));
  const icons = mapping.icons ?? {};
  let uid = 0;

  /** @param {unknown} root @param {unknown[]} [list] @returns {{ markup: string, notes: string[] }} */
  function toMarkup(root, list = []) {
    /** @type {string[]} */ const notes = [];
    const byId = new Map(list.filter((c) => c && typeof c === 'object').map((c) => [/** @type {any} */ (c).id, c]));
    const note = (/** @type {string} */ s) => { if (!notes.includes(s)) notes.push(s); };
    /** The component a reference names: an object, or an id in the list. @param {any} ref */
    const resolve = (ref) => (typeof ref === 'string' ? byId.get(ref) : ref && typeof ref === 'object' && ref.component ? ref : undefined);
    /** The components being built, from the root down: one met again is a cycle. */
    const active = new Set();
    /** The items of a list that are objects; any other is said and left out. @param {unknown} v @param {string} what @returns {any[]} */
    const items = (v, what) => (Array.isArray(v) ? v.filter((x) => { const ok = x !== null && typeof x === 'object' && !Array.isArray(x); if (!ok) note(`${what} holds an item that is not an object: left out`); return ok; }) : []);
    /** @param {any} ref @returns {string} */
    const one = (ref) => {
      const c = resolve(ref);
      if (!c) { let shown; try { shown = JSON.stringify(ref); } catch { shown = String(ref); } note(`${shown} names no component`); return ''; }
      const name = typeof c.component === 'string' ? c.component : '';
      const row = byName.get(name), build = Object.hasOwn(BUILDERS, name) ? BUILDERS[name] : undefined;
      if (!row || !build) { note(`${name || 'a component'} is not in the A2UI basic catalog`); return ''; }
      if (active.has(c)) { note(`${name} contains itself: left out where the reference comes round again`); return ''; }
      active.add(c);
      try { return build(c, row); } finally { active.delete(c); }
    };
    /** @param {any} refs */
    const many = (refs) => (Array.isArray(refs) ? refs.map(one).join('') : refs === undefined ? '' : (note('children is not a list'), ''));
    /** The text of a string value; a binding is said and left. @param {any} v @param {string} what */
    const text = (v, what) => { if (v === undefined) return ''; if (isBinding(v)) { note(`${what} is a binding, not text: left out`); return ''; } return String(v); };
    /** The attributes the mapping's `attr` rows set from the component's properties. @param {any} c @param {any} row @param {string[]} [only] */
    const mapped = (c, row, only) => {
      /** @type {Record<string, unknown>} */ const out = {};
      for (const p of row.props) {
        if (!p.attr) continue;
        const prop = p.from.split('=')[0].split(' ')[0];
        if (only && !only.includes(p.attr)) continue;
        let v = c[prop];
        if (v === undefined || v === null) continue;
        if (isBinding(v)) { note(`${prop} is a binding: left out`); continue; }
        if (typeof v === 'string' && p.values && Object.hasOwn(p.values, v)) v = p.values[v];
        out[p.attr] = typeof v === 'boolean' ? v : String(v);
      }
      return out;
    };
    /** A field around a control, named by the label. @param {string | undefined} label @param {string} control @param {string} fallback */
    const field = (label, control, fallback) => (label ? el('ui-field', { label }, control) : withAttr(control, 'aria-label', fallback));
    /** The shapes a choice takes, by the table's variant and displayStyle. @param {any} c */
    const choice = (c) => {
      const label = text(c.label, 'label') || undefined, options = items(c.options, 'options');
      const multiple = c.variant === 'multipleSelection', chips = c.displayStyle === 'chips';
      const picked = new Set((Array.isArray(c.value) ? c.value : c.value === undefined ? [] : [c.value]).map(String));
      const optLabel = (/** @type {any} */ o) => text(o.label, 'options[].label');
      const optValue = (/** @type {any} */ o) => String(o.value ?? optLabel(o));
      const name = label ?? 'Choice';
      if (c.filterable) {
        const list = el('div', { 'data-part': 'list' }, options.map((/** @type {any} */ o) => el('ui-option', { value: optValue(o) }, esc(optLabel(o)))).join(''));
        return field(label, el('ui-combobox', { multiple: multiple || undefined }, list), name);
      }
      if (multiple && chips) return field(label, el('ui-toggle-group', { multiple: true }, options.map((/** @type {any} */ o) => el('ui-button', { value: optValue(o), 'aria-pressed': picked.has(optValue(o)) ? 'true' : undefined }, esc(optLabel(o)))).join('')), name);
      if (chips) return field(label, el('ui-toggle-group', { value: [...picked][0] }, options.map((/** @type {any} */ o) => el('ui-button', { value: optValue(o) }, esc(optLabel(o)))).join('')), name);
      if (multiple) return field(label, el('ui-checkbox-group', { value: [...picked][0] }, options.map((/** @type {any} */ o) => el('ui-checkbox', { value: optValue(o), checked: picked.has(optValue(o)) || undefined }, esc(optLabel(o)))).join('')), name);
      return field(label, el('ui-radio-group', { value: [...picked][0] }, options.map((/** @type {any} */ o) => el('ui-radio', { value: optValue(o) }, esc(optLabel(o)))).join('')), name);
    };
    /** @param {any} c */
    const mediaSrc = (c) => { if (c.url === undefined) return undefined; if (isBinding(c.url)) { note('url is a binding: left out'); return undefined; } const u = mediaUrl(c.url); if (u === null) note(`url ${JSON.stringify(String(c.url).slice(0, 40))} was refused by mediaUrl: left out`); return u ?? undefined; };
    /** @param {any} c */
    const iconName = (c) => { const n = c.name; if (n === undefined) return undefined; if (isBinding(n)) { note('an icon name given as a path has no counterpart: register it with registerIcons()'); return undefined; } const s = String(n); return Object.hasOwn(icons, s) ? icons[s] : kebab(s); };
    /** The first tag's markup for a child that is a Text or an Icon, read as the button's own content. @param {any} ref */
    const buttonContent = (ref) => {
      const c = resolve(ref);
      if (c?.component === 'Text') return esc(text(c.text, 'text'));
      if (c?.component === 'Icon') return el('ui-icon', { name: iconName(c) });
      return one(ref);
    };

    /** @type {Record<string, (c: any, row: any) => string>} */
    const BUILDERS = {
      Text: (c, row) => { const a = mapped(c, row); if (a.variant === 'body') delete a.variant; return el('ui-text', a, esc(text(c.text, 'text'))); },
      Image: (c, row) => { const a = mapped(c, row); a.src = mediaSrc(c); a.alt ??= ''; return el('ui-image', { src: a.src, alt: a.alt, variant: a.variant, fit: a.fit }); },
      Icon: (c) => el('ui-icon', { name: iconName(c) }),
      Video: (c) => el('video', { class: 'video', controls: true, preload: 'none', src: mediaSrc(c), 'aria-label': text(c.description, 'description') || 'Video' }),
      AudioPlayer: (c) => el('audio', { class: 'audio', controls: true, preload: 'none', src: mediaSrc(c), 'aria-label': text(c.description, 'description') || 'Audio' }),
      Row: (c) => { noteNone(c, 'Row'); return el('ui-stack', { row: true, gap: 'group' }, many(c.children)); },
      Column: (c) => { noteNone(c, 'Column'); return el('ui-stack', { gap: 'group' }, many(c.children)); },
      List: (c) => { noteNone(c, 'List'); return el('ui-list', { orientation: c.direction === 'horizontal' ? 'horizontal' : undefined }, many(c.children)); },
      Card: (c) => el('ui-card', {}, c.child === undefined ? '' : one(c.child)),
      Tabs: (c) => {
        const tabs = items(c.tabs, 'tabs'), id = `a2ui-tab-${++uid}`;
        const v = (/** @type {number} */ i) => `${id}-${i}`;
        return el('ui-tabs', { 'aria-label': text(c.label, 'label') || 'Tabs', value: tabs.length ? v(0) : undefined },
          el('div', { 'data-part': 'list' }, tabs.map((/** @type {any} */ t, /** @type {number} */ i) => el('ui-tab', { value: v(i) }, esc(text(t.title, 'tabs[].title')))).join('')) +
          tabs.map((/** @type {any} */ t, /** @type {number} */ i) => el('ui-tab-panel', { value: v(i) }, t.child === undefined ? '' : one(t.child))).join(''));
      },
      Modal: (c) => {
        const trigger = c.trigger === undefined ? '' : withAttr(one(c.trigger), 'data-part', 'trigger');
        const close = el('ui-button', { 'data-part': 'close', variant: 'quiet', 'aria-label': 'Close' }, el('ui-icon', { name: 'x' }));
        return el('block-dialog', {}, trigger + el('dialog', { 'data-part': 'dialog', class: 'dialog', 'aria-label': text(c.title, 'title') || 'Dialog' }, (c.content === undefined ? '' : one(c.content)) + close));
      },
      Divider: (c) => el('hr', { class: 'separator', 'aria-orientation': c.axis === 'vertical' ? 'vertical' : undefined }),
      Button: (c, row) => {
        const a = mapped(c, row), content = c.child === undefined ? '' : buttonContent(c.child);
        if (c.action !== undefined) note('Button action: the kit has no action model, listen for click on the button');
        const iconOnly = content.startsWith('<ui-icon') && !/[^>]>[^<]/.test(content);
        const label = text(c.label, 'label') || (iconOnly ? String(resolve(c.child)?.name ?? 'Button').replace(/[_-]+/g, ' ') : '');
        return el('ui-button', { variant: a.variant, 'aria-label': iconOnly ? label : undefined }, content);
      },
      TextField: (c, row) => {
        const kind = c.variant ?? 'shortText';
        if (kind === 'obscured') { note('variant=obscured: a password field is outside the kit, left out'); return ''; }
        const tag = kind === 'longText' ? 'ui-textarea' : kind === 'number' ? 'ui-number' : 'ui-input';
        const a = mapped(c, row);
        const control = el(tag, { value: a.value, pattern: tag === 'ui-input' ? a.pattern : undefined, ...(tag === 'ui-number' ? { min: bound(c, 'min'), max: bound(c, 'max'), step: bound(c, 'step') } : {}) });
        if (c.validationRegexp !== undefined && tag !== 'ui-input') note('validationRegexp: only ui-input has pattern');
        return field(text(c.label, 'label') || undefined, control, 'Text');
      },
      CheckBox: (c) => {
        if (isBinding(c.value)) note('value is a binding: left out');
        return el('ui-checkbox', { checked: c.value === true }, esc(text(c.label, 'label')));
      },
      ChoicePicker: (c) => choice(c),
      Slider: (c, row) => field(text(c.label, 'label') || undefined, el('ui-slider', mapped(c, row)), 'Slider'),
      DateTimeInput: (c, row) => {
        const date = c.enableDate ?? true, time = c.enableTime ?? false;
        if (!date && !time) { note('enableDate and enableTime both false: no meaning, left out'); return ''; }
        const a = mapped(c, row), mode = date && time ? 'datetime' : time ? 'time' : undefined;
        return field(text(c.label, 'label') || undefined, el('ui-date-picker', { mode, value: a.value, min: a.min, max: a.max }), 'Date');
      },
    };
    /** A TextField number's min, max or step as written; a binding is said and left out. @param {any} c @param {string} p */
    const bound = (c, p) => { const v = c[p]; if (v === undefined || v === null) return undefined; if (isBinding(v)) { note(`${p} is a binding: left out`); return undefined; } return String(v); };
    /** Row, Column and List: what the table marks `none`, said once. @param {any} c @param {string} name */
    const noteNone = (c, name) => { for (const p of ['justify', 'align']) if (c[p] !== undefined) note(`${name} ${p}: the kit has no counterpart, left out`); };

    return { markup: one(root), notes };
  }
  return { toMarkup };
}
