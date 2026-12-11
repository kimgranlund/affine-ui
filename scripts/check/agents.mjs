// check.mjs's section "agents": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { readFile, readdir } from 'node:fs/promises';
import { at, read, root } from '../lib.mjs';
import { build } from '../lib.mjs'; // the generated files, not in git (D63)
import { section, check, same, diff } from './shared.mjs';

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
  const toolProblem = (kind, tools) => (kind === 'edit') !== tools.some((t) => t === 'Edit' || t === 'Write') ? (kind === 'edit' ? 'cannot edit' : 'is read-only but lists Edit or Write') : '';
  {
    // Fixture: each read-only role's own tools pass, and the same tools with Edit or Write added fail for that alone.
    const bad = [];
    for (const role of Object.keys(roles).filter((r) => roles[r] === 'read')) {
      const head = /^---\n([\s\S]*?)\n---/.exec(await read('.claude/agents', role + '.md').catch(() => ''))?.[1] ?? '';
      const tools = (/^tools: (.+)$/m.exec(head)?.[1] ?? '').split(/,\s*/);
      if (toolProblem('read', tools)) bad.push(`${role} as written: ${toolProblem('read', tools)}`);
      for (const extra of ['Edit', 'Write']) if (toolProblem('read', [...tools, extra]) !== 'is read-only but lists Edit or Write') bad.push(`${role} with ${extra} added was not refused`);
    }
    check(!bad.length, 'agents: every read-only role is held to no Edit or Write, on a fixture that adds each', bad.join('; '));
  }
  const models = {};
  const texts = { '.claude/skills/build-loop/SKILL.md': skill, '.claude/CLAUDE.md': await read('.claude/CLAUDE.md').catch(() => '') };
  for (const [role, kind] of Object.entries(roles)) {
    const text = texts[`.claude/agents/${role}.md`] = await read('.claude/agents', role + '.md').catch(() => '');
    const head = /^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? '';
    const toolsLine = /^tools: (.+)$/m.exec(head)?.[1];
    const tools = (toolsLine ?? '').split(/,\s*/);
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
  // The build-loop's briefs and the loops README are read by every lane as the agents' files are (L-030).
  for (const f of ['.claude/skills/build-loop/briefs.md', 'docs/loops/README.md']) texts[f] = await read(f).catch(() => '');
  /** What a text names in backticks that does not exist: an `npm run` script package.json lacks, or a path (from the root, or from .claude/) with a file's extension or a closing slash. */
  const namedMissing = async (text, has, scriptList) => {
    const missing = [];
    for (const [, ref] of text.matchAll(/`([^`\n]+)`/g)) {
      const script = /^npm run ([\w:-]+)/.exec(ref)?.[1];
      if (script) { if (!scriptList.includes(script)) missing.push(ref); continue; }
      if (/^[\w.\/-]+(\/|\.(md|ts|mjs|js|css|html|json))$/.test(ref) && !(await has(ref)) && !(await has('.claude/' + ref))) missing.push(ref);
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
      for (const [what, extra] of [['a missing path', ' `docs/loops/no-such-lane/result.md`'], ['a missing script', ' `npm run no-such-script`'], ['a missing folder', ' `kit/no-such-folder/`'], ['a missing path from .claude/', ' `skills/no-such-skill/SKILL.md`']]) {
        const got = await namedMissing(text + extra, exists, scripts);
        if (JSON.stringify(got) !== JSON.stringify([...base, extra.trim().slice(1, -1)])) bad.push(`${file} with ${what}: got ${JSON.stringify(got)}`);
      }
    }
    check(!bad.length, `agents: the named-file rule refuses a missing path, a missing script, a missing folder and a missing path under .claude/ in each of the ${Object.keys(texts).length} files it reads, on fixtures`, bad.join('; '));
  }
}
}
