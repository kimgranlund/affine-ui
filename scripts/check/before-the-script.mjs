// check.mjs's section "before the script": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { read } from '../fs.mjs';
import { preupgradeStatic } from '../preupgrade-check.mjs'; // boxes before the scripts arrive (kit/test/preupgrade.js)
import { movesProblems } from '../../kit/test/preupgrade.js';
import { section, check } from './shared.mjs';

export default async function run(S) {
// ---- before the script: what the kit draws while its scripts are late (scripts/preupgrade-check.mjs; docs/decisions.md D91) ----
section('before the script');
await preupgradeStatic(check, read);
// L-397 (D196): an entry that moves only with the fonts of the Mac may stand and not move elsewhere, and never on the Mac.
{
  const cases = [{ id: 'x', title: 'example', shape: 'hug' }], entry = { title: 'example', shape: 'hug', reason: 'because' }, still = new Map(), moving = new Map([['x | example | hug', 'ui-x 0 to 1']]);
  const run = (e, moved, platform) => movesProblems('x', cases, [e], moved, 'chromium', moved, platform);
  const fixtures = [
    ['an entry on fonts that does not move, off macOS', run({ ...entry, fonts: true }, still, 'linux'), null],
    ['an entry on fonts that does not move, on macOS', run({ ...entry, fonts: true }, still, 'darwin'), 'no longer moves in chromium'],
    ['an entry on fonts that moves, off macOS', run({ ...entry, fonts: true }, moving, 'linux'), null],
    ['an entry without fonts that does not move, off macOS', run(entry, still, 'linux'), 'no longer moves in chromium'],
    ['a fonts field that is not true', run({ ...entry, fonts: 'yes' }, moving, 'linux'), 'an entry is {'],
  ];
  const missed = fixtures.filter(([, got, want]) => (want === null ? got.length : !got.some((p) => p.includes(want)))).map(([what, got]) => `${what}: ${got.join(', ') || 'nothing'}`);
  check(!missed.length, `kit: an entry with fonts: true may not move off macOS and must on it, and one without may not stand still anywhere (${fixtures.length} fixtures)`, missed.join('; '));
}
}
