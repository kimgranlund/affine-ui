// check.mjs's section "compose": run(S) is called by scripts/check.mjs in the order the sections print.
// compose/ is the command kernel (compose/CONTEXT.md): its rules are Node tests, each with a negative control, one file per group of parts.
import { spawnSync } from 'node:child_process';
import { readdir } from 'node:fs/promises';
import { at } from '../fs.mjs';
import { section, check } from './shared.mjs';

/** What each test file holds, as its check line says it. A file under compose/test/ that this list lacks fails the section, so a new group cannot go unrun. */
const FILES = {
  'kernel.test.mjs': 'the kernel (every op returns a new document and its inverse, a step is data, ids hold, only ops.js writes, the gate reads the kit\'s validator, print, diff, tokens)',
  'session.test.mjs': 'the session (every line parses and prints from one table, one transaction per line with its reason, the policy table, plans keep nothing, the script replays to the same digest, outcomes, describe\'s budget, pipes)',
  'import.test.mjs': 'import (a whole page as a screen: the repo\'s example pages pass the check, what a document may not hold is left out and named, the script replays without the page, only the CLI reads a file)',
  'module.test.mjs': 'export as=module (the module draws what print writes for every state of the recorded scripts and for every kind of hole; live data, keyed rows, mount and update, flows, what it loads, what it refuses)',
  'registry.test.mjs': 'compose/registry.json (every command and primitive step of the table and OPS, in order, field for field, with both hashes; a row added and not built is a fault)',
  'api.test.mjs': 'compose/api.js (generated from the registry: one function per command and a command per function, a call returns what its compose line returns for every command\'s example, a refusal returns, TypeScript finds the wrong calls)',
  'doors.test.mjs': 'the doors (the CLI and the MCP server hold no rule, both protocol eras, the file replays to its digest)',
  'preview.test.mjs': 'the preview door (every screen in every state as its export line\'s page, the last change and the validator, a change through another door sent on /events, nothing written, only /tokens/ and /kit/ served and never above them)',
  'chat.test.mjs': 'the chat (the model loop against a stand-in API: the edit lands as the agent\'s with its why, the policy and the gate hold, a refusal and an API error, one message at a time; the terminal and the page: /lines are the person\'s, another origin or a non-JSON body refused, the key in no response)',
  'parity.test.mjs': 'C1 parity (the checkout script through the CLI, the MCP server and the JS API at the same digest after every line, the same refusals with the same teaching, an agent\'s screen removal a proposal in each; a misspelt argument and a door with no gate turn it red)',
};

export default async function run() {
section('compose');
const found = (await readdir(at('compose/test'))).filter((f) => f.endsWith('.test.mjs')).sort();
check(JSON.stringify(found) === JSON.stringify(Object.keys(FILES).sort()), 'compose: every test file under compose/test/ is run by this section', `on disk: ${found.join(', ')}; listed: ${Object.keys(FILES).join(', ')}`);
for (const [file, what] of Object.entries(FILES)) {
  const r = spawnSync(process.execPath, ['--test', '--test-reporter=tap', at(`compose/test/${file}`)], { encoding: 'utf8', timeout: 300000 }); // a test that hangs fails the line, never the check
  const passed = Number(/^# pass (\d+)/m.exec(r.stdout)?.[1] ?? 0);
  check(r.status === 0 && passed > 0, `compose: ${what} (Node tests)`, r.stdout.split('\n').filter((l) => /^not ok/.test(l)).join(' | ') || r.stderr.slice(0, 300) || 'no test ran');
}
// The browser lines' own route (scripts/check/compose-pages.mjs `rewrite`): a dropped socket once ended the whole check (PR 34).
const route = spawnSync(process.execPath, ['--test', '--test-reporter=tap', at('scripts/test/compose-route.test.mjs')], { encoding: 'utf8', timeout: 60000 });
const routed = Number(/^# pass (\d+)/m.exec(route.stdout)?.[1] ?? 0);
check(route.status === 0 && routed > 0, `compose: the pages' route that rewrites a served file fetches again after a dropped connection, and one that stays dropped is a fault of its page, never a throw that ends the check (${routed} Node tests)`, route.stdout.split('\n').filter((l) => /^not ok/.test(l)).join(' | ') || route.stderr.slice(0, 300) || 'no test ran');
}
