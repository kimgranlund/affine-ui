// What a check's output means to the gate, shared by check.mjs, which prints it, and stack.mjs, which reads it: pure functions and constants, nothing at the top level runs (L-128).
// So the owed mark does not depend on one wording in two files, and no reader of the output takes an engine that did not run for one that passed.

/** The flag stack.mjs `done` and `test` pass to check.mjs, never `batch`. */
export const OWED_FLAG = '--webkit-owed';
/** The mark of the one skip line `done` and `test` let through: WebKit not run on a locked screen, with OWED_FLAG. */
export const OWED = 'WEBKIT OWED';
/** The skip line of an engine that did not run. */
export const skipLine = (engine, why) => `skip  ${engine}: ${why}`;
/** WebKit owed to the batch: the line check.mjs prints. */
export const owedLine = () => skipLine('webkit', `${OWED}, the macOS session is locked (CGSSessionScreenIsLocked) and ${OWED_FLAG} was given: WebKit was not run; the batch must run it`);
/** The skip lines of a check's output: `owed`, whether WebKit's owed line is there; `refused`, every other skip line, each an engine or a check that did not run. */
export const skipsIn = (out) => {
  const lines = String(out).split('\n').filter((l) => /^skip\b/.test(l)), isOwed = (l) => l === owedLine();
  return { owed: lines.some(isOwed), refused: lines.filter((l) => !isOwed(l)) };
};
/** A check's last line: what failed, or that the run was partial (`partial`, its text), or the engines that did not run, or that everything passed. */
export const endText = ({ fails = [], partial = null, skipped = [] }) => [
  ...(fails.length ? [`\n${fails.length} failed:\n  ${fails.join('\n  ')}`] : []),
  ...(partial ? [`\n${partial}`] : []),
  ...(!fails.length && !partial ? [skipped.length ? `\nNOT THE GATE: every check that ran passed, and ${skipped.join(' and ')} did not run` : '\nall checks passed'] : []),
].join('\n');
/** What a suite page ran against what it was given, both lists of test file names: the problems. */
export const ranProblems = (given, ran) => {
  if (!Array.isArray(ran)) return ['the page did not say which test files it ran (window.suiteRan)'];
  const out = [], not = given.filter((f) => !ran.includes(f)), more = ran.filter((f) => !given.includes(f)), twice = ran.filter((f, i) => ran.indexOf(f) !== i);
  if (not.length) out.push(`given and not run: ${not.join(', ')}`);
  if (more.length) out.push(`run and not given: ${more.join(', ')}`);
  if (twice.length) out.push(`run twice: ${twice.join(', ')}`);
  return out;
};
/** The pass lines of a check's output: in all (`total`) and per engine, a line that starts `pass  <engine>:`. */
export const passCounts = (out) => {
  const c = { total: 0, chromium: 0, firefox: 0, webkit: 0 };
  for (const l of String(out).split('\n')) { if (!/^pass\b/.test(l)) continue; c.total++; const m = /^pass\s+(chromium|firefox|webkit):/.exec(l); if (m) c[m[1]]++; }
  return c;
};
/** Where `now` has fewer pass lines than `last` (the last green batch's counts; a key it lacks is not compared): one phrase each, none when nothing dropped. */
export const fewerThan = (now, last) => Object.keys(now).filter((k) => Number.isFinite(last?.[k]) && now[k] < last[k]).map((k) => `${k} ${now[k]} where the last green had ${last[k]}`);
