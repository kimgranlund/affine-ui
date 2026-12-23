// `export @screen as=module`: the module, run with a stand-in for the kit's html.js that writes text, draws what print.js prints, for every state of the recorded
// scripts and of a screen made to hold every kind of hole; then what only live data shows. The real html.js draws it in three engines (scripts/check/compose-pages.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createSession } from '../session.js';
import { print } from '../print.js';
import { loadWorld } from '../doors/world.mjs';

const world = await loadWorld();
const dir = mkdtempSync(join(tmpdir(), 'compose-module-'));
test.after(() => rmSync(dir, { recursive: true, force: true }));
/** html.js in text: holes filled as it fills them (an attribute's null removes it, a list is its rows, a property and an event are kept aside in `events`). */
const STUB = `export const events = [];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const child = (v) => v === null || v === undefined || v === false ? '' : v._html !== undefined ? v._html : v._r ? v.items.map((x, i) => child(v.row(x, i))).join('') : esc(v);
export const html = (strings, ...values) => { let out = ''; strings.forEach((s, i) => { out += s; if (i >= values.length) return; const v = values[i], m = /\\s([.@]?[\\w:.-]+)=$/.exec(out);
  if (!m || /<[^<>]*>[^<]*$/.test(out)) { if (/<(textarea|title|template)\\b[^>]*>(?:(?!<\\/\\1>)[^])*$/.test(out)) throw new Error('a hole where html.js has none'); out += child(v); return; }
  out = out.slice(0, -m[0].length);
  if (m[1][0] === '@') { events.push([m[1].slice(1), v]); return; }
  if (m[1] === '.defaultValue') { out += '\\u0000' + esc(v) + '\\u0000'; return; }
  if (v !== null && v !== undefined && v !== false) out += ' ' + m[1] + '="' + esc(v).replace(/"/g, '&quot;') + '"'; });
  return { _html: out.replace(/\\u0000([^\\u0000]*)\\u0000>/g, (_, t) => '>' + t) }; };
export const keys = [];
export const repeat = (items, key, row) => { keys.push(items.map(key)); return { _r: true, items: [...items], row }; };
export const render = (v, target) => { target.html = v._html; return () => { target.html = ''; }; };
`;
let count = 0;
/** The module's text run: its exports and the stand-in's. */
async function run(text) {
  const root = join(dir, String(count++)), put = (f, s) => { mkdirSync(dirname(join(root, f)), { recursive: true }); writeFileSync(join(root, f), s); };
  put('package.json', '{"type":"module"}'); put('kit/core/html.js', STUB); put('screen.js', text.replaceAll('from "/', 'from "./').replaceAll('import "/', 'import "./'));
  for (const m of text.matchAll(/^import "\/(.+)";$/gm)) put(m[1], '');
  return { ...(await import(pathToFileURL(join(root, 'screen.js')).href)), kit: await import(pathToFileURL(join(root, 'kit/core/html.js')).href) };
}
/** Markup as a parser reads it, so an attribute's order and the lines between blocks do not count. */
const tree = (markup) => { const go = (n) => (n.type === 'text' ? n.text : { tag: n.tag, attrs: Object.fromEntries(n.attrs.map((a) => [a.name, a.value]).sort()), children: n.children.map(go).filter((c) => typeof c !== 'string' || c.trim()) }); const p = world.parse(`<div>${markup}</div>`); assert.deepEqual(p.errors, []); return go(p.nodes[0]); };
const session = (script) => { const s = createSession({ world, surface: 'cli' }); for (const r of s.run(script)) assert.ok(r.ok, `${r.line}: ${r.error?.message}`); return s; };
const mod = (s, id, more = '') => { const r = s.run(`export @${id} as=module base=/${more}`)[0]; assert.ok(r.ok, r.error?.message); return run(r.text); };
/** Every state of every screen: the module's view of the state's sample against the printed markup. */
async function parity(s) {
  let n = 0;
  for (const sc of s.doc.screens) { const m = await mod(s, sc.id); for (const state of ['base', ...Object.keys(sc.states)]) { assert.deepEqual(tree(m.view(m.samples[state], { state })._html), tree(print(s.doc, sc.id, { state }).markup), `@${sc.id} ${state}`); n++; } assert.deepEqual(m.states, ['base', ...Object.keys(sc.states)]); }
  return n;
}
const EVERY = String.raw`screen add @s "Every hole" ; screen add @other "Other" ; state add @s busy
data set user {"name":"Ada <b>","off":false,"on":true,"obj":{"a":1}} ; data set rows [{"id":"a","label":"One","tags":["x","y"]},{"id":"b","label":"Two","tags":[]}] ; data set list-of.x-y "dashed"
markup "<div data-node=top class=\"a ${'${'}x} ${'`'}b${'`'} \\\\n\"><p data-node=who title=still>x</p><p data-node=mix>Hi <b data-node=bold>there</b> &lt;you&gt; ${'${'}no} ${'`'}tick${'`'} \\\\ end</p></div>" in @s
markup "<ul data-node=ul><li data-node=row><span data-node=cell></span> <i data-node=tag></i></li></ul>" in @s
markup "<label>Note<textarea data-node=note>  as is</textarea></label><pre data-node=pre>  a\n  b</pre><svg viewBox=\"0 0 1 1\"><path data-node=dot d=\"M0 0\"></path></svg><img data-node=pic alt=\"\"><p data-node=dash></p><p data-node=shy hidden>shy</p>" in @s
bind @who text=user.name title=user.obj lang=user.off data-on=user.on ; bind @row each=rows id=$item.id ; bind @cell text=$item.label title=$index ; bind @tag each=$item.tags text=$item ; bind @dash text=list-of.x-y
flow add @f1 from @bold to @other ; flow add @f2 from @cell to @s on=dblclick state=busy`;
const STATES = String.raw`state add @s gone
state set @s busy @who "Busy" title=now ; state set @s busy @mix "All new" ; state set @s busy @dot d="M1 1" ; state set @s busy @shy --show ; state set @s busy @note "typed" ; state set @s busy @cell "same" class=c ; state set @s busy @pic src=a.png -alt
state set @s gone @bold --hide ; state set @s gone @ul --hide ; state set @s gone @row --hide ; state set @s gone @note --hide
state data @s gone user.name "Nobody"`;

test('the module draws what print writes, for every state of the recorded scripts', async () => {
  for (const [f, least] of [['checkout', 3], ['app', 2]]) assert.ok(await parity(session(readFileSync(new URL(`./${f}.script.txt`, import.meta.url), 'utf8'))) >= least);
});

test('and for every kind of hole: binds, lists in lists, states over binds, hiding, raw text, svg, marks a template would read', async () => {
  const s = session(`${EVERY}\n${STATES}`);
  assert.equal(await parity(s), 4);
  const m = await mod(s, 's'), drawn = m.view(m.samples.base)._html;
  assert.ok(drawn.includes('${no} `tick` \\\\ end') && drawn.includes('Ada &lt;b&gt;'));
});

test('live data: a path that leads nowhere draws nothing, a value is text, a list is keyed by the ids its items have', async () => {
  const s = session(EVERY), m = await mod(s, 's');
  for (const none of [undefined, null, {}, { rows: 'no list', user: null }]) { const out = m.view(none)._html; assert.ok(out.includes('<p title="still"></p>') && !out.includes('<li') && !/undefined|null|\[object/.test(out), out); }
  const shown = m.view({ user: { name: '<img onerror=x>' }, rows: [{ id: 1, label: 0 }] })._html; assert.ok(shown.includes('&lt;img onerror=x&gt;') && !shown.includes('<img onerror') && shown.includes('>0</span>'));
  const keys = (rows) => { m.kit.keys.length = 0; m.view({ rows }); return m.kit.keys.find((k) => k.length === rows.length); };
  assert.deepEqual(keys([{ id: 'b' }, { id: 'a' }]), ['b', 'a']); assert.deepEqual(keys([{ id: 'a' }, { id: 'a' }]), [0, 1]); assert.deepEqual(keys([{ id: 'a' }, {}, null]), [0, 1, 2]);
});

test('mount and update: the data and the state each stay until given; an unknown state throws; a flow calls go with where it leads and the row', async () => {
  const s = session(`${EVERY}\n${STATES}`), m = await mod(s, 's'), target = {}, went = [];
  const screen = m.mount(target, m.samples.base, { go: (to) => went.push(to) });
  assert.ok(target.html.includes('Ada'));
  screen.update({ user: { name: 'Bo' }, rows: [{ id: 'z', label: 'Zed' }] }); assert.ok(target.html.includes('Bo') && target.html.includes('Zed') && !target.html.includes('Ada'));
  screen.update(undefined, { state: 'busy' }); assert.ok(target.html.includes('Busy') && target.html.includes('id="z"'));
  screen.update({ rows: [] }); assert.ok(target.html.includes('Busy'));
  assert.throws(() => screen.update(undefined, { state: 'nope' }), /no state nope: base, busy, gone/);
  m.kit.events.length = 0; m.mount(target, m.samples.base, { go: (to) => went.push(to) });
  const ev = {}; for (const [type, f] of m.kit.events) f(Object.assign(ev, { type }));
  assert.deepEqual(went.map(({ event, ...to }) => to), [{ flow: 'f2', to: 's', state: 'busy', item: m.samples.base.rows[0] }, { flow: 'f2', to: 's', state: 'busy', item: m.samples.base.rows[1] }, { flow: 'f1', to: 'other' }].sort((a, b) => went.findIndex((w) => w.flow === a.flow && w.item === a.item) - went.findIndex((w) => w.flow === b.flow && w.item === b.item)));
  assert.equal(went.length, 3); assert.ok(went.every((w) => w.event === ev));
  screen.remove(); assert.equal(target.html, '');
  assert.ok((await mod(s, 's', ' state=busy')).view(m.samples.busy)._html.includes('Busy')); // state= is the one it starts in
});

test('what it loads: the packages by name without base, every state\'s and every row\'s elements, the theme\'s file, attributes and constants', () => {
  const s = session('screen add @s "S" ; add ul @l in @s ; add li @r in @l ; add ui-button @b "B" in @r ; bind @r each=rows ; data set rows [] ; theme use glass ; token set control-margin-offset 2px');
  const text = s.run('export @s as=module')[0].text;
  assert.ok(text.includes('import "@affine-ui/kit/components/button/button.define.js";') && text.includes('from "@affine-ui/kit/core/html.js"') && text.includes('"@affine-ui/tokens/themes/glass.css"') && text.includes('"@affine-ui/tokens/geometry.css"') && text.includes('"@affine-ui/tokens/reset.css"') && text.includes('"--control-margin-offset": "2px"') && text.includes('"data-affine-theme"'));
  assert.ok(!text.includes('tokens/tokens') && !text.includes('"kit/'));
  const packed = createSession({ world: { ...world, files: { tokens: () => ['@affine-ui/tokens/geometry.css'], href: (f) => `https://cdn.test/${f}` } }, surface: 'cli', script: s.script() });
  assert.ok(packed.run('export @s as=module')[0].text.includes('from "@affine-ui/kit/core/html.js"')); assert.ok(packed.run('export @s as=module base=cdn')[0].text.includes('from "https://cdn.test/@affine-ui/kit/core/html.js"'));
});

test('refused: another as=, a state the screen lacks, an error in any state, and what a template cannot fill', () => {
  const s = session('screen add @s "S" ; markup "<svg data-node=v><g data-node=g></g></svg><template data-node=t><p data-node=p>x</p></template>" in @s ; state add @s off');
  const no = (line, code) => { const r = s.run(line)[0]; assert.equal(r.error?.code, code, line); return r.error.message; };
  no('export @s as=react', 'parse'); no('export @s as=module state=nope', 'unknown-state'); assert.ok(s.run('export @s as=module')[0].ok);
  s.run('state set @s off @g --hide'); assert.match(no('export @s as=module', 'module'), /@g is inside an svg/); s.run('undo');
  s.run('data set n 1 ; bind @p text=n'); assert.match(no('export @s as=module', 'module'), /@t is a <template>/); s.run('undo');
const loose = createSession({ world: { parse: world.parse }, surface: 'cli' }); loose.run('screen add @s "S" ; add ui-button @b "B" in @s ; state add @s off ; state set @s off @b variant=loud'); // no validator: a fault gets in
  const strict = createSession({ world, surface: 'cli', doc: loose.doc }); assert.ok(strict.run('export @s')[0].ok); assert.equal(strict.run('export @s as=module')[0].error.code, 'invalid');
});
