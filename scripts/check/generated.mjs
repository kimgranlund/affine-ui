// check.mjs's section "generated": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { isDeepStrictEqual } from 'node:util';
import { at, read, root } from '../fs.mjs';
import { components, patterns, blocks, shells, elementsFrom, patternItemsFrom, index, indexFrom } from '../build/registries.mjs';
import { jigBundle, esbuild } from '../build/bundles.mjs';
import { catalog, catalogFrom, catalogJson } from '../build/catalog.mjs';
import { catalogText } from '../build/catalog-text.mjs';
import { cssReads } from '../build/reads.mjs';
import { build } from '../build/outputs.mjs'; // the generated files, not in git (D63)
import { fails, section, check, same, diff, checkSources, buildSources } from './shared.mjs';

export default async function run(S) {
  const { allTokens, groups, kitCatalog, layerData, list, minifiedOf, specifiersOf, stripComments, tagsWritten, varCalls } = S;
// ---- generated files: built and held deterministic in the build section; here what they hold ----
section('generated');
{
  // The catalog (scripts/build/catalog.mjs catalog()): neither file holds what it leaves out. Tested by the manifests' own values, so a word in prose cannot pass for one.
  const json = await catalogJson(kitCatalog), md = await catalogText(kitCatalog);
  const leaks = [];
  // The layers (L-045): their notes, behaviour, file and class, against the catalog's prose: every example's markup is cut first. Not their property names: a child's or region's `what` names one a page may set (dialog.dialog's --pattern-dialog-gap); the `properties` key itself stays banned below.
  const layerManifests = [...layerData.patterns, ...layerData.blocks, ...layerData.shells, ...layerData.private.flatMap((x) => x.list ?? [])];
  /** Every string of a parsed catalog but an example's markup, one a line, unescaped, so a sentence with quotes is found as written. */
  const prose = (cat) => { const out = []; const walk = (o) => { if (typeof o === 'string') out.push(o); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (!(k === 'markup' && typeof v === 'string')) walk(v); }; walk(cat); return out.join('\n'); };
  // A file name counts as leaked only where it stands as a name, not as the tail of a longer path: block-dialog's "dialog.js" is not
  // kit/core/dialog.js, which the dialog pattern's script field names (L-085).
  // A class name counts only as a whole name: ui-text's UIText is not the base UITextElement, which a component's `base` names (L-088).
  const esc = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const holds = (text, v, file, cls) => v === file ? new RegExp(`(^|[^/\\w.-])${esc(v)}`).test(text) : v === cls ? new RegExp(`(^|[^\\w$])${esc(v)}(?![\\w$])`).test(text) : text.includes(v);
  check(!holds('"kit/core/dialog.js"', 'dialog.js', 'dialog.js') && holds('"dialog.js"', 'dialog.js', 'dialog.js') && holds('a dialog.js b', 'dialog.js', 'dialog.js')
    && !holds('"base": "UITextElement"', 'UIText', 'text.js', 'UIText') && holds('"UIText"', 'UIText', 'text.js', 'UIText') && holds('a UIText b', 'UIText', 'text.js', 'UIText'),
  'the catalog leak lines take a file name only as a name, not as the tail of a longer path, and a class name only as a whole name, not as the head of a longer one (6 fixtures)', 'holds() misreads a path or a longer class name, or misses a bare name');
  const layerLeaks = (jsonText, mdText) => {
    const out = [], texts = [['kit/catalog.json', prose(JSON.parse(jsonText))], ['kit/catalog.md', mdText.replace(/```html\n[\s\S]*?\n```/g, '')]];
    for (const m of layerManifests) for (const v of [...(m.notes ?? []), ...(m.behaviour ?? []), m.file, m.class].filter(Boolean)) for (const [name, text] of texts) if (holds(text, v, m.file, m.class)) out.push(`${name} holds ${m.tag ?? m.selector}'s "${v.slice(0, 40)}"`);
    return out;
  };
  // a keymap's rows too (L-049): the catalog takes a11y from an allow-list, and a block's or component's a11y passed whole would carry them
  const banned = (o, path = '', out = []) => { if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (['behaviour', 'notes', 'tokens', 'colors', 'properties', 'file', 'class', 'view', 'note', 'keymap'].includes(k) && !(k === 'note' && (/^(components|blocks|shells)\.\d+\.props\.\d+\.$/.test(path) || /(^|\.)(phrases|phraseKeys)\.\d+\.$/.test(path)))) out.push(`kit/catalog.json has ${path}${k}`); banned(v, `${path}${k}.`, out); } return out; };
  leaks.push(...banned(JSON.parse(json)));
  {
    const real = JSON.parse(json), miss = [];
    const keyed = list.find((m) => m.a11y?.keymap?.length), block = layerData.blocks.find((m) => m.a11y?.keymap?.length);
    const ci = real.components.findIndex((c) => c.tag === keyed?.tag), bi = (real.blocks ?? []).findIndex((c) => c.tag === block?.tag);
    if (ci < 0 || bi < 0) miss.push('no component or block with a keymap to make a fixture of');
    else {
      const comp = structuredClone(real); comp.components[ci].a11y = keyed.a11y;
      const blk = structuredClone(real); blk.blocks[bi].a11y = block.a11y;
      if (!banned(comp).includes(`kit/catalog.json has components.${ci}.a11y.keymap`)) miss.push(`${keyed.tag}'s whole a11y was not caught`);
      if (!banned(blk).includes(`kit/catalog.json has blocks.${bi}.a11y.keymap`)) miss.push(`${block.tag}'s whole a11y was not caught`);
    }
    // L-250: a phrase's note is the one other note the catalog keeps (the Phrases table prints it); a note anywhere else is still a leak
    const phraseNote = { components: [{ phrases: [{ key: 'k', default: 'x', note: 'n' }], private: [{ phrases: [{ key: 'j', default: 'y', note: 'n' }] }] }], phraseKeys: [{ key: 'k', default: 'x', note: 'n', by: ['ui-x'] }] };
    if (banned(phraseNote).length) miss.push(`a phrase's note was refused: ${banned(phraseNote).join(', ')}`);
    if (!banned({ components: [{ summary: 'x', note: 'n' }] }).length) miss.push('a note beside a component was not caught');
    if (!banned({ blocks: [{ tag: 'block-x', view: 'x.view.js' }] }).length) miss.push('a block\'s view in the catalog was not caught');
    check(!miss.length && !banned(real).some((l) => l.endsWith('.keymap')), 'kit/catalog.json holds no keymap rows, and a component\'s and a block\'s whole a11y put in it are caught, and a phrase\'s note passes while a note beside a component is caught (4 fixtures)', `${[...banned(real).filter((l) => l.endsWith('.keymap')), ...miss].join('; ')}: catalogFrom and layerCatalog in scripts/build/catalog.mjs pick a11y from an allow-list`);
  }
  // a component entry holds only these keys, so a manifest field cannot leak under a name of its own (`tokenList: m.tokens`, L-017)
  const ENTRY = ['tag', 'kinds', 'base', 'status', 'summary', 'use', 'avoid', 'requires', 'load', 'props', 'children', 'within', 'effects', 'events', 'states', 'a11y', 'rules', 'examples', 'needs', 'joinable', 'readsLocale', 'phrases', 'reads'];
  // and a pattern, block or shell entry (L-045, D54) only these: the check's own lists, not the generator's
  const PATTERN_ENTRY = ['id', 'selector', 'element', 'status', 'summary', 'use', 'avoid', 'load', 'exports', 'children', 'a11y', 'rules', 'examples', 'phrases', 'reads'];
  const LAYER_ENTRY = ['tag', 'level', 'status', 'summary', 'use', 'avoid', 'load', 'uses', 'private', 'props', 'children', 'regions', 'events', 'states', 'a11y', 'rules', 'examples', 'readsLocale', 'phrases', 'reads'];
  const PRIVATE_ENTRY = ['tag', 'status', 'summary', 'use', 'load', 'children', 'readsLocale', 'phrases'];
  const strayKeys = (cat) => [
    ...cat.components.flatMap((c) => Object.keys(c).filter((k) => !ENTRY.includes(k)).map((k) => `${c.tag}.${k}`)),
    ...(cat.patterns ?? []).flatMap((c) => Object.keys(c).filter((k) => !PATTERN_ENTRY.includes(k)).map((k) => `${c.selector}.${k}`)),
    ...[...(cat.blocks ?? []), ...(cat.shells ?? [])].flatMap((c) => [...Object.keys(c).filter((k) => !LAYER_ENTRY.includes(k)).map((k) => `${c.tag}.${k}`), ...(c.private ?? []).flatMap((x) => Object.keys(x).filter((k) => !PRIVATE_ENTRY.includes(k)).map((k) => `${x.tag}.${k}`))]),
  ];
  for (const k of strayKeys(JSON.parse(json))) leaks.push(`kit/catalog.json has components ${k}, a key outside the entry's allow-list`);
  const strayFixture = JSON.parse(json); strayFixture.components[0].tokenList = list.find((m) => m.tag === strayFixture.components[0].tag)?.tokens ?? ['--control-slot'];
  check(!strayKeys(JSON.parse(json)).length && strayKeys(strayFixture).join() === `${strayFixture.components[0].tag}.tokenList`, `kit/catalog.json: each component entry holds only the ${ENTRY.length} keys catalogFrom emits, and a fixture with the \`tokens\` field under another key (tokenList) is caught`, `${strayKeys(JSON.parse(json)).join(', ') || 'the fixture with tokenList was not caught'}: catalogFrom in scripts/build/catalog.mjs emits from an allow-list; add a new key to ENTRY here only if it is generated`);
  {
    // the layers' allow-lists, each proved: a pattern, a block, a shell and a private entry each given the manifest's `tokens` under another key, and a pattern's `notes` under its own name, must be caught
    const real = JSON.parse(json), miss = [];
    const fixture = (edit) => { const c = structuredClone(real); edit(c); return c; };
    const cases = [
      ['a pattern entry with tokenList', fixture((c) => { c.patterns[0].tokenList = layerData.patterns[0].tokens; }), `${real.patterns[0].selector}.tokenList`],
      ['a block entry with tokenList', fixture((c) => { c.blocks[0].tokenList = layerData.blocks[0].tokens; }), `${real.blocks[0].tag}.tokenList`],
      ['a shell entry with tokenList', fixture((c) => { c.shells[0].tokenList = layerData.shells[0].tokens; }), `${real.shells[0].tag}.tokenList`],
      ['a private entry with tokenList', fixture((c) => { c.shells[0].private[0].tokenList = ['--control-slot']; }), `${real.shells[0].private[0]?.tag}.tokenList`],
    ];
    for (const [what, c, want] of cases) if (strayKeys(c).join() !== want) miss.push(`${what}: got ${strayKeys(c).join() || 'nothing'}`);
    const noted = layerData.patterns.find((m) => m.notes.length);
    if (!layerLeaks(JSON.stringify(fixture((c) => { c.patterns.find((x) => x.id === noted.id).summary += ` ${noted.notes[0]}`; })), md).length) miss.push(`a pattern's note (${noted.id}) put in the catalog's json was not caught`);
    if (!layerLeaks(json, `${md}\nSee ${layerData.blocks[0].class}.\n`).length) miss.push('a block\'s class put in the catalog\'s md was not caught');
    if (layerLeaks(json, `${md}\n\`\`\`html\n<x title="${layerData.shells[0].notes[0]}"></x>\n\`\`\`\n`).length) miss.push('a note inside an example\'s markup counted as a leak');
    check(!miss.length && !strayKeys(real).length, `kit/catalog.json: each pattern, block and shell entry, and each private one under its owner, holds only its allow-list's keys (${PATTERN_ENTRY.length}, ${LAYER_ENTRY.length} and ${PRIVATE_ENTRY.length}), and a leaked field is caught in each (${cases.length + 3} fixtures)`, `${[...strayKeys(real), ...miss].join('; ')}: layerCatalog in scripts/build/catalog.mjs emits from an allow-list`);
  }
  {
    // The layers' entries derived a second time from the registries as check read them (never the index): every pattern by its selector, block and shell by its tag, in registry order, each private component under its owner, with its manifest's status, summary, use and avoid
    const ruleList = (m) => (m.rules ?? []).map((r) => ({ id: r.id, text: r.text }));
    const want = (d) => ({
      patterns: d.patterns.map((m) => ({ name: m.selector, status: m.status, summary: m.summary, use: m.use, avoid: m.avoid ?? null, rules: ruleList(m), private: [] })),
      blocks: d.blocks.map((m) => ({ name: m.tag, status: m.status, summary: m.summary, use: m.use, avoid: m.avoid ?? null, rules: ruleList(m), private: (d.private.find((x) => x.layer === 'blocks' && x.owner === m.id)?.list ?? []).map((x) => x.tag) })),
      shells: d.shells.map((m) => ({ name: m.tag, status: m.status, summary: m.summary, use: m.use, avoid: m.avoid ?? null, rules: ruleList(m), private: (d.private.find((x) => x.layer === 'shells' && x.owner === m.id)?.list ?? []).map((x) => x.tag) })),
    });
    const got = (cat) => Object.fromEntries(['patterns', 'blocks', 'shells'].map((k) => [k, (cat[k] ?? []).map((m) => ({ name: m.selector ?? m.tag, status: m.status, summary: m.summary, use: m.use, avoid: m.avoid ?? null, rules: m.rules ?? null, private: (m.private ?? []).map((x) => x.tag) }))]));
    const layerEntryProblems = (cat, w) => {
      const g = got(cat), out = [];
      if (cat.schema !== 2) out.push(`schema is ${cat.schema}, not 2 (D54)`);
      for (const k of ['patterns', 'blocks', 'shells']) {
        const names = (l) => l.map((x) => x.name);
        for (const n of names(w[k])) if (!names(g[k]).includes(n)) out.push(`${k} lacks ${n}`);
        for (const n of names(g[k])) if (!names(w[k]).includes(n)) out.push(`${k} lists ${n}, which no registry names`);
        if (!out.length && names(g[k]).join() !== names(w[k]).join()) out.push(`${k} is out of registry order`);
        for (const e of g[k]) { const x = w[k].find((y) => y.name === e.name); if (x) for (const f of ['status', 'summary', 'use', 'avoid', 'rules', 'private']) if (!isDeepStrictEqual(e[f], x[f])) out.push(`${e.name}'s ${f} is not its manifest's`); }
      }
      return out;
    };
    const real = JSON.parse(json), w = want(layerData), found = layerEntryProblems(real, w);
    check(!found.length, `kit/catalog.json (schema 2): every pattern, block and shell is an entry, in registry order, with its manifest's status, summary, use, avoid and rules, and its private components under it (${real.patterns.length} patterns, ${real.blocks.length} blocks, ${real.shells.length} shells; derived again from the registries)`, `${found.slice(0, 6).join('; ')}: layerCatalog in scripts/build/catalog.mjs makes them; run \`npm run build\``);
    const fx = (edit) => { const c = structuredClone(real); edit(c); return c; }, miss = [];
    const cases = [
      ['a pattern dropped', fx((c) => { c.patterns.pop(); }), 'patterns lacks'],
      ['a block dropped', fx((c) => { c.blocks.shift(); }), 'blocks lacks'],
      ['the shell dropped', fx((c) => { c.shells = []; }), 'shells lacks'],
      ['a private component dropped from its owner', fx((c) => { c.shells[0].private = []; }), "'s private is not its manifest's"],
      ['a pattern\'s status changed', fx((c) => { c.patterns[0].status = 'stable'; }), "'s status is not its manifest's"],
      ['a block\'s use dropped', fx((c) => { delete c.blocks[0].use; }), "'s use is not its manifest's"],
      ['a pattern\'s rules dropped', fx((c) => { c.patterns.find((x) => x.rules?.length).rules = []; }), "'s rules is not its manifest's"],
      ['schema 1', fx((c) => { c.schema = 1; }), 'schema is 1'],
    ];
    for (const [what, c, wantText] of cases) if (!layerEntryProblems(c, w).some((x) => x.includes(wantText))) miss.push(`${what} was not caught`);
    if (!layerEntryProblems(real, { ...w, patterns: [...w.patterns, { ...w.patterns[0], name: 'aside.extra' }] }).some((x) => x.includes('patterns lacks aside.extra'))) miss.push('a pattern added to the registries alone was not caught');
    check(!miss.length, `kit/catalog.json layers: a dropped pattern, block, shell or private component, a changed status, a dropped use, dropped rules, schema 1 and a pattern the registries add alone each fail (${cases.length + 1} fixtures)`, miss.join('; '));
    // kit/catalog.md: a section each, ## Patterns, ## Blocks, ## Shells after ## Components, each item a ### heading by its name, in registry order, its status on the line under it
    const mdProblems = (text) => {
      const out = [], at = (h) => text.indexOf(`\n## ${h}\n`);
      const order = ['Components', 'Patterns', 'Blocks', 'Shells'].map(at);
      if (order.some((i) => i < 0) || order.some((i, j) => j && i < order[j - 1])) return [`kit/catalog.md lacks ## Patterns, ## Blocks or ## Shells after ## Components (${order.join(', ')})`];
      [['patterns', 1], ['blocks', 2], ['shells', 3]].forEach(([k, j]) => {
        const part = text.slice(order[j], order[j + 1] ?? text.length), heads = [...part.matchAll(/^### (.+)\n\n(.*)$/gm)];
        const names = heads.map((h) => h[1]);
        if (names.join() !== w[k].map((x) => x.name).join()) out.push(`its ${k} section heads ${names.join(', ')}, expected ${w[k].map((x) => x.name).join(', ')}`);
        for (const h of heads) { const x = w[k].find((y) => y.name === h[1]); if (x && !h[2].includes(`; ${x.status}. `)) out.push(`${h[1]}'s line does not say ${x.status}`); }
      });
      return out;
    };
    const mdFound = mdProblems(md), mdMiss = [];
    if (!mdProblems(md.replace(`\n### ${w.shells[0].name}\n`, '\n### shell-other\n')).length) mdMiss.push('a shell heading renamed was not caught');
    if (!mdProblems(md.replace(`\n### ${w.patterns[0].name}\n\n${w.patterns[0].name.split('.')[0]}; ${w.patterns[0].status}. `, `\n### ${w.patterns[0].name}\n\n${w.patterns[0].name.split('.')[0]}. `)).length) mdMiss.push('a pattern\'s status dropped from its line was not caught');
    if (!mdProblems(md.replace('\n## Blocks\n', '\n## Block\n')).length) mdMiss.push('a section renamed was not caught');
    check(!mdFound.length && !mdMiss.length, `kit/catalog.md: ## Patterns, ## Blocks and ## Shells follow ## Components, each item a ### heading in registry order with its status (3 fixtures)`, [...mdFound, ...mdMiss].join('; '));
  }
  {
    // The geometry, motion and materials guidance (L-052, L-067), derived a second time from the token manifests as check read them (`groups`), never from the catalog: kit/catalog.json's `geometry` and `motion`
    // (each group's id, title and guidance, each entry from its allow-list, the manifest's `tokens` as `names`), and kit/catalog.md's ## Geometry and ## Motion, one line an entry.
    const GROUP_KEYS = ['id', 'title', 'guidance'], ENTRY_KEYS = ['names', 'layer', 'kind', 'what', 'use', 'avoid', 'scales'], AVOID_KEYS = ['when', 'instead', 'why'];
    const SAID = { F: 'scales with F', viewport: 'scales with the viewport', fixed: 'fixed', none: 'not a length' };
    const TITLE = { geometry: 'Geometry', motion: 'Motion', materials: 'Materials' }; // materials (L-067): the colour system's group with what, use and scales, by its id
    const wantGuides = (gs) => Object.fromEntries(['geometry', 'motion', 'materials'].map((sys) => [sys, gs.filter((g) => (sys === 'materials' ? g.id === 'materials' : g.system === sys) && (g.guidance ?? []).length).map((g) => ({ id: g.id, title: g.title, entries: g.guidance }))]));
    const tick = (s) => `\`${s}\``;
    const lineOf = (e) => `- ${e.tokens.map(tick).join(', ')} (${e.layer}, ${SAID[e.scales]}): ${e.what} ${e.use}${(e.avoid ?? []).map((a) => ` Not for ${a.when}: ${tick(a.instead)}${a.why ? `; ${a.why}` : ''}.`).join('')}`;
    const avoidOf = (list) => JSON.stringify((list ?? []).map((a) => [a.when, a.instead, a.why ?? null]));
    const guideProblems = (cat, mdText, w) => {
      const out = [];
      for (const sys of ['geometry', 'motion', 'materials']) {
        const got = cat[sys];
        if (!Array.isArray(got)) { out.push(`kit/catalog.json has no ${sys} section`); continue; }
        if (got.map((g) => g.id).join() !== w[sys].map((g) => g.id).join()) out.push(`kit/catalog.json ${sys} lists ${got.map((g) => g.id).join(', ')}, expected ${w[sys].map((g) => g.id).join(', ')}`);
        for (const g of got) {
          for (const k of Object.keys(g)) if (!GROUP_KEYS.includes(k)) out.push(`kit/catalog.json ${sys}.${g.id}.${k}: a key outside the group's allow-list`);
          (g.guidance ?? []).forEach((e, i) => {
            for (const k of Object.keys(e)) if (!ENTRY_KEYS.includes(k)) out.push(`kit/catalog.json ${sys}.${g.id}.guidance.${i}.${k}: a key outside the entry's allow-list`);
            for (const a of e.avoid ?? []) for (const k of Object.keys(a)) if (!AVOID_KEYS.includes(k)) out.push(`kit/catalog.json ${sys}.${g.id}.guidance.${i}.avoid.${k}: a key outside the avoid's allow-list`);
          });
          const x = w[sys].find((y) => y.id === g.id);
          if (!x) continue;
          if (g.title !== x.title) out.push(`kit/catalog.json ${sys}.${g.id}: title ${g.title}, expected ${x.title}`);
          if ((g.guidance ?? []).length !== x.entries.length) out.push(`kit/catalog.json ${sys}.${g.id}: ${(g.guidance ?? []).length} entries, expected ${x.entries.length}`);
          for (const e of x.entries) {
            const h = (g.guidance ?? []).find((y) => (y.names ?? []).join() === e.tokens.join());
            if (!h) { out.push(`kit/catalog.json ${sys}.${g.id} lacks the entry ${e.tokens.join(', ')}`); continue; }
            for (const f of ['layer', 'kind', 'what', 'use', 'scales']) if (h[f] !== e[f]) out.push(`kit/catalog.json ${sys}.${g.id} ${e.tokens.join(', ')}: ${f} is not its manifest's`);
            if (avoidOf(h.avoid) !== avoidOf(e.avoid)) out.push(`kit/catalog.json ${sys}.${g.id} ${e.tokens.join(', ')}: avoid is not its manifest's`);
          }
        }
        const start = mdText.indexOf(`\n## ${TITLE[sys]}\n`);
        if (start < 0) { out.push(`kit/catalog.md has no ## ${TITLE[sys]} section`); continue; }
        const end = mdText.indexOf('\n## ', start + 1), part = mdText.slice(start, end < 0 ? mdText.length : end) + '\n';
        for (const x of w[sys]) {
          if (!part.includes(`\n${x.title} (\`${x.id}\`):\n`)) out.push(`kit/catalog.md's ## ${TITLE[sys]} has no line for the group ${x.id}`);
          for (const e of x.entries) if (!part.includes(`\n${lineOf(e)}\n`)) out.push(`kit/catalog.md's ## ${TITLE[sys]} lacks the line of ${e.tokens.join(', ')}`);
        }
        const lines = part.split('\n').filter((l) => l.startsWith('- ')).length, n = w[sys].reduce((s, x) => s + x.entries.length, 0);
        if (lines !== n) out.push(`kit/catalog.md's ## ${TITLE[sys]} has ${lines} entry lines, expected ${n}`);
      }
      return out;
    };
    const real = JSON.parse(json), w = wantGuides(groups), found = guideProblems(real, md, w);
    const count = (sys) => w[sys].reduce((s, x) => s + x.entries.length, 0);
    check(!found.length, `kit/catalog.json and kit/catalog.md: the geometry, motion and materials guidance, every entry of every group (${count('geometry')} geometry, ${count('motion')} motion, ${count('materials')} materials), each from its allow-list, equal a second derivation from the token manifests`, `${found.slice(0, 6).join('; ')}: guideCatalog in scripts/build/catalog.mjs and catalogText in scripts/build/catalog-text.mjs make them; run \`npm run build\``);
    const fx = (edit) => { const c = structuredClone(real); edit(c); return c; }, miss = [];
    const firstLine = lineOf(w.geometry[0].entries[0]);
    const cases = [
      ['a decision leaked into an entry', fx((c) => { c.geometry[0].guidance[0].decision = 'D35'; }), md, 'a key outside the entry\'s allow-list'],
      ['the manifest\'s tokens key leaked into an entry', fx((c) => { c.motion[0].guidance[0].tokens = c.motion[0].guidance[0].names; }), md, 'a key outside the entry\'s allow-list'],
      ['an entry dropped from the json', fx((c) => { c.geometry.at(-1).guidance.pop(); }), md, `lacks the entry`],
      ['a use changed in the json', fx((c) => { c.motion[0].guidance[0].use = 'Anywhere.'; }), md, 'use is not its manifest\'s'],
      ['the motion section gone from the json', fx((c) => { delete c.motion; }), md, 'kit/catalog.json has no motion section'],
      ['an entry\'s line dropped from the md', real, md.replace(`\n${firstLine}\n`, '\n'), `lacks the line of ${w.geometry[0].entries[0].tokens.join(', ')}`],
      ['the ## Motion section renamed', real, md.replace('\n## Motion\n', '\n## Movement\n'), 'kit/catalog.md has no ## Motion section'],
      ['the materials section gone from the json (L-067)', fx((c) => { delete c.materials; }), md, 'kit/catalog.json has no materials section'],
      ['a materials entry\'s line dropped from the md (L-067)', real, md.replace(`\n${lineOf(w.materials[0].entries[0])}\n`, '\n'), `lacks the line of ${w.materials[0].entries[0].tokens.join(', ')}`],
    ];
    for (const [what, c, text, wantText] of cases) if (!guideProblems(c, text, w).some((x) => x.includes(wantText))) miss.push(`${what} was not caught`);
    // and the derivation alone moved, the catalog untouched: an entry the manifests gain must be missed by the catalog
    const more = structuredClone(groups); more.find((g) => g.id === 'page').guidance.push({ tokens: ['--page-extra'], layer: 'semantic', kind: 'length', scales: 'F', what: 'x', use: 'y' });
    if (!guideProblems(real, md, wantGuides(more)).some((x) => x.includes('lacks the entry --page-extra'))) miss.push('an entry the manifests gain alone was not caught');
    check(!miss.length, `kit/catalog.json and kit/catalog.md guidance: a leaked decision, a leaked tokens key, a dropped entry, a changed use, a missing section (motion, materials), a dropped md line (geometry, materials), a renamed md section and an entry the manifests gain alone each fail (${cases.length + 1} fixtures)`, miss.join('; '));
  }
  for (const m of list) {
    // not a prop's note: a valueNote may say the same; not the hand-written `tokens` field's names, which the generated `reads` and `readBy` print (L-013), while the `tokens` key itself stays banned above
    const values = [...(m.behaviour ?? []), ...m.properties.map((x) => x.name), m.file, m.class];
    for (const v of values) for (const [name, text] of [['kit/catalog.md', md], ['kit/catalog.json', json]]) if (holds(text, v, m.file, m.class)) leaks.push(`${name} holds ${m.id}'s "${v.slice(0, 40)}"`);
  }
  leaks.push(...layerLeaks(json, md));
  {
    // the places of `within` are alternatives (validate.mjs: any one of them will do), so they are one sentence joined by "or": a line each reads as "only inside A" and "only inside B"
    const held = list.filter((m) => m.within?.length), bad = held.flatMap((m) => {
      const got = (md.split(`\n### ${m.tag}\n`)[1]?.split('\n### ')[0] ?? '').split('\n').filter((l) => l.startsWith('- Sits only inside '));
      return got.length === 1 && got[0] === `- Sits only inside ${m.within.map((w) => `\`${w}\``).join(' or ')}.` ? [] : [`${m.tag}: ${got.join(' ') || 'no line'}`];
    });
    check(held.some((m) => m.within.length > 1) && !bad.length, `kit/catalog.md: each component with a \`within\` says it in one line, its places joined by "or" (${held.length} components)`, `${bad.join('; ')}: the Inside list in scripts/build/catalog-text.mjs`);
  }
  check(!leaks.length, 'kit/catalog.md and kit/catalog.json hold no behaviour, notes, `tokens` field, properties, file, class or view of any manifest of any layer, and a note only on a prop (built in memory)', `${leaks.slice(0, 8).join('; ')}: catalogFrom in scripts/build/catalog.mjs emits from an allow-list; keep these out of it`);
}
{
  // The index (L-018, scripts/build/registries.mjs indexFrom): every registry entry once, in cascade and registry order. Derived here a second time from the registries as check read them, never from the index.
  /** The entries the registries name, as `{ key, layer, owner, id, name, m }`: token groups, components, patterns, then each block and shell after its private components (owner the owner's tag; name a tag, a pattern's selector or a group's title; m the registry's own manifest). */
  const registryList = (data) => {
    const out = [...data.tokens.map((g) => ({ key: `tokens-${g.id}`, layer: 'tokens', owner: null, id: g.id, name: g.title, m: g })), ...data.components.map((c) => ({ key: c.tag, layer: 'components', owner: null, id: c.id, name: c.tag, m: c })), ...data.patterns.map((r) => ({ key: `pattern-${r.id}`, layer: 'patterns', owner: null, id: r.id, name: r.selector, m: r }))];
    for (const [layer, own] of [['blocks', data.blocks], ['shells', data.shells]]) for (const b of own) {
      for (const c of data.private.find((x) => x.layer === layer && x.owner === b.id)?.list ?? []) out.push({ key: c.tag, layer: 'private', owner: b.tag, id: c.id, name: c.tag, m: c });
      out.push({ key: b.tag, layer, owner: null, id: b.id, name: b.tag, m: b });
    }
    return out;
  };
  /** What is wrong with an index against the registries' list, as `{ rule, text }`: missing, extra, duplicate, order, layer (and owner), pattern-key, and (L-022) an item's manifest, id or name not the registry's own: the catalog and the site are built from `m`. */
  const indexProblems = (idx, want) => {
    const out = [], got = idx.items.map((it) => it.key), exp = want.map((w) => w.key), n = (list, k) => list.filter((x) => x === k).length;
    for (const k of new Set(exp)) if (n(got, k) < n(exp, k)) out.push({ rule: 'missing', text: `the index lacks ${k}` });
    for (const k of new Set(got)) if (n(got, k) > n(exp, k)) out.push({ rule: 'extra', text: `the index lists ${k}, which no registry names${n(exp, k) ? ' that often' : ''}` });
    for (const k of new Set(got)) if (n(got, k) > 1) out.push({ rule: 'duplicate', text: `the index lists the key ${k} ${n(got, k)} times: a block, shell or private tag clashes with another entry's` });
    if (!out.length && got.join() !== exp.join()) out.push({ rule: 'order', text: `the index is out of registry order from ${got.find((k, i) => k !== exp[i])}` });
    for (const it of idx.items) {
      const w = want.find((x) => x.key === it.key);
      if (w && (it.layer !== w.layer || (it.owner ?? null) !== w.owner)) out.push({ rule: 'layer', text: `${it.key} is listed as ${it.layer}${it.owner ? ` of ${it.owner}` : ''}, where its registry makes it ${w.layer}${w.owner ? ` of ${w.owner}` : ''}` });
      if (it.layer === 'patterns' && it.key !== `pattern-${it.id}`) out.push({ rule: 'pattern-key', text: `the pattern ${it.id} is keyed ${it.key}, not pattern-${it.id}` });
      if (w && it.m !== w.m && !isDeepStrictEqual(it.m, w.m)) out.push({ rule: 'manifest', text: `${it.key} carries a manifest that is not its registry's own` });
      if (w && it.id !== w.id) out.push({ rule: 'id', text: `${it.key} has the id ${it.id}, where its registry's is ${w.id}` });
      if (w && it.name !== w.name) out.push({ rule: 'name', text: `${it.key} is named ${it.name}, where its registry makes it ${w.name}` });
    }
    return out;
  };
  const indexData = { ...layerData, tokens: groups };
  const want = registryList(indexData), real = S.derived.idx, found = indexProblems(real, want);
  check(!found.length, `the index lists every registry entry once, in registry order, each with its registry's own manifest, id and name (${real.items.length} entries: ${['tokens', 'components', 'patterns', 'blocks', 'shells', 'private'].map((l) => `${real.items.filter((it) => it.layer === l).length} ${l}`).join(', ')})`, `${found.slice(0, 6).map((p) => p.text).join('; ')}: indexFrom in scripts/build/registries.mjs builds it from the registries`);
  // the fixtures: each mutates the index alone with the derivation untouched, or the derivation alone with the index untouched
  const miss = [], expect = (name, idx, list, rule) => { if (!indexProblems(idx, list).some((p) => p.rule === rule)) miss.push(`${name} was not caught by the ${rule} rule`); };
  const lastPattern = real.items.findLastIndex((it) => it.layer === 'patterns');
  expect('an entry dropped from the index', { items: real.items.filter((_, i) => i !== lastPattern) }, want, 'missing');
  expect('an entry dropped from the registries, the index untouched', real, want.filter((w) => w.key !== want.findLast((x) => x.layer === 'blocks')?.key), 'extra');
  expect('a private component listed as public', { items: real.items.map((it) => (it.layer === 'private' ? { ...it, layer: 'components', owner: null } : it)) }, want, 'layer');
  const clash = { ...indexData, blocks: [...indexData.blocks, { ...indexData.blocks[0], id: 'clash', tag: indexData.components[0].tag }] };
  expect('a block whose tag clashes with a component\'s', indexFrom(clash), want, 'duplicate');
  expect('a clashing block in the registries, the index untouched', real, registryList(clash), 'missing');
  expect('a pattern keyed by a tag', { items: real.items.map((it) => (it.layer === 'patterns' && it.key === 'pattern-dialog' ? { ...it, key: it.m.element } : it)) }, want, 'pattern-key');
  const [a, b] = [real.items.findIndex((it) => it.layer === 'components'), real.items.findIndex((it) => it.layer === 'components') + 1];
  expect('two components swapped', { items: real.items.map((it, i) => (i === a ? real.items[b] : i === b ? real.items[a] : it)) }, want, 'order');
  // L-022: the index mutated alone, on a component (a pattern's wrong id would also trip pattern-key): another manifest (one prop default changed), a wrong id, a wrong name
  const onFirst = (f) => ({ items: real.items.map((it, i) => (i === a ? f(it) : it)) });
  expect('a component carrying another manifest (one default changed)', onFirst((it) => ({ ...it, m: { ...it.m, props: it.m.props.map((p, j) => (j === 0 ? { ...p, default: `${p.default ?? ''}-other` } : p)) } })), want, 'manifest');
  expect('a component with a wrong id', onFirst((it) => ({ ...it, id: real.items[b].id })), want, 'id');
  expect('a component with a wrong name', onFirst((it) => ({ ...it, name: real.items[b].name })), want, 'name');
  check(!miss.length, 'the index fixtures: an entry dropped from the index, one dropped from the registries, a private component listed as public, a block whose tag clashes with a component\'s (in the index, and in the registries alone), a pattern keyed by a tag, two components swapped, a component carrying another manifest, one with a wrong id and one with a wrong name each fail (10 fixtures)', miss.join('; '));
}
{
  // Which element reads which token (L-013): kit/catalog.json's `reads` and `readBy` come from readsFrom in scripts/build/reads.mjs, a scanner. Derived here a second time from the stylesheets by this file's own var() reader, after comments and strings are cut.
  const stripStrings = (css) => css.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, '""');
  const reader = (css) => [...new Set(varCalls(stripStrings(stripComments(css))).map((v) => v.name).filter((n) => /^--[\w-]+$/.test(n)))];
  const system = new Set([...allTokens, '--font-mono']);
  const guided = new Set(groups.flatMap((g) => (g.guidance ?? []).flatMap((e) => e.tokens)));
  const layerOf = { components: 'components', blocks: 'blocks', shells: 'shells' };
  /** The second derivation: `{ reads: { layer: { name: Set } }, readBy: { token: { layer: Set } } }` from the files, a private component's reads counted to its owner. */
  const derive = async (texts) => {
    const els = elementsFrom(layerData), reads = { components: {}, patterns: {}, blocks: {}, shells: {} };
    const add = (layer, name, files) => { const s = (reads[layer][name] ??= new Set()); for (const f of files) for (const n of reader(texts(f))) if (system.has(n)) s.add(n); };
    for (const e of els) {
      if (e.layer === 'private') { const [layer, id] = e.owner.split('/'); add(layer, els.find((o) => o.layer === layer && o.id === id).tag, e.css); }
      else add(layerOf[e.layer], e.tag, e.css);
    }
    for (const r of patternItemsFrom(layerData.patterns)) add('patterns', r.id, r.css);
    const readBy = {};
    for (const t of system) {
      const by = Object.fromEntries(Object.keys(reads).map((l) => [l, new Set(Object.keys(reads[l]).filter((k) => reads[l][k].has(t)))]));
      if (guided.has(t) || Object.values(by).some((s) => s.size)) readBy[t] = by;
    }
    return { reads, readBy };
  };
  /** What differs between a catalog's generated lists and the derivation, as sets (the order is the generator's). */
  const readsProblems = (cat, want) => {
    const out = [], diff = (where, got, exp) => { const g = new Set(got ?? []); const miss = [...exp].filter((x) => !g.has(x)), extra = [...g].filter((x) => !exp.has(x)); if (miss.length || extra.length) out.push(`${where}:${miss.length ? ` lacks ${miss.join(', ')}` : ''}${extra.length ? ` has ${extra.join(', ')}, which its stylesheets do not read` : ''}`); };
    for (const c of cat.components) diff(`${c.tag} reads`, c.reads, want.reads.components[c.tag] ?? new Set());
    for (const t of new Set([...Object.keys(cat.readBy ?? {}), ...Object.keys(want.readBy)])) {
      if (!want.readBy[t]) { out.push(`readBy lists ${t}, which nothing reads and no guidance names`); continue; }
      if (!cat.readBy?.[t]) { out.push(`readBy lacks ${t}`); continue; }
      for (const l of Object.keys(want.reads)) diff(`readBy ${t} ${l}`, cat.readBy[t][l], want.readBy[t][l]);
    }
    return out;
  };
  const texts = new Map();
  for (const e of [...elementsFrom(layerData), ...patternItemsFrom(layerData.patterns)]) for (const f of e.css) if (!texts.has(f)) texts.set(f, await read(f).catch(() => ''));
  const want = await derive((f) => texts.get(f));
  const found = readsProblems(kitCatalog, want);
  const count = Object.keys(kitCatalog.readBy ?? {}).length, pairs = Object.values(kitCatalog.readBy ?? {}).reduce((n, by) => n + Object.values(by).flat().length, 0);
  check(!found.length, `kit/catalog.json: every component's \`reads\` and the reverse index \`readBy\` equal a second derivation from the stylesheets (${count} tokens, ${pairs} reads by components, patterns, blocks and shells)`, `${found.slice(0, 6).join('; ')}${found.length > 6 ? `; and ${found.length - 6} more` : ''}. readsFrom and cssReads in scripts/build/reads.mjs make them; run \`npm run build\``);
  // the fixtures: each form of a read, both readers; a read in a comment or a string, and a declaration, are no read; a read dropped from the index fails
  const forms = [['VAR(--control-slot)', true], ['var(\n  --control-slot )', true], ['var( /* c */ --control-slot)', true], ['var(--x, var(--control-slot, 1em))', true], ['/* var(--control-slot) */', false], ['content: "var(--control-slot)"', false], ["content: 'a\\' var(--control-slot)'", false], ['--control-slot: 1px', false], ['--x: var(--slotted)', false]];
  const miss = [];
  for (const [css, reads] of forms) for (const [who, fn] of [['cssReads', cssReads], ['the second reader', reader]]) if (fn(`a { ${css}; }`).includes('--control-slot') !== reads) miss.push(`${who} ${reads ? 'misses' : 'counts'} ${JSON.stringify(css)}`);
  const dropped = structuredClone(kitCatalog);
  const victim = Object.keys(dropped.readBy).find((t) => dropped.readBy[t].components.length);
  if (victim) { const tag = dropped.readBy[victim].components.shift(); dropped.components.find((c) => c.tag === tag).reads = dropped.components.find((c) => c.tag === tag).reads.filter((x) => x !== victim); }
  if (!victim || !readsProblems(dropped, want).some((p) => p.includes(`lacks ${victim}`))) miss.push('a read dropped from readBy and from its component\'s reads was not found');
  // readBy only, with every component's reads untouched: a pattern listed under a token it does not read, and a block dropped from one it reads (L-017)
  const wrong = structuredClone(kitCatalog), pats = Object.keys(want.reads.patterns);
  const wt = Object.keys(wrong.readBy).find((t) => pats.some((p) => !want.readBy[t].patterns.has(p))), wp = wt && pats.find((p) => !want.readBy[wt].patterns.has(p));
  if (wt) wrong.readBy[wt].patterns.push(wp);
  if (!wt || !readsProblems(wrong, want).some((p) => p.startsWith(`readBy ${wt} patterns:`) && p.includes(`has ${wp}`))) miss.push(`a pattern listed in readBy under a token it does not read was not found (${wt} ${wp})`);
  const noBlock = structuredClone(kitCatalog), bt = Object.keys(noBlock.readBy).find((t) => noBlock.readBy[t].blocks?.length);
  const bb = bt && noBlock.readBy[bt].blocks.shift();
  if (!bt || !readsProblems(noBlock, want).some((p) => p.startsWith(`readBy ${bt} blocks:`) && p.includes(`lacks ${bb}`))) miss.push(`a block dropped from readBy only was not found (${bt} ${bb})`);
  // an escape outside a string: the escaped quote opens no string, so the read after it counts (cssReads only: the second reader's string cut takes that quote for one)
  if (!cssReads('a\\"b { inline-size: var(--control-slot); content: "x"; }').includes('--control-slot')) miss.push('cssReads took an escaped quote outside a string for the start of one and missed the read after it');
  const commented = await derive((f) => (f === 'kit/components/button/button.css' ? `${texts.get(f)}\n/* var(--layout-measure) */ a { content: "var(--layout-measure)"; }` : texts.get(f)));
  if (readsProblems(kitCatalog, commented).length) miss.push('the second derivation counted a read in a comment or a string');
  const extra = await derive((f) => (f === 'kit/components/button/button.css' ? `${texts.get(f)}\nui-button { inline-size: var(--layout-measure); }` : texts.get(f)));
  if (!readsProblems(kitCatalog, extra).some((p) => p.includes('ui-button reads: lacks --layout-measure'))) miss.push('a new read in a stylesheet was not found missing from the catalog');
  check(!miss.length, `kit/catalog.json reads: both readers take each form and skip a comment, a string and a declaration, an escape outside a string, and the comparison catches a dropped read, a new one, a wrong pattern and a dropped block in readBy only (${forms.length * 2 + 6} fixtures)`, miss.join('; '));
  // Not relied on: the query table of the type-roles lane is a record of one day, not a source. No generator or check names it.
  const needle = ['docs', 'loops', 'type-roles'].join('/');
  const names = (text) => text.includes(needle);
  const sources = ['scripts/build/', 'scripts/build.mjs', 'scripts/check.mjs', 'scripts/site-check.mjs', 'site/pages.mjs', 'site/copy.mjs', 'site/site.js'];
  const reliers = [];
  const joined = async (paths) => (await Promise.all(paths.map((p) => read(p).catch(() => '')))).join('\n'); // a folder is every module in it
  for (const f of sources) if (names(f === 'scripts/check.mjs' ? await joined(await checkSources()) : f === 'scripts/build/' ? await joined(await buildSources()) : await read(f).catch(() => ''))) reliers.push(f);
  check(!reliers.length && names(`const t = await read('${needle}/result.md');`), `kit/catalog.json reads: no generator or check names ${needle}, whose query table the index replaces (${sources.length} files)`, reliers.length ? `${reliers.join(', ')} names it: derive the reads from the stylesheets (readsFrom in scripts/build/reads.mjs)` : 'the rule no longer sees a read of that file in a fixture');
}
{
  try {
    const bundle = await jigBundle();
    const have = new Set(bundle.ids);
    const src = await read('jig/jig.src.html');
    const inSrc = elementsFrom(layerData).filter((c) => new RegExp(`(?<![\\w-])${c.tag}(?![\\w-])`).test(src));
    // and the tags the class of each block or shell on the page writes as markup into it (the canvas of block-jig), read from its strings
    const written = [];
    for (const b of inSrc.filter((c) => c.layer === 'blocks' || c.layer === 'shells')) { const vw = b.layer === 'blocks' ? layerData.blocks.find((x) => x.tag === b.tag)?.view : undefined; written.push(...await tagsWritten(await read(b.file)), ...(typeof vw === 'string' ? await tagsWritten(await read(`${b.file.slice(0, b.file.lastIndexOf('/'))}/${vw}`)) : [])); }
    const used = elementsFrom(layerData).filter((c) => inSrc.includes(c) || written.includes(c.tag));
    const missing = used.filter((c) => !have.has(c.key)).map((c) => c.tag);
    const unknown = written.filter((t) => !elementsFrom(layerData).some((c) => c.tag === t));
    const exported = bundle.exports.includes('registerIcons');
    check(!missing.length && !unknown.length && exported, 'jig/kit.js defines every ui-* tag jig/jig.src.html uses and kit/blocks/jig/jig.js and jig.view.js write', missing.length || unknown.length ? `the jig's bundle has no define file for ${[...missing, ...unknown].join(', ')}${unknown.length ? ` (${unknown.join(', ')}: no registry holds it)` : ''}: add the component to the block's uses and its define file to the block's define file, or a page's own to jig/kit.js (a comment does not import)` : "jig/kit.js does not export registerIcons: add export { registerIcons } from '../kit/components/icon/icon.js';");
  } catch (error) { check(false, 'jig/kit.js defines every ui-* tag jig/jig.src.html uses and kit/blocks/jig/jig.js and jig.view.js write', `the bundle does not build: ${error.message}`); }
}
// tagsWritten sees a tag handed to h(, createElement( or createElementNS( (J2, D128), and a querySelector string is no write; each fixture is read through the function the jig line above uses.
{
  const cases = [
    ['h(\'ui-select\') is a write', "h('ui-select', null)", ['ui-select']],
    ['createElement("ui-input") is a write', 'const e = document.createElement("ui-input");', ['ui-input']],
    ['createElementNS(ns, "block-x") is a write of its second argument', 'doc.createElementNS("http://www.w3.org/1999/xhtml", "block-composer")', ['block-composer']],
    ['a comment and a querySelector string write nothing', "// h('ui-tabs')\nel.querySelector('ui-button'); el.matches(\"ui-select\"); x.h('ui-card'); createElement(tag)", []],
    ['a native tag is no kit tag', "h('div'); createElement('span')", []],
  ];
  const bad = [];
  for (const [name, code, want] of cases) { const got = await tagsWritten(code); if (got.join() !== want.join()) bad.push(`${name}: got [${got}], wanted [${want}]`); }
  check(!bad.length, `the tags a script writes include a literal tag of h(, createElement( and createElementNS(, and no selector string (${cases.length} fixtures)`, bad.join(' | '));
}
// One binding core (J3, D128): kit/core/html.js and kit/core/jsx.js reach the DOM only through kit/core/bind.js, so the two template forms cannot bind differently. Read from esbuild's printed code (comments gone):
// neither calls (as a method) setAttribute(, toggleAttribute(, addEventListener(, moveBefore( or insertBefore(, nor removeAttribute( but html.js's compile step, which strips the placeholder attribute it just parsed (removeAttribute(attribute.name)); both import bind.js.
{
  const FORBIDDEN = /\.(setAttribute|toggleAttribute|addEventListener|moveBefore|insertBefore)\(|\.(removeAttribute)\((?!attribute\.name\))/g;
  const coreWrites = async (code) => [...new Set([...(await minifiedOf(code)).matchAll(FORBIDDEN)].map((m) => `${m[1] ?? m[2]}(`))];
  const real = {};
  for (const file of ['kit/core/html.js', 'kit/core/jsx.js']) real[file] = { writes: await coreWrites((await read(file)) ?? ''), imports: await specifiersOf((await read(file)) ?? '', file) };
  const problems = [];
  for (const [file, r] of Object.entries(real)) {
    if (r.writes.length) problems.push(`${file} calls ${r.writes.join(' ')} itself: write the DOM through a helper of kit/core/bind.js`);
    if (!r.imports.includes('./bind.js')) problems.push(`${file} does not import ./bind.js`);
  }
  const html = (await read('kit/core/html.js')) ?? '';
  const mutants = [['setAttribute(', 'el.setAttribute("a", v);'], ['removeAttribute(', 'el.removeAttribute("a");'], ['toggleAttribute(', 'el.toggleAttribute("a", v);'], ['addEventListener(', 'el.addEventListener("click", h);'], ['moveBefore(', 'parent.moveBefore(n, ref);'], ['insertBefore(', 'parent.insertBefore(n, ref);']];
  const missed = [];
  for (const [call, add] of mutants) if (!(await coreWrites(html + '\n' + add)).includes(call)) missed.push(call);
  if (await coreWrites(html + "\n// el.setAttribute('a', 1)\nconst s = 'x';") .then((w) => w.length !== real['kit/core/html.js'].writes.length)) missed.push('a comment counted');
  check(!problems.length && !missed.length, `kit/core/html.js and kit/core/jsx.js write the DOM only through kit/core/bind.js (six calls, each red on a copy that adds it)`, [...problems, ...missed.map((c) => `the line does not see ${c} added to a copy of html.js`)].join(' | '));
}
// The jig is on the kit's palette (L-056, D69's "The jig uses the kit's palette"): its source writes no colour of its own (a hex, rgb(), hsl(), oklch() or a named colour beside a colour property), and its build inlines tokens/tokens.color.css,
// so it follows the palette and the scheme. Comments are stripped first; the fixtures hold a hex, an upper-case and a spaced function, a named colour, and one inside a comment that must pass.
{
  // The CSS named colours (CSS Color 4, section 6.1), the words a shorthand may hide a colour of its own in.
  const NAMED_COLOURS = new Set('aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen'.split(' '));
  const jigColours = (src) => {
    const css = stripComments([...src.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n'));
    const out = [];
    for (const m of css.matchAll(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\s*\(/gi)) out.push(m[0]);
    // Every word of a colour-taking value, a shorthand's too (`border: 1px solid red`), against the CSS named colours; a word inside a dashed name (`--color-red`) is no word.
    for (const m of css.matchAll(/(?:^|[;{\s])(?:color|background(?:-color)?|border(?:-[a-z]+)*|outline(?:-color)?|(?:box|text)-shadow|text-decoration(?:-color)?|column-rule(?:-color)?|fill|stroke|caret-color|accent-color)\s*:([^;{}]*)/gim))
      for (const w of m[1].matchAll(/(?<![-\w])[a-z]+(?![-\w(])/gi)) if (NAMED_COLOURS.has(w[0].toLowerCase())) out.push(w[0]);
    return out;
  };
  const src = await read('jig/jig.src.html');
  const found = jigColours(src);
  check(!found.length && /\/\*TOKENS:color\*\//.test(src), 'jig/jig.src.html writes no colour of its own and inlines the kit\'s colour tokens (/*TOKENS:color*/)', `${found.length ? `colours: ${[...new Set(found)].join(', ')}; read the kit's roles instead (var(--color-mid), var(--color-ink) …, tokens/color/color.css)` : ''}${/\/\*TOKENS:color\*\//.test(src) ? '' : ' no /*TOKENS:color*/ mark: jigHtml in scripts/build/pages.mjs fills it with tokens/tokens.color.css'}`);
  const wrap = (css) => `<style>${css}</style>`;
  // A named colour anywhere in a shorthand's value, not only its first word; the sound forms beside them (a style keyword, a token, a gradient of tokens) pass.
  const named = ['a { border: 1px solid red; }', 'a { border-bottom: var(--control-border) dashed Navy; }', 'a { outline: 2px solid white; }', 'a { box-shadow: inset 0 0 0 1px black; }', 'a { background: var(--x) no-repeat teal; }', 'a { text-decoration: underline dotted gray; }'];
  const sound = '/* #fff */ a { color: var(--color-ink); background: transparent; } b { background: linear-gradient(var(--color-line), var(--color-line)); } c { border: var(--control-border) solid var(--color-line); outline: none; box-shadow: inset 0 0 0 var(--control-border) var(--color-line-red, currentColor); background: var(--color-over-1) no-repeat center; }';
  const missed = [':root { --paper: #dfe1ea; }', 'a { color: RGB (1 2 3); }', 'a { background: white; }', 'a { fill: OKLCH(0.5 0.1 200); }', ...named].filter((c) => !jigColours(wrap(c)).length), passed = jigColours(wrap(sound));
  check(!missed.length && !passed.length, 'the jig colour line catches a hex, an upper-case and a spaced colour function and a named colour, also as any word of a shorthand (border, outline, box-shadow, background, text-decoration), and passes one in a comment, a style keyword and a token', `jigColours in scripts/check/generated.mjs${missed.length ? `; missed: ${missed.join(' | ')}` : ''}${passed.length ? `; flagged in sound CSS: ${passed.join(', ')}` : ''}`);
}
}
