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
/** The words of the Astro example's stated skip (D195): `astro build` exits 1 on Linux. */
export const ASTRO_SKIP = 'not built on Linux (D195): the Astro example is proven on macOS only';
/** The stated skip of the Astro example, its build (`part` empty) or its browser lines (`'browser'`): examples.mjs prints it on Linux. */
export const astroLine = (part = '') => skipLine(`examples/astro${part ? ` (${part})` : ''}`, ASTRO_SKIP);
/** The stated skip of WebKit's site form line on Linux (D196): site-check.mjs prints it once per run of that section. */
export const siteFormLine = () => skipLine('webkit: site form', 'WebKit on Linux takes no typing in a contenteditable anchor once form.reportValidity() has shown its bubble, an engine fault with no kit code in it (D196, L-403): the form sheet\'s line is proven on macOS only');
/** Every line a check may print as a stated skip, and the platform that may print it: a line not equal to one of these is a check that did not run. */
export const statedLines = (platform = process.platform) => (platform === 'linux' ? [astroLine(), astroLine('browser'), siteFormLine()] : []);
/** The skip lines of a check's output: `owed`, whether WebKit's owed line is there; `stated`, the stated skips of `platform`; `refused`, every other skip line, each an engine or a check that did not run. */
export const skipsIn = (out, platform = process.platform) => {
  const lines = String(out).split('\n').filter((l) => /^skip\b/.test(l)), isOwed = (l) => l === owedLine(), allowed = statedLines(platform), isStated = (l) => allowed.includes(l);
  return { owed: lines.some(isOwed), stated: lines.filter(isStated), refused: lines.filter((l) => !isOwed(l) && !isStated(l)) };
};
/** The test lines Chromium and Firefox run and WebKit does not, by design (the engine lacks the feature: no `skip` line is printed, the test is not registered). `engineGapsOk` expects Firefox this many passes over WebKit; a check line holds each `find` (the words of `line` that its `file` holds) (L-417). */
export const WEBKIT_ABSENT = [
  { line: 'html and jsx bind alike: a keyed list keeps focus and connected elements through a reorder', find: 'a keyed list keeps focus and connected elements through a reorder', file: 'kit/test/templates.test.js', why: 'WebKit has no Element.moveBefore, and the row runs only where it exists' },
  { line: "materials: under forced colours each side of a lit part's border", find: "materials: under forced colours each side of a lit part's border", file: 'scripts/check/browser.mjs', why: 'WebKit cannot emulate forced colours (L-118); the check prints a note, not a pass' },
];
/** The lines Chromium alone runs, by design: `engineGapsOk` expects it this many passes over Firefox; a check line holds each `find` as it does WEBKIT_ABSENT's. */
export const CHROMIUM_ONLY = [
  { line: 'a removed ui-field waiting on an element that is never defined is collected', find: 'waiting on an element that is never defined is collected', file: 'scripts/check/browser.mjs', why: 'only Chromium lets a test ask for a garbage collection' },
  { line: 'materials: under prefers-reduced-transparency a button, a card, a dialog surface and a menu are solid', find: 'materials: under prefers-reduced-transparency a button', file: 'scripts/check/browser.mjs', why: 'Firefox and WebKit do not know the query; the check prints a note, not a pass' },
  { line: "site: /components/button: React, Vue, Svelte and the kit's JSX render the same button", find: "React, Vue, Svelte and the kit's JSX, at the versions the repo pins", file: 'scripts/site-check.mjs', why: 'the frameworks are built and run once, in one engine' },
];
/** Whether the engines' pass counts `per` ([chromium, firefox, webkit]) keep the gap of a full run, allowing the stated WebKit skip lines of `out`: Chromium the CHROMIUM_ONLY lines over Firefox, Firefox the WEBKIT_ABSENT lines over WebKit and at most one more for each stated WebKit line. */
export const engineGapsOk = (per, out, platform = process.platform) => {
  const lost = skipsIn(out, platform).stated.filter((l) => l.startsWith('skip  webkit')).length, base = WEBKIT_ABSENT.length;
  return per[0] === per[1] + CHROMIUM_ONLY.length && per[1] - per[2] >= base && per[1] - per[2] <= base + lost;
};
/** The last green's counts for `platform` from the queue's `greenCounts`: the flat keys (`total`, `chromium`, `firefox`, `webkit`) are macOS's (darwin, every green before L-401), another platform's are under its own name, and a platform with none stored is null. */
export const countsOf = (stored, platform = process.platform) => {
  if (!stored) return null;
  if (platform === 'darwin') return Number.isFinite(stored.total) ? stored : stored.darwin ?? null;
  return stored[platform] ?? null;
};
/** `stored` with `counts` set for `platform`, the other platforms' kept: darwin's stay the flat keys, so what reads them (the digest) still reads macOS's. */
export const withCounts = (stored, counts, platform = process.platform) => (platform === 'darwin' ? { ...counts, ...Object.fromEntries(Object.entries(stored ?? {}).filter(([, v]) => v && typeof v === 'object')) } : { ...(stored ?? {}), [platform]: counts });
/** The text of the last line of a check that passed in full: stack.mjs `batch` tags only an output that ends with it. */
export const END_PASSED = 'all checks passed';
/** Whether a check's output ends with the end line of a full pass (blank lines after it aside): a check that was killed, or whose tail was lost, does not. */
export const endsPassed = (out) => String(out).trimEnd().split('\n').at(-1) === END_PASSED;
/** Write `text` to stdout, wait until stdout and stderr have drained, then exit with `code`: on macOS a pipe is asynchronous, so a bare process.exit drops what a slow reader has not taken (L-153). */
export const exitDrained = async (code, text = '', stdout = process.stdout, stderr = process.stderr) => {
  const flush = (stream, data) => new Promise((resolve) => stream.write(data, () => resolve()));
  await flush(stdout, text ? `${text}\n` : ''); await flush(stderr, '');
  process.exit(code);
};
/** A check's last line: what failed, or that the run was partial (`partial`, its text), or the engines that did not run, or that everything passed. */
export const endText = ({ fails = [], partial = null, skipped = [] }) => [
  ...(fails.length ? [`\n${fails.length} failed:\n  ${fails.join('\n  ')}`] : []),
  ...(partial ? [`\n${partial}`] : []),
  ...(!fails.length && !partial ? [skipped.length ? `\nNOT THE GATE: every check that ran passed, and ${skipped.join(' and ')} did not run` : `\n${END_PASSED}`] : []),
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
