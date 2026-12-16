// The two pages of the repo's records (L-476, the user's "update the Roadmap and the Agent System and keep them updated"): docs/dist/roadmap.html and docs/dist/agent-system.html,
// generated from the files that hold each fact, so a page cannot drift from its source (D27): `check` prints `stale` when one has moved on, and /publish republishes it from a green batch.
//   roadmap:       package.json (the version), the five registries (the counts), docs/STATE.md ("Not verified", "Known gaps", Tracked), the queue's layers, docs/decisions.md (the newest rows)
//   agent system:  .claude/CONTEXT.md (its sections), .claude/agents/*.md, .claude/skills/*/SKILL.md and .claude/rules/*.md (their front matter), the queue's layers, docs/loops/ (the lanes)
// What a batch or a publish writes is left out, so publishing a page does not make it stale at once: the queue's green fields, a layer's batch, and Tracked's "Pages:" item (the publish record).
// Each page is the kit's own CSS (reset, the geometry and colour tokens, the prose and table patterns) and a short page rule; no script. Deterministic: no clock, nothing read from git.
import { readdir } from 'node:fs/promises';
import { at, read } from '../fs.mjs';
import { tokenFile } from './tokens.mjs';

/** HTML text: & < > " escaped. */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** One line of the records' Markdown as HTML: code spans first (their text is never read again), then links, bold, struck text and bare https links. */
export const inline = (text) => {
  const codes = [];
  let s = esc(text).replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(c) - 1}\u0000`);
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/~~([^~]+)~~/g, '<s>$1</s>')
    .replace(/(^|[\s(])(https:\/\/[^\s<)]+[^\s<).,;:])/g, '$1<a href="$2">$2</a>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[+i]}</code>`);
};
/** A block of the records' Markdown (paragraphs, `-` and `1.` lists nested by two spaces, `###` headings) as HTML for div.prose. */
export const markdown = (text) => {
  const out = [], stack = [];
  const close = (depth) => { while (stack.length > depth) out.push(`</li></${stack.pop()}>`); };
  for (const raw of String(text).split('\n')) {
    if (!raw.trim()) continue;
    const item = /^(\s*)(-|\d+\.) (.*)$/.exec(raw);
    if (item) {
      const depth = Math.floor(item[1].length / 2) + 1, tag = item[2] === '-' ? 'ul' : 'ol';
      if (stack.length >= depth) { close(depth); if (stack.length === depth) out.push('</li>'); }
      while (stack.length < depth) { stack.push(tag); out.push(`<${tag}>`); }
      out.push(`<li>${inline(item[3])}`);
      continue;
    }
    close(0);
    const h = /^(#{3,6}) (.*)$/.exec(raw);
    out.push(h ? `<h${h[1].length + 1}>${inline(h[2])}</h${h[1].length + 1}>` : `<p>${inline(raw.trim())}</p>`);
  }
  close(0);
  return out.join('\n');
};
/** The body of a `## <name>` section of a Markdown file, up to the next `## `; throws, naming it, when the file has none (a renamed heading must fail the build, not empty a page). */
export const section = (text, name, file) => {
  const lines = String(text).split('\n'), i = lines.findIndex((l) => l.startsWith(`## ${name}`));
  if (i < 0) throw new Error(`${file} has no "## ${name}" section`);
  const end = lines.findIndex((l, j) => j > i && /^## /.test(l));
  return lines.slice(i + 1, end < 0 ? undefined : end).join('\n');
};
/** Tracked in docs/STATE.md: the list under its `### Tracked` heading, without the "Pages:" item, which /publish rewrites after each publish. */
export const trackedItems = (state) => {
  const lines = String(state).split('\n'), i = lines.findIndex((l) => l.startsWith('### Tracked'));
  if (i < 0) throw new Error('docs/STATE.md has no "### Tracked" heading');
  const end = lines.findIndex((l, j) => j > i && /^#{2,3} /.test(l));
  return lines.slice(i + 1, end < 0 ? undefined : end).filter((l) => !l.startsWith('- **Pages:**')).join('\n');
};
/** The front matter of an agent, skill or rule file as `{ key: value }`; a list (a rule's `paths:`) as an array. */
export const frontMatter = (text, file) => {
  const m = /^---\n([\s\S]*?)\n---/.exec(String(text));
  if (!m) throw new Error(`${file} has no front matter`);
  const out = {};
  let list = null;
  for (const line of m[1].split('\n')) {
    const item = /^\s+- "?([^"]*)"?$/.exec(line);
    if (item && list) { out[list].push(item[1]); continue; }
    const kv = /^([\w-]+):\s*(.*)$/.exec(line);
    if (!kv) continue;
    list = kv[2] === '' ? kv[1] : null;
    out[kv[1]] = kv[2] === '' ? [] : kv[2];
  }
  return out;
};
/** A layer's state on the pages: done, active, queued or dropped, never whether a batch has passed it (a batch's write would make the page stale). */
const layerState = (l) => ({ active: 'active', queued: 'queued', dropped: 'dropped' })[l.state] ?? 'done';
const n = (x) => x.toLocaleString('en-US');
const day = (iso) => String(iso ?? '').slice(0, 10);

/** The page around a body: the kit's CSS and one rule for the page's column, its tables and its figures. */
async function page({ title, lede, body }) {
  const [reset, geometry, color, prose, table] = await Promise.all([read('tokens/reset.css'), tokenFile('geometry'), tokenFile('color'), read('kit/patterns/prose/prose.css'), read('kit/patterns/table/table.css')]);
  const own = `@layer page {
  body { margin: 0; }
  main { max-width: calc(var(--type-body, 1em) * 48); margin-inline: auto; padding: var(--page-margin-regular, 2em) var(--page-margin-compact, 1em); }
  main > header { padding-block-end: var(--levels-section-gap, 1.5em); }
  main > header h1 { font-size: var(--type-display, 2.25em); line-height: 1.1; margin: 0 0 var(--levels-group-gap, 0.75em); }
  main > header p { color: var(--color-muted); margin: 0; }
  dl.figures { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 9em), 1fr)); gap: var(--control-gutter, 1em); margin: var(--levels-section-gap, 1.5em) 0 0; }
  dl.figures div { background: var(--color-fill); border-radius: var(--radius-surface, 0.5em); padding: var(--control-inset, 0.75em); }
  dl.figures dt { color: var(--color-muted); font-size: var(--type-body-sm, 0.875em); }
  dl.figures dd { margin: 0; font-size: var(--type-heading, 1.5em); font-weight: 600; font-variant-numeric: tabular-nums; }
  section { padding-block: var(--levels-section-gap, 1.5em); border-top: 1px solid var(--color-line); }
  section > h2 { font-size: var(--type-heading, 1.5em); margin: 0 0 var(--levels-group-gap, 0.75em); }
  .scroll { overflow-x: auto; }
  table.table td { vertical-align: top; }
  table.table td:first-child { white-space: nowrap; }
  footer { color: var(--color-muted); font-size: var(--type-body-sm, 0.875em); padding-block: var(--levels-section-gap, 1.5em); border-top: 1px solid var(--color-line); }
}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="claude:search" content="${esc(lede)}">
<style>
${geometry}
${color}
${reset}
${table}
${prose}
${own}
</style>
</head>
<body>
<main>
${body}
</main>
</body>
</html>
`;
}
const sectionHtml = (title, inner) => `<section>\n<h2>${esc(title)}</h2>\n${inner}\n</section>`;
const proseHtml = (md) => `<div class="prose">\n${markdown(md)}\n</div>`;
const figures = (rows) => `<dl class="figures">\n${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('\n')}\n</dl>`;
const tableHtml = (caption, head, rows) => `<div class="scroll"><table class="table">\n<caption>${esc(caption)}</caption>\n<thead><tr>${head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>\n<tbody>\n${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('\n')}\n</tbody>\n</table></div>`;

const queueOf = async () => JSON.parse(await read('docs/loops/stack/queue.json'));
const count = async (path) => (await import(at(path))).default.length;
/** The newest `n` rows of the decision table in docs/decisions.md, newest first: id, the decision, and the rest of its row. */
export const newestDecisions = (text, k) => String(text).split('\n').map((l) => /^\| (D\d+) \| (.*?) \| (.*?) \|/.exec(l)).filter(Boolean).map((m) => ({ id: m[1], what: m[2], why: m[3] })).slice(-k).reverse();

/** docs/dist/roadmap.html: where the repo stands, what is tracked and what is not done, from the records. */
export async function roadmapHtml() {
  const [pkg, state, decisions, queue] = await Promise.all([read('package.json').then(JSON.parse), read('docs/STATE.md'), read('docs/decisions.md'), queueOf()]);
  const [components, patterns, blocks, shells, groups] = await Promise.all(['kit/components/registry.ts', 'kit/patterns/registry.ts', 'kit/blocks/registry.ts', 'kit/shells/registry.ts', 'tokens/registry.ts'].map(count));
  const layers = queue.layers ?? [], done = layers.filter((l) => layerState(l) === 'done'), open = layers.filter((l) => ['active', 'queued'].includes(layerState(l)));
  const lede = `Affine UI ${pkg.version}: what is built, what is tracked and what is not done, generated from the repo's records.`;
  const body = [
    `<header>\n<h1>Affine UI Roadmap</h1>\n<p>${esc(lede)} Every length is a line of the font size of its scope: S = 2F − 8, H = 4F − 26.</p>`,
    figures([['Version', pkg.version], ['Components', components], ['Patterns', patterns], ['Blocks and shells', blocks + shells], ['Token groups', groups], ['Layers done', n(done.length)], ['Layers open', n(open.length)]]),
    '</header>',
    sectionHtml('Open work', open.length ? tableHtml('Active and queued stack layers', ['Layer', 'State', 'What'], open.map((l) => [esc(l.id), esc(layerState(l)), inline(l.title)])) : '<div class="prose"><p>No stack layer is active or queued.</p></div>'),
    sectionHtml('Tracked', proseHtml(trackedItems(state))),
    sectionHtml('Not verified', proseHtml(section(state, 'Not verified', 'docs/STATE.md'))),
    sectionHtml('Known gaps', proseHtml(section(state, 'Known gaps', 'docs/STATE.md'))),
    sectionHtml('The last twelve layers', tableHtml('Newest first, from the queue', ['Layer', 'Finished', 'State', 'What'], layers.slice(-12).reverse().map((l) => [esc(l.id), esc(day(l.finished)), esc(layerState(l)), inline(l.title)]))),
    sectionHtml('The newest decisions', tableHtml('From docs/decisions.md, newest first', ['Id', 'Decision', 'Why'], newestDecisions(decisions, 10).map((d) => [esc(d.id), inline(d.what), inline(d.why)]))),
    '<footer>Generated by npm run build from package.json, the registries, docs/STATE.md, docs/decisions.md and docs/loops/stack/queue.json (scripts/build/record-pages.mjs).</footer>',
  ].join('\n');
  return page({ title: 'Affine UI Roadmap', lede, body });
}

/** docs/dist/agent-system.html: how the repo is worked on, from .claude/ and the loop records. */
export async function agentSystemHtml() {
  const [guide, queue] = await Promise.all([read('.claude/CONTEXT.md'), queueOf()]);
  const names = async (dir, filter) => (await readdir(at(dir), { withFileTypes: true })).filter(filter).map((e) => e.name).sort();
  const agents = await Promise.all((await names('.claude/agents', (e) => e.isFile() && e.name.endsWith('.md'))).map(async (f) => frontMatter(await read(`.claude/agents/${f}`), `.claude/agents/${f}`)));
  const skills = await Promise.all((await names('.claude/skills', (e) => e.isDirectory())).map(async (d) => frontMatter(await read(`.claude/skills/${d}/SKILL.md`), `.claude/skills/${d}/SKILL.md`)));
  const rules = await Promise.all((await names('.claude/rules', (e) => e.isFile() && e.name.endsWith('.md'))).map(async (f) => ({ file: f, ...frontMatter(await read(`.claude/rules/${f}`), `.claude/rules/${f}`) })));
  const lanes = [];
  for (const d of await names('docs/loops', (e) => e.isDirectory() && e.name !== 'stack')) if (/^Written by `scripts\/loop\.mjs`/m.test(await read(`docs/loops/${d}/log.md`).catch(() => ''))) lanes.push(d);
  const layers = queue.layers ?? [];
  const lede = 'How Affine UI is planned, built and reviewed by agents: the roles, the skills, the rules that load by path, and the stack and lanes they run, generated from .claude/ and the loop records.';
  const body = [
    `<header>\n<h1>Affine UI Agent System</h1>\n<p>${esc(lede)}</p>`,
    figures([['Agents', agents.length], ['Skills', skills.length], ['Path rules', rules.length], ['Stack layers', n(layers.length)], ['Lanes run', n(lanes.length)]]),
    '</header>',
    sectionHtml('The agents', tableHtml('From each file\'s front matter in .claude/agents/', ['Agent', 'Model', 'Effort', 'Tools', 'What it is for'], agents.map((a) => [`<code>${esc(a.name)}</code>`, esc(a.model ?? 'the session\'s'), esc(a.effort ?? '—'), esc(a.tools ?? 'all'), inline(a.description ?? '')]))),
    sectionHtml('The skills', tableHtml('From each SKILL.md in .claude/skills/', ['Skill', 'What it is for'], skills.map((s) => [`<code>/${esc(s.name)}</code>`, inline(s.description ?? '')]))),
    sectionHtml('Rules that load by path', tableHtml('From .claude/rules/: each loads when a file its paths match is read or edited', ['Rule', 'Paths'], rules.map((r) => [`<code>${esc(r.file)}</code>`, (r.paths ?? []).map((p) => `<code>${esc(p)}</code>`).join(' ')]))),
    sectionHtml('What loads when', proseHtml(section(guide, 'What loads when', '.claude/CONTEXT.md'))),
    sectionHtml('How the work runs', proseHtml(section(guide, 'Consume', '.claude/CONTEXT.md'))),
    sectionHtml('How the system is changed', proseHtml(section(guide, 'Author', '.claude/CONTEXT.md'))),
    sectionHtml('Cloud sessions', proseHtml(section(guide, 'Cloud sessions', '.claude/CONTEXT.md'))),
    '<footer>Generated by npm run build from .claude/CONTEXT.md, .claude/agents/, .claude/skills/, .claude/rules/, docs/loops/ and docs/loops/stack/queue.json (scripts/build/record-pages.mjs).</footer>',
  ].join('\n');
  return page({ title: 'Affine UI Agent System', lede, body });
}
