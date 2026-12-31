// check.mjs's section "prototypes": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { readdir } from 'node:fs/promises';
import { posix } from 'node:path';
import { at, read } from '../fs.mjs';
import { PROTOTYPES } from '../build/registries.mjs'; // the prototypes folder's one name (D60)
import { section, check } from './shared.mjs';
import { stripCss, stripJs } from '../strip.mjs';

export default async function run(S) {
// ---- prototypes (D60, prototypes/CONTEXT.md): a light check. The registry is well formed and matches its folders; a prototype links only the kit and the tokens (and its own files) by relative paths that exist;
// and nothing in the system names the folder, so that it can move. Pure functions over a file source, so the disk and the fixtures go through the same code.
section('prototypes');
{
  const STATUSES = ['example', 'trial', 'promoted', 'dropped'];
  /** A text with its comments gone: HTML's and CSS's block comments everywhere, a `//` line comment only in a script file (in HTML and CSS it starts a protocol-relative address). */
  const stripCode = (path, text) => { const t = text.replace(/<!--[\s\S]*?-->/g, ''); return /\.(m?js|ts)$/i.test(path) ? stripJs(t) : stripCss(t); };
  const KEYS = ['id', 'name', 'summary', 'status', 'date', 'became'];
  /** The written exceptions to the link rule, by prototype (prototypes/CONTEXT.md, D215): what else in the repo that one prototype alone may load. A name ending in / is a folder. */
  const EXCEPTIONS = { 'chat-canvas': ['compose/', 'scripts/validate.mjs'] };
  const excepted = (id, to) => (EXCEPTIONS[id] ?? []).some((e) => (e.endsWith('/') ? to.startsWith(e) : to === e));
  /** The places a text links or imports: html href and src, JS import and from, CSS @import and url(). Comments are stripped first: a comment loads nothing. Any case, spaces around `=` and inside `import (`. */
  const refsIn = (path, text) => {
    // a line comment only in a script file: in HTML and CSS `//` starts a protocol-relative address, which must be seen
    const bare = stripCode(path, text);
    const out = [];
    if (/\.html?$/i.test(path)) for (const m of bare.matchAll(/\b(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+))/gi)) out.push(m[1] ?? m[2] ?? m[3]);
    for (const m of bare.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"'\n]+)["']/gi)) out.push(m[1]);
    for (const m of bare.matchAll(/(?:@import\s+(?:url\(\s*)?|\burl\(\s*)["']?([^"')\s;]+)/gi)) out.push(m[1]);
    return out.filter((r) => r !== '' && !r.startsWith('#'));
  };
  /** `src`: { entries (the registry's default export, or anything), files: { path: text } under the folder, exists(path) for the rest of the repo, dir }. Returns problems. */
  const prototypeProblems = ({ entries, files, exists, dir }) => {
    const out = [];
    if (!Array.isArray(entries)) return [`${dir}/registry.ts has no list as its default export`];
    const ids = entries.map((e) => e?.id);
    entries.forEach((e, i) => {
      const at = `${dir}/registry.ts entry ${i + 1} (${e?.id ?? 'no id'})`;
      for (const k of Object.keys(e ?? {})) if (!KEYS.includes(k)) out.push(`${at}: unknown field ${k}; an entry holds ${KEYS.join(', ')}`);
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e?.id ?? '')) out.push(`${at}: the id is lowercase words joined by hyphens`);
      if (ids.filter((x) => x === e?.id).length > 1) out.push(`${at}: the id is used twice`);
      if (!String(e?.name ?? '').trim()) out.push(`${at}: needs a name`);
      if (!/^[^\n]*[.!?]$/.test(String(e?.summary ?? '').trim()) || /[.!?]\s+[A-Z]/.test(String(e?.summary ?? ''))) out.push(`${at}: the summary is one sentence`);
      if (!STATUSES.includes(e?.status)) out.push(`${at}: status ${JSON.stringify(e?.status)} is none of ${STATUSES.join(', ')}`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(e?.date ?? '')) out.push(`${at}: the date is YYYY-MM-DD`);
      if ((e?.status === 'promoted') !== (e?.became !== undefined)) out.push(`${at}: \`became\` is written for a promoted prototype, and only for one`);
      else if (e?.became !== undefined && !(/^kit\/(components|patterns|blocks|shells)\/[a-z0-9-]+$/.test(e.became) && exists(e.became))) out.push(`${at}: became ${e.became}, which is no item folder of a layer (kit/components/<id>, …)`);
      if (e?.id && files[`${dir}/${e.id}/index.html`] === undefined) out.push(`${at}: no ${dir}/${e.id}/index.html`);
    });
    const folders = [...new Set(Object.keys(files).map((f) => f.slice(dir.length + 1).split('/')).filter((p) => p.length > 1).map((p) => p[0]))];
    for (const f of folders) if (!ids.includes(f)) out.push(`${dir}/${f}/ has no entry in ${dir}/registry.ts`);
    for (const [path, text] of Object.entries(files)) {
      const own = path.slice(dir.length + 1).split('/');
      if (own.length < 2 || !/\.(html?|m?js|css)$/i.test(path)) continue;
      const home = `${dir}/${own[0]}/`;
      for (const ref of refsIn(path, text)) {
        if (/^[a-z][a-z0-9+.-]*:/i.test(ref) || ref.startsWith('/')) { out.push(`${path} links ${ref}: only a relative path into kit/, tokens/ or its own folder`); continue; }
        const to = posix.normalize(posix.join(posix.dirname(path), ref.split(/[?#]/)[0]));
        const inside = to.startsWith(home) || /^(kit|tokens)\//.test(to) || excepted(own[0], to);
        if (!inside) out.push(`${path} links ${ref}, which is ${to}: only kit/, tokens/ and its own folder`);
        else if (!(to.startsWith(home) ? files[to] !== undefined : exists(to))) out.push(`${path} links ${ref}, which is ${to}: not in the tree`);
      }
    }
    return out;
  };
  /** `files`: { path: text } of the system's folders. Every file but a built one (under a dist folder) and the ones that must name the folder (the check, scripts/check.mjs and scripts/check/, and scripts/build/registries.mjs's PROTOTYPES) may not name a path under it: code with its comments stripped, prose as written. */
  const REVERSE = ['kit', 'tokens', 'site', 'demo', 'jig', 'scripts', 'compose'];
  const EXEMPT = ['scripts/check.mjs', 'scripts/check/', 'scripts/build/registries.mjs']; // a name ending in / is a folder
  const reverseProblems = (files, dir) => {
    const name = new RegExp(`(^|[^\\w-])${dir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/`, 'i');
    const out = [];
    for (const [path, text] of Object.entries(files)) {
      if (EXEMPT.some((e) => (e.endsWith('/') ? path.startsWith(e) : path === e)) || path.split('/').includes('dist')) continue;
      const bare = /\.(m?js|ts|css|html?)$/i.test(path) ? stripCode(path, text) : text;
      const m = name.exec(bare);
      if (m) out.push(`${path} names ${bare.slice(m.index, m.index + 60).split('\n')[0].trim()}: nothing in ${REVERSE.join(', ')} imports, links or names a file of ${dir}/, so that it can move`);
    }
    return out;
  };
  const walkAll = async (d) => { const out = []; for (const e of await readdir(at(d), { withFileTypes: true }).catch(() => [])) { const p = `${d}/${e.name}`; if (e.isDirectory()) { if (!['node_modules', '.git'].includes(e.name)) out.push(...await walkAll(p)); } else out.push(p); } return out; };
  const textOf = async (list) => Object.fromEntries(await Promise.all(list.map(async (f) => [f, await read(f).catch(() => '')])));
  const existsSync = (await import('node:fs')).existsSync;
  const exists = (p) => existsSync(at(p));
  const here = existsSync(at(PROTOTYPES, 'registry.ts'));
  const protoFiles = here ? await textOf(await walkAll(PROTOTYPES)) : {};
  const entries = here ? (await import(at(PROTOTYPES, 'registry.ts'))).default : [];
  const real = { entries, files: protoFiles, exists, dir: PROTOTYPES };
  const problems = here ? prototypeProblems(real) : [];
  check(!problems.length, here ? `${PROTOTYPES}/: the registry is well formed (id, name, one sentence, a status of ${STATUSES.join(', ')}, a date, \`became\` only when promoted), each entry has its folder and index.html and each folder its entry, and every page links only kit/, tokens/ or its own files by relative paths that exist, but for the written exceptions (${Object.entries(EXCEPTIONS).map(([k, v]) => `${k}: ${v.join(', ')}`).join('; ')}) (${entries.length} prototypes)` : `${PROTOTYPES}/ is not in the tree: nothing to hold (the folder may move, D60)`, `${problems.slice(0, 6).join('; ')}. ${PROTOTYPES}/CLAUDE.md says how a prototype is made`);
  const sysFiles = await textOf((await Promise.all(REVERSE.map(walkAll))).flat().filter((f) => !/\.(png|jpe?g|gif|webp|woff2?|ico)$/i.test(f)));
  const rev = reverseProblems(sysFiles, PROTOTYPES);
  check(!rev.length, `nothing in ${REVERSE.join(', ')} imports, links or names a file of ${PROTOTYPES}/ (${Object.keys(sysFiles).length} files; built files and ${EXEMPT.join(' and ')} aside), so the folder can move`, `${rev.slice(0, 6).join('; ')}. Only the site's list reads the registry, through PROTOTYPES and prototypes() in scripts/build/registries.mjs`);
  // fixtures: each rule on a tree of its own (the real registry and files, one thing changed), red where it should be, and the comment form passing
  const base = { entries: [{ id: 'x', name: 'X', summary: 'Tries x.', status: 'trial', date: '2026-01-01' }], files: { [`${PROTOTYPES}/registry.ts`]: '', [`${PROTOTYPES}/x/index.html`]: '<link rel="stylesheet" href="../../tokens/reset.css"><script type="module" src="../../kit/components/button/button.define.js"></script><script type="module" src="./x.js"></script>', [`${PROTOTYPES}/x/x.js`]: "import '../../kit/core/element.js';" }, exists, dir: PROTOTYPES };
  const withEntry = (edit) => ({ ...base, entries: [edit({ ...base.entries[0] })] });
  const withPage = (html) => ({ ...base, files: { ...base.files, [`${PROTOTYPES}/x/index.html`]: html } });
  const cases = [
    ['a well-formed prototype', base, null],
    ['a status off the list', withEntry((e) => ({ ...e, status: 'wip' })), 'is none of'],
    ['a summary of two sentences', withEntry((e) => ({ ...e, summary: 'Tries x. And y.' })), 'one sentence'],
    ['a date in another form', withEntry((e) => ({ ...e, date: '1 Jan 2026' })), 'YYYY-MM-DD'],
    ['a promoted prototype with no became', withEntry((e) => ({ ...e, status: 'promoted' })), '`became` is written'],
    ['a promoted prototype that became nothing that exists', withEntry((e) => ({ ...e, status: 'promoted', became: 'kit/components/nothing-here' })), 'no item folder'],
    ['a promoted prototype that became a real component', withEntry((e) => ({ ...e, status: 'promoted', became: 'kit/components/button' })), null],
    ['an unknown field', withEntry((e) => ({ ...e, owner: 'me' })), 'unknown field owner'],
    ['an entry with no folder', withEntry((e) => ({ ...e, id: 'y' })), `no ${PROTOTYPES}/y/index.html`],
    ['a folder with no entry', { ...base, files: { ...base.files, [`${PROTOTYPES}/z/index.html`]: '' } }, `${PROTOTYPES}/z/ has no entry`],
    ['a link to a URL', withPage('<link rel="stylesheet" href="https://cdn.example/x.css">'), 'only a relative path'],
    ['an absolute path', withPage('<script type="module" src="/kit/components/button/button.define.js"></script>'), 'only a relative path'],
    ['a link into the demo', withPage('<link rel="stylesheet" href="../../demo/index.html">'), 'only kit/, tokens/ and its own folder'],
    ['a link into another prototype', withPage('<script type="module" src="../y/y.js"></script>'), 'only kit/, tokens/ and its own folder'],
    ['a kit file that does not exist', withPage('<link rel="stylesheet" href="../../kit/components/nothing/nothing.css">'), 'not in the tree'],
    ['a spaced, upper-case link', withPage('<LINK REL="stylesheet" HREF = "https://cdn.example/x.css">'), 'only a relative path'],
    ['a spaced import in an inline script', withPage("<script type=\"module\">import ( 'https://cdn.example/x.js' );</script>"), 'only a relative path'],
    ['a CSS url() out of bounds', withPage('<style>@import url("../../site/site.css");</style>'), 'only kit/, tokens/ and its own folder'],
    ['a protocol-relative stylesheet', withPage('<link rel="stylesheet" href=//cdn.example/x.css>'), 'only a relative path'],
    ['a protocol-relative url() in a style', withPage('<style>a { background: url(//cdn.example/x.png); }</style>'), 'only a relative path'],
    ['a link only in a comment', withPage('<!-- <link rel="stylesheet" href="https://cdn.example/x.css"> -->'), null],
    ['an import of compose/ from a prototype with no exception', withPage('<script type="module">import \'../../compose/session.js\';</script>'), 'only kit/, tokens/ and its own folder'],
  ];
  // the exception: chat-canvas alone may load compose/ and scripts/validate.mjs, and nothing more of scripts/
  const cc = (js) => ({ ...base, entries: [{ ...base.entries[0], id: 'chat-canvas' }], files: { [`${PROTOTYPES}/registry.ts`]: '', [`${PROTOTYPES}/chat-canvas/index.html`]: '<script type="module" src="./app.js"></script>', [`${PROTOTYPES}/chat-canvas/app.js`]: js } });
  cases.push(
    ['chat-canvas importing compose/session.js and scripts/validate.mjs', cc("import '../../compose/session.js'; import '../../scripts/validate.mjs';"), null],
    ['chat-canvas importing another file of scripts/', cc("import '../../scripts/serve.mjs';"), 'only kit/, tokens/ and its own folder'],
    ['chat-canvas importing a compose/ file that does not exist', cc("import '../../compose/nothing.js';"), 'not in the tree'],
  );
  const missed = cases.filter(([, src, want]) => { const got = prototypeProblems(src); return want === null ? got.length : !got.some((p) => p.includes(want)); }).map(([what, src]) => `${what}: ${prototypeProblems(src).slice(0, 2).join('; ') || 'nothing'}`);
  const named = (path, text) => reverseProblems({ [path]: text }, PROTOTYPES);
  const revCases = [
    ['a kit import', named('kit/core/x.js', `import '../../${PROTOTYPES}/x/x.js';`), true],
    ['a spaced dynamic import in the site', named('site/x.js', `await import ( '../${PROTOTYPES}/registry.ts' );`), true],
    ['an upper-case link in the demo', named('demo/x.html', `<a HREF="../${PROTOTYPES.toUpperCase()}/x/">x</a>`), true],
    ['a guide that names a file', named('jig/CONTEXT.md', `See \`${PROTOTYPES}/x/index.html\`.`), true],
    ['a name only in a comment', named('tokens/x.css', `/* ${PROTOTYPES}/x */ a { color: red; }`), false],
    ['the site route, which is no file', named('site/copy.mjs', `{ path: '/${PROTOTYPES}' }`), false],
    ['a built file', named('site/dist/site.html', `<a href="/${PROTOTYPES}/x/">x</a>`), false],
    ['the exempt generator', named('scripts/build/registries.mjs', `'${PROTOTYPES}/registry.ts'`), false],
    ['compose importing a prototype', named('compose/x.js', `import '../${PROTOTYPES}/chat-canvas/app.js';`), true],
  ];
  const revMissed = revCases.filter(([, got, red]) => (got.length > 0) !== red).map(([what, got]) => `${what}: ${got[0] ?? 'nothing'}`);
  check(!missed.length && !revMissed.length, `${PROTOTYPES}: both rules bite (${cases.length} fixtures of the registry and links, the exception among them, ${revCases.length} of the reverse), and a link only in a comment passes`, [...missed, ...revMissed].join(' | '));
  // the model route that chat-canvas calls (scripts/model-route.mjs, D215): its Node tests, with a fake upstream
  const { spawnSync } = await import('node:child_process');
  const route = spawnSync(process.execPath, ['--test', '--test-reporter=tap', at('scripts/test/model-route.test.mjs')], { encoding: 'utf8' });
  const passed = /^# pass (\d+)/m.exec(route.stdout)?.[1] ?? '0';
  check(route.status === 0 && passed !== '0', `serve's model route: the key is read from the environment at each request and never answered, Fable and any other model refused, another origin refused, thinking None to High mapped per model (${passed} Node tests)`, `node --test scripts/test/model-route.test.mjs: ${(route.stdout + route.stderr).split('\n').filter((l) => /not ok|Error|assert/.test(l)).slice(0, 6).join(' | ')}`);
  // the public chat's Worker (scripts/proxy/, D253): the same, with a fake API and a fake store
  const proxy = spawnSync(process.execPath, ['--test', '--test-reporter=tap', at('scripts/test/proxy.test.mjs')], { encoding: 'utf8' });
  const held = /^# pass (\d+)/m.exec(proxy.stdout)?.[1] ?? '0';
  check(proxy.status === 0 && held !== '0', `the public chat's Worker: the key and a failure's text never reach the page, another origin or a body the page would not send is refused, the caps hold for one visitor and for the day, together and past midnight, and a missing setting refuses every call (${held} Node tests)`, `node --test scripts/test/proxy.test.mjs: ${(proxy.stdout + proxy.stderr).split('\n').filter((l) => /not ok|Error|assert/.test(l)).slice(0, 6).join(' | ')}`);
  // the two chats' own rules, over the same Worker's test of a request and Compose's session: a stand-in plays the model
  const chats = spawnSync(process.execPath, ['--test', '--test-reporter=tap', at('scripts/test/chats.test.mjs')], { encoding: 'utf8' });
  const kept = /^# pass (\d+)/m.exec(chats.stdout)?.[1] ?? '0';
  check(chats.status === 0 && kept !== '0', `the two trial chats: a failed message goes back to the box and is never in the conversation twice, the kit alone moves the chat's scroll, a cut answer says so and how to go on, and a reload brings back the words with the design they are about, or neither (${kept} Node tests)`, `node --test scripts/test/chats.test.mjs: ${(chats.stdout + chats.stderr).split('\n').filter((l) => /not ok|Error|assert/.test(l)).slice(0, 6).join(' | ')}`);
  // the Worker takes the token editor's tools by name, and nothing else ties the two: a tool renamed there would be refused only once it is live
  const [{ TOOL, SHOW, MAX_TURNS, latest }, { TOOLS, faultIn }] = await Promise.all([import(at(PROTOTYPES, 'token-editor/chat-design.js')), import(at('scripts/proxy/worker.mjs'))]);
  check([TOOL, SHOW].join() === TOOLS.join(), `the public chat's Worker takes the token editor's two tools, ${TOOLS.join(' and ')}`, `the token editor sends ${TOOL} and ${SHOW}, and TOOLS in scripts/proxy/worker.mjs lists ${TOOLS.join(', ')}: make them the same`);
  // the page trims its history to what the Worker takes: a long chat of short questions ran past the count of messages, and every later question was refused
  const past = (n, size) => Array.from({ length: 2 * n }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: 'x'.repeat(size) }));
  const last = (history) => ({ system: 'x', messages: [...latest(history), ...past(MAX_TURNS, 1).slice(0, 2 * MAX_TURNS - 1)] }); // the answer's last request: the question, then a tool call and its result for each request before it
  const refused = [1, 24, 25, 30, 31, 200].flatMap((n) => [1, 800].map((size) => [`${n} exchanges of ${size}`, faultIn(last(past(n, size)))])).filter(([, fault]) => fault);
  check(!refused.length && latest(past(3, 60)).length === 6 && faultIn({ system: 'x', messages: past(31, 1) }), `the public chat's Worker takes the last request of an answer of ${MAX_TURNS} after 1 to 200 exchanges, short or long, and a short chat is sent whole`, refused.map(([what, fault]) => `${what}: ${fault}`).join('; ') || 'latest in prototypes/token-editor/chat-design.js drops messages of a short chat, or the Worker no longer has a limit of messages');
}
}
