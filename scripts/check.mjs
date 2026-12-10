// One command that says whether the repo is sound. Exit 0: every check passed. Exit 1: a check failed. Exit 2: it could not run.
// node scripts/check.mjs            everything
// node scripts/check.mjs --static   skip the browser (no Playwright needed)
// node scripts/check.mjs --webkit-owed   a locked screen makes WebKit a `skip` line saying it is owed, not a FAIL (stack.mjs done; never the batch)
// node scripts/check.mjs --only a,b a PARTIAL run for a lane that builds: the static sections, then per engine only kit/test/<a>.test.js and <b>.test.js and the
//                                   headless, props, examples and reach lines of a and b, and the parser-form line (a component id, a block's, shell's or private component's tag, or pattern-<id>);
//                                   `pages` adds the demo pages and the jig. Its last line says it was partial; it is never the gate.
import { fails, notRun, onlyArg } from './check/shared.mjs';
import { endText, exitDrained } from './gate.mjs'; // what this check's output means to stack.mjs

// Before anything runs: a name this list does not hold is exit 2 at once, with the nearest valid names. `--names-only` stops there (stack.mjs done asks it before it builds).
if (onlyArg || process.argv.includes('--names-only')) {
  const { onlyNames, unknownOnly } = await import('./lib.mjs'); const valid = await onlyNames(); const bad = unknownOnly(onlyArg ?? [], valid.all);
  if (!onlyArg?.length || bad.length) {
    console.log(`--only ${(onlyArg ?? []).join(',')}: ${onlyArg?.length ? bad.map((b) => `unknown "${b.name}"${b.suggest.length ? ` (did you mean ${b.suggest.join(', ')}?)` : ''}`).join('; ') : 'names nothing'}. A name is a component id (kit/components/registry.ts), a block's, shell's or private component's tag, pattern-<id>, a file kit/test/<name>.test.js, pages (the demo and the jig), or site.`);
    process.exit(2);
  }
  if (process.argv.includes('--names-only')) { console.log(`--only ${onlyArg.join(',')}: every name is valid`); process.exit(0); }
}

const S = {}; // what a section declares that a later one reads (scripts/check/<section>.mjs)
await (await import('./check/build.mjs')).default(S);
await (await import('./check/tokens.mjs')).default(S);
await (await import('./check/kit.mjs')).default(S);
await (await import('./check/packages.mjs')).default(S);
await (await import('./check/examples.mjs')).default(S);
await (await import('./check/layers.mjs')).default(S);
await (await import('./check/schema.mjs')).default(S);
await (await import('./check/before-the-script.mjs')).default(S);
await (await import('./check/conformance.mjs')).default(S);
await (await import('./check/generated.mjs')).default(S);
await (await import('./check/site.mjs')).default(S);
await (await import('./check/prototypes.mjs')).default(S);
await (await import('./check/agents.mjs')).default(S);
await (await import('./check/records.mjs')).default(S);
await (await import('./check/vocabulary.mjs')).default(S);
await (await import('./check/entry-files.mjs')).default(S);
await (await import('./check/browser.mjs')).default(S);

const { partial, only, onlyFiles } = S;
await exitDrained(fails.length ? 1 : 0, endText({ fails, skipped: notRun, partial: !partial ? null : `PARTIAL RUN, NOT THE GATE (--only ${onlyArg.join(',')}): the static sections, ${process.argv.includes('--static') ? 'no browser,' : `test files ${onlyFiles.join(', ') || '(none)'} the parser-form lines and the props, headless, examples and reach lines of the named items${only.has('pages') ? ', and the demo pages and the jig' : ''}; not run: every other test file, the motion and GC lines${only.has('pages') ? '' : ', the demo pages, the jig and the colour-scheme line'}.`} Run npm run check before you finish.` }));
