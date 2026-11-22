// Review probe, S2 of the token-blocks loop: what today's stylesheets hold that rules (c), (e), (f), (g) and (h) will meet in S4 to S9.
// node preflight.mjs <worktree>
// For each component: custom properties it declares that are not its own `--<id>-` names, var() names it reads that are neither its own, a token nor a channel,
// declarations on the look list whose value is a literal, and em literals written with a minus sign or in upper case.
import { load } from './harness.mjs';
const tree = process.argv[2];
if (!tree) { console.error('usage: node preflight.mjs <worktree>'); process.exit(2); }
const { allTokens, varCalls, cssRules, stripComments, components, read, cssFiles } = await load(tree);
const channels = new Set(['--pn', '--rows', '--popup-x', '--popup-y', '--popup-width', '--popup-space', '--radius-start', '--radius-end', '--tw', '--th', '--at']);
const look = new Set(['color', 'background', 'background-color', 'border-color', 'outline', 'outline-offset', 'opacity', 'font-weight', 'font-size', 'font-family', 'line-height', 'letter-spacing', 'text-transform', 'border-radius']);
const list = await components();
const ids = list.map((c) => c.id);
for (const c of list) {
  const longer = ids.filter((o) => o.startsWith(c.id + '-')).map((o) => `--${o}-`);
  const mine = (n) => n.startsWith(`--${c.id}-`) && !longer.some((p) => n.startsWith(p)) && !allTokens.has(n);
  const out = [];
  for (const file of cssFiles(c)) {
    const own = file === cssFiles(c).at(-1);
    for (const r of cssRules(stripComments(await read('kit/components', file)))) for (const [name, value] of r.decls) {
      if (name.startsWith('--') && !mine(name)) out.push(`${file}  declares ${name}  in \`${r.selector}\``);
      for (const v of varCalls(value)) if (!mine(v.name) && !allTokens.has(v.name) && v.name !== '--font-mono' && !channels.has(v.name)) out.push(`${file}  reads ${v.name}  in \`${r.selector} { ${name} }\``);
      if (own && look.has(name.toLowerCase()) && !varCalls(value).length && !/^(inherit|currentcolor|none|0)$/i.test(value)) out.push(`${file}  look literal  ${name}: ${value}  in \`${r.selector}\``);
      if (!own && look.has(name.toLowerCase()) && !varCalls(value).length) out.push(`${file}  (base) look property  ${name}: ${value}  in \`${r.selector}\``);
      if (/-\d*\.?\d+em\b|\dEM\b/.test(value)) out.push(`${file}  an em the check's pattern may miss  ${name}: ${value}`);
      if (/&/.test(r.selector) || /[{}]/.test(value)) out.push(`${file}  nesting?  ${r.selector} { ${name}: ${value} }`);
    }
  }
  console.log(`${c.id} (${(c.properties ?? []).length} properties)${out.length ? '\n  ' + [...new Set(out)].join('\n  ') : ''}`);
}
