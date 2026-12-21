// Counts controlled-language breaches per statement type. Usage: node lang.mjs <repo> [pattern-name] (with a name, prints hits)
import fs from 'node:fs'; import path from 'node:path';
const R = process.argv[2], only = process.argv[3];
const walk = (d, f, out = []) => { for (const e of fs.readdirSync(path.join(R, d), { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (!/node_modules|worktrees|\.green|dist/.test(p)) walk(p, f, out); } else if (f(p)) out.push(p); } return out; };
const prose = (src) => src.replace(/```[\s\S]*?```/g, (m) => m.replace(/[^\n]/g, ' ')).replace(/`[^`\n]*`/g, (m) => ' '.repeat(m.length)).replace(/"[^"\n]*"/g, (m) => ' '.repeat(m.length));
const jsComments = (src) => { const out = []; for (const m of src.matchAll(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g)) out.push([src.slice(0, m.index).split('\n').length, m[0]]); return out; };
const strings = (src) => { const out = []; for (const m of src.matchAll(/(?:use|avoid|description|what|note|summary|why|when)\s*:\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)) out.push([src.slice(0, m.index).split('\n').length, m[2]]); return out; };
const types = {
  'entry CLAUDE.md': walk('.', (p) => p.endsWith('CLAUDE.md')).map((f) => [f, 'md']),
  agent: walk('.claude/agents', (p) => p.endsWith('.md')).map((f) => [f, 'md']),
  skill: walk('.claude/skills', (p) => p.endsWith('.md')).map((f) => [f, 'md']),
  rule: walk('.claude/rules', (p) => p.endsWith('.md')).map((f) => [f, 'md']),
  readme: ['README.md', 'llms.txt', 'packages/kit/README.md', 'packages/tokens/README.md', 'packages/catalog/README.md'].map((f) => [f, 'md']),
  manifest: walk('kit', (p) => p.endsWith('.manifest.ts')).concat(walk('tokens', (p) => p.endsWith('.manifest.ts'))).map((f) => [f, 'str']),
  decision: [['docs/decisions.md', 'md']],
  comment: walk('kit/core', (p) => p.endsWith('.js')).map((f) => [f, 'js']),
};
const P = {
  should: /\bshould(?:n't)?\b/gi,
  hedge: /\b(?:maybe|perhaps|probably|possibly|likely|arguably|ideally|generally|usually|typically|basically|simply|fairly|quite|somewhat|rather than)\b|\btry to\b|\bseems?\b|\bmight\b|\bif possible\b|\bwhere possible\b|\bas needed\b|\bwhen appropriate\b|\bif needed\b/gi,
  vague: /\b(?:some|several|many|various|a few|a lot|often|sometimes|most|mostly|etc\.?|and so on|certain|numerous|plenty)\b/gi,
  latin: /\b(?:e\.g\.|i\.e\.|etc\.|via|cf\.)/gi,
  emphasis: /\b(?:IMPORTANT|NEVER|ALWAYS|MUST|NOTE|CRITICAL)\b|\bnote that\b|\bplease\b/g,
  hidden: /\brecipes?\b|\bpaper\b|\bbench\b|\bcomponent tokens?\b|\bshadow levels?\b|\belevation levels?\b|\bwork layers?\b/gi,
  bareKind: /(?<!component |contrast |page |token |the )\bkinds?\b(?! of)/gi,
  bareRole: /(?<!colour |color |type |ARIA |aria |relief |paint |prop )\broles?\b/gi,
  bareStatus: /(?<!component |document |the document's |its document )\bstatus(?:es)?\b/gi,
  passiveNoAgent: /\b(?:is|are|was|were|be|been|being)\s+(?:\w+ly\s+)?(?:[a-z]+ed|built|made|done|kept|held|set|read|written|run|given|taken|shown|known|found)\b(?![^.\n]{0,60}\bby\b)/gi,
  modalCan: /\bcan\b|\bmay\b|\bcould\b|\bwould\b/gi,
};
const sel = only ? { [only]: P[only] } : P;
const table = {};
for (const [t, files] of Object.entries(types)) {
  const row = table[t] = { files: files.length, words: 0 };
  for (const [f, k] of files) {
    let src; try { src = fs.readFileSync(path.join(R, f), 'utf8'); } catch { continue; }
    const units = k === 'md' ? prose(src).split('\n').map((l, i) => [i + 1, l]) : k === 'js' ? jsComments(src) : strings(src);
    for (const [ln, text] of units) {
      row.words += (text.match(/\b\w+\b/g) ?? []).length;
      for (const [n, re] of Object.entries(sel)) for (const m of text.matchAll(re)) { row[n] = (row[n] ?? 0) + 1; if (only) console.log(`${t}\t${f}:${ln}\t${m[0]}\t${text.trim().slice(Math.max(0, m.index - 50), m.index + 60).replace(/\s+/g, ' ')}`); }
    }
  }
}
if (!only) { console.table(table); }
