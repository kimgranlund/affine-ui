#!/usr/bin/env node
// @ts-check
/**
 * cli.mjs: the shell door: argv becomes lines. It imports store.mjs, mcp.mjs, world.mjs and session.js; it holds no rule about the document.
 *
 *   node compose/doors/cli.mjs <file> '<line>'        run one line on the file's document and save it (caller: person); `import page.html` reads that page
 *   node compose/doors/cli.mjs <file> --plan '<line>' say what the line would change; keep nothing
 *   node compose/doors/cli.mjs <file> -               lines from the standard input, each its own transaction; stops at the first refused
 *   node compose/doors/cli.mjs <file> mcp             serve the file to an agent over stdio (caller: agent), until the input ends
 *   node compose/doors/cli.mjs <file> preview [--port=N]   a live page of every screen in every state on 127.0.0.1 (4180), redrawn on each change, until stopped
 *   node compose/doors/cli.mjs <file> chat [--model=sonnet|haiku] [--effort=low|medium|high] [--port=N]   the preview with a chat, and a prompt here (D233)
 *   node compose/doors/cli.mjs diff <before> <after>   what differs between two files' documents, whole; exit 0 whether they differ or not
 *   node compose/doors/cli.mjs describe [topic]       the commands, with no file
 *
 * Give the line as one quoted argument: a shell strips the quotes of `"Save"`, and the line needs them. Several arguments are joined by spaces.
 * Exit 0: every line ran. 1: a line was refused (its message and a line that works on the standard error). 2: it could not run.
 * With --json (`<file> --json '<line>'` or a script), one object on the standard output whatever happens: { ok, file, digest, notes, results }, each result whole (session.js, Result); describe gives { ok, results }, diff { ok, same, files, notes, diff }; or { ok: false, failed, code, teach } where it could not run.
 * `cli(argv, io)` is the whole door, with the world, the streams and the random source handed in, so a check runs it without a process.
 */
import { open, text as readFile, keep, compare, compared } from './store.mjs';
import { createMcp, serveStdio } from './mcp.mjs';
import { createPreview, servePreview } from './preview.mjs';
import { createChat, keyFrom } from './model.mjs';
import { startChat } from './chat.mjs';
import { createSession, render } from '../session.js';
import { Refusal } from '../document.js';

/** Every form of the command, the one that teaches the rest first. */
const FORMS = ['describe [topic]', "<file> '<line>'", "<file> --plan '<line>'", '<file> -', "<file> --json '<line>'", 'diff <before> <after>', '<file> mcp', '<file> preview [--port=N]', '<file> chat [--model=M] [--effort=E] [--port=N]'];
const USAGE = FORMS.map((f) => `affine-ui-compose ${f}`).join('\n');

/** @param {string[]} argv @param {{ world: any, out: (s: string) => void, err: (s: string) => void, stdin?: () => string, input?: any, output?: any, random?: () => number, env?: Record<string, string | undefined>, fetch?: typeof globalThis.fetch, served?: (s: { url: string, close: () => Promise<void> }) => any }} io @returns {Promise<number>} */
export async function cli(argv, { world, out, err, stdin, input, output, random, env = {}, fetch, served }) {
  const args = argv.filter((a) => a !== '--plan' && a !== '--json'), plan = argv.includes('--plan'), json = argv.includes('--json');
  const print = (/** @type {object} */ value) => out(`${JSON.stringify(value, null, 2)}\n`);
  const stop = (/** @type {string} */ text, /** @type {object} */ why) => { if (json) print({ ok: false, ...why }); else err(text); return 2; };
  if (!args.length) return stop(`${USAGE}\n`, { failed: `usage: ${USAGE.replaceAll('\n', ' | ')}` });
  if (args[0] === '--help' || args[0] === '-h') { out(`${USAGE}\n`); return 0; }
  if (args[0] === 'describe') { const r = createSession({ world, surface: 'cli' }).run(args.join(' '))[0]; if (json) print({ ok: r.ok, results: [r] }); else (r.ok ? out : err)(render(r) + '\n'); return r.ok ? 0 : 1; }
  const [file, ...rest] = args;
  if (!rest.length && file !== 'diff') return stop(`give a line to run on ${file}\n${USAGE}\n`, { failed: `give a line to run on ${file}` });
  if (json && ['mcp', 'preview', 'chat'].includes(rest[0])) return stop('', { failed: `${rest[0]} serves until it is stopped, so it has no --json` });
  try {
    if (file === 'diff') {
      const c = compare(rest, { world }); if (!json) for (const n of c.notes) err(`note: ${n}\n`);
      return json ? print({ ok: true, ...c }) : out(compared(c)), 0;
    }
    if (rest[0] === 'mcp' && rest.length === 1) {
      open(file, { world, caller: 'agent', surface: 'mcp', random }); // refuse a broken file before serving it
      const mcp = createMcp({ version: world.version ?? '0.0.0', call(tool, toolInput) { const { session } = open(file, { world, caller: 'agent', surface: 'mcp', random }), before = session.script(), r = session.dispatch(tool, toolInput); keep(file, session, before); return r; } });
      return await serveStdio(mcp, { input, output }), 0;
    }
    // A checkout's world links /tokens/ and /kit/ under base=/, so the preview serves those folders; an installed package's world names CDN addresses.
    const root = world.files ? null : new URL('../../', import.meta.url), flags = Object.fromEntries(rest.slice(1).map((a) => /^--(model|effort|port)=(.+)$/.exec(a)?.slice(1) ?? ['bad', a]));
    if (rest[0] === 'chat' && flags.bad) { err(`refused (chat): ${flags.bad} is no flag of chat; its flags are --model=, --effort= and --port=\n`); return 2; }
    if (rest[0] === 'chat') {
      open(file, { world, caller: 'agent', surface: 'mcp', random }); // refuse a broken file before serving it
      const key = keyFrom(env); if (!key) { err('refused (key): the chat needs an Anthropic API key in this shell: set AFFINE_ANTHROPIC_API_KEY or ANTHROPIC_API_KEY; without one, use preview with an agent through mcp\n'); return 2; }
      await startChat({ file, world, chat: createChat({ file, world, key, model: flags.model, effort: flags.effort, fetch, random }), port: flags.port ? Number(flags.port) : undefined, root, input, output: { write: out }, served });
      return 0;
    }
    if (rest[0] === 'preview' && rest.length <= 2 && (rest.length === 1 || /^--port=\d+$/.test(rest[1]))) {
      open(file, { world, caller: 'ci', surface: 'ci', random }); // refuse a broken file before serving it
      const s = await servePreview(createPreview({ file, world, root }), { port: rest[1] ? Number(rest[1].slice(7)) : 4180 });
      out(`preview of ${file}: ${s.url}\nit redraws whenever the file changes; stop with Ctrl+C\n`);
      return await served?.(s), 0;
    }
    const { session, notes } = open(file, { world, caller: 'person', surface: 'cli', random, readFile }); if (!json) for (const n of notes) err(`note: ${n}\n`);
    const text = rest[0] === '-' && rest.length === 1 ? (stdin?.() ?? '') : rest.join(' '), before = session.script(), /** @type {import('../session.js').Result[]} */ results = [];
    for (const line of text.split('\n')) {
      for (const r of session.run(line, { plan })) { results.push(r); if (!json) (r.ok ? out : err)(render(r) + '\n'); }
      if (results.at(-1)?.ok === false) break;
    }
    const ok = results.every((r) => r.ok); if (!plan) keep(file, session, before);
    if (json) print({ ok, file, digest: session.digest(), notes, results });
    return ok ? 0 : 1;
  } catch (e) {
    if (!(e instanceof Refusal)) throw e;
    return stop(`refused (${e.code}): ${e.message}${e.teach ? `; try ${e.teach}` : ''}\n`, { failed: e.message, code: e.code, teach: e.teach });
  }
}

// Run as the entry: argv[1] may be a link (npm's node_modules/.bin/affine-ui-compose), so its real path is what this module's URL is compared with (L-470).
const { realpathSync } = await import('node:fs'), { pathToFileURL } = await import('node:url');
const entry = (() => { try { return process.argv[1] ? pathToFileURL(realpathSync(process.argv[1])).href : ''; } catch { return ''; } })();
if (entry && import.meta.url === entry) {
  const { readFileSync } = await import('node:fs');
  const { loadWorld } = await import('./world.mjs');
  process.exitCode = await cli(process.argv.slice(2), { world: await loadWorld(), env: process.env, out: (s) => process.stdout.write(s), err: (s) => process.stderr.write(s), stdin: () => readFileSync(0, 'utf8'), input: process.stdin, output: process.stdout });
}
