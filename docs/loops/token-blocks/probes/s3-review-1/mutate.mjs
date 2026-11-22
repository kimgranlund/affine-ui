// Usage: node mutate.mjs <worktree> <mutation> [<mutation>…]
// Edits the WORKING TREE of the given worktree; restore with `git -C <worktree> checkout -- .`
// Every edit asserts that its target text was found, so a mutation that did nothing throws.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const [tree, ...names] = process.argv.slice(2);
if (!tree || !names.length) { console.log('usage: node mutate.mjs <worktree> <mutation>…'); process.exit(2); }
const edit = (file, from, to) => {
  const path = join(tree, file), text = readFileSync(path, 'utf8');
  if (!text.includes(from)) throw new Error(`${file}: target not found: ${from.slice(0, 80)}`);
  writeFileSync(path, text.replace(from, () => to));
};
const CHECK = 'scripts/check.mjs';
const PAGE_START = "const now = () => performance.now();";
const M = {
  // prints wall time of the kit part, the pages part and the reach part, and each component's sums (ms) as the evaluate returned them
  timing() {
    edit(CHECK, "    let page = await context.newPage();\n    let errors = [];", "    const T0 = Date.now();\n    let page = await context.newPage();\n    let errors = [];");
    edit(CHECK, "    const kitEnd = await bounded(kitPart, SUITE_BOUND_MS);", "    const kitEnd = await bounded(kitPart, SUITE_BOUND_MS);\n    console.log(`time  ${name}: kit part ${((Date.now() - T0) / 1000).toFixed(1)}s`); const T1 = Date.now();");
    edit(CHECK, "    reach: if (!abandoned) {", "    console.log(`time  ${name}: pages part ${((Date.now() - T1) / 1000).toFixed(1)}s`); const T2 = Date.now();\n    reach: if (!abandoned) {");
    edit(CHECK, "        reachOf.push({ c, block, res });", "        reachOf.push({ c, block, res });\n        console.log(`time  ${name}: reach ${c.id} cases ${res.cases} waits ${res.ms?.waits.toFixed(0)} inline ${res.ms?.inline.toFixed(0)} wrap ${res.ms?.wrap.toFixed(0)} predictor ${(res.ms?.waits + 2 * res.ms?.inline).toFixed(0)}`);");
    edit(CHECK, "      await rp.close();\n    }", "      await rp.close();\n      console.log(`time  ${name}: reach part ${((Date.now() - T2) / 1000).toFixed(1)}s`);\n    }");
  },
  // the plan's first break: --button-fg no longer feeds color
  'button-fg'() { edit('kit/components/button/button.css', 'color: var(--button-fg);', 'color: inherit;'); },
  // the plan's second break: the bare tag no longer declares --stack-gap
  'stack-gap'() { edit('kit/components/stack/stack.css', '--stack-gap: var(--group-gap, 1.1875em); ', ''); },
  // the plan's fourth break: one case (ui-card, default) whose host padding grows on a 0 ms interval
  // PROBE_CASE="<id>|<case name>" picks another case, e.g. "select|default · open"
  interval() { const [id, kase] = (process.env.PROBE_CASE ?? 'card|default').split('|'); edit(CHECK, "document.body.append(host);\n", `document.body.append(host);\n              if (c.id === ${JSON.stringify(id)} && k.name === ${JSON.stringify(kase)}) { let pad = 0; const iv = setInterval(() => { host.style.padding = \`\${++pad}px\`; }, 0); setTimeout(() => clearInterval(iv), 5000); }\n`); },
  // the plan's third break: measuring ui-join never resolves
  'hang-join'() { edit(CHECK, PAGE_START, PAGE_START + "\n            if (c.id === 'join') await new Promise(() => {});"); },
  // three other ways to fail, one per engine: Chromium hangs inside a driver after its key was sent (ui-slider), Firefox spins at ui-join, WebKit throws in the page at ui-join
  variants() {
    edit(CHECK, PAGE_START, PAGE_START + "\n            const ua = navigator.userAgent, engine = /Firefox/.test(ua) ? 'firefox' : /Chrome/.test(ua) ? 'chromium' : 'webkit';\n            if (engine === 'chromium' && c.id === 'slider') window.__hangAfterDrive = true;\n            if (engine === 'firefox' && c.id === 'join') { for (;;) { /* spin */ } }\n            if (engine === 'webkit' && c.id === 'join') throw new Error('probe: thrown in the page');");
    edit('kit/test/cases.js', "  await drive([{ press: 'Tab' }]);\n", "  await drive([{ press: 'Tab' }]);\n  if (globalThis.__hangAfterDrive) await new Promise(() => {});\n");
  },
  // a define file that does not exist: the reach page never sets reachReady
  noload() { edit(CHECK, "body: `${list.map(", "body: `import '/kit/components/nope/nope.define.js';\\n${list.map("); },
  // S4 simulated: ui-stack converted to a token block, with one block name nothing reads; ui-card given the marker and nothing else
  s4sim() {
    edit('kit/components/stack/stack.css', "  ui-stack { --stack-gap: var(--group-gap, 1.1875em); display: flex; flex-direction: column; gap: var(--stack-gap); min-width: 0; }",
      "  /* tokens */\n  ui-stack {\n    --_stack-gap: var(--stack-gap, var(--group-gap, 1.1875em));\n    --_stack-unused: var(--stack-unused, 1px);\n  }\n  ui-stack { display: flex; flex-direction: column; gap: var(--_stack-gap); min-width: 0; }");
    for (const [a, b] of [['[row] { --stack-gap: var(--row-gap, 0.875em);', '[row] { gap: var(--row-gap, 0.875em);'], ['[gap="field"] { --stack-gap:', '[gap="field"] { gap:'], ['[gap="row"] { --stack-gap:', '[gap="row"] { gap:'], ['[gap="surface"] { --stack-gap:', '[gap="surface"] { gap:'], ['[gap="section"] { --stack-gap:', '[gap="section"] { gap:'], ['[gap="page"] { --stack-gap:', '[gap="page"] { gap:']]) edit('kit/components/stack/stack.css', a, b);
    edit('kit/components/stack/stack.manifest.ts', "  properties: [\n", "  properties: [\n    { name: \"--stack-unused\", default: \"1px\", note: \"probe\" },\n");
    edit('kit/components/card/card.css', "@layer kit {\n", "@layer kit {\n  /* tokens */\n");
  },
  // the step-4 branch "the second snapshot differs from the base": unsetting --join-overlap does nothing
  'no-unset'() { edit(CHECK, "const unset = (list) => list.forEach((p) => el.style.removeProperty(p.name));", "const unset = (list) => list.forEach((p) => { if (p.name !== '--join-overlap') el.style.removeProperty(p.name); });"); },
  // the demo and the jig part throws at once: the reach lines must not run for that engine
  'pages-throw'() { edit(CHECK, "    const pagesPart = (async () => {\n", "    const pagesPart = (async () => {\n    throw new Error('probe: the pages part throws');\n"); },
  // a driver that does nothing: Tab is never pressed
  'no-tab'() { edit('kit/test/cases.js', "  await drive([{ press: 'Tab' }]);\n", "  await drive([]);\n"); },
};
for (const n of names) { if (!M[n]) throw new Error(`unknown mutation ${n}; known: ${Object.keys(M).join(', ')}`); M[n](); console.log(`mutated: ${n}`); }
