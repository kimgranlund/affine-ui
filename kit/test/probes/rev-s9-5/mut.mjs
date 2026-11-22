// Applies one named break to select.js in the review worktree. Throws if the text to replace is not found exactly once.
import { readFileSync, writeFileSync } from 'node:fs';
const WT = '/Users/kimba/Projects/affine-ui/.claude/worktrees/loop-no-native/.claude/worktrees/no-native-rev-s9-5';
const sel = `${WT}/kit/components/select/select.js`;
const HEAD = "    if (attribute !== 'value' || before === text) return;\n    this.#written.value = null;\n    this.#choice.value = undefined;\n";
const OBS = "      if (records.some((r) => !own(r.target))) { this.#settle(); this.#tick.value++; }";
const muts = {
  // the fix undone: the attribute change is resolved at once, as at 996d689
  MA: [[HEAD, "    if (attribute !== 'value' || before === text) return;\n    const had = this.#choice.peek() !== undefined;\n    this.#written.value = null;\n    this.#choice.value = undefined;\n    if (had) this.#settle();\n"]],
  // no settle when parsing ends
  MB: [["    if (document.readyState === 'loading') this.listen(document, 'readystatechange', () => this.#settle());\n", ""]],
  // the attribute applied in the observer, as at edd9d8e
  MC: [[HEAD, ""], [OBS, "      if (records.some((r) => r.target === this && r.attributeName === 'value')) { this.#written.value = null; this.#choice.value = undefined; }\n" + OBS]],
  // the same text counts as a change
  MD: [["if (attribute !== 'value' || before === text) return;", "if (attribute !== 'value') return;"]],
  // the choice is made while the document is still loading
  ME: [["      if (document.readyState === 'loading') return;\n", ""]],
};
let text = readFileSync(sel, 'utf8');
for (const [from, to] of muts[process.argv[2]]) { if (text.split(from).length !== 2) throw new Error(`${process.argv[2]}: found ${text.split(from).length - 1} times`); text = text.replace(from, () => to); }
writeFileSync(sel, text);
console.log(`applied ${process.argv[2]}`);
