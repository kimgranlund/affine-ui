// check.mjs's section "entry files": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { read, root } from '../lib.mjs';
import { section, check } from './shared.mjs';

export default async function run(S) {
  const { budgetLines, diskFs } = S;
// ---- entry files: each stays inside the budget the root CLAUDE.md states ----
section('entry files');
{
  const budget = /(\d+) non-blank lines per entry file, (\d+) words per line/.exec(await read('CLAUDE.md'));
  check(!!budget, 'CLAUDE.md states the budget for entry files', 'the Learning section must say "N non-blank lines per entry file, M words per line"');
  const [maxLines, maxWords] = budget ? [+budget[1], +budget[2]] : [0, 0];
  for (const l of await budgetLines(diskFs, maxLines, maxWords)) check(l.ok, l.what, l.detail);
}
}
