// check.mjs's section "cloud": run(S) is called by scripts/check.mjs in the order the sections print. What a Claude Code cloud session needs from the repo (L-393): a gated SessionStart hook, an executable setup script, skills that load, an entry that names the start check.
import { spawnSync } from 'node:child_process';
import { readdir, stat } from 'node:fs/promises';
import { at, read, root } from '../fs.mjs';
import { section, check } from './shared.mjs';

/** The problems of a cloud setup, from what it is: `settings` (parsed), `script` (the text of scripts/cloud-setup.sh), `mode` (its git mode), `skills` ({ folder: has a SKILL.md }), `entry` (the root AGENTS.md, which the root CLAUDE.md imports), `pinned` (playwright-core's version in package-lock.json). */
export const cloudProblems = ({ settings, script, mode, skills, entry, pinned }) => {
  const out = [];
  const hooks = (settings.hooks?.SessionStart ?? []).flatMap((g) => g.hooks ?? []);
  const hook = hooks.find((h) => /scripts\/cloud-setup\.sh/.test(h.command ?? ''));
  if (!hook) out.push('no SessionStart hook runs scripts/cloud-setup.sh');
  else {
    if (!/\$CLAUDE_CODE_REMOTE/.test(hook.command) || !/=\s*\\?"?true/.test(hook.command)) out.push('the SessionStart hook is not gated on CLAUDE_CODE_REMOTE being true, so it would run on the desktop');
    if (!(hook.timeout >= 600)) out.push('the SessionStart hook has a timeout under 600 s: an npm ci and three engine downloads do not fit');
  }
  if (mode !== '100755') out.push(`scripts/cloud-setup.sh has git mode ${mode || 'none'}, not 100755`);
  if (script.split('\n')[0] !== '#!/usr/bin/env bash') out.push('scripts/cloud-setup.sh does not start with #!/usr/bin/env bash');
  const env = /npx -y playwright@(\S+) install-deps chromium firefox webkit/.exec(script)?.[1];
  if (!env) out.push('scripts/cloud-setup.sh does not carry the environment script with install-deps for the three engines');
  else if (env !== pinned) out.push(`the environment script pins playwright@${env}, package-lock.json holds ${pinned}`);
  for (const [dir, has] of Object.entries(skills)) if (!has) out.push(`.claude/skills/${dir} has no SKILL.md, so the skill does not load`);
  if (!/CLAUDE_CODE_REMOTE/.test(entry) || !/node_modules/.test(entry) || !/bash scripts\/cloud-setup\.sh/.test(entry)) out.push('AGENTS.md does not state the cloud start check (CLAUDE_CODE_REMOTE, node_modules, bash scripts/cloud-setup.sh)');
  return out;
};

export default async function run(S) {
// ---- cloud: the repo is ready for a Claude Code cloud session ----
section('cloud');
{
  const script = await read('scripts/cloud-setup.sh').catch(() => '');
  const ls = spawnSync('git', ['ls-files', '-s', '--', 'scripts/cloud-setup.sh'], { cwd: root, encoding: 'utf8' });
  const tracked = /^(\d+) /.exec(ls.stdout ?? '')?.[1]; // a tree git does not track (a copy) is read by its permission bits
  const mode = tracked ?? ((await stat(at('scripts/cloud-setup.sh')).catch(() => null))?.mode & 0o111 ? '100755' : '');
  const skillDirs = (await readdir(at('.claude/skills'), { withFileTypes: true }).catch(() => [])).filter((d) => d.isDirectory()).map((d) => d.name);
  const skills = Object.fromEntries(await Promise.all(skillDirs.map(async (d) => [d, !!(await stat(at(`.claude/skills/${d}/SKILL.md`)).catch(() => null))])));
  const lock = JSON.parse(await read('package-lock.json'));
  const base = {
    settings: JSON.parse(await read('.claude/settings.json')), script, mode, skills, entry: await read('AGENTS.md'),
    pinned: lock.packages?.['node_modules/playwright-core']?.version,
  };
  const p = cloudProblems(base);
  check(!p.length, 'cloud: a gated SessionStart hook, an executable scripts/cloud-setup.sh, loadable skills, the start check in AGENTS.md', p.join('; '));
  // Fixtures: the same setup passes, then each fault turns its own problem on.
  const good = { settings: { hooks: { SessionStart: [{ hooks: [{ type: 'command', command: '[ "$CLAUDE_CODE_REMOTE" = "true" ] && bash "$CLAUDE_PROJECT_DIR/scripts/cloud-setup.sh" || true', timeout: 600 }] }] } }, script: '#!/usr/bin/env bash\n# npx -y playwright@1.2.3 install-deps chromium firefox webkit\n', mode: '100755', skills: { a: true }, entry: 'CLAUDE_CODE_REMOTE node_modules bash scripts/cloud-setup.sh', pinned: '1.2.3' };
  const faults = {
    'no hook': { settings: {} },
    'no gate': { settings: { hooks: { SessionStart: [{ hooks: [{ type: 'command', command: 'bash "$CLAUDE_PROJECT_DIR/scripts/cloud-setup.sh"', timeout: 600 }] }] } } },
    'a short timeout': { settings: { hooks: { SessionStart: [{ hooks: [{ ...good.settings.hooks.SessionStart[0].hooks[0], timeout: 60 }] }] } } },
    'not executable': { mode: '100644' },
    'no shebang': { script: '#!/bin/bash\n# npx -y playwright@1.2.3 install-deps chromium firefox webkit\n' },
    'no environment script': { script: '#!/usr/bin/env bash\n' },
    'a pin that drifted': { pinned: '1.2.4' },
    'a skill with no SKILL.md': { skills: { a: true, b: false } },
    'an entry without the start check': { entry: 'nothing' },
  };
  const missed = [...(cloudProblems(good).length ? ['the passing fixture'] : []), ...Object.entries(faults).filter(([, f]) => !cloudProblems({ ...good, ...f }).length).map(([n]) => n)];
  check(!missed.length, 'cloud: the hook, the mode, the shebang, the environment pin, the skills and the entry each refuse a break, on fixtures', 'not refused: ' + missed.join(', '));
}
}
