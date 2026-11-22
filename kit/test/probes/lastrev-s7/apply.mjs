import { readFileSync, writeFileSync } from 'node:fs';
const [file, probes] = process.argv.slice(2);
const src = readFileSync(file, 'utf8');
const mark = "await test('ui-slider: a release after the slider was disabled mid-drag fires no change, even with no move between'";
if (src.split(mark).length !== 2) throw new Error('marker not found once');
writeFileSync(file, src.replace(mark, readFileSync(probes, 'utf8') + mark));
