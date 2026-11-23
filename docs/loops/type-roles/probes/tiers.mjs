// Every line that names the content and brand tiers, and what it calls the first one: the words before "content" or "Content" on that line.
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
const root = process.argv[2];
const files = (await readdir(root, { recursive: true })).filter((f) => !/(^|\/)(node_modules|dist|\.git)(\/|$)/.test(f) && !f.startsWith('.claude/worktrees/') && /\.(m?js|ts|css|html|md|json)$/.test(f));
const seen = new Map();
for (const f of files) {
  let t; try { t = await readFile(join(root, f), 'utf8'); } catch { continue; }
  t.split('\n').forEach((line, i) => {
    if (!/\bcontent\b/i.test(line) || !/\bbrand\b/i.test(line) || !/tier/i.test(line)) return;
    const m = /(\b[\w-]+\b)\W{1,6}(?:\w+\W{1,4}){0,2}\bcontent\b/i.exec(line);
    const first = /\b(product|app|ui|default|base|tool|interface|dense|work|plain)\b/i.exec(line)?.[1] ?? '(none of the candidate words)';
    const k = first.toLowerCase();
    if (!seen.has(k)) seen.set(k, []);
    seen.get(k).push(`${f}:${i + 1}`);
  });
}
for (const [k, v] of seen) console.log(k, v.length, v.slice(0, 12).join(' '));
