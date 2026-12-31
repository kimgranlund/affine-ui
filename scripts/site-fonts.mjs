// The public site's own fonts (D263): the pages of the repo and the packages ask Google Fonts for their faces (tokens/fonts.css, a theme's, the jig's), and the folder GitHub Pages serves asks nobody.
// `ownFonts` moves each request to a stylesheet in the folder's fonts/, made for that request from site/fonts/: the same families and weights, so a page gets the faces it asked for and no others.
// `node scripts/site-fonts.mjs --renew` fetches the files, their unicode-ranges and their licences again from Google, for FAMILIES; look at the pages after it.
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, extname, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { at, read } from './fs.mjs';

/** What site/fonts/ holds: each family, each set of weights a page asks for in one request (Google cuts other files for 600 alone than for 600 and 800, and they draw a little differently), and its folder in Google's font repository, where its licence is. */
export const FAMILIES = {
  'Inter': { sets: [[400, 500, 600]], from: 'inter' },
  'Inter Tight': { sets: [[600, 800], [600]], from: 'intertight' },
  'IBM Plex Mono': { sets: [[400, 500]], from: 'ibmplexmono' },
  'IBM Plex Sans': { sets: [[400, 500, 600]], from: 'ibmplexsans' },
  'IBM Plex Serif': { sets: [[500]], from: 'ibmplexserif' },
  'Newsreader': { sets: [[500, 700]], from: 'newsreader' },
};
const HELD = 'site/fonts', RENEW = 'add it to FAMILIES in scripts/site-fonts.mjs and run node scripts/site-fonts.mjs --renew';
const slug = (family) => family.toLowerCase().replaceAll(' ', '-');
export const licenceOf = (family) => `${slug(family)}-OFL.txt`;

/** The `@font-face` rules of a sheet: `[{ family, weight, set, rule }]`, `rule` with the comment that names its script, `set` the weights asked for together (`600;800`), which faces.css says in a line over them. @param {string} css */
export const facesOf = (css) => css.split(/^(?=\/\* set )/m).flatMap((part) => [...part.matchAll(/\/\* [\w-]+ \*\/\s*@font-face \{([^}]*)\}/g)].map((m) => ({ family: /font-family: '([^']+)'/.exec(m[1])?.[1] ?? '', weight: Number(/font-weight: (\d+)/.exec(m[1])?.[1]), set: /^\/\* set ([\d;]+) \*\//.exec(part)?.[1], rule: m[0] })));

/** A Google Fonts query as `[{ family, weights }]`; anything but whole weights and `display=swap` is refused, since the folder could not answer it alike. @param {string} query */
export function askedOf(query) {
  const parts = query.replaceAll('&amp;', '&').split('&'), out = [];
  for (const p of parts) {
    if (p === 'display=swap') continue;
    const m = /^family=([A-Za-z0-9+]+):wght@(\d+(?:;\d+)*)$/.exec(p);
    if (!m) throw new Error(`the fonts asked for with "${query}" hold "${p}": only family=<Name>:wght@<weights> and display=swap can be served from the site`);
    out.push({ family: m[1].replaceAll('+', ' '), weights: m[2].split(';').map(Number) });
  }
  if (!out.length || !parts.includes('display=swap')) throw new Error(`the fonts asked for with "${query}" name no family or no display=swap`);
  return out;
}
/** The stylesheet for a request: `{ name, css }`. @param {ReturnType<typeof askedOf>} asked @param {ReturnType<typeof facesOf>} faces */
export function sheetFor(asked, faces) {
  const rules = asked.flatMap(({ family, weights }) => {
    const own = faces.filter((f) => f.family === family && f.set === weights.join(';'));
    if (!own.length) throw new Error(`a public page asks Google Fonts for ${family} ${weights.join(';')}, a set of weights ${HELD}/ does not hold: ${RENEW}`);
    return own.map((f) => f.rule);
  });
  const name = `${asked.map(({ family, weights }) => [slug(family), ...weights].join('-')).join('_')}.css`;
  return { name, css: `/* ${asked.map(({ family }) => `${family}: SIL Open Font License, ${licenceOf(family)}`).join('. ')}. */\n${rules.join('\n')}\n` };
}

const ASK = /(?:https?:)?\/\/fonts\.googleapis\.com\/css2\?((?:[\w+:@;=.,]|&amp;|&(?!\w+;))+)/gi;
/** A tag that opens a connection to a font host early. */
const EARLY = /<link\b[^>]*\/\/fonts\.(?:googleapis|gstatic)\.com\/?["'][^>]*>\s*/gi;
/** Every address at a font host a text holds, a slash written `\/` too. @param {string} text @returns {string[]} */
export const fontHosts = (text) => [...text.replaceAll('\\/', '/').matchAll(/\/\/fonts\.(?:googleapis|gstatic)\.com[^\s"'()<]{0,60}/gi)].map((m) => m[0]);
/** A page that gives a reader a stylesheet for a project of their own holds this tag, empty in the repo; the public folder writes in it where the faces came from. The one place there that names Google, and nothing loads it. */
const FROM = (content) => `<meta name="fonts-origin" content="${content}">`;
export const TOLD = FROM('https://fonts.googleapis.com/css2');

/**
 * One file with each request for fonts moved to the folder's fonts/. `file` is its path in the folder; `sheet(query)` gives a stylesheet's name. The query stays on the address, so a tool can tell what was asked for.
 * In a stylesheet and a page the address is relative to the file (a page's `srcdoc` frames resolve against the page); in a module, a string cannot know its reader, so the address is made from the module's own.
 * @param {string} file @param {string} text @param {(query: string) => string} sheet
 */
export function movedFonts(file, text, sheet) {
  const up = relative(dirname(file), 'fonts').replaceAll('\\', '/'), script = /\.m?js$/.test(file);
  const out = text.replace(EARLY, '').replace(ASK, (all, query, i) => {
    const to = `${up}/${sheet(query)}`;
    if (!script) return `${to}?${query}`;
    if (text.slice(i - 2, i) !== '\\"') throw new Error(`${file} names ${all} in a form the public folder cannot move: load tokens/fonts.css instead`);
    return `" + new URL(${JSON.stringify(to)}, import.meta.url).href + "?${query}`;
  });
  const left = fontHosts(out);
  if (left.length) throw new Error(`${file} still asks a Google font host for ${left[0]}: load the faces by tokens/fonts.css or a css2 stylesheet`);
  return file.endsWith('.html') ? out.replace(FROM(''), TOLD) : out;
}
/** What a browser loads, or a script reads as a sheet. */
const LOADS = new Set(['.html', '.css', '.js', '.mjs', '.json', '.svg']);
/** Moves every file laid out in `out` to the folder's own fonts, and writes the fonts/ folder. @param {string} out @returns {Promise<string[]>} the stylesheets written */
export async function ownFonts(out) {
  const faces = facesOf(await read(`${HELD}/faces.css`)), sheets = new Map(), to = join(out, 'fonts');
  const sheet = (query) => { const s = sheetFor(askedOf(query), faces); sheets.set(s.name, s.css); return s.name; };
  for (const f of await readdir(out, { recursive: true })) {
    if (!LOADS.has(extname(f))) continue;
    const text = await readFile(join(out, f), 'utf8'), moved = /fonts\.(?:googleapis|gstatic)/i.test(text) || text.includes(FROM('')) ? movedFonts(f.replaceAll('\\', '/'), text, sheet) : text;
    if (moved !== text) await writeFile(join(out, f), moved);
  }
  await mkdir(to);
  for (const [name, css] of sheets) await writeFile(join(to, name), css);
  for (const f of await readdir(at(HELD))) if (f !== 'faces.css') await writeFile(join(to, f), await readFile(at(HELD, f)));
  return [...sheets.keys()].sort();
}

/** Google answers by browser. Windows' files are the ones with hints, which macOS leaves unread; an address in them changes at each version. */
const AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
async function renew() {
  const get = async (url) => { const r = await fetch(url, { headers: { 'user-agent': AGENT } }); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r; };
  const files = new Map(), licences = new Map(); let css = '';
  for (const [family, { sets, from }] of Object.entries(FAMILIES)) {
    for (const [nth, weights] of sets.entries()) {
      // now and then Google answers with files cut for this one request (/l/font?kit=), which draw a little differently: the shared ones (/s/) are what a visitor gets most often
      const ask = async () => (await get(`https://fonts.googleapis.com/css2?family=${family.replaceAll(' ', '+')}:wght@${weights.join(';')}&display=swap`)).text();
      let got = await ask();
      for (let i = 0; got.includes('/l/font') && i < 20; i++) got = await ask();
      if (got.includes('/l/font')) throw new Error(`Google keeps answering ${family} with files cut for one request: run it again later`);
      const uses = new Map(); // a variable font's file serves each weight
      for (const [, url] of got.matchAll(/url\(([^)]+)\)/g)) uses.set(url, (uses.get(url) ?? 0) + 1);
      css += `/* set ${weights.join(';')} */\n`;
      css += got.replace(/(\/\* ([\w-]+) \*\/[^}]*?font-weight: (\d+)[^}]*?)url\(([^)]+)\)/g, (_, head, script, weight, url) => {
        const name = `${slug(family)}-${script}${nth || (weights.length > 1 && uses.get(url) === 1) ? `-${weight}` : ''}.woff2`;
        if ((files.get(name) ?? url) !== url) throw new Error(`two files for ${name}: name the second apart`);
        files.set(name, url);
        return `${head}url(${name})`;
      });
    }
    licences.set(licenceOf(family), await (await get(`https://raw.githubusercontent.com/google/fonts/main/ofl/${from}/OFL.txt`)).text());
  }
  if (facesOf(css).length !== css.split('@font-face').length - 1 || fontHosts(css).length) throw new Error('Google\'s stylesheet has another form: read facesOf and renew');
  const bytes = await Promise.all([...files].map(async ([name, url]) => [name, Buffer.from(await (await get(url)).arrayBuffer())]));
  await mkdir(at(HELD), { recursive: true });
  for (const f of await readdir(at(HELD))) if (/\.(?:woff2|css|txt)$/.test(f)) await rm(at(HELD, f));
  for (const [name, b] of [...bytes, ...licences]) await writeFile(at(HELD, name), b);
  await writeFile(at(HELD, 'faces.css'), css);
  console.log(`${bytes.length} files, ${bytes.reduce((n, [, b]) => n + b.length, 0)} bytes, ${licences.size} licences`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === '--renew') await renew(); else { console.error('node scripts/site-fonts.mjs --renew'); process.exitCode = 2; }
}
