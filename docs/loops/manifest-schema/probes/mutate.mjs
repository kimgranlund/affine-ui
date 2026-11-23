// usage: node mutate.mjs <worktree> — one-line breaks of scripts/validate.mjs (and lib.mjs), each run through `node scripts/check.mjs --static`; prints whether a schema or catalog line went red.
// Restores the file with `git checkout --` after each. Leaves the tree clean.
import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync, spawnSync } from 'node:child_process';
import { join } from 'node:path';
const wt = process.argv[2];
const M = [
  ['validate.mjs', 'accepts handling dropped (the plan\'s break)', "if (interactive(x)) mark('accepts', x, said, n.tag); else", 'if (false) mark(\'accepts\', x, said, n.tag); else'],
  ['validate.mjs', 'count: the `one` branch', "(count === 'one' && hit.length !== 1) || ", ''],
  ['validate.mjs', 'count: the `optional` branch', "(count === 'optional' && hit.length > 1)", 'false'],
  ['validate.mjs', 'order: last', "ch.order === 'first' || ch.order === 'last'", "ch.order === 'first'"],
  ['validate.mjs', 'order: first', "if (hit.length && (ch.order === 'first' || ch.order === 'last'))", 'if (false)'],
  ['validate.mjs', 'created-part: a created element that is no part', "if (upgraded) for (const x of elementsOf(n)) if (has(x, 'data-created') && !has(x, 'data-part'))", 'if (false) for (const x of elementsOf(n)) if (true)'],
  ['validate.mjs', 'text never matches', "if (token === 'text') return n.type === 'text' || PHRASE.has(n.tag);", "if (token === 'text') return false;"],
  ['validate.mjs', 'needs-name: a label ancestor', "if (a.tag === 'label') return;", ''],
  ['validate.mjs', 'needs-name: aria-labelledby', "|| attr(n, 'aria-labelledby')?.trim()", ''],
  ['validate.mjs', 'needs-name: label for', "|| (attr(n, 'id') && labelled.has(attr(n, 'id')))", ''],
  ['validate.mjs', 'needs-name: any control of a field, not the first', 'controlsIn(a)[0] === n', 'controlsIn(a).includes(n)'],
  ['validate.mjs', 'field: hidden input not exempt', "attr(c, 'type')?.toLowerCase() !== 'hidden'", 'true'],
  ['validate.mjs', 'field-one-control: a button counts', "k.includes('form-control') && !k.includes('action')", "k.includes('form-control')"],
  ['validate.mjs', 'native-control reported beside accepts', " || flaggedWith(n, 'accepts')", ''],
  ['validate.mjs', 'context reported beside within', "if (flaggedWith(n, 'within')) break;", ''],
  ['validate.mjs', 'within: the part\'s parent not checked', "attr(a, 'data-part') === m[2] && a.parent?.tag === m[1]", "attr(a, 'data-part') === m[2]"],
  ['validate.mjs', 'interactive: native a not interactive', "new Set(['a', 'button', 'details'", "new Set(['button', 'details'"],
  ['validate.mjs', 'interactive: kind option not interactive', "['action', 'form-control', 'control', 'option']", "['action', 'form-control', 'control']"],
  ['validate.mjs', 'unknown-attribute: on* allowed as data', "a.name.startsWith('data-'))) err", "a.name.startsWith('data-') || a.name.startsWith('on'))) err"],
  ['validate.mjs', 'unknown-attribute: role off the global list', "'autofocus', 'role']", "'autofocus']"],
  ['validate.mjs', 'boolean-value: own name refused', " && a.value.toLowerCase() !== a.name", ''],
  ['validate.mjs', 'number-value: empty passes', "a.value.trim() !== '' && ", ''],
  ['validate.mjs', 'missing-prop off', 'if (p.required && p.attribute !== false', 'if (false && p.attribute !== false'],
  ['validate.mjs', 'part-twice off', 'else if (seen.has(part))', 'else if (false)'],
  ['validate.mjs', 'unknown-part off', "if (!decl) err('unknown-part'", "if (false) err('unknown-part'"],
  ['validate.mjs', 'stray-part off', "adv('stray-part'", "(() => {})('stray-part'"],
  ['validate.mjs', 'layer-tag looked inside', "; continue; }\n      elements.push(n);", '; }\n      elements.push(n);'],
  ['validate.mjs', 'icon-only: aria-label ignored', "&& !named(n)) mark('icon-only-needs-name'", "&& true) mark('icon-only-needs-name'"],
  ['validate.mjs', 'icon-only: text ignored', "&& !unmarked.map(textOf).join('').trim() ", ''],
  ['validate.mjs', 'needs-text: fragment', "'needs-text': (n) => { if (!textOf(n).trim())", "'needs-text': (n) => { if (!fragment && !textOf(n).trim())"],
  ['validate.mjs', 'field-needs-label: own label part ignored', " && !(part && textOf(part).trim())", ''],
  ['validate.mjs', 'nests-small-controls off', "if (size && attr(x, size.attribute || 'size') !== 'sm')", 'if (false)'],
  ['validate.mjs', 'join-needs-joinable off', 'if (kit(x) && !kit(x).joinable)', 'if (false)'],
  ['validate.mjs', 'layoutOnly: a control is layout-only', "!kinds.some((k) => ['control', 'form-control', 'part', 'option'].includes(k))", 'true'],
  ['validate.mjs', 'native-control: created parts not exempt', "if (created(n) && parent?.children.some((ch) => ch.part === attr(n, 'data-part') && ch.by === 'element')) continue;", ''],
  ['validate.mjs', 'parser: entities not decoded in attributes', 'else attrs.push({ name, value: decode(value) });', 'else attrs.push({ name, value });'],
  ['validate.mjs', 'parser: attribute names keep their case', 'const name = an[0].toLowerCase();', 'const name = an[0];'],
  ['validate.mjs', 'parser: p not closed by a block', 'if (CLOSES_P.has(tag)) closeP(start, tag);', ''],
  ['validate.mjs', 'parser: table not reported', "if (NOT_MODELLED.has(tag)) fail(", "if (false) fail("],
  ['validate.mjs', 'no part "" accepts anything on the schema', "if (!c.legacy && !entries.some((ch) => ch.part === '')) entries.push({ part: '', accepts: [] });", ''],
  ['lib.mjs', 'catalog: joinable always true', 'joinable: readsRadiusStart(css(m)),', 'joinable: true,'],
  ['lib.mjs', 'catalog: needs empty', "needs: m.consumes.map((context) => ({ context, from: comps.filter((o) => o.provides.includes(context)).map((o) => o.tag) })),", 'needs: [],'],
  ['lib.mjs', 'catalog: file leaks', "...pick(m, ['tag']),", "...pick(m, ['tag', 'file']),"],
  ['lib.mjs', 'catalog: a prop note leaks', "pick(p, ['name', 'attribute', 'type', 'values', 'valueNotes', 'default', 'role', 'required'])),", "pick(p, ['name', 'attribute', 'type', 'values', 'valueNotes', 'default', 'role', 'required', 'note'])),"],
];
const only = process.argv[3];
for (const [file, what, from, to] of M) {
  if (only && !what.includes(only)) continue;
  const path = join(wt, 'scripts', file);
  const src = await readFile(path, 'utf8');
  if (!src.includes(from)) { console.log(`?? ${what}: the text to break was not found`); continue; }
  await writeFile(path, src.replace(from, to));
  const r = spawnSync('node', ['scripts/check.mjs', '--static'], { cwd: wt, encoding: 'utf8' });
  execFileSync('git', ['checkout', '--', `scripts/${file}`], { cwd: wt });
  const out = (r.stdout ?? '') + (r.stderr ?? '');
  const fails = out.split('\n').filter((l) => l.startsWith('FAIL'));
  const ran = /schema: the validator catches each fault/.test(out);
  console.log(`${fails.length ? 'RED     ' : ran ? 'SURVIVES' : 'NO RUN  '} ${what}${fails.length ? `  → ${fails.map((l) => l.slice(0, 110)).join(' ‖ ')}` : ran ? '' : `  ${out.trim().split('\n').at(-1)?.slice(0, 200)}`}`);
}
console.log(execFileSync('git', ['status', '--short'], { cwd: wt, encoding: 'utf8' }).trim() || '(tree clean)');
