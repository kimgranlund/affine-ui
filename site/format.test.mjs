// Tests of the site's markup formatter (site/format.mjs), run by `npm run check` under Node. Cases are real markup of the manifests, and the rule of scripts/site-check.mjs: lossless and stable on every sample the pages print.
import test from 'node:test';
import assert from 'node:assert/strict';
import { formatMarkup, isMarkup, MEASURE } from './format.mjs';
import { formatProblems, markupSamples } from '../scripts/site-check.mjs';
import { siteData } from '../scripts/lib.mjs';

test('ui-tabs: one element a line, children two spaces in, short text on its element\'s line', () => {
  assert.equal(formatMarkup('<ui-tabs aria-label="Plan"><div data-part="list"><ui-tab value="a">Billing</ui-tab><ui-tab value="b">Team</ui-tab></div><ui-tab-panel value="a"><p>Invoices.</p></ui-tab-panel></ui-tabs>'),
`<ui-tabs aria-label="Plan">
  <div data-part="list">
    <ui-tab value="a">Billing</ui-tab>
    <ui-tab value="b">Team</ui-tab>
  </div>
  <ui-tab-panel value="a">
    <p>Invoices.</p>
  </ui-tab-panel>
</ui-tabs>`);
});

test('a void element has no end tag, and text beside an element is a line of its own', () => {
  assert.equal(formatMarkup('<p>one <br> two</p><input type="text" disabled>'), '<p>\n  one\n  <br>\n  two\n</p>\n<input type="text" disabled>');
});

test('text with entities is kept as written, white space collapsed, a comment on its line', () => {
  assert.equal(formatMarkup('<p>a   &lt;b&gt;\n  &amp; c</p><!-- note --><span></span>'), '<p>a &lt;b&gt; &amp; c</p>\n<!-- note -->\n<span></span>');
});

test('a template holds its markup like any other element', () => {
  assert.equal(formatMarkup('<template data-part="preview"><ui-switch aria-label="Wi-Fi"></ui-switch></template>'), '<template data-part="preview">\n  <ui-switch aria-label="Wi-Fi"></ui-switch>\n</template>');
});

test('a tag past the measure wraps between its attributes, indented, and never inside one', () => {
  const out = formatMarkup('<ui-select name="plan-with-a-long-name" aria-label="Choose the plan you want to pay for" placeholder="Pick one" data-part="x" required>Choose</ui-select>');
  const lines = out.split('\n');
  assert.ok(lines.length > 2, out);
  for (const l of lines) assert.ok(l.length <= MEASURE, `${l.length}: ${l}`);
  assert.ok(lines.slice(1).filter((l) => l.includes('="')).every((l) => l.startsWith('    ')), out);
  assert.ok(out.includes('aria-label="Choose the plan you want to pay for"'), 'an attribute is whole');
});

test('long text wraps at its words to the measure; script and pre keep their content', () => {
  const words = Array.from({ length: 40 }, (_, i) => `word${i}`).join(' ');
  for (const l of formatMarkup(`<p>${words}</p>`).split('\n')) assert.ok(l.length <= MEASURE, l);
  assert.equal(formatMarkup('<pre>a\n  b</pre>'), '<pre>a\n  b</pre>');
  assert.equal(formatMarkup('<script type="module" src="x.js"></script>'), '<script type="module" src="x.js"></script>');
});

test('exact: no white space where a phrase element touches text or another; without it one is added', () => {
  for (const s of ['<div>A<span>ffine</span></div>', '<p>is <strong>green</strong>: all</p>', '<p><kbd>Ctrl</kbd><kbd>K</kbd></p>', 'A<b>b</b>', '<li><ui-icon name="x"></ui-icon>Send</li>']) {
    assert.equal(formatMarkup(s, { exact: true }), s);
    assert.notEqual(formatMarkup(s), s);
  }
  for (const s of ['<ul><li>a</li><li>b</li></ul>', '<p>one <b>two</b> three</p>', '<p><b>a</b> <i>b</i></p>']) assert.equal(formatMarkup(s, { exact: true }), formatMarkup(s));
});

test('isMarkup: a tag, a comment or a doctype; a declaration is not', () => {
  assert.deepEqual(['<p>x</p>', '  <!-- a -->', '<!doctype html>', '--x: 1px;', 'a < b'].map(isMarkup), [true, true, true, false, false]);
});

test('every markup the pages print is lossless and stable, and a formatter that drops a text node is caught', async () => {
  const samples = markupSamples(await siteData());
  assert.ok(samples.length > 100, `${samples.length} samples`);
  assert.deepEqual(formatProblems(samples), []);
  assert.ok(formatProblems(samples, (x) => formatMarkup(x).replace(/>([^<\n]+)</, '><')).length > 0);
});
