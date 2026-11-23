// The real catalog with every component patched to THE TABLE's row (plan.md), as it will be once the 18 manifests migrate.
// usage: node migrated.mjs <worktree>   (import { migrated } from it, or run it: validates every manifest example, demo/index.html, jig/jig.src.html)
import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
export async function migrated(wt) {
  const lib = await import(pathToFileURL(join(wt, 'scripts/lib.mjs')).href);
  const cat = await lib.catalog();
  const P = (part, accepts, more = {}) => ({ part, ...(accepts ? { accepts } : {}), ...more });
  const T = {
    icon: { children: [P('glyph'), P('', ['svg'], { count: 'optional' })] },
    button: { children: [P('', ['text', 'icon']), P('submit')], rules: ['icon-only-needs-name'] },
    field: { children: [P('label', ['text']), P('', ['form-control', 'input', 'select', 'textarea']), P('help', ['text'])], rules: ['field-needs-label', 'field-one-control'] },
    'field-group': { children: [P('heading', ['text']), P('', ['field', 'form-control', 'group'])] },
    input: { children: [P('', ['icon', 'text', 'action', 'form-control']), P('text', [])], rules: ['needs-name', 'nests-small-controls'] },
    number: { children: [P('', ['icon'], { count: 'optional', order: 'first' }), P('unit', ['text']), P('text')], rules: ['needs-name'] },
    textarea: { children: [P('text')], rules: ['needs-name'] },
    select: { children: [P('', ['icon'], { count: 'optional', order: 'first' }), P('list', ['option']), P('value'), P('chevron')], rules: ['needs-name'] },
    option: { children: [P('', ['text', 'icon'])], within: ['ui-select > [data-part=list]'], rules: ['needs-text'] },
    slider: { children: [P('track'), P('thumb')], rules: ['needs-name'] },
    checkbox: { children: [P('mark'), P('', ['text', 'icon'])], rules: ['needs-text'] },
    switch: { children: [P('track'), P('', ['text', 'icon'])], rules: ['needs-text'] },
    'radio-group': { children: [P('', ['option', 'group'])], rules: ['needs-name'] },
    radio: { children: [P('mark'), P('', ['text', 'icon'])], rules: ['needs-text'], required: ['value'] },
    stack: { children: [P('')] },
    card: { children: [P('heading', ['text']), P('description', ['text']), P(''), P('actions', ['action'])] },
    join: { children: [P('', ['form-control'])], rules: ['join-needs-joinable'] },
    tier: { children: [P('')] },
  };
  for (const c of cat.components) {
    const t = T[c.tag.slice(3)];
    delete c.legacy;
    c.children = t.children.map((ch) => ({ ...(c.children.find((x) => x.part === ch.part) ?? { by: ch.part === '' ? 'author' : 'element', what: '' }), ...ch }));
    if (t.within) c.within = t.within;
    c.rules = (t.rules ?? []).map((id) => ({ id, text: id }));
    for (const r of t.required ?? []) c.props.find((p) => p.name === r).required = true;
  }
  return cat;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const wt = process.argv[2];
  const { validate } = await import(pathToFileURL(join(wt, 'scripts/validate.mjs')).href);
  const lib = await import(pathToFileURL(join(wt, 'scripts/lib.mjs')).href);
  const cat = await migrated(wt);
  const show = (name, r, withAdvice = true) => { console.log(`== ${name}: ${r.errors.length} errors, ${r.advice.length} advice`); for (const e of r.errors) console.log(`  error ${e.id} ${e.at}: ${e.message}`); if (withAdvice) for (const e of r.advice) console.log(`  advice ${e.id} ${e.at}: ${e.message}`); };
  for (const m of await lib.components()) show(`${m.id} example (fragment)`, validate(m.example, cat, { fragment: true }));
  for (const f of ['demo/index.html', 'jig/jig.src.html']) {
    const html = await readFile(join(wt, f), 'utf8');
    const body = /<body[^>]*>([\s\S]*)<\/body>/i.exec(html)?.[1] ?? html;
    show(`${f} body (document)`, validate(body, cat), process.argv.includes('--advice'));
  }
}
