import pw from '/Users/kimba/Projects/affine-ui/.claude/worktrees/loop-no-native/.claude/worktrees/no-native-lastrev-s6/node_modules/playwright/index.js';
const TIMED_OUT = Symbol('t');
const bounded = async (work, ms) => { let timer; try { return await Promise.race([work.then(() => undefined, (error) => ({ error })), new Promise((r) => { timer = setTimeout(() => r(TIMED_OUT), ms); })]); } finally { clearTimeout(timer); work.catch(() => {}); } };
for (const name of ['chromium', 'firefox', 'webkit']) {
  const b = await pw[name].launch(); const p = await b.newPage();
  for (const src of ['() => { throw undefined }', '() => Promise.reject()', '() => { throw null }', '() => { throw "" }', '() => { throw 0 }']) {
    const end = await bounded(p.evaluate(eval(src)), 5000);
    console.log(name, src, '->', end === undefined ? 'READ AS FINISHED' : end === TIMED_OUT ? 'timed out' : 'error: ' + JSON.stringify(String(end.error)).slice(0, 80), '| end?.error truthy:', !!end?.error);
  }
  await b.close();
}
