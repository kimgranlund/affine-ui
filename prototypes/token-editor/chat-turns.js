// The conversation as data: how an exchange ends, what of it the model reads next, and the form in which the tab keeps it through a reload. No page and no fetch.
// An exchange is { text, say, note, bad, changes, undone? }: the person's words ('' once they went back to the box), the model's, the page's own note under them
// and whether that note is a fault, what the answer changed (key → { before, after, was, now }), and once undone what the page said of it: { words, some }.
import { applyInput, snapshot } from './chat-design.js';

/** Why a reply ended before its time, or null where it ended as it should. @param {string | undefined} reason the API's stop_reason @returns {{ outcome: 'cut' | 'failed', words: string } | null} */
export function ending(reason) {
  if (reason === 'end_turn' || reason === 'tool_use' || reason === 'stop_sequence') return null;
  if (reason === 'refusal') return { outcome: 'failed', words: 'The model declined this request. Say it another way.' };
  return { outcome: 'cut', words: reason === 'max_tokens' ? 'The reply was cut off before it finished.' : `The reply stopped before it finished (${reason ?? 'no reason given'}).` };
}

/** What the model knows of the design after an exchange it will not read again: what it last read, with its own changes. What the person moved is still news to it. */
function knows(seen, changes) {
  if (!seen) return null;
  const out = { ...seen };
  for (const [key, { after }] of changes) if (after === undefined) delete out[key]; else out[key] = after;
  return out;
}

/**
 * Ends an exchange. The person's words go back to the box, and out of the conversation, when the answer failed, or was cut or stopped with nothing to show;
 * never over something typed since. An answer cut or stopped part way stands, so "go on" has something to go on from.
 * @param {any} turn
 * @param {{ outcome: 'done' | 'stopped' | 'cut' | 'failed', words?: string, box: string, before: any, now: any }} end `box`: what the box holds now; `before`, `now`: the design the model had read before this exchange, and last
 * @returns {{ turn: any, draft: string | null, seen: any }} the exchange as it stands, the text for the box or null, and the design the model knows
 */
export function settle(turn, { outcome, words = '', box, before, now }) {
  const left = Boolean(turn.say || turn.changes.size);
  const back = outcome !== 'done' && !box.trim() && (outcome === 'failed' || !left);
  const say = outcome === 'done'
    ? [turn.say ? '' : turn.changes.size ? 'Done.' : 'The model changed nothing and said nothing.']
    : [words, turn.changes.size ? 'What had already changed is listed here, with Undo.' : '', outcome !== 'cut' ? '' : left ? 'Send \u201cgo on\u201d for the rest, or ask for less at once.' : 'Ask for less at once.', back ? 'Your message is back in the box.' : ''];
  return {
    turn: { ...turn, text: back ? '' : turn.text, note: [...say, turn.note].filter(Boolean).join(' '), bad: outcome !== 'done' },
    draft: back ? turn.text : null,
    seen: back ? knows(before, turn.changes) : now,
  };
}

/** A failure whose message went back and that left nothing else: the next message takes its place. */
export const spent = (turn) => Boolean(turn) && !turn.text && !turn.say && !turn.changes.size;

/** The conversation as the model reads it: words only, a question and its answer in turn. An exchange whose words went back is not in it. */
export const historyOf = (turns) => turns.filter((t) => t.text).flatMap((t) => [{ role: 'user', content: t.text }, { role: 'assistant', content: t.say || t.note || '(no words)' }]);

const FORM = 1; // of what is kept: raise it when an exchange changes shape, and what an older page kept is dropped
/** What the tab keeps: the exchanges, the design they are about, what the model knows of it, and the text in the box. */
export const pack = (sys, { turns, design, seen, draft }) => ({ form: FORM, turns: turns.map((t) => ({ ...t, changes: [...t.changes] })), design: design.profile ? sys.json(design) : snapshot(sys, design), seen, draft });

const plain = (o) => o !== null && typeof o === 'object' && !Array.isArray(o);
/**
 * What a tab kept, read back, or null: all of it or nothing, since words about another design would mislead. The design goes through the test every tool call does.
 * @returns {{ turns: any[], design: any, seen: any, draft: string } | null}
 */
export function unpack(sys, empty, kept) {
  if (!plain(kept) || kept.form !== FORM || !Array.isArray(kept.turns) || !plain(kept.design) || typeof kept.draft !== 'string') return null;
  const imported = kept.design.profile ? sys.read(kept.design) : null;
  if (imported?.faults.length) return null;
  const design = imported?.design ?? empty();
  const fits = (values) => !applyInput(sys, empty(design.profile), values).skipped.length;
  if (!imported && applyInput(sys, design, kept.design).skipped.length) return null;
  const turns = [];
  for (const t of kept.turns) {
    if (!plain(t) || ![t.text, t.say, t.note].every((s) => typeof s === 'string') || typeof t.bad !== 'boolean' || !Array.isArray(t.changes)) return null;
    if (t.undone !== undefined && !(plain(t.undone) && typeof t.undone.words === 'string')) return null;
    for (const c of t.changes) {
      if (!Array.isArray(c) || typeof c[0] !== 'string' || !plain(c[1]) || typeof c[1].was !== 'string' || typeof c[1].now !== 'string') return null;
      if (![c[1].before, c[1].after].every((v) => fits({ [c[0]]: v ?? null }))) return null;
    }
    turns.push({ text: t.text, say: t.say, note: t.note, bad: t.bad, changes: new Map(t.changes.map(([key, { before, after, was, now }]) => [key, { before, after, was, now }])), ...(t.undone ? { undone: t.undone } : {}) });
  }
  return { turns, design, seen: plain(kept.seen) ? kept.seen : null, draft: kept.draft };
}

/**
 * One value kept for this tab. A browser may refuse the storage, and even its name; then nothing is kept and `write` says so.
 * @param {string} key @param {() => Storage} [storage]
 */
export const tabStore = (key, storage = () => sessionStorage) => ({
  read() { try { return JSON.parse(storage().getItem(key) ?? 'null'); } catch { return null; } },
  write(value) {
    try { storage().setItem(key, JSON.stringify(value)); return true; } catch { /* refused or full */ }
    try { storage().removeItem(key); } catch { /* refused */ } // an older conversation would pass for this one
    return false;
  },
});
