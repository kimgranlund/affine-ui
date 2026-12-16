// compose/registry.json (the Compose pure-function API spec, step 2): the build's copy of the command table and OPS as data, the third reader of the rows after describe
// and the MCP tool list. It is generated (D63), so `npm run build` (or the check, which builds first) writes it before this file runs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TABLE, tableHash } from '../session.js';
import { OPS, registryHash } from '../ops.js';
import { registryFaults } from './rules.mjs';

const text = (() => { try { return readFileSync(new URL('../registry.json', import.meta.url), 'utf8'); } catch { return null; } })();
const reg = text === null ? null : JSON.parse(text);
const hashes = { tableHash: tableHash(), opsHash: registryHash() };

test('compose/registry.json is built: run npm run build', () => { assert.notEqual(text, null, 'compose/registry.json is missing: npm run build writes it'); });
test('the registry is the table and OPS: every command and primitive step, in order, each field equal, both hashes the session\'s', () => {
  assert.deepEqual(registryFaults(reg, TABLE, OPS, hashes), []);
  assert.equal(reg.package, '@affine-ui/compose'); assert.equal(reg.schema, 1);
  assert.equal(reg.version, JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).version);
  assert.ok(reg.commands.length > 40 && reg.ops.length > 15);
  for (const c of reg.commands) for (const f of ['compile', 'run', 'from']) assert.ok(!(f in c), `${c.name} carries ${f}: code stays in the table`);
});
test('the rule bites: a row the build did not write, a changed spelling, a dropped op field and a stale hash are each a fault', () => {
  const cut = (/** @type {(r: any) => void} */ fn) => { const r = structuredClone(reg); fn(r); return registryFaults(r, TABLE, OPS, hashes); };
  const has = (/** @type {string[]} */ faults, /** @type {RegExp} */ re) => faults.some((f) => re.test(f));
  assert.ok(has(cut((r) => { r.commands = r.commands.filter((/** @type {any} */ c) => c.name !== 'wrap'); }), /not the table's rows in order: wrap/), 'a missing command');
  assert.ok(has(cut((r) => { r.commands.reverse(); }), /not the table's rows in order/), 'commands out of order');
  assert.ok(has(cut((r) => { r.commands[0].params[1].kind = 'word'; }), /^add: params/), 'a changed param kind');
  assert.ok(has(cut((r) => { delete r.commands.find((/** @type {any} */ c) => c.name === 'state set').flags; }), /^state set: flags/), 'a dropped flag');
  assert.ok(has(cut((r) => { delete r.ops[0].args; }), /the step insertTree: args/), 'a dropped op schema');
  assert.ok(has(cut((r) => { r.ops.pop(); }), /not OPS in order/), 'a missing op');
  assert.ok(has(cut((r) => { r.tableHash = '0'; }), /tableHash/), 'a stale table hash');
  const extra = [...TABLE, { name: 'zap', words: ['zap'], effect: 'read', summary: 'z', example: 'zap' }];
  assert.ok(registryFaults(reg, extra, OPS, hashes).some((f) => /zap/.test(f)), 'a row added to the table and not built');
});
