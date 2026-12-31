// @ts-check
/**
 * module.js: a screen as a JavaScript module that draws it from live data (`export @screen as=module`). It imports document.js and print.js. Reads only.
 *
 *   moduleText(doc, screen, { state, css, defines, scripts, html, root, version, framed }) → string
 *
 * The module holds the screen once, as a template of the kit's html.js, with a hole for each thing that can differ: a bind reads its path in the data it is given,
 * a state's patch is chosen by the state's name, an `each` repeats over the list (a row keeps its DOM by the item's `id`, where every item has one of its own),
 * and a flow calls `go`. So `update` writes what changed and leaves the rest: what is typed, focused or open stays. For the sample data of a state it draws what
 * print.js prints for that state (compose/test/module.test.mjs holds the two together), but for a path that leads nowhere: print names a problem, a live page draws nothing there.
 * A place html.js cannot fill is refused: a node that comes and goes inside an svg, and a hole inside a <title> or a <template>.
 */
import { refuse, screenOf, segments } from './document.js';
import { attrsOf, dataFor, VOID, KEEPS_SPACE, esc, escAttr } from './print.js';

/** @typedef {import('./document.js').Doc} Doc */

/** Written text inside a template literal. @param {string} s */
const lit = (s) => s.replace(/[\\`]|\$(?=\{)/g, '\\$&');
/** A value as code. The two separators JSON leaves as they are end a line, a comment's too: a screen's name is any text, and is printed in one. @param {unknown} v @param {number} [space] */
const js = (v, space) => JSON.stringify(v, null, space).replace(/[\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16)}`);
const pretty = (/** @type {unknown} */ v) => js(v, 2);
/** A name printed as code: the ops hold each to a pattern, and a document handed in by code went through no op. @param {string} name */
const named = (name) => (/^[A-Za-z_][\w:.-]*$/.test(name) ? name : refuse('module', `${js(name)} is no name a module may hold`));
/** A data path as an expression that is undefined where it leads nowhere. @param {string} path @param {boolean} inEach */
function read(path, inEach) {
  const parts = segments(path), own = inEach && (parts[0] === '$item' || parts[0] === '$index');
  return (own ? parts[0] : 'data') + parts.slice(own ? 1 : 0).map((p) => (/^(?:0|[1-9]\d*)$/.test(p) ? `?.[${p}]` : /^[A-Za-z_$][\w$]*$/.test(p) ? `?.${p}` : `?.[${js(p)}]`)).join('');
}
/** @param {[string, unknown][]} over what each state says, by its name @param {string} base an expression */
const chosen = (over, base) => (over.length ? `at({ ${over.map(([st, v]) => `${js(st)}: ${js(v)}`).join(', ')} }, ${base})` : base);

/** The screen's nodes as the text of a template literal. @param {Doc} doc @param {string} screen */
function template(doc, screen) {
  const s = /** @type {import('./document.js').Screen} */ (screenOf(doc, screen)), states = Object.entries(s.states);
  const flows = Object.values(doc.flows);
  /** What the states say of a node: `[state, patch]`. @param {string} id */
  const said = (id) => states.flatMap(([st, x]) => (Object.hasOwn(x.patches, id) ? [/** @type {[string, any]} */ ([st, x.patches[id]])] : []));
  const texts = (/** @type {[string, any][]} */ p) => p.filter(([, x]) => x.text !== undefined).map(([st, x]) => /** @type {[string, unknown]} */ ([st, x.text]));

  /** Whether anything in a node can differ but its own attributes. @param {string} id @returns {boolean} */
  const moves = (id) => { const n = doc.nodes[id]; return said(id).some(([, x]) => x.text !== undefined || x.hidden === true) || ('tag' in n && (n.bind?.text !== undefined || n.bind?.each !== undefined || n.children.some(moves))); };

  /** @param {string} id @param {boolean} inEach @param {number} depth @param {boolean} svg @param {boolean} line written on its parent's line @returns {string} */
  function node(id, inEach, depth, svg, line) {
    const n = doc.nodes[id], p = said(id), gone = p.filter(([, x]) => x.hidden === true).map(([st]) => st);
    if ('text' in n) {
      if (!p.length) return lit(esc(n.text));
      return `\${${chosen([...texts(p).filter(([st]) => !gone.includes(st)), ...gone.map((st) => /** @type {[string, unknown]} */ ([st, null]))], js(n.text))}}`;
    }
    const each = n.bind?.each;
    if (svg && (gone.length || each !== undefined)) refuse('module', `@${id} is inside an svg, where a module cannot add or take a node: hide or repeat the whole svg`);
    const inner = element(id, n, p, inEach || each !== undefined, depth, svg, line);
    const once = each === undefined ? inner : `\${each(${read(each, inEach)}, ($item, $index) => html\`${inner}\`)}`;
    if (!gone.length) return once;
    return `\${${js(gone)}.includes(state) ? null : ${each === undefined ? `html\`${inner}\`` : once.slice(2, -1)}}`;
  }

  /** @param {string} id @param {import('./document.js').ElementNode} n @param {[string, any][]} p @param {boolean} inEach @param {number} depth @param {boolean} svg @param {boolean} line @returns {string} */
  function element(id, n, p, inEach, depth, svg, line) {
    const tag = named(n.tag), attrs = attrsOf(doc, n), binds = n.bind?.attrs ?? {};
    const value = (/** @type {unknown} */ v) => (v === true ? '' : v ?? null);
    let open = `<${tag}`;
    for (const name of new Set([...Object.keys(attrs), ...Object.keys(binds), ...p.flatMap(([, x]) => Object.keys(x.attrs ?? {}))])) {
      named(name);
      const over = p.flatMap(([st, x]) => (x.attrs && Object.hasOwn(x.attrs, name) ? [/** @type {[string, unknown]} */ ([st, value(x.attrs[name])])] : name === 'hidden' && x.hidden === false ? [/** @type {[string, unknown]} */ ([st, null])] : []));
      const own = attrs[name], bound = Object.hasOwn(binds, name);
      if (!over.length && !bound) { open += own === true ? ` ${name}` : ` ${name}="${lit(escAttr(own))}"`; continue; }
      open += ` ${name}=\${${chosen(over, bound ? `attr(${read(binds[name], inEach)}${own === undefined ? '' : `, ${js(value(own))}`})` : js(value(own)))}}`;
    }
    for (const f of flows) if (f.from === id) open += ` @${named(f.on)}=\${(event) => go({ flow: ${js(f.id)}, to: ${js(f.to)}${f.state === undefined ? '' : `, state: ${js(f.state)}`}, event${inEach ? ', item: $item' : ''} })}`;
    if (VOID.has(tag)) return `${open}>`;

    const own = texts(p), inSvg = svg || tag === 'svg';
    if (tag === 'textarea' && moves(id)) { // a hole between its tags would be text, so its text is written as a property
      const still = (/** @type {string | null} */ st) => n.children.map((c) => { const t = /** @type {any} */ (doc.nodes[c]), x = said(c).find(([name]) => name === st)?.[1]; return x?.hidden ? '' : x?.text ?? t.text ?? ''; }).join('');
      const over = states.map(([st]) => st).filter((st) => p.some(([name]) => name === st) || n.children.some((c) => said(c).some(([name]) => name === st))).flatMap((st) => { const mine = own.find(([name]) => name === st); return mine ? [mine] : n.bind?.text !== undefined ? [] : [/** @type {[string, unknown]} */ ([st, still(st)])]; });
      return `${open} .defaultValue=\${${chosen(over, n.bind?.text !== undefined ? `text(${read(n.bind.text, inEach)})` : js(still(null)))}}></textarea>`;
    }
    if ((tag === 'template' || (tag === 'title' && !svg)) && moves(id)) refuse('module', `@${id} is a <${tag}>, whose content a module cannot fill: take the bind or the state's text off it`);
    if (n.bind?.text !== undefined) return `${open}>\${${chosen(own, `text(${read(n.bind.text, inEach)})`)}}</${tag}>`;
    const asLine = line || KEEPS_SPACE.has(tag) || !n.children.length || n.children.some((c) => 'text' in doc.nodes[c]);
    const pad = '  '.repeat(depth + 1);
    const inside = asLine ? n.children.map((c) => node(c, inEach, depth, inSvg, true)).join('') : `${n.children.map((c) => `\n${pad}${node(c, inEach, depth + 1, inSvg, false)}`).join('')}\n${'  '.repeat(depth)}`;
    if (!own.length) return `${open}>${inside}</${tag}>`;
    const plain = n.children.length === 1 ? /** @type {any} */ (doc.nodes[n.children[0]]) : null, base = plain && 'text' in plain && !said(plain.id).length ? js(plain.text) : n.children.length ? `html\`${inside}\`` : 'null';
    return `${open}>\${${chosen(own, base)}}</${tag}>`;
  }
  return s.children.map((c) => `  ${node(c, false, 1, false, false)}`).join('\n');
}

/** @param {Doc} doc @param {string} screen @param {{ state?: string, css: string[], defines: string[], scripts: string[], html: string, root: Record<string, string>, version?: string, framed?: boolean }} options `html` the address of the kit's html.js @returns {string} */
export function moduleText(doc, screen, { state = 'base', css, defines, scripts, html, root, version, framed }) {
  const s = screenOf(doc, screen) ?? refuse('unknown-id', `@${screen} is no screen of this document`), states = ['base', ...Object.keys(s.states)].map(named);
  if (!states.includes(state)) refuse('unknown-state', `@${screen} has no state ${js(state)}: it has ${states.join(', ')}`);
  const body = template(doc, screen), uses = (/** @type {string} */ f) => body.includes(`${f}(`);
  return [
    `// The screen @${screen}, ${js(s.name)}, drawn from live data. GENERATED by affine-ui-compose${version ? ` ${version}` : ''} (export @${screen} as=module): change the design and export again.`,
    '//',
    `//   const screen = mount(document.querySelector('main'), data${body.includes('go({') ? ', { go: ({ to, state, event }) => { … } }' : ''});`,
    '//   screen.update(newData);                       draws what changed, and nothing else',
    ...(states.length > 1 ? [`//   screen.update(newData, { state: ${js(states[1])} });   another state: ${states.join(', ')}`] : []),
    '//   screen.remove();',
    '//',
    '// The page loads the stylesheets `css` lists and gives its <html> the attributes in `root`.',
    ...(framed ? ['// This screen is the frame of a page: give <body> no margin.'] : []),
    ...(scripts.length ? [`// Pattern scripts the page's own code imports: ${scripts.map((f) => js(f)).join(', ')}`] : []),
    ...defines.map((f) => `import ${js(f)};`),
    `import { html, render${uses('each') ? ', repeat' : ''} } from ${js(html)};`,
    '',
    `export const css = ${pretty(css)};`,
    `export const root = ${pretty(root)};`,
    ...(Object.keys(doc.theme.tokens).length ? ['/** The constants this design changes: set them on <html>, as style properties or in a rule. */', `export const tokens = ${pretty(doc.theme.tokens)};`] : []),
    `export const states = ${js(states)};`,
    '/** The design\'s sample data for each state: the shape `mount` and `update` take. */',
    `export const samples = ${pretty(Object.fromEntries(states.map((st) => [st, dataFor(doc, screen, st)])))};`,
    '/** @typedef {typeof samples.base} Data */',
    '',
    ...(uses('text') ? ["const text = (v) => (v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v));"] : []),
    ...(uses('attr') ? ["const attr = (v, unset = null) => (v === undefined ? unset : v === null || v === false ? null : v === true ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v));"] : []),
    ...(uses('each') ? ['const each = (v, row) => { const list = Array.isArray(v) ? v : [], ids = list.map((x) => x?.id), own = ids.every((k) => k !== null && k !== undefined) && new Set(ids).size === ids.length; return repeat(list, (_, i) => (own ? ids[i] : i), row); };'] : []),
    '',
    '/** The screen as a template of the kit\'s html.js, for a render of your own. @param {Data} data @param {{ state?: string, go?: (to: { flow: string, to: string, state?: string, event: Event, item?: any }) => void }} [options] */',
    `export function view(data, { state = ${js(state)}, go = () => {} } = {}) {`,
    "  if (!states.includes(state)) throw new Error(`no state ${state}: ${states.join(', ')}`);",
    ...(uses('at') ? ['  const at = (over, base) => (Object.hasOwn(over, state) ? over[state] : base);'] : []),
    `  return html\`\n${body}\n\`;`,
    '}',
    '',
    '/** Draws the screen at the end of `target`. @param {Element} target @param {Data} data what is not there yet is drawn as nothing; `samples.base` draws the design\'s own @param {{ state?: string, go?: (to: { flow: string, to: string, state?: string, event: Event, item?: any }) => void }} [options] */',
    `export function mount(target, data, { state = ${js(state)}, go } = {}) {`,
    '  const draw = (to, st) => { const dispose = render(view(to, { state: st, go }), target); data = to; state = st; return dispose; }, remove = draw(data, state);',
    '  return { update(next = data, options = {}) { draw(next, options.state ?? state); }, remove };',
    '}',
    ''].join('\n');
}
