// Applies one named break to select.js in the review worktree. Throws if the text to replace is not found exactly once.
import { readFileSync, writeFileSync } from 'node:fs';
const WT = '/Users/kimba/Projects/affine-ui/.claude/worktrees/loop-no-native/.claude/worktrees/no-native-lastrev-s9';
const sel = `${WT}/kit/components/select/select.js`;
const OBS = "      if (records.some((r) => !own(r.target))) { this.#settle(); this.#tick.value++; }";
const muts = {
  M1: [["      if (document.readyState === 'loading') return;\n", ""]],
  M2: [["    if (document.readyState === 'loading') this.listen(document, 'readystatechange', () => this.#settle());\n", ""]],
  M3: [["if (attribute !== 'value' || before === text) return;", "if (attribute !== 'value') return;"]],
  M4: [["    if (had) this.#settle();\n", ""]],
  M5: [["    if (attribute !== 'value' || before === text) return;\n    const had = this.#choice.peek() !== undefined;\n    this.#written.value = null;\n    this.#choice.value = undefined;\n    if (had) this.#settle();\n", ""], [OBS, "      if (records.some((r) => r.target === this && r.attributeName === 'value')) { this.#written.value = null; this.#choice.value = undefined; }\n" + OBS]],
};
let text = readFileSync(sel, 'utf8');
for (const [from, to] of muts[process.argv[2]]) { if (text.split(from).length !== 2) throw new Error(`${process.argv[2]}: found ${text.split(from).length - 1} times`); text = text.replace(from, () => to); }
writeFileSync(sel, text);
console.log(`applied ${process.argv[2]}`);
