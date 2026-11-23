// Reviewer's mutations of the change path: applies one batch to the worktree's sources. Usage: node mutate.mjs <worktree> <batch>
// Then run `node scripts/check.mjs --only change` there and `git checkout -- .` after. Every replacement must match exactly once or the script stops.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const [worktree, batch] = process.argv.slice(2);
const E = 'kit/core/element.js', C = 'kit/core/change.js';
const M = {
  A_noRefusal: [E, "if (proposal.defaultPrevented) return false;", ""],
  B_writeFirst: [E, "this.dispatchEvent(proposal);\n      if (proposal.defaultPrevented) return false;\n      if (write) write(next); else self[key] = next;", "if (write) write(next); else self[key] = next;\n      this.dispatchEvent(proposal);\n      if (proposal.defaultPrevented) return false;"],
  C_noUnchanged: [E, "if (Object.is(previous, next)) return false;", ""],
  D_alwaysCancelable: [E, "bubbles: true, composed: true, cancelable });", "bubbles: true, composed: true, cancelable: true });"],
  E_noFreeze: [E, "Object.freeze({ key, value: next, previous, reason, source, event })", "({ key, value: next, previous, reason, source, event })"],
  F_noFinally: [C, "try {\n    return run();\n  } finally {\n    cause = outer;\n  }", "const r = run();\n  cause = outer;\n  return r;"],
  G_noAgentWins: [C, "if (cause === 'agent') return cause;", ""],
  H_noPhase: [C, "outer !== event && outer.eventPhase !== Event.NONE", "outer !== event"],
  I_noScopeInPropose: [E, "return withSource(source, () => {\n      const proposal", "return (() => {\n      const proposal"],
  I2: [E, "      return true;\n    });\n  }", "      return true;\n    })();\n  }"],
  J_inputNotComposed: [E, "new InputEvent('input', { bubbles: true, composed: true, ...input }) : new Event", "new InputEvent('input', { bubbles: true, ...input }) : new Event"],
  K_inputEventNoBubbles: [E, "new InputEvent('input', { bubbles: true, composed: true, ...input }) : new Event", "new InputEvent('input', { composed: true, ...input }) : new Event"],
  L_noLastPointer: [C, "lastPointer = pointerSource(/** @type {PointerEvent} */ (event).pointerType);", ";"],
  M_plainInputNoBubbles: [E, ": new Event('input', { bubbles: true }));", ": new Event('input'));"],
  N_changeNoBubbles: [E, "this.dispatchEvent(new Event('change', { bubbles: true }));", "this.dispatchEvent(new Event('change'));"],
  O_imperativeNotProgrammatic: [C, "if (reason === 'imperative') return 'programmatic';", ""],
  P_changeBeforeInput: [E, "    if (type !== 'input') this.dispatchEvent(new Event('change', { bubbles: true }));\n", ""],
  P2: [E, "  announce(type, input) {\n", "  announce(type, input) {\n    if (type !== 'input') this.dispatchEvent(new Event('change', { bubbles: true }));\n"],
  Q_noCoerce: [E, "const next = p ? coerce(p, value) : value;", "const next = value;"],
  R_writeIgnored: [E, "if (write) write(next); else self[key] = next;", "self[key] = next;"],
  S_scopeNeverFillsProgrammatic: [C, "return source === 'programmatic' && cause ? cause : source;", "return source;"],
  T_noKeyup: [C, "['keydown', 'keyup', 'pointerdown'", "['keydown', 'pointerdown'"],
  U_noKeydown: [C, "['keydown', 'keyup', 'pointerdown'", "['keyup', 'pointerdown'"],
  V_onlyKeys: [C, "['keydown', 'keyup', 'pointerdown', 'pointerup', 'pointercancel', 'mousedown', 'mouseup', 'click', 'touchstart', 'touchend']", "['keydown', 'keyup']"],
  W_beforechangeNotComposed: [E, "{ detail, bubbles: true, composed: true, cancelable }", "{ detail, bubbles: true, cancelable }"],
  X_agentNotNull: [E, "static agent = null;", "static agent = /** @type {any} */ ({ component: 'x', key: 'value', actions: [] });"],
  Y_untrustedPointerIgnored: [C, "return pointerSource(event.pointerType);\n  }\n  if (!event)", "}\n  if (!event)"],
  Z_trustedInputIsProgrammatic: [C, "return event.inputType === 'insertFromDrop' || event.inputType === 'deleteByDrag' ? lastPointer ?? 'mouse' : 'keyboard';", "return null;"],
  AA_announceNoneStillAnnounces: [E, "if (announce !== 'none') this.announce(announce, input);", "this.announce(announce === 'none' ? 'input' : announce, input);"],
  AB_dropClickDetail: [C, "return event.detail > 0 ? lastPointer ?? 'mouse' : null;", "return lastPointer ?? 'mouse';"],
  AC_keyboardEventNull: [C, "if (typeof KeyboardEvent !== 'undefined' && event instanceof KeyboardEvent) return 'keyboard';", ""],
  AD_announceInputMode: [E, "if (type !== 'input') this.dispatchEvent(new Event('change', { bubbles: true }));", "this.dispatchEvent(new Event('change', { bubbles: true }));"],
};
const batches = {
  1: ['A_noRefusal', 'C_noUnchanged', 'E_noFreeze', 'J_inputNotComposed', 'G_noAgentWins'],
  2: ['B_writeFirst', 'D_alwaysCancelable', 'F_noFinally', 'H_noPhase'],
  3: ['I_noScopeInPropose', 'I2', 'L_noLastPointer', 'O_imperativeNotProgrammatic', 'P_changeBeforeInput', 'P2', 'Q_noCoerce', 'R_writeIgnored', 'X_agentNotNull'],
  4: ['K_inputEventNoBubbles', 'N_changeNoBubbles', 'S_scopeNeverFillsProgrammatic', 'T_noKeyup', 'AA_announceNoneStillAnnounces', 'W_beforechangeNotComposed'],
  5: ['M_plainInputNoBubbles', 'U_noKeydown', 'Y_untrustedPointerIgnored', 'Z_trustedInputIsProgrammatic', 'AB_dropClickDetail'],
  6: ['V_onlyKeys', 'AC_keyboardEventNull', 'AD_announceInputMode'],
};
const names = batches[batch] ?? batch.split(',');
for (const name of names) {
  const [file, from, to] = M[name];
  const path = join(worktree, file);
  const text = readFileSync(path, 'utf8');
  const count = text.split(from).length - 1;
  if (count !== 1) { console.error(`${name}: matched ${count} times in ${file}`); process.exit(1); }
  writeFileSync(path, text.replace(from, () => to));
  console.log(`applied ${name}`);
}
