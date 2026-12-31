// The chat as data: how an answer ends, and the form in which the tab keeps the chat and its screen through a reload. No page and no fetch.
// The chat's record is a list of entries, in the order drawn:
//   { from: 'person', text, with: [name] }
//   { from: 'agent', say, lines: [line], refused: { message, teach? } | null, proposals: [{ id, line, done }], bad, note, spent }   `spent`: a failure whose message went back to the box
//   { from: 'gesture', line, words, how, refused }
import { restoreSession } from './doc.js';

/** Why a reply ended before its time, in words, or '' where it ended as it should. A refusal is an error of its own (model.js). @param {string | undefined} reason the API's stop_reason */
export function early(reason) {
  if (reason === 'end_turn' || reason === 'tool_use' || reason === 'stop_sequence') return '';
  return reason === 'max_tokens' ? 'The reply was cut off before it finished.' : `The reply stopped before it finished (${reason ?? 'no reason given'}).`;
}

/**
 * An answer that did not end well: whether the person's words go back to the box, and out of the chat, and what the page says. A failed or stopped answer changes
 * nothing here, since its lines are replayed only at its end; a cut one that said or changed something stands, so "go on" has something to go on from.
 * @param {{ words: string, cut?: boolean, left?: boolean, changed?: boolean, box: string }} end `left`: it said or did something; `changed`: the screen; `box`: what the box holds now, which nothing replaces
 */
export function settle({ words, cut = false, left = false, changed = false, box }) {
  const back = !left && !box.trim();
  const on = !cut ? '' : left ? `${changed ? 'What it changed is kept. ' : ''}Send \u201cgo on\u201d for the rest, or ask for less at once.` : 'Ask for less at once, or set the thinking lower.';
  return { back, note: [words, on, back ? 'Your message is back in the box.' : ''].filter(Boolean).join(' ') };
}

const FORM = 1; // of what is kept: raise it when an entry changes shape, and what an older page kept is dropped
/** What the tab keeps. The screen is its session's script, with the digest of the document it must replay to. */
export const pack = ({ s, log, history, extras, draft }) => ({ form: FORM, script: s.script(), digest: s.digest(), log, history, extras: extras.map((x) => x.value), draft });

const plain = (o) => o !== null && typeof o === 'object' && !Array.isArray(o);
const text = (...all) => all.every((s) => typeof s === 'string');
const texts = (list) => Array.isArray(list) && text(...list);
const fault = (e) => e === null || (plain(e) && text(e.message, e.teach ?? ''));
const ENTRY = {
  person: (e) => text(e.text) && texts(e.with),
  agent: (e) => text(e.say, e.bad, e.note) && texts(e.lines) && fault(e.refused) && typeof e.spent === 'boolean' && Array.isArray(e.proposals) && e.proposals.every((p) => plain(p) && text(p.id, p.line, p.done)),
  gesture: (e) => text(e.line, e.words, e.how) && fault(e.refused),
};
/**
 * What a tab kept, read back, or null: all of it or nothing, since words about another screen would mislead.
 * @returns {{ s: any, log: any[], history: any[], extras: string[], draft: string } | null}
 */
export function unpack(world, kept) {
  if (!plain(kept) || kept.form !== FORM || !text(kept.script, kept.digest, kept.draft) || !texts(kept.extras) || !Array.isArray(kept.log) || !Array.isArray(kept.history)) return null;
  if (!kept.log.every((e) => plain(e) && Object.hasOwn(ENTRY, e.from) && ENTRY[e.from](e))) return null;
  if (kept.history.length % 2 || !kept.history.every((m, i) => plain(m) && m.role === (i % 2 ? 'assistant' : 'user') && text(m.content) && m.content)) return null;
  const s = restoreSession(world, kept);
  return s && { s, log: kept.log, history: kept.history.map(({ role, content }) => ({ role, content })), extras: kept.extras, draft: kept.draft };
}

/**
 * One value kept for this tab. A browser may refuse the storage, and even its name; then nothing is kept and `write` says so.
 * @param {string} key @param {() => Storage} [storage]
 */
export const tabStore = (key, storage = () => sessionStorage) => ({
  read() { try { return JSON.parse(storage().getItem(key) ?? 'null'); } catch { return null; } },
  write(value) {
    try { storage().setItem(key, JSON.stringify(value)); return true; } catch { /* refused or full */ }
    try { storage().removeItem(key); } catch { /* refused */ } // an older chat would pass for this one
    return false;
  },
});
