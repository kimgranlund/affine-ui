// check.mjs's section "vocabulary": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { at, read, root } from '../fs.mjs';
import { build } from '../build/outputs.mjs'; // the generated files, not in git (D63)
import { countRenames, QUERIES } from '../rename-counts.mjs';
import { wordRuleProblems, bareLayerProblems, scriptWords, vocabularyProblems, vocabularyClosure, renameProblems, renameDrift, composeWordProblems } from '../token-schema.mjs'; // the token schema and the vocabulary
import { fails, section, check, say } from './shared.mjs';

export default async function run(S) {
  const { diskFs, entryFiles, groups } = S;
// ---- vocabulary: docs/vocabulary.json is well formed, and every schema field or closed value a term names is in tokens/manifest.ts or kit/manifest.ts ----
section('vocabulary');
{
  let doc = null, why = '';
  try { doc = JSON.parse(await read('docs/vocabulary.json')); } catch (e) { why = e.message; }
  const lineCount = new Map();
  const lines = (p) => lineCount.get(p) ?? null;
  const load = async (p) => { if (!lineCount.has(p)) lineCount.set(p, await read(p).then((t) => t.split('\n'), () => null)); };
  for (const c of doc?.concepts ?? []) for (const e of c.evidence ?? []) await load(e.split(':')[0]);
  const texts = { 'tokens/manifest.ts': await read('tokens/manifest.ts'), 'kit/manifest.ts': await read('kit/manifest.ts') };
  const shape = doc ? vocabularyProblems(doc, lines) : [`docs/vocabulary.json does not parse: ${why}`];
  check(!shape.length, `docs/vocabulary.json is well formed: ${doc?.concepts?.length ?? 0} terms, ids unique and hyphenated, every link and replacedBy an id, no label accepted twice, every evidence file exists and shows its term`, shape.slice(0, 6).join('; '));
  const closed = doc ? vocabularyClosure(doc, texts) : [];
  check(!closed.length, 'docs/vocabulary.json: every schema field and closed value a term names is in the schema file it names', closed.slice(0, 6).join('; '));
  const counted = await countRenames(root);
  const broken = doc ? renameProblems(doc, counted) : [];
  check(!broken.length, 'docs/vocabulary.json: every rename touch, in use or done, names a query scripts/rename-counts.mjs has, with that query\'s pattern', broken.slice(0, 4).join('; '));
  const drift = doc ? renameDrift(doc, counted) : [];
  // Not a failure: every merge that writes the word moves these totals, and a check that goes red on each merge is ceremony. The line prints the figures to write when someone plans the rename.
  if (drift.length) say('stale', `docs/vocabulary.json: a rename's totals moved since they were written (${drift.slice(0, 4).join('; ')}); rewrite them before the rename lane (scripts/rename-counts.mjs counts them)`);
  // Fixtures: each breaks one rule in memory, on a small vocabulary this block supplies (so no edit of the real one can end the check), over two real files.
  await load('tokens/manifest.ts');
  const found = [];
  lineCount.get('tokens/manifest.ts').forEach((l, i) => { for (const w of l.match(/[a-z]{5,}/gi) ?? []) if (!found.some((f) => f.w.toLowerCase() === w.toLowerCase() || f.w.toLowerCase().includes(w.toLowerCase()) || w.toLowerCase().includes(f.w.toLowerCase()))) found.push({ w, e: `tokens/manifest.ts:${i + 1}` }); });
  const [first, second] = found; // two terms of the file, each named by a word on its own line
  const label = first.w, evidence = first.e;
  const base = { schemes: [{ id: 's' }], concepts: [
    { id: 'alpha', prefLabel: label, definition: 'a', scheme: 's', evidence: [evidence], rename: { status: 'in use, to be renamed', from: 'a', to: 'b', touches: [{ query: 'recipe (the word)', pattern: String(QUERIES['recipe (the word)']), total: 3, files: 1, byFolder: { kit: 3 } }] } },
    { id: 'beta', prefLabel: second.w, definition: 'b', scheme: 's', evidence: [second.e] },
  ] };
  const v = (fn) => { const d = structuredClone(base); fn(d); return [...vocabularyProblems(d, lines), ...vocabularyClosure(d, texts)]; };
  const one = (d) => d.concepts[0], two = (d) => d.concepts[1];
  const done = (d) => { one(d).rename = { status: 'done', from: 'a', to: 'b', touches: [{ query: 'recipe (the word)', pattern: String(QUERIES['recipe (the word)']), before: { total: 3, files: 1, byFolder: { kit: 3 } }, after: { total: 0, files: 0, byFolder: {} } }] }; };
  const drifted = (fn) => { const d = structuredClone(base); fn(d); return renameDrift(d, structuredClone(counted)); };
  // A touch the counter cannot count fails, and is not drift: its FAIL says why, and no stale line says totals moved.
  const failing = (fn) => { const d = structuredClone(base); fn(d); const c = structuredClone(counted), s = renameDrift(d, c); return s.length ? [`printed as stale, not a FAIL (${s.length} drift lines)`] : renameProblems(d, c); };
  const cases = [
    ['a small vocabulary that is well formed', v(() => {}), null],
    ['an id used twice', v((d) => { d.concepts.push({ ...structuredClone(two(d)), prefLabel: 'other label', altLabel: [] }); }), 'the id is used twice'],
    ['an id with a capital', v((d) => { one(d).id = 'Token-layer'; }), 'an id is lowercase words joined by hyphens'],
    ['a broader id that does not exist', v((d) => { one(d).broader = ['no-such-term']; }), 'broader names no-such-term'],
    ['a narrower id that does not exist', v((d) => { one(d).narrower = ['no-such-term']; }), 'narrower names no-such-term'],
    ['a replacedBy id that does not exist', v((d) => { one(d).deprecated = true; one(d).replacedBy = 'no-such-term'; }), 'replacedBy names no-such-term'],
    ['a label accepted by two terms', v((d) => { two(d).altLabel = [one(d).prefLabel.toUpperCase()]; }), 'is accepted by'],
    ['a retired label another term accepts', v((d) => { two(d).hiddenLabel = [one(d).prefLabel]; }), 'the retired label'],
    ['an evidence path that does not exist', v((d) => { one(d).evidence = ['docs/nowhere.md:3']; }), 'evidence docs/nowhere.md does not exist'],
    ['an evidence line that does not show the term', v((d) => { one(d).prefLabel = 'zzqx'; }), 'the file shows none of "zzqx"'],
    ['an evidence line that shows a retired label', v((d) => { one(d).prefLabel = 'zzqx'; one(d).hiddenLabel = [label.toUpperCase()]; }), null],
    ['an unknown field', v((d) => { one(d).synonyms = ['x']; }), 'unknown field synonyms'],
    ['a schema field the file lacks', v((d) => { one(d).schema = [{ file: 'kit/manifest.ts', field: 'Prop.nosuchfield' }]; }), 'kit/manifest.ts Prop has no field nosuchfield'],
    ['a closed value the file lacks', v((d) => { one(d).schema = [{ file: 'tokens/manifest.ts', field: 'TokenGroup.system', values: ['nosuchvalue'] }]; }), "has no value 'nosuchvalue'"],
    ['a schema type the file lacks', v((d) => { one(d).schema = [{ file: 'kit/manifest.ts', field: 'NoSuchType' }]; }), 'has no type NoSuchType'],
    ['a schema file other than the two', v((d) => { one(d).schema = [{ file: 'docs/registry.ts', field: 'x' }]; }), 'a term names a field of tokens/manifest.ts or kit/manifest.ts'],
    ['an undeclared scheme', v((d) => { one(d).scheme = 'other'; }), 'scheme other is not declared'],
    ['a missing definition', v((d) => { one(d).definition = ' '; }), 'needs a prefLabel and a definition'],
    ['no evidence', v((d) => { one(d).evidence = []; }), 'needs evidence'],
    ['a malformed rename', v((d) => { one(d).rename.touches[0].total = 'many'; }), 'a rename needs'],
    ['a rename total that has drifted', drifted(() => {}), `"recipe (the word)" counts have moved: the file says 3 in 1 files, the tree has ${counted['recipe (the word)'].total} in ${counted['recipe (the word)'].files} files`],
    ['a rename whose figures are the tree\'s', drifted((d) => { Object.assign(one(d).rename.touches[0], counted['recipe (the word)']); }), null],
    ['a rename by-folder figure that has drifted', drifted((d) => { Object.assign(one(d).rename.touches[0], counted['recipe (the word)'], { byFolder: { kit: 1 } }); }), 'counts have moved'],
    ['a rename query the counter does not have', failing((d) => { one(d).rename.touches[0].query = 'nothing'; }), 'is none of scripts/rename-counts.mjs'],
    ['a rename pattern that is not the query\'s', failing((d) => { Object.assign(one(d).rename.touches[0], counted['recipe (the word)'], { pattern: '/x/g' }); }), 'has pattern /x/g'],
    ['a done rename whose pattern is not the query\'s', failing((d) => { done(d); one(d).rename.touches[0].pattern = '/x/g'; }), 'has pattern /x/g'],
    ['a rename whose figures are the tree\'s has no problem', failing((d) => { Object.assign(one(d).rename.touches[0], counted['recipe (the word)']); }), null],
    // A done rename (L-009): before and after figures, held for shape and query, never recounted, so it prints no stale line.
    ['a done rename with its before and after figures', v((d) => { done(d); }), null],
    ['a done rename with no after figures', v((d) => { done(d); delete one(d).rename.touches[0].after; }), 'a rename needs'],
    ['a done rename that still has a status of in use', v((d) => { done(d); one(d).rename.status = 'in use, to be renamed'; }), 'a rename needs'],
    ['a rename with a status of its own', v((d) => { done(d); one(d).rename.status = 'half done'; }), 'a rename needs'],
    ['a done rename whose figures are not the tree\'s', drifted((d) => { done(d); }), null],
    ['a done rename whose query the counter does not have', failing((d) => { done(d); one(d).rename.touches[0].query = 'nothing'; }), 'is none of scripts/rename-counts.mjs'],
  ];
  const missed = cases.filter(([, problems, want]) => want === null ? problems.length : !problems.some((p) => p.includes(want))).map(([what, problems]) => `${what}: ${problems.slice(0, 2).join('; ') || 'nothing'}`);
  check(!missed.length, `docs/vocabulary.json: its shape, closure and rename rules each bite (${cases.length} fixtures, on a vocabulary of their own)`, missed.join(' | '));
}
// The word rules (D80): one meaning per word where a phrase can be found mechanically, in every entry file and every token manifest's `what` (guidance and layers), and the six closed axes
// of tokens/manifest.ts share no value. What it cannot read: a bare "layer", "level" or "tier" in prose (the work stack's "layer" is read in the files that describe the stack, below), the component kinds that share
// five words with the container levels (kit/manifest.ts KINDS).
{
  const axes = await import(at('tokens/manifest.ts'));
  const texts = [];
  for (const f of [...await entryFiles(diskFs), ...(await diskFs.files('.claude/rules')).filter((f) => f.endsWith('.md')).map((f) => `.claude/rules/${f}`)]) texts.push([f, await read(f).catch(() => '')]);
  for (const g of groups) {
    for (const x of g.guidance ?? []) if (x.what) texts.push([`tokens/${g.id} ${x.tokens[0]}`, x.what]);
    for (const l of g.layers ?? []) texts.push([`tokens/${g.id} layer ${l.id}`, l.what]);
    for (const t of g.containers ?? []) texts.push([`tokens/${g.id} ${t.level}`, t.note]);
  }
  const real = wordRuleProblems(texts, axes);
  check(texts.length > 50 && !real.length, `the word rules hold in ${texts.length} texts (entry files, token manifests' what): "tier" only a space tier, "level" never a shadow's height, "layer" never a ground or a height; the six closed axes share no value and no relief or elevation takes another axis's word. Not read: a bare "layer", "level" or "tier" in prose (the next line reads "layer" in the files that describe the work stack), the kinds that share words with the levels`, real.slice(0, 6).join('; '));
  const w = (text) => wordRuleProblems([['fixture', text]], axes);
  const ax = (edit) => wordRuleProblems([], { ...axes, ...edit });
  const cases = [
    ['the token stack in tiers', w('One of the three tiers of the token stack.'), '"tier" is a space tier only'],
    ['a token tier', w('A Token Tier holds raw values.'), '"tier" is a space tier only'],
    ['a shadow level', w('The card casts at elevation level 2.'), '"level" is a container level only'],
    ['levels of elevation', w('Five levels of elevation.'), '"level" is a container level only'],
    ['a surface layer', w('A popover sits on the surface-layer.'), '"layer" never names a ground or a height'],
    ['Carbon\'s numbered layer', w('The card takes layer-01.'), '"layer" never names a ground or a height'],
    ['a relief named ground', ax({ RELIEFS: ['ground', 'flush'] }), 'the relief "ground" takes a word'],
    ['an elevation named overlay', ax({ ELEVATIONS: ['h0', 'overlay'] }), 'the elevation "overlay" takes a word'],
    ['a value of two axes', ax({ MATERIALS: ['flat', 'surface'] }), '"surface" is a value of both container level and material'],
    ['the accepted compounds', w('A cascade layer, a token layer, the top layer, a container level, a space tier and the three layers of the token stack.'), null],
  ];
  const missed = cases.filter(([, problems, want]) => (want === null ? problems.length : !problems.some((p) => p.includes(want)))).map(([what, problems]) => `${what}: ${problems.slice(0, 2).join('; ') || 'nothing'}`);
  check(!missed.length, `the word rules each bite (${cases.length} fixtures)`, missed.join(' | '));
}
// The work stack's word (D80, L-067): in the entry files that describe the stack and in scripts/stack.mjs's comments and messages (`scriptWords`: never its code, where `q.layers` is a field),
// every "layer" takes its compound: a stack layer, a kit layer, a token layer, a cascade layer, the top layer, a shadow's layers. The agents (.claude/agents/) are read since L-313 (L-296's item 3).
{
  const STACK_TEXTS = ['CLAUDE.md', 'AGENTS.md', '.claude/CONTEXT.md', '.claude/skills/build-loop/SKILL.md', '.claude/skills/build-loop/briefs.md', 'docs/loops/README.md', 'prototypes/CONTEXT.md', 'scripts/CONTEXT.md', ...(await diskFs.files('.claude/agents')).filter((f) => f.endsWith('.md')).map((f) => `.claude/agents/${f}`), ...(await diskFs.files('.claude/rules')).filter((f) => f.endsWith('.md')).map((f) => `.claude/rules/${f}`)];
  const texts = [];
  for (const f of STACK_TEXTS) texts.push([f, await read(f).catch(() => '')]);
  texts.push(['scripts/stack.mjs', scriptWords(await read('scripts/stack.mjs').catch(() => ''))]);
  // The dismiss layer (D177): kit/core/dismiss.js's comments take the compound (its code and JSDoc types name the parameter `layer`, masked), and a manifest of a component or a pattern takes it where it speaks of the dismiss stack. A manifest's other "layer" (a background layer, a kit layer) is read by nothing yet. kit/blocks is not read yet.
  const dismissProse = (src) => scriptWords(src).split('\n').filter((l) => !/@|\{/.test(l)).join('\n').replace(/\((layer)[,)]/g, (m) => m.replace('layer', '     ')).replace(/dismiss layers?/gi, (m) => ' '.repeat(m.length));
  texts.push(['kit/core/dismiss.js', dismissProse(await read('kit/core/dismiss.js').catch(() => ''))]);
  const manifestTexts = [];
  for (const dir of ['kit/components', 'kit/patterns']) for (const d of await diskFs.dirs(dir)) for (const f of (await diskFs.files(`${dir}/${d}`)).filter((f) => f.endsWith('.manifest.ts'))) manifestTexts.push([`${dir}/${d}/${f}`, await read(`${dir}/${d}/${f}`).catch(() => '')]);
  const dismissProblems = (list) => list.flatMap(([where, raw]) => [...String(raw).replace(/dismiss layers?/gi, '').matchAll(/\b(?:topmost|any|stack of|open) layers?\b|\blayers? (?:outside|opened from|that holds|of the dismiss|moves focus)\b/gi)].map((m) => `${where}: "${m[0]}": a bare "layer" for a popup on the dismiss stack; write "dismiss layer" (D177)`));
  const real = [...bareLayerProblems(texts), ...dismissProblems(manifestTexts)];
  check(texts.every(([, t]) => t.length > 100) && !real.length, `the work stack's word: every "layer" in ${STACK_TEXTS.length} entry files, scripts/stack.mjs's comments and messages, kit/core/dismiss.js's comments and the component and pattern manifests' dismiss stack takes its compound (a stack layer, a kit layer, a token layer, a cascade layer; D80)`, real.slice(0, 6).join(' | '));
  const b = (text) => bareLayerProblems([['fixture', text]]);
  const cases = [
    ['a bare layer', b('If so it is a layer, not a lane.'), 1],
    ['the layer stack', b('`docs/loops/stack/` holds the layer stack.'), 1],
    ['a layer\'s possessive', b('A layer\'s state: queued or done.'), 1],
    ['Layers at the start of a line', b('Layers, lowest first: tokens, kit/core.'), 1],
    ['the compounds', b('A stack layer, two stack layers, a kit layer, the kit layers\' entries, a token layer, a cascade layer, the top-layer, @layer kit, a shadow\'s contact layer, a layer of the stack and the three layers of the token stack.'), 0],
    ['code and quotes', b('The `layers` field, `--layer-x`, and "layer" as a word.'), 0],
    ['a message in a script', bareLayerProblems([['fixture.mjs', scriptWords("die(`no layer ${id}`);")]]), 1],
    ['a comment in a script', bareLayerProblems([['fixture.mjs', scriptWords('const a = 1; // every layer in order')]]), 1],
    ['a bare layer in the dismiss stack\'s comment', bareLayerProblems([['kit/core/dismiss.js', dismissProse('// a layer is dismissed: Escape, a press outside')]]), 1],
    ['the dismiss layer, and the parameter in code and a type', bareLayerProblems([['kit/core/dismiss.js', dismissProse('// a dismiss layer is dismissed; the stack of dismiss layers, dismissable(layer, {})\n// @property {HTMLElement} layer')]]), 0],
    ['a manifest\'s bare layer outside the dismiss stack', dismissProblems([['m', 'a background layer with its comma, a kit layer']]), 0],
    ['a manifest\'s bare layer of the dismiss stack', dismissProblems([['m', 'closes the topmost layer only, before any layer outside']]), 2],
    ['a manifest\'s dismiss layer', dismissProblems([['m', 'closes the topmost dismiss layer only, before any dismiss layer outside']]), 0],
    ['a field in a script\'s code, and a nested template', bareLayerProblems([['fixture.mjs', scriptWords("const n = q.layers.length; log(`a ${q.layers.map((l) => `${l.id}`).join()} stack layer`);")]]), 0],
  ];
  const missed = cases.filter(([, ps, n]) => ps.length !== n).map(([what, ps, n]) => `${what}: ${ps.length} problems, expected ${n}${ps.length ? `: ${ps[0]}` : ''}`);
  check(!missed.length, `the work stack's word rule bites (${cases.length} fixtures: a bare layer, the layer stack, a possessive, a capital, the compounds, code and quotes, a script's message, comment and code)`, missed.join(' | '));
}

// The Compose terms (the `compose` scheme, the Compose pure-function API spec): "primitive" is always "primitive step" in Compose's own text: every command's summary and `describe`,
// every primitive step's summary, and the head comment of every module of compose/ and its doors. A bare "state", "document" or "line" cannot be told apart by a pattern; their scope notes hold them.
{
  const { TABLE, createSession } = await import(at('compose/session.js'));
  const { OPS } = await import(at('compose/ops.js'));
  const head = (t) => (/^(?:\/\/.*\n|#!.*\n)*\/\*\*[\s\S]*?\*\//.exec(t) ?? [''])[0];
  const modules = [...(await diskFs.files('compose')).filter((f) => f.endsWith('.js')).map((f) => `compose/${f}`), ...(await diskFs.files('compose/doors')).filter((f) => f.endsWith('.mjs')).map((f) => `compose/doors/${f}`)];
  const session = createSession({ surface: 'kernel' });
  const texts = [
    ...TABLE.map((r) => [`the command ${r.name}`, r.summary]),
    ...TABLE.map((r) => [`describe ${r.name}`, session.run(`describe ${r.words.join(' ')}`)[0].text ?? '']),
    ...Object.entries(OPS).map(([n, o]) => [`the primitive step ${n}`, o.summary]),
  ];
  for (const f of modules) texts.push([f, head(await read(f))]);
  const real = composeWordProblems(texts), heads = texts.filter(([w, t]) => w.startsWith('compose/') && t.length < 40).map(([w]) => w);
  check(TABLE.length > 40 && !heads.length && !real.length, `the Compose terms hold in ${texts.length} texts (${TABLE.length} commands' summaries and describe, ${Object.keys(OPS).length} primitive steps' summaries, the head of ${modules.length} modules of compose/): "primitive" is always "primitive step", a bare "primitive" being the primitive token layer. Not read: a bare "state", "document" or "line", which their scope notes in the compose scheme hold`, [...heads.map((w) => `${w} has no head comment to read`), ...real].slice(0, 6).join(' | '));
  const cw = (text) => composeWordProblems([['fixture', text]]).length;
  const cases = [['a bare primitive', cw('the row that mirrors a primitive'), 1], ['primitives', cw('Primitives alone write.'), 1], ['a primitive op', cw('the primitive ops'), 1], ['the compound', cw('a primitive step, two primitive steps'), 0], ['code in backticks', cw('the `primitive` field'), 0]];
  const missed = cases.filter(([, n, want]) => n !== want).map(([what, n, want]) => `${what}: ${n} problems, expected ${want}`);
  check(!missed.length, `the Compose terms rule bites (${cases.length} fixtures: a bare primitive, a plural, a primitive op, the compound, code)`, missed.join(' | '));
}
}
