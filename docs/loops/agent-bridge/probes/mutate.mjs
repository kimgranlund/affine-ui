// Usage: node mutate.mjs <worktree>
// Breaks one guard of kit/core/agent.js at a time, runs `node scripts/check.mjs --only agent`, prints which test lines fail, restores the file with git.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
const worktree = process.argv[2];
if (!worktree) { console.error('usage: node mutate.mjs <worktree>'); process.exit(2); }
const file = path.join(worktree, 'kit/core/agent.js');
const M = [
  ['M1 scan: hidden subtree not rejected', "(/** @type {Element} */ (node).hasAttribute('data-agent-hidden') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT)", 'NodeFilter.FILTER_ACCEPT'],
  ['M2 onPage: a known ref inside hidden is acted on', 'el.isConnected && root.contains(el) && !isHidden(el);', 'el.isConnected && root.contains(el);'],
  ['M3 subscribe: hidden elements reported', '|| !root.contains(el) || isHidden(el) || !e.detail) return;', '|| !root.contains(el) || !e.detail) return;'],
  ['M4 describe: value not redacted', 'out[d.key] = secret ? redact(self[d.key] ?? null) : self[d.key] ?? null;', 'out[d.key] = self[d.key] ?? null;'],
  ['M5 stateOf: value not redacted (changes, values)', 'out[key] = secret && key === d?.key ? redact(self[key] ?? null) : self[key] ?? null;', 'out[key] = self[key] ?? null;'],
  ['M6 subscribe: value not redacted', 'value: secret ? REDACTED : value,', 'value,'],
  ['M6b subscribe: previous not redacted', 'previous: secret ? REDACTED : previous,', 'previous,'],
  ['M7 items: labels not redacted', 'label: secret ? REDACTED : String(item.label ?? item.value)', 'label: String(item.label ?? item.value)'],
  ['M7b isSecret: the type and autocomplete pattern dropped', "inMark(el, '[data-agent-secret]') || SECRET.test(`${el.getAttribute('type')} ${el.getAttribute('autocomplete')}`);", "inMark(el, '[data-agent-secret]');"],
  ['M8 confirm with no allow runs', 'if (confirm && !checks.length) {', 'if (false) {'],
  ['M9 a refused beforechange does not fail the step', 'if (refused) throw new Error(`The app refused ${action} on ${seen.ref}.`);', ''],
  ['M10 subscribe reports a refused change', 'if (!pending.delete(e) || e.defaultPrevented) return;', 'if (!pending.delete(e)) return;'],
  ['M11 an ambiguous name takes the first', 'if (near.length === 1) return near[0];', 'if (near.length >= 1) return near[0];'],
  ['M12 snapshot: open ones not kept', 'new Set(all.filter((c) => c.open === true));', 'new Set();'],
  ['M13 registerTools: its own allow not asked', "turn(input, allow, client?.signal)", 'turn(input, undefined, client?.signal)'],
  ['M14 timeout counts as a yes', "setTimeout(() => resolve('late'), wait)", 'setTimeout(() => resolve(true), wait)'],
  ['M15 an aborted signal before a step is ignored', 'if (turn.signal?.aborted) {', 'if (false) {'],
  ['M16 the run goes on after a failed step', "error = { step: index, message: messageOf(thrown) };\n        break;", "error = { step: index, message: messageOf(thrown) };"],
  ['M17 a ref is minted anew each time', 'let ref = refs.get(el);', 'let ref = undefined;'],
  ['M19 a commits key reported at every move', 'if (descriptorOf(el)?.commits?.includes(key)) {', 'if (false) {'],
  ['M20 act does not await el.settled', 'await /** @type {any} */ (el).settled;', ''],
  ['M21 within returns 60 items', 'const ITEMS = 50;', 'const ITEMS = 60;'],
  ['M23 unsubscribe leaves the beforechange listener', "doc.removeEventListener(BEFORECHANGE, onBefore, true);\n      doc.removeEventListener('change', onChange, true);", "doc.removeEventListener('change', onChange, true);"],
  ['M24 disabled and read-only keep their actions', 'const isOff = (el) => !!(el.isDisabled ?? el.disabled) || !!el.readonly;', 'const isOff = (el) => false;'],
  ['M27 a step runs as programmatic', "result = withSource('agent', () => {", "result = withSource('programmatic', () => {"],
  ['M28 a commits change that ends where it began is reported', 'if (differs(previous, value)) send(el, key, value, previous, reason, source);', 'send(el, key, value, previous, reason, source);'],
  ['M29 the more entry of act values dropped', 'if (fields.length > kept.size) out.more = fields.length - kept.size;', ''],
  ['M30 registerTools without allow does not throw', "if (typeof allow !== 'function') throw", "if (false) throw"],
  ['M31 a removed element is still acted on by ref', 'if (onPage(known)) return known;', 'if (known) return known;'],
  ['M32 allow is not asked on a step without confirm (a no ignored)', 'if (!ok) throw new Error(confirm && refusedBy === allow', 'if (!ok && confirm) throw new Error(confirm && refusedBy === allow'],
  ['M33 an abort while allow waits reads as a timeout', "outer?.addEventListener('abort', () => resolve('cancelled'), { once: true });", "outer?.addEventListener('abort', () => resolve('late'), { once: true });"],
  ['M34 the annotations swapped', "readOnlyHint: tool.name !== 'act'", "readOnlyHint: tool.name === 'act'"],
];
const only = process.argv[3]?.split(',');
const original = fs.readFileSync(file, 'utf8');
for (const [name, from, to] of M) {
  if (only && !only.some((o) => name.startsWith(o + ' '))) continue;
  if (original.split(from).length !== 2) { console.log(`${name}: SOURCE NOT FOUND ONCE (${original.split(from).length - 1})`); continue; }
  fs.writeFileSync(file, original.replace(from, to));
  const run = spawnSync('node', ['scripts/check.mjs', '--only', 'agent'], { cwd: worktree, encoding: 'utf8', timeout: 240000 });
  execFileSync('git', ['checkout', '--', 'kit/core/agent.js'], { cwd: worktree });
  const out = `${run.stdout}${run.stderr}`;
  const fails = out.split('\n').filter((l) => l.startsWith('FAIL'));
  const per = (e) => fails.filter((l) => l.includes(`${e}:`)).length;
  const names = [...new Set(fails.map((l) => l.replace(/^FAIL\s+(chromium|firefox|webkit):\s*/, '').slice(0, 110)))];
  console.log(`${name}: exit ${run.status}; FAIL chromium ${per('chromium')} firefox ${per('firefox')} webkit ${per('webkit')}${names.length ? '\n    ' + names.join('\n    ') : '   <<< NOTHING FAILED'}`);
}
