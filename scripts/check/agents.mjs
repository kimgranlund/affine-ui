// check.mjs's section "agents": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { readFile, readdir } from 'node:fs/promises';
import { at, read, root } from '../fs.mjs';
import { build, GENERATED } from '../build/outputs.mjs'; // the generated files, not in git (D63)
import { section, check, same, diff } from './shared.mjs';

/** The Markdown files that tell an agent what to do, found by folder so a new one is read with no list to edit: a Markdown file directly in each of `.claude/agents`, `.claude/rules` and every folder of `.claude/skills`. `list(dir)` names a folder's entries, and none for a file or a missing folder. */
export const claudeMarkdown = async (list) => {
  const out = [], md = (f) => f.endsWith('.md');
  for (const f of await list('.claude/agents')) if (md(f)) out.push(`.claude/agents/${f}`);
  for (const d of await list('.claude/skills')) for (const f of await list(`.claude/skills/${d}`)) if (md(f)) out.push(`.claude/skills/${d}/${f}`);
  const rules = async (dir) => { for (const f of await list(dir)) { if (md(f)) out.push(`${dir}/${f}`); else await rules(`${dir}/${f}`); } }; // a rule may sit in a subfolder, as entry-files.mjs reads them; a file lists as nothing
  await rules('.claude/rules');
  return out;
};
export const listDir = (dir) => readdir(at(dir)).catch(() => []);

export default async function run(S) {
// ---- agents: the roles and the loop that runs them point at things that exist ----
section('agents');
{
  const exists = (path) => readFile(at(path)).then(() => true, () => readdir(at(path)).then(() => true, () => false));
  const scripts = Object.keys(JSON.parse(await read('package.json')).scripts);
  // A subagent may edit or not; the main session's agent (declared by "agent" in .claude/settings.json) inherits every tool and reports to the user, not the skill.
  const roles = { planner: 'read', builder: 'edit', reviewer: 'read', 'context-engineer': 'read', orchestrator: 'main' };
  const subagents = Object.keys(roles).filter((r) => roles[r] !== 'main');
  const found = (await readdir(at('.claude/agents')).catch(() => [])).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3));
  check(same(found, Object.keys(roles)), '.claude/agents holds planner, builder, reviewer, context-engineer and orchestrator', diff(found, Object.keys(roles)));
  const skill = await read('.claude/skills/build-loop/SKILL.md').catch(() => '');
  check(subagents.every((r) => skill.includes('`' + r + '`')) && /^name: build-loop$/m.test(skill), '.claude/skills/build-loop names its subagents');
  const settings = JSON.parse(await read('.claude/settings.json').catch(() => '{}'));
  const mains = Object.keys(roles).filter((r) => roles[r] === 'main');
  check(mains.includes(settings.agent), '.claude/settings.json: "agent" names the main session\'s agent in .claude/agents', `it is ${JSON.stringify(settings.agent)}, the main agent is ${mains.join(', ')}`);
  // `tools` is the front matter's list, or null where it has no `tools:` line: an agent without one inherits every tool, so a role that is not the main agent must have one (L-343).
  const EDITS = ['Edit', 'Write', 'NotebookEdit'];
  const toolsOf = (head) => { const line = /^tools: (.+)$/m.exec(head)?.[1]; return line === undefined ? null : line.split(/,\s*/); };
  const toolProblem = (kind, tools) => tools === null ? 'has no tools line, so it inherits every tool' : (kind === 'edit') !== tools.some((t) => t === 'Edit' || t === 'Write') ? (kind === 'edit' ? 'cannot edit' : 'is read-only but lists Edit or Write') : kind !== 'edit' && tools.includes('NotebookEdit') ? 'is read-only but lists NotebookEdit' : '';
  {
    // Fixture: each read-only role's own tools pass, and the same tools with Edit, Write or NotebookEdit added fail for that alone, as does the same head with no tools line.
    const bad = [];
    for (const role of Object.keys(roles).filter((r) => roles[r] === 'read')) {
      const head = /^---\n([\s\S]*?)\n---/.exec(await read('.claude/agents', role + '.md').catch(() => ''))?.[1] ?? '';
      const tools = toolsOf(head);
      if (toolProblem('read', tools)) bad.push(`${role} as written: ${toolProblem('read', tools)}`);
      for (const extra of EDITS) if (!/^is read-only but lists/.test(toolProblem('read', [...(tools ?? []), extra]))) bad.push(`${role} with ${extra} added was not refused`);
      if (!/^has no tools line/.test(toolProblem('read', toolsOf(head.replace(/^tools: .+$/m, 'model: x'))))) bad.push(`${role} with no tools line was not refused`);
    }
    check(!bad.length, 'agents: every read-only role has a tools line and none of Edit, Write or NotebookEdit, on a fixture that adds each and one that drops the line', bad.join('; '));
  }
  const models = {};
  const texts = { '.claude/skills/build-loop/SKILL.md': skill, '.claude/INDEX.md': await read('.claude/INDEX.md').catch(() => '') };
  {
    // The refusals an entry file states are in `permissions.deny` (L-347): each rule is listed with the file that says it, and a rule dropped from the settings turns the line red.
    const PUSH = 'A tag push, a force push and `npm publish` are denied in `.claude/settings.json`';
    const STATED = [
      ...['jig/dist/**', 'tokens/tokens.*.css', 'kit/catalog.json', 'kit/catalog.md', 'demo/dist/**', 'site/dist/**', 'dist/**'].map((g) => [`Edit(./${g})`, '.claude/INDEX.md', 'edits to every file the build writes denied']),
      ['Bash(git push --tags*)', '.claude/agents/orchestrator.md', PUSH],
      ['Bash(git push --force*)', '.claude/agents/orchestrator.md', PUSH],
      ['Bash(npm publish:*)', '.claude/agents/orchestrator.md', PUSH],
    ];
    const denyProblems = (deny, said) => STATED.flatMap(([rule, file, words]) => [...(deny.includes(rule) ? [] : [`${rule} (stated in ${file}) is not in permissions.deny`]), ...(said[file]?.includes(words) ? [] : [`${file} no longer says "${words.slice(0, 40)}"`])]);
    const said = { '.claude/INDEX.md': texts['.claude/INDEX.md'], '.claude/agents/orchestrator.md': await read('.claude/agents/orchestrator.md').catch(() => '') };
    const deny = settings.permissions?.deny ?? [];
    const real = denyProblems(deny, said);
    // Every file the build writes has a rule that refuses an edit (D246): the rules are paths with `*` (one folder) and `**` (any depth).
    const open = (rules) => { const res = rules.flatMap((r) => { const m = /^Edit\(\.\/(.+)\)$/.exec(r); return m ? [new RegExp(`^${m[1].split('**').map((x) => x.split('*').map((y) => y.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*')).join('.*')}$`)] : []; }); return GENERATED.filter((p) => !res.some((re) => re.test(p))); };
    const editable = open(deny), dropped = open(deny.filter((r) => r !== 'Edit(./compose/api.js)')).join();
    check(!editable.length && dropped === 'compose/api.js', `.claude/settings.json: permissions.deny refuses an edit to each of the ${GENERATED.length} generated files (fixture: without its rule, compose/api.js alone is open)`, editable.length ? `no rule covers ${editable.slice(0, 5).join(', ')}` : `the fixture found "${dropped}"`);
    const missed = STATED.filter(([rule]) => { const got = denyProblems(deny.filter((r) => r !== rule), said); return got.length !== 1 || !got[0].startsWith(rule); }).map(([rule]) => rule);
    const quiet = denyProblems(deny, { ...said, '.claude/INDEX.md': '' }).length === STATED.filter(([, f]) => f === '.claude/INDEX.md').length;
    check(!real.length && !missed.length && quiet, `.claude/settings.json: permissions.deny holds the ${STATED.length} refusals the entry files state (generated files, tag and force pushes, npm publish); a fixture dropping each rule, and one dropping a sentence, are red`, real.join('; ') + (missed.length ? `; not caught: ${missed.join(', ')}` : '') + (quiet ? '' : '; a dropped sentence was not caught'));
  }
  for (const [role, kind] of Object.entries(roles)) {
    const text = texts[`.claude/agents/${role}.md`] = await read('.claude/agents', role + '.md').catch(() => '');
    const head = /^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? '';
    const toolsLine = /^tools: (.+)$/m.exec(head)?.[1];
    const tools = toolsOf(head);
    const problems = [];
    if (!new RegExp(`^name: ${role}$`, 'm').test(head)) problems.push('name is not ' + role);
    if (!/^description: .{40,}$/m.test(head)) problems.push('no description');
    if (kind === 'main') { if (toolsLine !== undefined) problems.push('the main agent lists tools, so it may lose Agent'); }
    else if (toolProblem(kind, tools)) problems.push(toolProblem(kind, tools));
    models[role] = /^model: (\w+)$/m.exec(head)?.[1] ?? 'inherit';
    if (!['inherit', 'haiku', 'sonnet', 'opus', 'fable'].includes(models[role])) problems.push(`model ${models[role]} is not an alias`);
    const effort = /^effort: (.*)$/m.exec(head)?.[1];
    if (effort !== undefined && !['low', 'medium', 'high', 'xhigh', 'max'].includes(effort)) problems.push(`effort ${effort} is not a level`);
    if (kind !== 'main' && !/^```\n[A-Z]+ /m.test(text)) problems.push('no report block');
    check(!problems.length, `.claude/agents/${role}.md: front matter, tools${kind === 'main' ? '' : ' and a report block'}`, problems.join('; '));
  }
  check(models.reviewer !== 'inherit' && models.reviewer !== models.builder, '.claude/agents: the reviewer is pinned to a model other than the builder\'s', `builder is ${models.builder}, reviewer is ${models.reviewer}`);
  // Every agent, skill and rule file is read by folder (L-325), and the loops README as they are (L-030); a new file is held with no list to edit.
  for (const f of [...await claudeMarkdown(listDir), 'docs/loops/README.md']) texts[f] ??= await read(f).catch(() => '');
  {
    const tree = { '.claude/agents': ['a.md', 'b.txt'], '.claude/skills': ['s', 'README'], '.claude/skills/s': ['SKILL.md', 'x.json', 'brief.md'], '.claude/skills/README': [], '.claude/rules': ['r.md', 'sub', 'n.txt'], '.claude/rules/sub': ['deep.md', 'more'], '.claude/rules/sub/more': ['x.md'] };
    const got = await claudeMarkdown(async (d) => tree[d] ?? []);
    const want = ['.claude/agents/a.md', '.claude/skills/s/SKILL.md', '.claude/skills/s/brief.md', '.claude/rules/r.md', '.claude/rules/sub/deep.md', '.claude/rules/sub/more/x.md'];
    check(same(got, want), 'agents: the .claude files are found by folder (an agent, a skill\'s own files, a rule, also in a subfolder; no other extension), on a fixture', diff(got, want));
    const real = await claudeMarkdown(listDir);
    check(['.claude/agents/context-engineer.md', '.claude/skills/review-cycle/SKILL.md', '.claude/skills/build-loop/briefs.md', '.claude/rules/own-writes.md'].every((f) => real.includes(f)), 'agents: the folder read finds the context-engineer, review-cycle, briefs.md and a rule on the disk', real.join(', '));
  }
  /** What a text names in backticks that does not exist: an `npm run` script package.json lacks, or a path (from the root, or from .claude/) with a file's extension or a closing slash. */
  const namedMissing = async (text, has, scriptList) => {
    const missing = [];
    for (const [, ref] of text.matchAll(/`([^`\n]+)`/g)) {
      const script = /^npm run ([\w:-]+)/.exec(ref)?.[1];
      if (script) { if (!scriptList.includes(script)) missing.push(ref); continue; }
      if ((/^[\w.\/-]+(\/|\.(md|ts|mjs|js|css|html|json|ya?ml))$/.test(ref)) && !(await has(ref)) && !(await has('.claude/' + ref))) missing.push(ref);
    }
    return missing;
  };
  for (const [file, text] of Object.entries(texts)) {
    const missing = await namedMissing(text, exists, scripts);
    check(!missing.length, `${file}: every file and script it names exists`, 'missing: ' + missing.join(', '));
  }
  {
    // Fixtures: each file this line reads, with one name added that does not exist, must be refused for that name alone.
    const bad = [];
    for (const [file, text] of Object.entries(texts)) {
      const base = await namedMissing(text, exists, scripts);
      for (const [what, extra] of [['a missing path', ' `docs/loops/no-such-lane/result.md`'], ['a missing script', ' `npm run no-such-script`'], ['a missing folder', ' `kit/no-such-folder/`'], ['a missing path from .claude/', ' `skills/no-such-skill/SKILL.md`'], ['a missing yml path', ' `.github/workflows/no-such.yml`'], ['a missing yaml path', ' `.github/workflows/no-such.yaml`']]) {
        const got = await namedMissing(text + extra, exists, scripts);
        if (JSON.stringify(got) !== JSON.stringify([...base, extra.trim().slice(1, -1)])) bad.push(`${file} with ${what}: got ${JSON.stringify(got)}`);
      }
    }
    check(!bad.length, `agents: the named-file rule refuses a missing path, a missing script, a missing folder and a missing path under .claude/ in each of the ${Object.keys(texts).length} files it reads, on fixtures`, bad.join('; '));
  }
}
// the lane gate (scripts/lane-gate.mjs, D226, D237): the required check `lane` runs it on every pull request into main; its Node tests plant each fault it holds
{
  const { spawnSync } = await import('node:child_process');
  const gate = spawnSync(process.execPath, ['--test', '--test-reporter=tap', at('scripts/test/lane-gate.test.mjs')], { encoding: 'utf8' });
  const passed = /^# pass (\d+)/m.exec(gate.stdout)?.[1] ?? '0';
  check(gate.status === 0 && passed !== '0', `the lane gate holds a pull request with no lane, or one carrying a stack layer twice under two numbers (a renumbered history merged back, D227), marks the deep lane and an audit path for audit and holds neither (D232), and asks no green record but refuses a taken green number (D237) (${passed} Node tests)`, `node --test scripts/test/lane-gate.test.mjs: ${(gate.stdout + gate.stderr).split('\n').filter((l) => /not ok|Error|assert/.test(l)).slice(0, 6).join(' | ')}`);
}
// the check of what a pull request touched (scripts/touched.mjs, D237): its Node tests map each kind of path to its `--only` names and a shared base to the full check
{
  const { spawnSync } = await import('node:child_process');
  const t = spawnSync(process.execPath, ['--test', '--test-reporter=tap', at('scripts/test/touched.test.mjs')], { encoding: 'utf8' });
  const passed = /^# pass (\d+)/m.exec(t.stdout)?.[1] ?? '0';
  check(t.status === 0 && passed !== '0', `touched.mjs maps a component, a test file, a pattern, a block, a shell, the demo and the site to their --only names, records to the static check, and kit/core, tokens and the suite's harness to the full check (${passed} Node tests)`, `node --test scripts/test/touched.test.mjs: ${(t.stdout + t.stderr).split('\n').filter((l) => /not ok|Error|assert/.test(l)).slice(0, 6).join(' | ')}`);
}
// the gate's wait for the machine (scripts/load-wait.mjs, D244): its Node tests drive the rule and the wait on a fake clock and load
{
  const { spawnSync } = await import('node:child_process');
  const w = spawnSync(process.execPath, ['--test', '--test-reporter=tap', at('scripts/test/load-wait.test.mjs')], { encoding: 'utf8' });
  const passed = /^# pass (\d+)/m.exec(w.stdout)?.[1] ?? '0';
  check(w.status === 0 && passed !== '0', `the gate waits before browsers while the 5-minute load is over 1.3 times the cores, says so and how long, runs anyway after 30 min, and not at all with AFFINE_NO_LOAD_WAIT=1 (${passed} Node tests)`, `node --test scripts/test/load-wait.test.mjs: ${(w.stdout + w.stderr).split('\n').filter((l) => /not ok|Error|assert/.test(l)).slice(0, 6).join(' | ')}`);
}
// the public pages (scripts/public-pages.mjs, D241): the folder GitHub Pages serves, laid out and walked from each page inward
{
  const { spawnSync } = await import('node:child_process');
  const pages = spawnSync(process.execPath, ['--test', '--test-reporter=tap', at('scripts/test/public-pages.test.mjs')], { encoding: 'utf8' });
  const passed = /^# pass (\d+)/m.exec(pages.stdout)?.[1] ?? '0';
  check(pages.status === 0 && passed !== '0', `the folder GitHub Pages serves holds each published page and every file it loads, at relative addresses, and no source file; a file taken away is caught (${passed} Node tests)`, `node --test scripts/test/public-pages.test.mjs: ${(pages.stdout + pages.stderr).split('\n').filter((l) => /not ok|Error|^\s+\+ /.test(l)).slice(0, 8).join('; ')}`);
}
// renumber on sync (scripts/renumber.mjs, D227): its rules' Node tests plant each fault, and drive `stack.mjs sync` in a throwaway repo of two branches that took the same numbers
{
  const { spawnSync } = await import('node:child_process');
  const sync = spawnSync(process.execPath, ['--test', '--test-reporter=tap', at('scripts/test/renumber.test.mjs')], { encoding: 'utf8' });
  const passed = /^# pass (\d+)/m.exec(sync.stdout)?.[1] ?? '0';
  check(sync.status === 0 && passed !== '0', `stack.mjs sync renumbers a branch's own stack layers, records and decisions past main's in its files, folders, queue and commit subjects, merges main's queue and records in, and stops on a conflict it cannot join (${passed} Node tests)`, `node --test scripts/test/renumber.test.mjs: ${(sync.stdout + sync.stderr).split('\n').filter((l) => /not ok|Error|assert/.test(l)).slice(0, 6).join(' | ')}`);
}
}
