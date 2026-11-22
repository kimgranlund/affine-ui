import { readFileSync, writeFileSync } from 'node:fs';
const WT = '/Users/kimba/Projects/affine-ui/.claude/worktrees/loop-no-native/.claude/worktrees/no-native-rev-s9-6';
const file = `${WT}/kit/components/select/select.js`;
let t = readFileSync(file, 'utf8');
const rep = (a, b) => { if (!t.includes(a)) throw new Error(`not found: ${a.slice(0, 60)}`); t = t.replace(a, b); };
const m = process.argv[2];
if (m === 'M1') rep("    if (this.#seen && !this.isConnected) this.#settle();\n", "");
else if (m === 'M2') rep(`      const own = (/** @type {Node} */ node) => {
        for (let el = node.nodeType === 1 ? /** @type {Element | null} */ (node) : node.parentElement; el && el !== this; el = el.parentElement) {
          if (el.matches('[data-part="value"], [data-part="chevron"]')) return true;
        }
        return false;
      };`, `      const own = (/** @type {Node} */ node) => { const el = node.nodeType === 1 ? /** @type {Element} */ (node) : node.parentElement; return !!el?.closest('[data-part="value"], [data-part="chevron"]'); };`);
else if (m === 'M3') rep("if (this.#seen && !this.isConnected) this.#settle();", "if (!this.isConnected) this.#settle();");
else if (m === 'M4') rep("if (this.#seen && !this.isConnected) this.#settle();", "if (this.#seen && !this.isConnected) queueMicrotask(() => { if (!this.isConnected) this.#settle(); });");
else throw new Error('which?');
writeFileSync(file, t);
