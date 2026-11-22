// Applies one named break to the working tree of review-g. Throws if the text to replace is not found exactly once.
import { readFileSync, writeFileSync } from 'node:fs';
const WT = '/Users/kimba/Projects/affine-ui/.claude/worktrees/no-native-review-g';
const sel = `${WT}/kit/components/select/select.js`, opt = `${WT}/kit/components/option/option.js`;
const muts = {
  M1: [sel, "return there ? choice : this.#wrap(this.#fallback(options));", "const twin = this.#byValue(options, choice.value); return there ? choice : this.#wrap(twin ?? this.#fallback(options));"],
  M2: [sel, "(this).placeholder ? null : options.find((o) => !this.#off(o)) ?? null; }", "(this).placeholder ? null : options[0] ?? null; }"],
  M3: [sel, "if (records.some((r) => r.target === this && r.attributeName === 'value')) { this.#written.value = null; this.#choice.value = undefined; }", ""],
  M4: [sel, "    this.#written.value = null;\n    this.#choice.value = undefined;\n    this.#settle();\n    super.formResetCallback();", "    this.#written.value = null;\n    this.#settle();\n    super.formResetCallback();"],
  M5: [sel, "if (choice === undefined || now !== choice) { this.#choice.value = now; this.#written.value = null; }", "if (choice === undefined) { this.#choice.value = now; this.#written.value = null; }"],
  M8: [sel, "const choice = this.#choice.peek(), now = this.#resolve(options, choice);", "const choice = this.#choice.peek(), now = this.#resolve(options, choice); if (choice === undefined && this.hasAttribute('value') && !this.#byValue(options, /** @type {any} */ (this).defaultValue)) return;"],
  M9: [sel, "else { this.#written.value = null; this.#choice.value = this.#wrap(this.#byValue(options, text) ?? this.#fallback(options)); }", "else if (this.#byValue(options, text)) { this.#written.value = null; this.#choice.value = this.#wrap(this.#byValue(options, text)); } else { this.#written.value = text; this.#choice.value = undefined; }"],
  M10: [sel, "this.#choice.value = this.#wrap(this.#byValue(options, text) ?? this.#fallback(options)); }", "const hit = this.#byValue(options, text); if (hit) this.#choice.value = this.#wrap(hit); }"],
  M12a: [sel, "const wanted = this.#written.peek() ??", "/** @type {any} */ (this)._kept = options.find((o) => !this.#off(o)) ?? null; const wanted = this.#written.peek() ??"],
  M12b: [sel, "return there ? choice : this.#wrap(this.#fallback(options));", "const kept = /** @type {any} */ (this)._kept; return there ? choice : this.#wrap(/** @type {any} */ (this).placeholder ? null : kept && options.includes(kept) ? kept : this.#fallback(options));"],
  P1: [opt, "event.pointerType === 'mouse' && event.movementX === 0 && event.movementY === 0", "event.movementX === 0 && event.movementY === 0"],
  P2: [sel, "const moved = !still && (x !== this.#px || y !== this.#py);", "const moved = !still;"],
};
const [file, from, to] = muts[process.argv[2]];
const text = readFileSync(file, 'utf8');
if (text.split(from).length !== 2) throw new Error(`${process.argv[2]}: found ${text.split(from).length - 1} times`);
writeFileSync(file, text.replace(from, () => to));
console.log(`applied ${process.argv[2]}`);
