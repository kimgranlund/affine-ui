// @ts-check
/**
 * store.mjs: a document's file, for the doors that run in Node. It imports session.js and node:fs; it holds no rule about the document.
 *
 *   open(path, { world, caller, surface }) → { session, existed, notes }
 *   text(path) → string   a file a person's line names (`import page.html`), for `readFile`; no other door gives it, so an agent names no file
 *   save(path, session)
 *   keep(path, session, before)   saves where an act changed the script since `before`; a refused line alone makes no new file
 *   compare([before, after], { world }) → { same, files: [{ file, digest }, …], notes, diff }   two files' documents; a path with no file is refused
 *   compared(result) → string   the same as text
 *
 * The file is JSON: `{ format, ops, commands, digest, document, script }`. The script is the record: `open` replays it on an empty
 * document, which rebuilds the history (so undo reaches across runs), the handles and the open proposals, and then holds the result to the
 * file's `digest`. A file whose script does not replay to its digest was edited by hand, or was made by other ops: `open` refuses it and
 * says which, because a document nobody can replay is one nobody can undo or audit. A path with no file is a new, empty document, named Untitled until `document rename`.
 * Each door opens the file for each act and saves after it, so a person at the CLI and an agent behind the MCP server share one file.
 */
import { readFileSync, writeFileSync, existsSync, renameSync } from 'node:fs';
import { createSession, FILE_FORMAT } from '../session.js';
import { empty, Refusal } from '../document.js';
import { diff, diffLines } from '../diff.js';

/** @param {string} path @param {{ world: any, caller: string, surface: string, random?: () => number, readFile?: (path: string) => string }} options */
export function open(path, { world, caller, surface, random, readFile }) {
  if (!existsSync(path)) return { session: createSession({ world, caller, surface, random, readFile, doc: empty() }), existed: false, notes: [] };
  /** @type {any} */ let file;
  try { file = JSON.parse(readFileSync(path, 'utf8')); } catch (e) { throw new Refusal('file', `${path} is not JSON: ${/** @type {any} */ (e).message}`); }
  if (file?.format !== FILE_FORMAT || typeof file.script !== 'string') throw new Refusal('file', `${path} is not a compose document: its format is ${JSON.stringify(file?.format)}, not ${FILE_FORMAT}`);
  const session = createSession({ world, caller, surface, random, readFile, doc: empty(), script: file.script });
  if (file.digest !== undefined && session.digest() !== file.digest) throw new Refusal('file', `${path}: its script replays to ${session.digest()} and the file says ${file.digest}; ${session.notes.length ? session.notes.join('; ') : 'the document or the script was edited by hand'}. The script is the record: restore the file, or delete "document" and "digest" to accept what the script makes`);
  return { session, existed: true, notes: session.notes };
}
/** @param {string} path */
export function text(path) { try { return readFileSync(path, 'utf8'); } catch (e) { throw new Refusal('file', `${path} cannot be read: ${/** @type {any} */ (e).code ?? /** @type {any} */ (e).message}; a name with a space goes in quotes`, 'import "my page.html"'); } }
/** @param {string} path @param {ReturnType<typeof createSession>} session */
export function save(path, session) {
  const tmp = `${path}.tmp-${process.pid}`;
  writeFileSync(tmp, JSON.stringify(session.save(), null, 1) + '\n');
  renameSync(tmp, path);
}
/** After an act: a file that exists keeps its refusals too (the script is the record), a path with none gets a file only once a line was applied or proposed, so a mistyped command leaves nothing behind. @param {string} path @param {ReturnType<typeof createSession>} session @param {string} before the script ahead of the act */
export function keep(path, session, before) {
  const script = session.script(); if (script === before) return;
  if (existsSync(path) || script.split('\n').some((l) => l.trim() && (!l.startsWith('#') || l.startsWith('# proposed ')))) save(path, session);
}
/** @param {string[]} files the one before and the one after @param {{ world: any }} options */
export function compare(files, { world }) {
  if (files.length !== 2) throw new Refusal('parse', `diff takes two files, the one before and the one after; it got ${files.length}`, 'affine-ui-compose diff before.json after.json');
  const [a, b] = files.map((file) => {
    const { session, existed, notes } = open(file, { world, caller: 'ci', surface: 'ci' });
    if (!existed) throw new Refusal('file', `${file}: there is no such file`);
    return { file, digest: session.digest(), doc: session.doc, notes: notes.map((n) => `${file}: ${n}`) };
  });
  return { same: a.digest === b.digest, files: [a, b].map(({ file, digest }) => ({ file, digest })), notes: [...a.notes, ...b.notes], diff: diff(a.doc, b.doc) };
}
/** What `compare` found as text, every line of it. @param {ReturnType<typeof compare>} c */
export function compared({ same, files, diff: d }) {
  const lines = diffLines(d, { cap: Infinity });
  return [`${files.map((f) => f.file).join(' → ')}: ${same ? 'the same document' : `${lines.length} change${lines.length === 1 ? '' : 's'}`}`, ...lines, ''].join('\n');
}
