#!/usr/bin/env node
// @ts-check
/**
 * cli.mjs: the shell door: argv becomes lines. It imports store.mjs, mcp.mjs, world.mjs and session.js; it holds no rule about the document.
 *
 *   node compose/doors/cli.mjs <file> '<line>'        run one line on the file's document and save it (caller: person)
 *   node compose/doors/cli.mjs <file> --plan '<line>' say what the line would change; keep nothing
 *   node compose/doors/cli.mjs <file> -               lines from the standard input, each its own transaction; stops at the first refused
 *   node compose/doors/cli.mjs <file> mcp             serve the file to an agent over stdio (caller: agent), until the input ends
 *   node compose/doors/cli.mjs describe [topic]       the commands, with no file
 *
 * Give the line as one quoted argument: a shell strips the quotes of `"Save"`, and the line needs them. Several arguments are joined by spaces.
 * Exit 0: every line ran. 1: a line was refused (its message and a line that works on the standard error). 2: it could not run.
 * `cli(argv, io)` is the whole door, with the world, the streams and the random source handed in, so a check runs it without a process.
 */
import { open, save } from './store.mjs';
import { createMcp, serveStdio } from './mcp.mjs';
import { createSession, render } from '../session.js';
import { Refusal } from '../document.js';

const USAGE = 'affine-ui-compose <file> \'<line>\' | affine-ui-compose <file> --plan \'<line>\' | affine-ui-compose <file> - | affine-ui-compose <file> mcp | affine-ui-compose describe [topic]';

/** @param {string[]} argv @param {{ world: any, out: (s: string) => void, err: (s: string) => void, stdin?: () => string, input?: any, output?: any, random?: () => number }} io @returns {Promise<number>} */
export async function cli(argv, { world, out, err, stdin, input, output, random }) {
  const args = argv.filter((a) => a !== '--plan'), plan = args.length !== argv.length;
  if (!args.length || args[0] === '--help' || args[0] === '-h') { (args.length ? out : err)(`${USAGE}\n`); return args.length ? 0 : 2; }
  if (args[0] === 'describe') { const r = createSession({ world, surface: 'cli' }).run(args.join(' '))[0]; (r.ok ? out : err)(render(r) + '\n'); return r.ok ? 0 : 1; }
  const [file, ...rest] = args;
  if (!rest.length) { err(`give a line to run on ${file}\n${USAGE}\n`); return 2; }
  try {
    if (rest[0] === 'mcp' && rest.length === 1) {
      open(file, { world, caller: 'agent', surface: 'mcp', random }); // refuse a broken file before serving it
      const mcp = createMcp({ version: world.version ?? '0.0.0', call(tool, toolInput) { const { session } = open(file, { world, caller: 'agent', surface: 'mcp', random }), before = session.script(), r = session.dispatch(tool, toolInput); if (session.script() !== before) save(file, session); return r; } });
      await serveStdio(mcp, { input, output });
      return 0;
    }
    const { session, notes } = open(file, { world, caller: 'person', surface: 'cli', random });
    for (const n of notes) err(`note: ${n}\n`);
    const text = rest[0] === '-' && rest.length === 1 ? (stdin?.() ?? '') : rest.join(' ');
    const before = session.script();
    let code = 0;
    for (const line of text.split('\n')) {
      if (!line.trim()) continue;
      const results = session.run(line, { plan });
      for (const r of results) { (r.ok ? out : err)(render(r) + '\n'); if (!r.ok) code = 1; }
      if (code) break;
    }
    if (!plan && session.script() !== before) save(file, session);
    return code;
  } catch (e) {
    if (!(e instanceof Refusal)) throw e;
    err(`refused (${e.code}): ${e.message}\n`);
    return 2;
  }
}

// Run as the entry: argv[1] may be a link (npm's node_modules/.bin/affine-ui-compose), so its real path is what this module's URL is compared with (L-470).
const { realpathSync } = await import('node:fs'), { pathToFileURL } = await import('node:url');
const entry = (() => { try { return process.argv[1] ? pathToFileURL(realpathSync(process.argv[1])).href : ''; } catch { return ''; } })();
if (entry && import.meta.url === entry) {
  const { readFileSync } = await import('node:fs');
  const { loadWorld } = await import('./world.mjs');
  process.exitCode = await cli(process.argv.slice(2), { world: await loadWorld(), out: (s) => process.stdout.write(s), err: (s) => process.stderr.write(s), stdin: () => readFileSync(0, 'utf8'), input: process.stdin, output: process.stdout });
}
