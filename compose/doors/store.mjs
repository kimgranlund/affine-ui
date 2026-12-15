// @ts-check
/**
 * store.mjs: a document's file, for the doors that run in Node. It imports session.js and node:fs; it holds no rule about the document.
 *
 *   open(path, { world, caller, surface }) → { session, existed, notes }
 *   save(path, session)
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

/** @param {string} path @param {{ world: any, caller: string, surface: string, random?: () => number }} options */
export function open(path, { world, caller, surface, random }) {
  if (!existsSync(path)) return { session: createSession({ world, caller, surface, random, doc: empty() }), existed: false, notes: [] };
  /** @type {any} */ let file;
  try { file = JSON.parse(readFileSync(path, 'utf8')); } catch (e) { throw new Refusal('file', `${path} is not JSON: ${/** @type {any} */ (e).message}`); }
  if (file?.format !== FILE_FORMAT || typeof file.script !== 'string') throw new Refusal('file', `${path} is not a compose document: its format is ${JSON.stringify(file?.format)}, not ${FILE_FORMAT}`);
  const session = createSession({ world, caller, surface, random, doc: empty(), script: file.script });
  if (file.digest !== undefined && session.digest() !== file.digest) throw new Refusal('file', `${path}: its script replays to ${session.digest()} and the file says ${file.digest}; ${session.notes.length ? session.notes.join('; ') : 'the document or the script was edited by hand'}. The script is the record: restore the file, or delete "document" and "digest" to accept what the script makes`);
  return { session, existed: true, notes: session.notes };
}
/** @param {string} path @param {ReturnType<typeof createSession>} session */
export function save(path, session) {
  const tmp = `${path}.tmp-${process.pid}`;
  writeFileSync(tmp, JSON.stringify(session.save(), null, 1) + '\n');
  renameSync(tmp, path);
}
