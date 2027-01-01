// @ts-check
/**
 * jig.view.js: what the jig's panel draws for its dials, as descriptions (D125, D128). It imports only core/jsx.js and
 * core/signals.js, so it runs with no DOM: `check` turns each example into markup and holds it to the validator.
 * jig.js mounts these and keeps the elements; a read-out is two signals, so its text node is written and never replaced.
 * Each description is the markup the panel had, attribute for attribute and in the same order.
 */
import { h, For } from '../../core/jsx.js';
import { signal, computed } from '../../core/signals.js';

/**
 * One dial: a label, a slider when `range`, a number, an optional hint, a "was" line with its Reset, and for the override row a hidden reason box.
 * @param {{ id: string, label: string, name: string, min: number, max: number, step: number, unit?: string, hint?: string, range?: boolean, reason?: string }} p `name` is what the controls are named; `reason` is the reason box's name, written only on the override row
 */
export function Row({ id, label, name, min, max, step, unit = '', hint = '', range = true, reason = '' }) {
  return h('div', { class: 'k' + (range ? '' : ' norange') },
    h('label', { for: id, title: 'Drag to scrub' }, label),
    range ? h('ui-slider', { id: id + '-range', min, max, step, 'aria-label': name + ' slider' }) : null,
    // The number is the element itself: its id is what the label points at, and its text part is the spinbutton.
    h('ui-number', { class: 'num', id, min, max, step, unit, 'aria-label': name }),
    hint ? h('div', { class: 'hint' }, hint) : null,
    h('div', { class: 'was', hidden: true }, h('span'), h('ui-button', { 'aria-label': 'Reset ' + name }, 'Reset')),
    reason ? h('ui-input', { class: 'reason', hidden: true, placeholder: 'Why this one differs', 'aria-label': reason }) : null,
  );
}

/** The button that leaves an end of the Hero empty (D94), beside the icon sizes. */
export const NoneButton = () => h('ui-button', { 'data-v': 'none' }, 'none');

/** A group of dials: its title and its one sentence. @param {{ title: string, note: string }} p */
export const Group = ({ title, note }) => h('div', { class: 'kgroup' }, h('div', { class: 'kg-title' }, title), h('p', { class: 'kg-note' }, note));

/** The "Fine tuning" disclosure that holds the groups which adjust the system without defining it. @param {{ count: number }} p */
export const Tune = ({ count }) => h('details', { id: 'tune', class: 'tune' },
  h('summary', null, 'Fine tuning', h('span', null, count + ' dials that adjust the system without defining it')));

/**
 * A derived value's line: its label and formula, and its read-out, the value and, once it moved, the base it was.
 * @param {{ label: string, formula: string, text: import('../../core/signals.js').Signal<string>, was: import('../../core/signals.js').Signal<string> }} p `was` is empty while the value is at its base
 */
export const ReadLine = ({ label, formula, text, was }) => h('div', { class: 'read' },
  h('span', null, label, h('span', { class: 'f' }, formula), h('span', { class: 'f ln' })),
  h('output', null, text, () => (was.value ? h('i', null, 'was ' + was.value) : null)));

/**
 * What the canvas's first button holds: an icon at each end unless its pick is "none", and the label as one text node, written in place when it is edited.
 * A component: mount it with h(Hero, props), so the scope of the mount owns what it makes. An icon keeps its element when its size changes. The ends are the icon sizes sm, md, lg or "none".
 * @param {{ leading: import('../../core/signals.js').Signal<string>, trailing: import('../../core/signals.js').Signal<string>, label: import('../../core/signals.js').Signal<string> }} p
 */
export function Hero({ leading, trailing, label }) {
  const end = (/** @type {import('../../core/signals.js').Signal<string>} */ pick, /** @type {string} */ name) => {
    const has = computed(() => pick.value !== 'none');
    return () => (has.value ? h('ui-icon', { name, size: pick }) : null);
  };
  return [end(leading, 'bell'), label, end(trailing, 'plus')];
}

/** The seven rows of the container levels' table: a row's name, then its margin, gutter, radius and growth, each a signal the jig writes. */
export const LEVEL_NAMES = ['0 · Control', '1 · Field', '2 · Group', '3 · Card', '3 · Dialog', '4 · Sidebar', '5 · Page (content area)'];
/** @param {{ cells: import('../../core/signals.js').Signal<string>[][] }} p one list of four signals for each of LEVEL_NAMES */
export const Levels = ({ cells }) => LEVEL_NAMES.map((name, i) =>
  h('tr', null, h('th', { scope: 'row' }, name), cells[i].map((cell) => h('td', null, cell))));

/**
 * The dimensioned drawing of the button: the svg and what it draws, the shapes written by the script from measured values.
 * @param {{ width: number, height: number, says?: string }} p @param {unknown[]} shapes
 */
export const Schematic = ({ width, height, says = 'Dimensioned drawing of the button' }, shapes) => h('svg', { xmlns: 'http://www.w3.org/2000/svg', width, height, viewBox: '0 0 ' + width + ' ' + height, role: 'img', 'aria-label': says }, shapes);

/**
 * A button drawn with its dimensions, from its lengths in px, unrounded: the jig gives those its host's tokens resolve to, the site those it measures on a live button (D260). An end is an icon's cell or empty.
 * `zoom` is how many px one of the button's is drawn as, `label` its text, `labelWidth` with its tracking, `slot` null where no slot is drawn (a small button), `says` the name a screen reader reads.
 * @param {{ zoom: number, text: number, label: string, labelWidth: number, track?: number, upper?: boolean, height: number, radius: number, border: number, inset?: number, slot?: number | null, says?: string,
 *   ends: { kind: 'cell' | 'end', width: number, icon?: { name: string, size: number, path: string, offset?: number } }[] }} p
 */
export function buttonDrawing({ zoom: Z, text: n, label, labelWidth: labelW, track = 0, upper = false, height, radius, border: B, inset = 0, slot = null, says, ends }) {
  const round = (/** @type {number} */ v) => Math.round(v * 100) / 100, inside = height - 2 * B, o = /** @type {unknown[]} */ ([]);
  /** The first row in which a text from left to right touches no other. @param {number[]} taken @param {number} left @param {number} right */
  const rowFor = (taken, left, right) => { for (let i = 0; i < taken.length; i++) if (left >= taken[i] + 6) { taken[i] = right; return i; } taken.push(right); return taken.length - 1; };
  const [start, end] = ends.map((e, i) => ({ name: e.kind, w: e.width, dim: i ? 'trail' : 'lead', kind: e.kind, icon: e.icon }));
  /** @type {{ name: string, w: number, dim?: string, kind?: string, icon?: { name: string, size: number, path: string, offset?: number } }[]} */
  const parts = [{ name: 'border', w: B }, start, { name: 'label', w: labelW, dim: 'label' }, end, { name: 'border', w: B }];
  const W = parts.reduce((a, p) => a + p.w, 0);
  const mL = 104, mR = slot === null ? 94 : 170, mT = 78, mB = 112, bw = W * Z, bh = height * Z, x0 = mL, y0 = mT;
  const ix = x0 + B * Z, iy = y0 + B * Z, iw = bw - 2 * B * Z, ih = bh - 2 * B * Z, ir = Math.max(0, radius - B) * Z;
  const svgW = round(mL + bw + mR), svgH = round(mT + bh + mB);
  o.push(h('defs', null, h('clipPath', { id: 'clip' }, h('rect', { x: round(ix), y: round(iy), width: round(iw), height: round(ih), rx: round(ir) }))));
  /* The border at its true thickness: an outer shape in ink, then the inside. */
  o.push(h('rect', { class: B > 0 ? 'edge' : 'guide', x: x0, y: y0, width: round(bw), height: round(bh), rx: round(radius * Z) }));
  o.push(h('rect', { class: 'body', x: round(ix), y: round(iy), width: round(iw), height: round(ih), rx: round(ir) }));
  /* Where each part starts: the bands describe the label's line, so they run the label's span and no further. */
  const xs = [x0]; parts.forEach((p) => { xs.push(xs[xs.length - 1] + p.w * Z); });
  const lx = xs[2], lw = labelW * Z;
  if (slot !== null && inset > 0) o.push(h('g', { 'clip-path': 'url(#clip)' }, h('rect', { class: 'band', x: round(lx), y: round(iy), width: round(lw), height: round(inset * Z) }), h('rect', { class: 'band', x: round(lx), y: round(iy + (inset + slot) * Z), width: round(lw), height: round(inset * Z) })));
  const tops = [], marks = [x0];
  parts.forEach((p, i) => {
    const x = xs[i], w = p.w * Z;
    if (p.kind === 'cell' || p.kind === 'end') {
      o.push(h('rect', { class: 'guide', 'data-end': p.kind, x: round(x), y: round(iy), width: round(w), height: round(ih), style: p.kind === 'end' ? 'opacity:.55' : null }));
    }
    if (p.kind === 'cell') {
      const { name, size, path } = p.icon, offx = (p.icon.offset ?? (p.w - size) / 2) * Z, offy = (inside - size) / 2 * Z;
      o.push(h('svg', { class: 'glyph', x: round(x + offx), y: round(iy + offy), width: round(size * Z), height: round(size * Z), viewBox: '0 0 256 256' }, h('path', { d: path })));
      tops.push({ a: x + offx, b: x + offx + size * Z, text: name + ' ' + round(size) });
    }
    if (p.dim === 'label') {
      const cy = y0 + bh / 2;
      o.push(h('rect', { class: 'em', x: round(x), y: round(cy - n * Z / 2), width: round(w), height: round(n * Z) }));
      o.push(h('text', { class: 'label', x: round(x + track * Z), y: round(cy), 'dominant-baseline': 'central', style: 'font-size:' + round(n * Z) + 'px;letter-spacing:' + round(track * Z) + 'px' + (upper ? ';text-transform:uppercase' : '') }, label));
      tops.push({ a: x, b: x + w, text: 'label · ' + n + 'px text' + (upper || track ? ' · ' + (upper ? 'caps ' : '') + round(track) + ' tracking' : '') });
    }
    marks.push(x + w);
  });
  const yt = y0 - 14, topRows = [];
  tops.forEach((t) => {
    const half = t.text.length * 6.7 / 2, c = (t.a + t.b) / 2, r = rowFor(topRows, c - half, c + half);
    o.push(h('path', { class: 'dim', d: 'M' + round(t.a) + ' ' + (yt - 4) + 'V' + (yt + 4) + 'M' + round(t.a) + ' ' + yt + 'H' + round(t.b) + 'M' + round(t.b) + ' ' + (yt - 4) + 'V' + (yt + 4) }));
    o.push(h('text', { x: round(c), y: yt - 10 - r * 14, 'text-anchor': 'middle' }, t.text));
  });
  const yb = y0 + bh + 20, botRows = [];
  o.push(h('path', { class: 'dim', d: 'M' + x0 + ' ' + round(yb) + 'H' + round(x0 + bw) }));
  marks.forEach((mx) => {
    o.push(h('path', { class: 'ext', d: 'M' + round(mx) + ' ' + round(y0 + bh + 3) + 'V' + round(yb - 6) }), h('path', { class: 'dim', d: 'M' + round(mx) + ' ' + round(yb - 5) + 'V' + round(yb + 5) }));
  });
  parts.forEach((p, i) => {
    const a = marks[i], b = marks[i + 1]; if (b - a < 0.5) return;
    const full = p.name + ' ' + round(p.w), text = (full.length * 6.7 <= b - a - 4) ? full : String(round(p.w));
    const half = text.length * 6.7 / 2, c = (a + b) / 2, r = rowFor(botRows, c - half, c + half);
    o.push(h('text', { 'data-dim': p.dim ? p.dim : null, 'data-kind': p.dim && p.kind ? p.kind : null, x: round(c), y: round(yb + 18 + r * 14), 'text-anchor': 'middle' }, text));
  });
  /* The whole button's width, one line under the parts. */
  const yw = yb + 18 + Math.max(1, botRows.length) * 14 + 8;
  o.push(h('path', { class: 'ext', d: 'M' + x0 + ' ' + round(yb + 5) + 'V' + round(yw + 5) + 'M' + round(x0 + bw) + ' ' + round(yb + 5) + 'V' + round(yw + 5) }));
  o.push(h('path', { class: 'dim', d: 'M' + x0 + ' ' + round(yw) + 'H' + round(x0 + bw) + 'M' + x0 + ' ' + round(yw - 5) + 'V' + round(yw + 5) + 'M' + round(x0 + bw) + ' ' + round(yw - 5) + 'V' + round(yw + 5) }));
  o.push(h('text', { class: 'strong', 'data-dim': 'total', x: round(x0 + bw / 2), y: round(yw + 18), 'text-anchor': 'middle' }, 'width ' + round(W)));
  /* (`-20 + x0`: minified, `x0 - 20` can read as an id.) Left chain: the cell is the inside height, a square of it, with a border above and below. Labels keep 13px apart. */
  const cellWord = parts[1].kind === 'cell' || parts[3].kind === 'cell' ? 'cell' : 'inside';
  const xl = -20 + x0, stack = /** @type {[string, number][]} */ ([['border', B], [cellWord, inside], ['border', B]]), ym = [y0], mids = [];
  stack.forEach((v) => { ym.push(ym[ym.length - 1] + v[1] * Z); });
  o.push(h('path', { class: 'dim', d: 'M' + xl + ' ' + y0 + 'V' + round(y0 + bh) }));
  ym.forEach((my) => { o.push(h('path', { class: 'dim', d: 'M' + (xl - 5) + ' ' + round(my) + 'H' + (xl + 5) })); });
  stack.forEach((v, i) => { mids[i] = (ym[i] + ym[i + 1]) / 2; });
  mids[0] = Math.min(mids[0], mids[1] - 13); mids[2] = Math.max(mids[2], mids[1] + 13);
  stack.forEach((v, i) => {
    if (v[1] <= 0) return;
    o.push(h('text', { 'data-dim': i === 1 ? 'inside' : null, x: xl - 10, y: round(mids[i]), 'text-anchor': 'end', 'dominant-baseline': 'central' }, v[0] + ' ' + round(v[1])));
  });
  /* Right: where the label's line sits (inset, slot, inset, over the label's span), where a button has one; then the height of the whole box. */
  const xr = x0 + bw + 20;
  if (slot !== null) {
    const sb = /** @type {[string, number][]} */ ([['inset', inset], ['slot', slot], ['inset', inset]]), yy = [iy], sm = [];
    sb.forEach((v) => { yy.push(yy[yy.length - 1] + v[1] * Z); });
    o.push(h('path', { class: 'dim', d: 'M' + round(xr) + ' ' + round(yy[0]) + 'V' + round(yy[3]) }));
    yy.forEach((my) => { o.push(h('path', { class: 'ext', d: 'M' + round(lx + lw) + ' ' + round(my) + 'H' + round(xr - 6) }), h('path', { class: 'dim', d: 'M' + round(xr - 5) + ' ' + round(my) + 'H' + round(xr + 5) })); });
    sb.forEach((v, i) => { sm[i] = (yy[i] + yy[i + 1]) / 2; });
    sm[0] = Math.min(sm[0], sm[1] - 13); sm[2] = Math.max(sm[2], sm[1] + 13);
    sb.forEach((v, i) => { if (v[1] > 0) o.push(h('text', { x: xr + 10, y: round(sm[i]), 'dominant-baseline': 'central' }, v[0] + ' ' + round(v[1]))); });
  }
  const xh = slot === null ? xr : xr + 76;
  o.push(h('path', { class: 'dim', d: 'M' + round(xh) + ' ' + y0 + 'V' + round(y0 + bh) + 'M' + round(xh - 5) + ' ' + y0 + 'H' + round(xh + 5) + 'M' + round(xh - 5) + ' ' + round(y0 + bh) + 'H' + round(xh + 5) }));
  o.push(h('text', { class: 'strong', 'data-dim': 'H', x: round(xh + 10), y: round(y0 + bh / 2), 'dominant-baseline': 'central' }, 'H ' + round(height)));
  return Schematic({ width: svgW, height: svgH, says }, o);
}


/* ---- the lists: options, the check lists, the solve rows, the import errors and the lint lines ---- */

/**
 * The options of a ui-select's list, kept by id: a new list with the same ids keeps each option's element and writes its label.
 * @param {{ items: import('../../core/signals.js').Signal<{ id: string, label: string }[]> }} p
 */
export const Options = ({ items }) => h(For, { each: items, key: (/** @type {{ id: string }} */ it) => it.id }, (/** @type {{ id: string, label: string }} */ it) => h('ui-option', { value: it.id }, it.label));

/** One line of a list with a state: a check held or failed, a note, a lint line. @param {{ lines: { text: string, state: string }[] }} p */
export const StateLines = ({ lines }) => lines.map((l) => h('li', { 'data-state': l.state }, l.text));

/** Plain lines: the import's errors. @param {{ lines: string[] }} p */
export const PlainLines = ({ lines }) => lines.map((text) => h('li', null, text));

/**
 * The rows of Solve: a constant, how much it moves the value, and an Apply button where a value was asked for and a move would reach it.
 * @param {{ rows: { name: string, msg: string, bad: boolean, apply?: { label: string, run: () => void } }[] }} p none is the one line that says nothing moves it
 */
export const SolveRows = ({ rows }) => (rows.length ? rows.map((r) => h('li', null,
  h('span', null, r.name, h('span', { class: 'm' + (r.bad ? ' warn' : '') }, r.msg)),
  r.apply ? h('button', { class: 'b', type: 'button', 'aria-label': r.apply.label, 'prop:applyNeed': r.apply.run }, 'Apply') : null))
  : h('li', null, 'No constant moves this value at this view.'));

/* ---- the canvas: what the stage holds, six showcases of the kit's own components ---- */
export const TABS = [['control', 'Control'], ['type', 'Type'], ['controls', 'Controls'], ['layout', 'Layout'], ['tiers', 'Tiers'], ['sizes', 'Sizes']];
export const ROLES = [['display', 'Display', 'Aa', 'display'], ['heading', 'Heading', 'Team settings', 'heading'], ['subheading', 'Sub-heading', 'Members and roles', 'sub'],
  ['title', 'Title', 'Account details', 'title'], ['body', 'Body', 'How people find you.', 'F'], ['label', 'Label', 'Updated today', 'label']];
export const SIZES = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];

const ico = (/** @type {string} */ name, /** @type {string} */ size) => h('ui-icon', { name, size });
/** A text span in a role: class "ty <cls>", an optional style. */
const ty = (/** @type {string} */ cls, /** @type {string} */ text, style = '') => h('span', style ? { class: 'ty ' + cls, style } : { class: 'ty ' + cls }, text);
const textblock = (/** @type {string} */ kicker, /** @type {string} */ title, /** @type {string} */ sub, style = '') =>
  h('div', style ? { class: 'textblock', style } : { class: 'textblock' }, ty('t-label t-kicker', kicker), ty('t-heading', title), ty('t-body t-subtitle', sub));
/** A ui-input: what comes before the text, the text part (written only when something follows it), and what comes after. */
const field = (/** @type {string} */ id, /** @type {string} */ type, /** @type {string} */ label, /** @type {Record<string, unknown>} */ attrs, /** @type {unknown} */ start = null, /** @type {unknown} */ end = null) =>
  h('ui-input', { id, type, 'aria-label': label, ...attrs }, start || null, end ? [h('span', { 'data-part': 'text' }), end] : null);
const card = (/** @type {Record<string, unknown>} */ props, /** @type {string} */ sentence, /** @type {unknown[]} */ ...rest) =>
  h('ui-card', props, h('div', { 'data-part': 'head' }, h('p', { 'data-part': 'description' }, sentence)), ...rest);
const actions = (/** @type {unknown[]} */ ...buttons) => h('div', { 'data-part': 'actions' }, ...buttons);
const btn = (/** @type {Record<string, unknown> | null} */ props, /** @type {unknown[]} */ ...kids) => h('ui-button', props, ...kids);

const typeRow = (/** @type {string} */ name, /** @type {string} */ cls, /** @type {string} */ sample, /** @type {string} */ lineKey) => h('tr', null,
  h('th', { scope: 'row' }, name),
  ['sm', 'md', 'lg'].map((z) => h('td', null, h('span', { class: 'ty ' + cls + (z === 'md' ? '' : ' ' + z), 'data-ty': true }, sample), h('span', { class: 'rd' }))),
  h('td', lineKey ? { class: 'ln', 'data-line': lineKey } : { class: 'ln' }));

/** The tier picked in the Type and Tiers tabs. It changes those two tabs only: the canvas text stays the Font size. */
const tierPick = () => h('div', { class: 'bar tool', role: 'group', 'aria-label': 'Tier', 'data-tierpick': true },
  btn({ 'data-v': 'product' }, 'Product'), btn({ 'data-v': 'content' }, 'Content'), btn({ 'data-v': 'brand' }, 'Brand'), h('span', { class: 'viewing', 'data-tiernote': true }));
const tierBlock = (/** @type {string} */ id, /** @type {string} */ name, /** @type {string} */ blurb, /** @type {unknown[]} */ inner) => h('figure', { class: 'tier', id: 'tier-fig-' + id },
  h('figcaption', null, h('strong', null, name), h('span', null, blurb), h('span', { class: 'mono', id: 'tier-read-' + id })),
  h('div', { class: 'scope tier-' + id + ' pgx', id: 'tier-' + id }, ...inner));
const tierProduct = () => [
  textblock('Workspace', 'Team settings', 'Manage who is on the team and how you are billed.'),
  card({ heading: 'Invite by link' }, 'Share one link with the whole team. It expires after seven days.',
    h('ui-stack', { class: 'grp' }, field('tier-product-email', 'email', 'Work email, Product tier', { placeholder: 'Work email' }, ico('user', 'md')),
      field('tier-product-team', 'search', 'Team, Product tier', { placeholder: 'Find a team' }, ico('search', 'md'))),
    actions(btn({ variant: 'primary' }, 'Create link'), btn(null, 'Cancel'))),
  card({ heading: 'Billing' }, 'Invoices list each seat on its own line.', actions(btn(null, 'View invoices'))),
];
const tierContent = () => [h('div', { class: 'prose' },
  textblock('Guide', 'Invite your team', 'Two ways to bring people in, and who is allowed to use each.'),
  ty('t-subheading', 'Invite by link'),
  ty('t-body', 'Share one link with the whole team instead of adding people one by one. Anyone who opens it joins as a member. A link expires after seven days, and you can turn it off at any time.'),
  card({ heading: 'Try it' }, 'Send yourself an invite to see what a teammate gets.',
    h('ui-join', null, field('tier-content-email', 'email', 'Work email, Content tier', { placeholder: 'Work email' }, ico('user', 'md')), btn({ variant: 'primary' }, 'Create link'))),
  ty('t-subheading', 'Who can create links'),
  ty('t-body', 'Owners and admins. Members can ask for one from the team page, and an owner approves it.'),
  ty('t-body', 'Up to 50 people can join from one link. After that, create a new one.'))];
const tierBrand = () => [
  h('div', { class: 'hero' },
    h('div', { class: 'textblock', style: 'align-items:center' }, ty('t-label t-kicker', 'New this month'), ty('t-display', 'One link. The whole team.'),
      ty('t-title t-subtitle', 'Stop adding people one by one. Share a link and everyone is in before the meeting starts.', 'font-weight:400;max-inline-size:28em')),
    h('ui-join', null, field('tier-brand-email', 'email', 'Work email, Brand tier', { placeholder: 'Work email' }, ico('user', 'md')), btn({ variant: 'primary' }, 'Get started'))),
  h('div', { class: 'feats' }, [['bell', 'Know who joined', 'A note the moment someone accepts.'], ['user', 'Roles built in', 'Everyone starts as a member.'], ['heart', 'Off in one click', 'Links expire after seven days.']]
    .map((f) => h('ui-card', null, h('div', { class: 'feat' }, ico(f[0], 'lg'), h('strong', null, f[1]), h('p', null, f[2]))))),
];
const panel = (/** @type {string} */ id, /** @type {unknown[]} */ ...kids) => h('div', { class: 'panel', role: 'tabpanel', id: 'tab-' + id, 'aria-labelledby': 'tabbtn-' + id }, ...kids);

/** The stage's whole markup, built once. The icons are the names jig.js registers (bell, plus, download, search, user, house, heart, caret-right, caret-down, sidebar, check, x). */
export const Canvas = () => [
  h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Showcases', id: 'tabs' },
    TABS.map((t) => h('ui-button', { variant: 'quiet', role: 'tab', id: 'tabbtn-' + t[0], 'aria-controls': 'tab-' + t[0], 'data-tab': t[0] }, t[1]))),

  panel('control',
    h('section', { id: 'linked-preview', hidden: true },
      h('h3', null, 'Linked controls'),
      h('div', { class: 'showrow' }, btn({ id: 'linked-button' }, ico('plus', 'md'), h('span', null, 'Add item')), btn(null, 'Cancel')),
      h('output', { id: 'linked-measured', 'aria-live': 'polite' }),
      h('h3', null, 'Toolbar'),
      h('div', { class: 'scope showrow', id: 'linked-toolbar', 'data-affine-spacing': 'toolbar' },
        btn(null, ico('download', 'md'), h('span', null, 'Download')), btn(null, 'Share')),
      h('output', { id: 'toolbar-measured' })),
    h('section', null, h('h3', null, 'Schematic'), h('div', { class: 'viewing', id: 'viewing', style: 'margin-top:2px' }), h('div', { class: 'sheet', id: 'sheet' }))),

  panel('type',
    h('section', null, h('h3', null, 'Tier'), h('p', { class: 'lede' }, 'A tier sets the text size for a kind of page, and every role follows. Pick one to see the scale a product screen, a content page or a brand page works with.'), tierPick()),
    h('div', { id: 'type-tier', class: 'tierwrap scope tier-product' },
      h('section', null, h('h3', null, 'Type scale'),
        h('p', { class: 'lede' }, 'Six roles in three sizes. sm is the whole scale at text one step smaller, lg at one step larger, so the roles keep their order in every column. From Title up, a role stays at least the role gap above the one below, which only matters under 14px text. Under each sample is its size and line height, measured from the page. Subtitle and Kicker are styles that reuse the Body and Label sizes.'),
        h('div', { class: 'scroll' }, h('table', { class: 'tyt' },
          h('thead', null, h('tr', null, h('th', null, 'Role'), h('th', null, 'sm'), h('th', null, 'md'), h('th', null, 'lg'), h('th', null, 'md as a line, from 14px'))),
          h('tbody', { id: 'type-rows' }, ROLES.map((r) => typeRow(r[1], 't-' + r[0], r[2], r[3])), typeRow('Subtitle', 't-body t-subtitle', 'What changed this month.', ''), typeRow('Kicker', 't-label t-kicker', 'Release notes', ''))))),
      h('section', null, h('h3', null, 'In use'), h('div', { class: 'spec' }, h('div', { class: 'textblock' },
        ty('t-label t-kicker', 'Release notes'), ty('t-display', 'Faster invites'), ty('t-body lg t-subtitle', 'What changed this month, and what it means for your team.'),
        ty('t-heading', 'Invite by link', 'margin-top:var(--levels-surface-base)'), ty('t-body', 'Share one link with the whole team instead of adding people one by one. A link expires after seven days, and you can turn it off at any time.'),
        ty('t-subheading', 'Who can create links', 'margin-top:var(--levels-surface-base)'), ty('t-body', 'Owners and admins. Members can ask for one from the team page.'),
        ty('t-title', 'Limits', 'margin-top:var(--levels-surface-base)'), ty('t-body', 'Up to 50 people can join from one link.'), ty('t-label t-subtitle', 'Updated today'))))),
  ),

  panel('controls',
    h('section', null, h('h3', null, 'Buttons'), h('p', { class: 'lede' }, 'The first button follows the Leading and Trailing choices in the View.'),
      h('div', { class: 'showrow', style: 'line-height:var(--type-line-body)' },
        btn({ id: 'hero' }), btn({ variant: 'primary' }, 'Save changes'), btn(null, 'Cancel'), btn({ variant: 'quiet' }, 'Skip'),
        btn({ 'aria-label': 'Download, large icon' }, ico('download', 'lg')), btn({ 'aria-label': 'Download, medium icon' }, ico('download', 'md')), btn({ 'aria-label': 'Download, small icon' }, ico('download', 'sm')),
        btn({ variant: 'primary' }, ico('plus', 'md'), 'New member'))),
    h('section', null, h('h3', null, 'Small, nested and joined'), h('div', { class: 'pgx', style: 'padding:0;background:none' },
      card({ id: 'small-card', heading: 'Small, nested and joined controls' }, 'Marks sit in a slot box, at the icon sizes sm, md and lg. A nested control is the slot.',
        h('ui-stack', null,
          h('div', { class: 'row', style: 'column-gap:var(--levels-surface-padding)' },
            h('ui-checkbox', { checked: true }, 'Email me updates'), h('ui-checkbox', null, 'Weekly digest'),
            h('ui-radio-group', { value: 'monthly', 'aria-label': 'Billing period', style: 'flex-direction:row;gap:var(--levels-surface-padding)' }, h('ui-radio', { value: 'monthly' }, 'Monthly'), h('ui-radio', { value: 'yearly' }, 'Yearly')),
            h('ui-switch', { checked: true }, 'Public profile'), h('ui-switch', null, 'Beta features')),
          h('div', { class: 'row', id: 'mark-sizes', style: 'column-gap:var(--levels-surface-padding)' },
            h('ui-checkbox', { size: 'sm', checked: true }, 'sm'), h('ui-checkbox', { checked: true }, 'md'), h('ui-checkbox', { size: 'lg', checked: true }, 'lg'),
            h('ui-switch', { size: 'sm', checked: true }, 'sm'), h('ui-switch', { checked: true }, 'md'), h('ui-switch', { size: 'lg', checked: true }, 'lg')),
          field('n-invite', 'text', 'Invite link', { value: 'northwind.example/join/rana', readonly: true }, ico('user', 'md'), btn({ size: 'sm', id: 'nested-btn' }, 'Copy')),
          field('n-filter', 'search', 'Filter members', { value: 'design' }, ico('search', 'md'), btn({ size: 'sm', variant: 'quiet', 'aria-label': 'Clear the filter' }, ico('x', 'sm'))),
          field('n-notify', 'text', 'Notifications', { value: 'Notify me about replies', readonly: true }, ico('bell', 'md'), h('ui-switch', { checked: true, 'aria-label': 'Notify me about replies' })),
          h('ui-join', null, field('n-email', 'email', 'Email to invite', { placeholder: 'name@company.com' }, ico('user', 'md')), btn({ variant: 'primary' }, 'Invite')),
          h('ui-join', { style: 'align-self:flex-start' }, btn({ 'aria-pressed': 'true' }, 'Day'), btn({ 'aria-pressed': 'false' }, 'Week'), btn({ 'aria-pressed': 'false' }, 'Month')))))),
  ),

  panel('layout', h('section', null, h('h3', null, 'Nested levels at this view'),
    h('p', { class: 'lede' }, 'Real components, from a control out to the page edge. The dashed frame stands in for the page body; the sidebar and the content area sit flush inside it, and the content area takes the page margin. Turn on Bands in the View to highlight the margins and gutter of the sidebar.'),
    h('div', { class: 'pg', id: 'nest' },
      h('nav', { class: 'side', 'aria-label': 'Sample sidebar' },
        h('div', { class: 'side-head' }, h('span', { class: 'side-title' }, 'Massimo'), h('span', { class: 'row' }, ico('search', 'md'), ico('sidebar', 'md'))),
        h('div', { class: 'rail' },
          btn({ variant: 'quiet', 'aria-pressed': 'true', 'aria-label': 'Home' }, ico('house', 'lg')), btn({ variant: 'quiet', 'aria-pressed': 'false', 'aria-label': 'Alerts' }, ico('bell', 'lg')),
          btn({ variant: 'quiet', 'aria-pressed': 'false', 'aria-label': 'People' }, ico('user', 'lg')), btn({ variant: 'quiet', 'aria-pressed': 'false', 'aria-label': 'Favourites' }, ico('heart', 'lg'))),
        h('div', { class: 'navcol' },
          h('span', { class: 'nav' }, ico('house', 'md'), h('span', { class: 'lbl' }, 'Nav group'), ico('caret-right', 'sm')),
          h('span', { class: 'nav' }, ico('user', 'md'), h('span', { class: 'lbl' }, 'Nav group'), ico('caret-right', 'sm')),
          h('div', { class: 'nav-rule' }),
          h('span', { class: 'kicker' }, 'Group kicker'),
          h('span', { class: 'nav on' }, ico('bell', 'md'), h('span', { class: 'lbl' }, 'Nav group'), ico('caret-down', 'sm')),
          h('div', { class: 'nav-sub' }, h('span', null, 'Nav item'), h('span', null, 'Nav item'), h('span', null, 'Nav item')))),
      h('div', { class: 'rg main' },
        textblock('Workspace', 'Team settings', 'Manage who is on the team and how you are billed.'),
        h('div', { class: 'row', id: 'nest-bar' }, btn({ variant: 'primary' }, ico('plus', 'md'), 'New member'), btn({ 'aria-label': 'Download' }, ico('download', 'lg'))),
        card({ id: 'nest-card', heading: 'Account details' }, 'How people find you and pay you.',
          h('ui-stack', { id: 'nest-grp' },
            field('f-user', 'text', 'Username', { placeholder: 'Username' }, ico('user', 'md')),
            h('ui-field', { id: 'nest-field', label: 'Website', layout: 'hidden', help: 'We check that the site is reachable.' }, field('f-url-box', 'text', 'Website', { placeholder: 'yoursite.com' }, h('span', { class: 'affix' }, 'http://'))),
            field('f-search', 'search', 'Search', { placeholder: 'Search…' }, ico('search', 'md'), h('kbd', { 'aria-hidden': 'true' }, '⌘S')),
            field('f-amount', 'text', 'Amount', { placeholder: '0.00' }, h('span', { class: 'affix' }, '$'), h('span', { class: 'pick', style: 'padding-inline-end:0' }, 'USD', ico('caret-down', 'sm'))),
            field('f-phone', 'tel', 'Phone number', { placeholder: 'Phone number' }, h('span', { class: 'pick' }, 'US +1', ico('caret-down', 'sm')))),
          actions(btn({ variant: 'primary' }, 'Save'), btn(null, 'Cancel'))),
        card({ level: 'dialog', id: 'nest-dialog', heading: 'Remove Rana from the team?' }, 'She loses access to every project straight away.', actions(btn({ variant: 'primary' }, 'Remove'), btn(null, 'Keep'))))),
    h('div', { class: 'scroll', style: 'margin-top:12px' }, h('table', { class: 'lv' },
      h('thead', null, h('tr', null, h('th', null, 'Level'), h('th', null, 'Margin (edge to content)'), h('th', null, 'Gutter (between children)'), h('th', null, 'Radius'), h('th', null, 'Grows per px of text'))),
      h('tbody', { id: 'levels' }))))),

  panel('tiers', h('section', null, h('h3', null, 'Space tiers'),
    h('p', { class: 'lede' }, 'Three kinds of page built from the same tokens. A tier does two things. It sets the text size: Product at F, Content 2px larger, Brand 4px larger, so 14, 16 and 18 at the default. Every control, gap and type role follows from that. Display is the one role a tier also multiplies, so a brand headline is 92px where a product one is 30. Pick a tier to see a page of that kind. A tier also multiplies the space around content, by 1.5 for Content and 2 for Brand: in full at the page edge and between sections, by half inside a card, and not at all inside a group or a control.')),
    tierPick(),
    h('div', { id: 'tier-base', style: 'display:contents' },
      tierBlock('product', 'Product', 'application screens', tierProduct()), tierBlock('content', 'Content', 'reading and documentation', tierContent()), tierBlock('brand', 'Brand', 'marketing and landing pages', tierBrand()))),

  panel('sizes',
    h('section', null, h('h3', null, 'Every size'), h('p', { class: 'lede' }, 'Every font size as a real button, with H, S and I measured from the page. Select a row to make it the view.'),
      h('div', { class: 'scroll' }, h('table', null,
        h('thead', null, h('tr', null, h('th', null, 'F'), h('th', null, 'Rendering'), h('th', null, 'H'), h('th', null, 'S'), h('th', null, 'I'), h('th', null, 'B'))),
        h('tbody', { id: 'matrix' }, SIZES.map((n) => h('tr', { 'data-n': n },
          h('th', { scope: 'row' }, h('ui-button', { class: 'go', variant: 'quiet', 'aria-label': 'View ' + n + ' pixel text' }, n)),
          h('td', null, h('div', { class: 'scope', style: 'font-size:' + n + 'px' }, btn(null, ico('bell', 'md'), 'Alerts', ico('plus', 'sm')))),
          h('td', { class: 'num', 'data-k': 'H' }), h('td', { class: 'num', 'data-k': 'S' }), h('td', { class: 'num', 'data-k': 'I' }), h('td', { class: 'num', 'data-k': 'B' })))))) ),
    h('section', null, h('h3', null, 'Check a table'),
      h('p', { class: 'lede' }, 'Paste a table that has a font size column named F. Every other column is fitted to a line, and rows that fall off it are listed.'),
      h('div', { class: 'tool' }, h('ui-textarea', { mono: true, rows: '9', id: 'lint-in', spellcheck: 'false', 'aria-label': 'Table to check' })),
      h('div', { class: 'bar tool', style: 'margin-top:15px' }, btn({ id: 'lint-go' }, 'Fit lines')),
      h('ul', { class: 'checks tool', id: 'lint-out', style: 'margin-top:15px' }))),

  h('div', { class: 'jig-probe', id: 'probe' }),
  h('span', { class: 'jig-probe', id: 'probe-text', style: 'white-space:pre;font-weight:500;line-height:1;text-transform:var(--type-label-case,none);letter-spacing:var(--type-label-tracking,0em)' }),
];

export const examples = [
  { title: 'The button that leaves an end of the hero empty', build: () => NoneButton() },
  { title: 'A dial with a slider', build: () => Row({ id: 'k-slot-slope', label: 'Slope', name: 'Slot, Slope', min: 1, max: 3, step: 0.05, unit: '×F' }) },
  { title: 'The override row, with its reason box', build: () => Row({ id: 'o-surface-padding', label: 'Card padding', name: 'Card padding', min: 0, max: 96, step: 1, hint: 'card ƒ × S · pin to override', range: false, reason: 'Reason for the Card padding override' }) },
  { title: 'A group', build: () => Group({ title: 'Slot', note: 'Moves every size of every component.' }) },
  { title: 'The fine tuning disclosure', build: () => Tune({ count: 12 }) },
  { title: 'The canvas button\'s content', build: () => h(Hero, { leading: signal('md'), trailing: signal('none'), label: signal('Label') }) },
  { title: 'The levels table rows', build: () => h(Levels, { cells: LEVEL_NAMES.map(() => [signal('5 px'), signal('5 px'), signal('none'), signal('1 px')]) }) },
  { title: 'The schematic', build: () => buttonDrawing({ zoom: 4, text: 14, label: 'Label', labelWidth: 34, height: 30, radius: 8, border: 1, inset: 4, slot: 20, ends: [{ kind: 'cell', width: 28, icon: { name: 'icon-md', size: 17, path: 'M0 0h256v256z' } }, { kind: 'end', width: 9 }] }) },
  { title: 'The schematic of a small button, which has no slot', build: () => buttonDrawing({ zoom: 4, text: 12, label: 'Label', labelWidth: 29, height: 20, radius: 5, border: 1, ends: [{ kind: 'end', width: 9 }, { kind: 'end', width: 9 }] }) },
  { title: 'A read-out that moved', build: () => ReadLine({ label: 'Slot (S)', formula: 'slot-slope × F + slot-offset', text: signal('20 px'), was: signal('18 px') }) },
  { title: 'The theme picker\'s options', build: () => h('ui-select', { 'aria-label': 'Theme' }, h('div', { 'data-part': 'list' }, h(Options, { items: signal([{ id: 'affine', label: 'Affine' }, { id: 'glass', label: 'Glass' }]) }))) },
  { title: 'A list of held and failed checks and notes', build: () => h('ul', null, h(StateLines, { lines: [{ state: 'pass', text: 'Holds: R1 H = S + 2 × I + 2 × B' }, { state: 'fail', text: 'Fails: P2 a rule. Now 3 px.' }, { state: 'note', text: 'Note: Padding reaches zero at 10px text' }] })) },
  { title: 'Solve\'s rows, with an Apply button and the line for no move', build: () => h('ul', null, h(SolveRows, { rows: [{ name: 'Slot, Slope', msg: '2 → 2.5', bad: false, apply: { label: 'Set Slot, Slope to 2.5', run: () => {} } }, { name: 'Slot, Offset', msg: 'needs 99, outside its range', bad: true }] }), h(SolveRows, { rows: [] })) },
  { title: 'The canvas, with every region the jig tunes', build: () => Canvas() },
  { title: 'The import\'s errors', build: () => h('ul', null, h(PlainLines, { lines: ['Not JSON: Unexpected end of JSON input'] })) },
];
