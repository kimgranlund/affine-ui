// Review probe, S2 of the token-blocks loop: does each branch of blockProblems have a fixture that bites?
// node mutate-check.mjs <worktree>
// For each mutation: edit scripts/check.mjs (the text must change), run `node scripts/check.mjs --static`, read the self-test line, `git checkout -- scripts/check.mjs`.
// `expect` is what the reviewer predicted before running: 'FAIL' (the self-test goes red) or 'pass' (the branch has no fixture).
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const tree = process.argv[2];
if (!tree) { console.error('usage: node mutate-check.mjs <worktree>'); process.exit(2); }
const file = join(tree, 'scripts/check.mjs');
const original = readFileSync(file, 'utf8');
const LINE = 'kit: the token-block rules catch each fault in their fixtures';

// [name, find, replace, expect]
const M = [
  ["plan's proof: varCalls case-sensitive", "matchAll(/(?<![\\w-])var\\(/gi)", "matchAll(/(?<![\\w-])var\\(/g)", 'FAIL'],
  ['(a) head regex accepts /* Tokens */', "\\/\\* tokens \\*\\/\\s*([^{}]*?)", "\\/\\* [Tt]okens \\*\\/\\s*([^{}]*?)", 'FAIL'],
  ['(a) selector need not be the tag', "squash(head[1]) !== c.tag", "false", 'FAIL'],
  ['(a) head regex not anchored at the start', "const head = /^(?:\\s*", "const head = /(?:\\s*", 'FAIL'],
  ['(b) comment in the block', "if (body.includes('/*')) problems.push(", "if (body.includes('/*')) void (", 'FAIL'],
  ['(b) a line that is not a token line', "if (!m) { problems.push(", "if (!m) { void (", 'FAIL'],
  ["(d) longer id's name in the block", "if (!isMine(name)) { problems.push(", "if (!isMine(name)) { void (", 'FAIL'],
  ['(d) longer-id exclusion dropped from isMine', "n.startsWith(priv) && !longer.some((p) => n.startsWith(p))", "n.startsWith(priv)", 'FAIL'],
  ['(b) value need not be the whole var()', "outer.text !== value || ", "", 'FAIL'],
  ['(b) outer var() may lack a fallback', "outer.fallback === null || ", "", 'pass'],
  ['(b) suffix need not match', " || outer.name !== `--${c.id}-${role}`) {", ") {", 'FAIL'],
  ["(c) public name is a token's name", "if (isTok(outer.name)) problems.push(", "if (isTok(outer.name)) void (", 'FAIL'],
  ['(b) declared twice', "if (privNames.has(name)) problems.push(", "if (privNames.has(name)) void (", 'pass'],
  ['(g) nested token fallback', "if (bad) problems.push(`${file}: ${v.line}: ${bad}`)", "if (bad) void 0", 'FAIL'],
  ['(g) nested undeclared private name', "if (!privNames.has(v.name)) problems.push(", "if (!privNames.has(v.name)) void (", 'FAIL'],
  ['(g) nested var names nothing known', "else if (!channels.has(v.name)) problems.push(`${file}: ${v.line}", "else if (!channels.has(v.name)) void (`${file}: ${v.line}", 'pass'],
  ['(g) fallbackProblem: no fallback', "if (v.fallback === null) return `${v.text} has no fallback`;", "", 'pass'],
  ['(g) fallbackProblem: colour note', "return v.fallback !== fallbackOf[v.name] ?", "return false ?", 'FAIL'],
  ['(g) fallbackProblem: focus ring', "return v.fallback !== want ?", "return false ?", 'pass'],
  ['(g) fallbackProblem: constant default', "&& v.fallback !== squash(constantDefault.get(v.name))) return", "&& false) return", 'pass'],
  ['(c) public name declared in a styling rule', "if (publics.has(name)) problems.push(`${at}", "if (publics.has(name)) void (`${at}", 'FAIL'],
  ['(d) private name declared outside the block', "else if (name.startsWith(priv)) problems.push(", "else if (name.startsWith(priv)) void (", 'FAIL'],
  ['(f) custom property declared in a styling rule', "else if (!channel) problems.push(", "else if (!channel) void (", 'FAIL'],
  ['(f) any channel may be declared anywhere', "const channel = (join &&", "const channel = channels.has(name) || (join &&", 'FAIL'],
  ['(f) no channel exemption at all (join, slider)', "const channel = (join &&", "const channel = false && (join &&", 'pass'],
  ['(f) slider exemption on any selector', "c.id === 'slider' && r.selector === c.tag && ", "c.id === 'slider' && ", 'pass'],
  ['(e) a styling rule reads something else', "for (const v of varCalls(value)) if (!ok(v.name)) problems.push(", "for (const v of varCalls(value)) if (!ok(v.name)) void (", 'FAIL'],
  ['(h) look literal', ".some((v) => ok(v.name))) problems.push(", ".some((v) => ok(v.name))) void (", 'FAIL'],
  ['(h) opacity off the list', "'outline-offset', 'opacity', ", "'outline-offset', ", 'FAIL'],
  ['(h) border-radius off the list', ", 'text-transform', 'border-radius']", ", 'text-transform']", 'FAIL'],
  ['(h) color off the list', "new Set(['color', 'background',", "new Set(['background',", 'pass'],
  ['(h) font-weight off the list', "'opacity', 'font-weight', ", "'opacity', ", 'pass'],
  ['(h) the inherit/none/0 exception dropped', "!/^(inherit|currentcolor|none|0)$/i.test(value)", "true", 'FAIL'],
  ['(h) any var() counts, not only a private name or channel', "!varCalls(value).some((v) => ok(v.name))) problems.push(", "!varCalls(value).length) problems.push(", 'pass'],
  ['(g) em in a styling rule', "if (emIn(value)) problems.push(`${at}", "if (emIn(value)) void (`${at}", 'FAIL'],
  ['(i) base file declares a custom property', "if (name.startsWith('--')) problems.push(`${f.file}: a base file declares", "if (name.startsWith('--')) void (`${f.file}: a base file declares", 'FAIL'],
  ['(i) base file reads var()', "if (varCalls(value).length) problems.push(", "if (varCalls(value).length) void (", 'FAIL'],
  ['(i) base file holds an em', "if (emIn(value)) problems.push(`${f.file}", "if (emIn(value)) void (`${f.file}", 'pass'],
  ['(c) another stylesheet declares the public name', "if (publics.has(name)) problems.push(`${f.file}", "if (publics.has(name)) void (`${f.file}", 'FAIL'],
  ['(d) another stylesheet declares the private name', "else if (isMine(name)) problems.push(`${f.file}", "else if (isMine(name)) void (`${f.file}", 'FAIL'],
  ['(c)(d) other stylesheets not read at all', "for (const f of all) {", "for (const f of []) {", 'FAIL'],
  ['(j) names differ', "if (!same(names, listed)) problems.push(", "if (!same(names, listed)) void (", 'FAIL'],
  ['(j) order differs', "else if (names.join() !== listed.join()) problems.push(", "else if (names.join() !== listed.join()) void (", 'FAIL'],
  ['(j) default differs', "if (line && line.fallback !== squash(p.default)) problems.push(", "if (line && line.fallback !== squash(p.default)) void (", 'FAIL'],
  ['(e) styling rules skip none (slice(1) dropped)', "cssRules(stripComments(raw)).slice(1);", "cssRules(stripComments(raw));", 'FAIL'],
  ['the self-test ignores its faults', "check(!faults.length, 'kit: the token-block rules", "check(true, 'kit: the token-block rules", 'pass'],
];

const restore = () => spawnSync('git', ['checkout', '--', 'scripts/check.mjs'], { cwd: tree });
let surprises = 0;
try {
  for (const [name, find, to, expect] of M) {
    const n = original.split(find).length - 1;
    if (n !== 1) { console.log(`??    ${name}: the text to replace occurs ${n} times, not once`); surprises++; continue; }
    writeFileSync(file, original.replace(find, to));
    const run = spawnSync(process.execPath, ['scripts/check.mjs', '--static'], { cwd: tree, encoding: 'utf8' });
    restore();
    const out = run.stdout + run.stderr;
    const i = out.split('\n').findIndex((l) => l.includes(LINE));
    const line = i < 0 ? null : out.split('\n')[i];
    const got = line === null ? `no line (exit ${run.status}): ${out.trim().split('\n').slice(-2).join(' / ').slice(0, 200)}` : line.startsWith('FAIL') ? 'FAIL' : 'pass';
    const other = out.split('\n').filter((l) => l.startsWith('FAIL') && !l.includes(LINE)).length;
    const detail = got === 'FAIL' ? out.split('\n')[i + 1].trim().slice(0, 170) : '';
    if (got !== expect) surprises++;
    console.log(`${got === expect ? 'as predicted' : 'SURPRISE    '}  self-test ${got.padEnd(4)}  (predicted ${expect}; exit ${run.status}; other FAIL lines ${other})  ${name}${detail ? '\n                ' + detail : ''}`);
  }
} finally { writeFileSync(file, original); restore(); }
console.log(`\n${M.length} mutations, ${surprises} not as predicted`);
