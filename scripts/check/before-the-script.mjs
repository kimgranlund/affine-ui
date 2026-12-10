// check.mjs's section "before the script": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { read } from '../lib.mjs';
import { preupgradeStatic } from '../preupgrade-check.mjs'; // boxes before the scripts arrive (kit/test/preupgrade.js)
import { section, check } from './shared.mjs';

export default async function run(S) {
// ---- before the script: what the kit draws while its scripts are late (scripts/preupgrade-check.mjs; docs/decisions.md D91) ----
section('before the script');
await preupgradeStatic(check, read);
}
