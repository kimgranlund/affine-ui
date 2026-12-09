// Tests of kit/core/a2ui.js (L-208): A2UI component JSON to Affine markup, on each of the 18 components of kit/a2ui.ts.
// The markup is held to the validator run here, in the page (scripts/validate.mjs is pure ES: this is its browser proof), against the repo's catalog; the elements it writes are held to the table's `tags`.
// The mapping is the built catalog package's a2ui.json (`npm run build`), the file a consumer passes.
import { createA2ui } from '../core/a2ui.js';
import { parse, validate, tree } from '../../scripts/validate.mjs';
import { eq, test } from './harness.js';

const mapping = await (await fetch(new URL('../../dist/packages/affine-ui-catalog/a2ui.json', import.meta.url))).json();
const catalog = await (await fetch(new URL('../catalog.json', import.meta.url))).json();
const { toMarkup } = createA2ui(mapping);

const T = (text) => ({ component: 'Text', text });
const options = [{ label: 'A', value: 'a' }, { label: 'B', value: 'b' }];
/** One or more inputs per A2UI component, the second and later exercising another shape of it. */
const SAMPLES = {
  Text: [{ component: 'Text', text: 'Hello', variant: 'h2' }, { component: 'Text', text: 'Fine print', variant: 'caption' }, T('Plain')],
  Image: [{ component: 'Image', url: 'https://example.com/a.png', fit: 'scaleDown', variant: 'smallFeature' }, { component: 'Image', url: 'https://example.com/b.png' }],
  Icon: [{ component: 'Icon', name: 'home' }, { component: 'Icon', name: 'arrow_back' }, { component: 'Icon', name: 'gear' }],
  Video: [{ component: 'Video', url: 'https://example.com/a.mp4' }],
  AudioPlayer: [{ component: 'AudioPlayer', url: 'https://example.com/a.mp3', description: 'Interview' }],
  Row: [{ component: 'Row', children: [T('a'), T('b')] }],
  Column: [{ component: 'Column', children: [T('a'), { component: 'Button', child: T('Go') }] }],
  List: [{ component: 'List', direction: 'horizontal', children: [T('a'), T('b')] }, { component: 'List', children: [T('a')] }],
  Card: [{ component: 'Card', child: { component: 'Column', children: [T('Hi')] } }],
  Tabs: [{ component: 'Tabs', tabs: [{ title: 'One', child: T('1') }, { title: 'Two', child: T('2') }] }],
  Modal: [{ component: 'Modal', trigger: { component: 'Button', child: T('Open') }, content: T('Body') }],
  Divider: [{ component: 'Divider' }, { component: 'Divider', axis: 'vertical' }],
  Button: [{ component: 'Button', variant: 'primary', child: T('Save') }, { component: 'Button', variant: 'borderless', child: { component: 'Icon', name: 'close' } }, { component: 'Button', child: T('Plain') }],
  TextField: [{ component: 'TextField', label: 'Name', value: 'Ada', validationRegexp: '[A-Za-z]+' }, { component: 'TextField', label: 'Bio', variant: 'longText' }, { component: 'TextField', label: 'Age', variant: 'number', min: 1, max: 99 }],
  CheckBox: [{ component: 'CheckBox', label: 'Agree', value: true }, { component: 'CheckBox', label: 'Maybe' }],
  ChoicePicker: [
    { component: 'ChoicePicker', label: 'Plan', variant: 'mutuallyExclusive', displayStyle: 'checkbox', value: ['b'], options },
    { component: 'ChoicePicker', label: 'Plan', variant: 'mutuallyExclusive', displayStyle: 'chips', value: ['b'], options },
    { component: 'ChoicePicker', label: 'Herbs', variant: 'multipleSelection', displayStyle: 'checkbox', value: ['a', 'b'], options },
    { component: 'ChoicePicker', label: 'Herbs', variant: 'multipleSelection', displayStyle: 'chips', value: ['a', 'b'], options },
    { component: 'ChoicePicker', label: 'City', filterable: true, variant: 'multipleSelection', options },
    { component: 'ChoicePicker', filterable: true, variant: 'mutuallyExclusive', options },
  ],
  Slider: [{ component: 'Slider', label: 'Size', min: 10, max: 22, value: 14 }],
  DateTimeInput: [{ component: 'DateTimeInput', label: 'When', enableDate: true, enableTime: true, value: '2026-12-08T10:00' }, { component: 'DateTimeInput', label: 'At', enableDate: false, enableTime: true }, { component: 'DateTimeInput', label: 'On', value: '2026-12-08', min: '2026-01-01' }],
};
/** The tags and selectors an output writes, as the table names them: a tag, or `hr.separator` for an element with a pattern's class. */
const written = (markup) => [...new Set(parse(markup).nodes.flatMap(function walk(n) {
  if (n.type !== 'element') return [];
  const cls = n.attrs.find((a) => a.name === 'class')?.value.split(/\s+/) ?? [];
  const own = n.tag.includes('-') ? [n.tag] : cls.filter((c) => ['separator', 'video', 'audio', 'dialog'].includes(c)).map((c) => `${n.tag}.${c}`);
  return [...own, ...n.children.flatMap(walk)];
}))];
/** The parse tree the browser makes of the markup, in validate.mjs's `tree` form. */
const domTree = (markup) => { const t = document.createElement('template'); t.innerHTML = markup; const walk = (nodes) => [...nodes].map((n) => (n.nodeType === 1 ? [n.localName, [...n.attributes].map((a) => [a.name, a.value]), walk(n.childNodes)] : n.nodeType === 3 ? n.data : { comment: n.data })); return walk(t.content.childNodes); };

await test('a2ui: the table names the 18 basic components and each has a sample here', async () => {
  eq(mapping.components.map((c) => c.a2ui).sort(), Object.keys(SAMPLES).sort(), 'the table and the samples');
  eq(mapping.components.length, 18, 'components in the table');
});

for (const [name, list] of Object.entries(SAMPLES)) {
  await test(`a2ui: ${name} becomes markup the validator passes, written only in the tags its table row lists, and the browser parses it as the validator does`, async () => {
    const rowOf = (n) => mapping.components.find((c) => c.a2ui === n);
    const named = (v) => (Array.isArray(v) ? v.flatMap(named) : v && typeof v === 'object' ? [...(v.component ? [v.component] : []), ...Object.values(v).flatMap(named)] : []);
    list.forEach((input, i) => {
      const { markup, notes } = toMarkup(input, []);
      if (!markup) throw new Error(`${name} #${i}: no markup (${notes.join('; ')})`);
      const result = validate(markup, catalog, { fragment: true });
      eq(result.errors.map((e) => `${e.id} ${e.tag} ${e.message}`), [], `${name} #${i} ${markup}`);
      const allowed = named(input).flatMap((n) => rowOf(n).tags);
      eq(written(markup).filter((t) => !allowed.includes(t)), [], `${name} #${i}: tags outside the table's rows for ${[...new Set(named(input))].join(', ')}`);
      eq(domTree(markup), tree(parse(markup).nodes), `${name} #${i}: the browser's tree and the validator's`);
    });
  });
}

await test('a2ui: a flat list resolves children and a child by id; a missing id and an unknown component are said, not thrown', async () => {
  const list = [{ id: 'root', component: 'Column', children: ['t', 'b'] }, { id: 't', component: 'Text', text: 'Hi' }, { id: 'b', component: 'Button', child: 'l' }, { id: 'l', component: 'Text', text: 'Go' }];
  const r = toMarkup('root', list);
  eq(r.markup, '<ui-stack gap="group"><ui-text>Hi</ui-text><ui-button>Go</ui-button></ui-stack>', 'a flat list');
  const bad = toMarkup({ component: 'Column', children: ['nope', { component: 'Spaceship' }] }, []);
  eq(bad.markup, '<ui-stack gap="group"></ui-stack>', 'nothing for what is not there');
  eq(bad.notes.length, 2, 'two notes');
});

await test('a2ui: text and attributes are escaped, a refused URL is left out and said, a binding is left out and said', async () => {
  const t = toMarkup({ component: 'Text', text: '<img src=x onerror=alert(1)> & "q"' }, []);
  eq(t.markup, '<ui-text>&lt;img src=x onerror=alert(1)&gt; &amp; "q"</ui-text>', 'text');
  const f = toMarkup({ component: 'TextField', label: 'A" onfocus="x', value: '"><script>' }, []);
  eq(f.markup.includes('onfocus="x'), false, 'an attribute value cannot open a new attribute');
  eq(validate(f.markup, catalog, { fragment: true }).errors.map((e) => e.id), [], 'the escaped field is valid');
  const v = toMarkup({ component: 'Video', url: 'javascript:alert(1)' }, []);
  eq(v.markup.includes('src'), false, 'a javascript URL is not written');
  eq(v.notes.some((n) => /mediaUrl/.test(n)), true, 'and the refusal is said');
  const b = toMarkup({ component: 'Text', text: { path: '/name' } }, []);
  eq(b.markup, '<ui-text></ui-text>', 'a binding is not text');
  eq(b.notes.some((n) => /binding/.test(n)), true, 'and is said');
  const p = toMarkup({ component: 'TextField', variant: 'obscured', label: 'Secret' }, []);
  eq([p.markup, p.notes.length], ['', 1], 'a password field has no counterpart');
});

await test('a2ui: an icon name takes the Phosphor name from the table, else its kebab-case; an icon-only button is named', async () => {
  eq(toMarkup({ component: 'Icon', name: 'shopping_cart' }, []).markup, '<ui-icon name="shopping-cart"></ui-icon>', 'a listed name');
  eq(toMarkup({ component: 'Icon', name: 'fooBar' }, []).markup, '<ui-icon name="foo-bar"></ui-icon>', 'an unlisted camelCase name');
  const b = toMarkup({ component: 'Button', child: { component: 'Icon', name: 'search' } }, []).markup;
  eq(b.includes('aria-label="search"'), true, `the icon-only button has a name: ${b}`);
});

await test('a2ui: a binding in a mapped property is left out and said, in a Slider, a Text variant and a number field\'s min, max and step', async () => {
  const s = toMarkup({ component: 'Slider', label: 'Size', min: { path: '/min' }, max: 22, value: { path: '/v' } }, []);
  eq(s.markup.includes('[object'), false, `no object written as an attribute: ${s.markup}`);
  eq(s.markup.includes('max="22"'), true, 'the plain max is kept');
  eq(s.notes.filter((n) => /binding/.test(n)).length >= 2, true, `each bound property is said: ${s.notes.join('; ')}`);
  const t = toMarkup({ component: 'Text', text: 'x', variant: { path: '/v' } }, []);
  eq(t.markup, '<ui-text>x</ui-text>', 'a bound variant is not written');
  eq(t.notes.some((n) => /variant is a binding/.test(n)), true, 'and is said');
  const n = toMarkup({ component: 'TextField', label: 'Age', variant: 'number', min: { path: '/a' }, max: 9, step: { call: 'f' } }, []);
  eq(n.markup.includes('[object'), false, `no object in the number field: ${n.markup}`);
  eq([n.markup.includes(' max="9"'), n.markup.includes(' min='), n.markup.includes(' step=')], [true, false, false], 'only the plain bound is written');
  eq(['min', 'step'].every((p) => n.notes.some((m) => m.startsWith(`${p} is a binding`))), true, 'min and step are said');
  eq(validate(n.markup, catalog, { fragment: true }).errors.map((e) => e.id), [], 'and the markup is valid');
});

// The review of L-229 to L-257 (L-260): the cycle guard is released when a component is done, so a component met twice, one after the other or as a diamond, is built each time.
await test('a2ui: a component referenced twice, in a list or as a diamond, is built both times and is no cycle', async () => {
  const list = [{ id: 'col', component: 'Column', children: ['t', 't'] }, { id: 't', component: 'Text', text: 'x' }];
  const twice = toMarkup('col', list);
  eq([twice.markup.split('>x<').length - 1, twice.notes.filter((m) => /contains itself/.test(m)).length], [2, 0], `twice in one list: ${twice.markup} / ${twice.notes.join('; ')}`);
  const diamond = [{ id: 'top', component: 'Column', children: ['l', 'r'] }, { id: 'l', component: 'Card', child: 'd' }, { id: 'r', component: 'Card', child: 'd' }, { id: 'd', component: 'Text', text: 'y' }];
  const d = toMarkup('top', diamond);
  eq([d.markup.split('>y<').length - 1, d.notes.filter((m) => /contains itself/.test(m)).length], [2, 0], `a diamond: ${d.markup} / ${d.notes.join('; ')}`);
});

await test('a2ui: a null option or tab, a reference cycle and an unlisted name are said, not thrown, and nothing reads a prototype member', async () => {
  const c = toMarkup({ component: 'ChoicePicker', label: 'P', variant: 'mutuallyExclusive', options: [null, { label: 'A', value: 'a' }, 'x'] }, []);
  eq([c.markup.includes('<ui-radio value="a">A</ui-radio>'), c.markup.includes('<ui-radio')], [true, true], 'the real option is written');
  eq(c.markup.split('<ui-radio ').length, 2, 'and only it');
  eq(c.notes.some((m) => /options holds an item that is not an object/.test(m)), true, 'the null option is said');
  const t = toMarkup({ component: 'Tabs', tabs: [null, { title: 'One', child: T('1') }] }, []);
  eq(t.markup.split('<ui-tab ').length, 2, 'one tab, the null one left out');
  eq(t.notes.some((m) => /tabs holds an item/.test(m)), true, 'and said');
  const list = [{ id: 'a', component: 'Column', children: ['b'] }, { id: 'b', component: 'Card', child: 'a' }];
  const cyc = toMarkup('a', list);
  eq(cyc.notes.some((m) => /contains itself/.test(m)), true, `the cycle is said: ${cyc.notes.join('; ')}`);
  eq(cyc.markup, '<ui-stack gap="group"><ui-card></ui-card></ui-stack>', 'and left out where it comes round');
  const self = { component: 'Column', children: [] }; self.children.push(self);
  eq(toMarkup(self, []).notes.some((m) => /contains itself/.test(m)), true, 'an object that holds itself');
  const loose = { child: null }; loose.child = loose;
  eq(toMarkup(loose, []).notes.length, 1, 'a cyclic object with no component is said, not stringified');
  eq(toMarkup({ component: 'Text', text: 'x', variant: 'constructor' }, []).markup, '<ui-text variant="constructor">x</ui-text>', 'a variant named like a prototype member is written as given');
  eq(toMarkup({ component: 'Icon', name: 'constructor' }, []).markup, '<ui-icon name="constructor"></ui-icon>', 'an icon named so is its own name');
  eq(toMarkup({ component: 'Icon', name: 'toString' }, []).markup, '<ui-icon name="to-string"></ui-icon>', 'and a camelCase one is kebab-cased');
  const k = toMarkup({ component: 'constructor' }, []);
  eq([k.markup, k.notes.length], ['', 1], 'a component named like a prototype member is not in the catalog');
});
