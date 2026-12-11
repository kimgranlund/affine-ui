#!/usr/bin/env node
// The date picker's readers, swept in Node: what each tree's `readTime` and `readDateTime` make of every time and datetime text, and where two trees differ.
// A probe, run by hand by a reviewer (never by `check`, never in a stack layer's proof): it replaces the sweep written afresh for each review since L-271.
//
//   node scripts/probes/date-picker-reader.mjs --head <tree> --base <tree> [--langs en,de,...] [--show 10]
//
// <tree> is a checkout of the repo (`node scripts/stack.mjs snapshot <id>`, then `git -C <copy> checkout <commit>` in your own copy). No build, no browser: the pure
// functions are cut out of `kit/components/date-picker/date-picker.js` (from the `HH:mm` helper to `let serial`) and imported from a data: URL, so nothing is written.
// It reads every language x clock (locale, h12, h23) x time text (hours, minutes, every period word Intl gives, in six placements) as a time, and every date form x joiner x time text as a datetime.
// It prints, for each: how many texts read the same; under a 24-hour clock the texts that read NEWLY at head (with an oracle: a 12-hour word and 1 to 12, equal to head's own h12 read);
// texts that read DIFFERENTLY; texts that read at base and no longer at head; and the same under a 12-hour clock. Exit 0 when the two trees read every text alike, 1 when any differs.
// Cannot see: the element (its seam, focus, events: use date-picker-routes.mjs), engines (this is V8's Intl alone, whose language data differs from Firefox's and WebKit's), a language Node lacks.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const headDir = arg('head'), baseDir = arg('base');
if (!headDir || !baseDir) { console.error('usage: node scripts/probes/date-picker-reader.mjs --head <tree> --base <tree> [--langs a,b] [--show N]'); process.exit(2); }
const SHOW = +arg('show', 10);

const DEFAULT_LANGS = ['en', 'en-GB', 'en-CA', 'en-AU', 'en-IN', 'en-ZA', 'de', 'de-CH', 'de-AT', 'fr', 'fr-CA', 'fr-CH', 'fr-BE', 'es', 'es-MX', 'es-US', 'es-CL', 'it', 'it-CH', 'pt', 'pt-PT', 'nl', 'nl-BE', 'sv', 'da', 'nb', 'nn', 'fi', 'is', 'et', 'lv', 'lt', 'pl', 'cs', 'sk', 'hu', 'ro', 'bg', 'hr', 'sl', 'sr', 'sr-Latn', 'bs', 'mk', 'sq', 'el', 'tr', 'ru', 'uk', 'be', 'kk', 'ky', 'uz', 'az', 'ka', 'hy', 'he', 'ar', 'ar-EG', 'ar-SA', 'fa', 'fa-AF', 'ur', 'ps', 'hi', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa', 'ne', 'si', 'th', 'lo', 'km', 'my', 'vi', 'id', 'ms', 'fil', 'ja', 'ko', 'zh', 'zh-TW', 'zh-HK', 'mn', 'sw', 'af', 'zu', 'am', 'eu', 'ca', 'gl', 'cy', 'ga', 'mt', 'lb', 'eo', 'dz', 'ug', 'ckb', 'yue',  'kk-Arab', 'kk-CN', 'so', 'br', 'ha', 'yo', 'ig', 'rw', 'mg', 'tk', 'tg', 'ku', 'sd', 'as', 'or', 'gd', 'fo', 'fy', 'rm', 'hsb', 'se', 'wo', 'xh', 'om', 'ti', 'jv', 'su', 'ceb', 'haw', 'mi', 'kl', 'sah', 'tt', 'bo', 'ii', 'chr', 'qu', 'gn', 'ee', 'ak', 'ff', 'ln', 'lg', 'sn', 'kok', 'mai', 'sa', 'ks', 'ia', 'nds', 'gsw', 'ast', 'oc', 'sc', 'fur', 'kab', 'bm', 'dua', 'ewo', 'kea', 'mfe', 'sg', 'smn', 'to', 'vai', 'yi', 'zgh', 'en-u-hc-h11', 'ja-u-hc-h11', 'en-u-hc-h23', 'de-u-hc-h12', 'ja-u-hc-h12', 'en-u-hc-h24', 'ko-u-hc-h23', 'ar-u-nu-arab', 'fa-u-nu-arabext', 'hi-u-nu-deva'];
const LANGS = arg('langs') ? arg('langs').split(',') : DEFAULT_LANGS;

/** The reader functions of a tree, from its date-picker.js. */
async function load(tree) {
  const src = readFileSync(join(tree, 'kit/components/date-picker/date-picker.js'), 'utf8');
  const a = src.indexOf('/** `HH:mm` on the 24-hour clock'), b = src.indexOf('let serial = 0;');
  if (a < 0 || b < 0) { console.error(`${tree}: date-picker.js has no "HH:mm" helper or no "let serial" to cut between: the probe's markers moved`); process.exit(2); }
  const pre = `const parseISO = (text) => { const m = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(text); if (!m) return null; const [y, mo, d] = [+m[1], +m[2], +m[3]]; const t = new Date(Date.UTC(y, mo - 1, d)); if (y < 1) return null; t.setUTCFullYear(y); return t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? t.getTime() / 864e5 : null; };\n`;
  const names = ['clockFor', 'readTime', 'dateFormFor', 'writeDate', 'readDateTime', 'joinerFor'];
  const mod = `${pre}${src.slice(a, b)}\nexport { ${names.join(', ')} };\n`;
  const m = await import(`data:text/javascript;base64,${Buffer.from(mod).toString('base64')}`);
  return m;
}
const H = await load(headDir), B = await load(baseDir);

const norm = (s) => s.toLowerCase().replace(/[.\s]/gu, '');
const BIDI = /[‎‏؜‪-‮⁦-⁩]/gu;
const clean = (s) => s.replace(BIDI, '');
const allWords = new Set(['AM', 'PM', 'am', 'pm', 'a', 'p', 'A', 'P', 'a.m.', 'p.m.', 'a. m.', 'p. m.', 'x', 'Uhr', 'h', 'ч.', 'klo', 'kl.', "o'clock", 'm', 'f', 'hrs', 'น.', 'u', 'uur', 'óra', 'à', 'a las', 'alle', 'às', 'om', 'um', 'at', 'в', 'd', 'n', 'pd', 'md', 'e', 't', 'T', 'Z', 'UTC', '-', '+', '.', ',', 'noon', 'μμ', 'πμ', 'de', 'du', 'A M', 'P M', 'a m', 'p m', 'ａｍ', 'ＰＭ', 'AМ', 'РМ', 'ᴀᴍ', 'ᴘᴍ', 'İ', 'ı', 'ſ', 'K', 'Å', 'á', 'ṕ', '㏂', '㏘']);
const tOpt = { hour: 'numeric', minute: '2-digit', timeZone: 'UTC', numberingSystem: 'latn' };
const perLang = {};
for (const lang of LANGS) { try { for (const hc of ['h11', 'h12']) for (const h of [9, 21]) { const w = clean(new Intl.DateTimeFormat(lang, { ...tOpt, hourCycle: hc }).formatToParts(Date.UTC(2026, 0, 1, h, 5)).find((p) => p.type === 'dayPeriod')?.value ?? ''); if (w) { allWords.add(w); (perLang[lang] ??= new Set()).add(w); } } } catch { /* a language Node lacks */ } }
const words = [...allWords];
const HOURS = [0, 1, 9, 12, 13, 21, 24], MINS = ['30', '60'];
const show = (title, list) => { console.log(`${title}: ${list.length}`); for (const r of list.slice(0, SHOW)) console.log('   ', JSON.stringify(r)); };

// time
let n = 0, same = 0, newReads = 0;
const twelveDiff = [], readDiff = [], lostReads = [], anomalies = [], newByWord = {};
for (const lang of LANGS) {
  for (const cycle of ['locale', 'h12', 'h23']) {
    let c, b; try { c = H.clockFor(lang, cycle); b = B.clockFor(lang, cycle); } catch { continue; }
    const bases = [];
    for (const h of HOURS) for (const mm of MINS) { bases.push(`${h}:${mm}`); if (h < 10) bases.push(`0${h}:${mm}`); if (c.sep !== ':') bases.push(`${h}${c.sep}${mm}`); if (c.alt && c.alt.sep !== c.sep && c.alt.sep !== ':') bases.push(`${h}${c.alt.sep}${mm}`); }
    const texts = new Set();
    for (const t of bases) { texts.add(t); for (const w of words) { texts.add(`${t} ${w}`); texts.add(`${t}${w}`); texts.add(`${w} ${t}`); texts.add(`${w}${t}`); texts.add(`${w} ${t} ${w}`); texts.add(` ${t} ${w} `); texts.add(`${t}  ${w}.`); texts.add(`${t} ${w} x`); texts.add(`x ${t} ${w}`); } }
    for (const text of texts) {
      n++;
      const hr = H.readTime(text, c)?.t ?? null, br = B.readTime(text, b)?.t ?? null;
      if (hr === br) { same++; continue; }
      if (c.twelve) { twelveDiff.push([lang, cycle, text, br, hr]); continue; }
      if (br !== null) { (hr === null ? lostReads : readDiff).push([lang, cycle, text, br, hr]); continue; }
      newReads++;
      const m = /^(\D*?)\s*(\d{1,2})(\D+?)(\d{2})\s*(\D*?)$/u.exec(text.trim());
      const word = m ? norm(m[1] || m[5]) : null;
      const a = c.alt;
      const isAm = a && (word === norm(a.am) || word === 'am' || word === 'a'), isPm = a && (word === norm(a.pm) || word === 'pm' || word === 'p');
      const h = m ? +m[2] : -1;
      const want = m && !(m[1] && m[5]) && isAm !== isPm && h >= 1 && h <= 12 && +m[4] < 60 ? ((h % 12) + (isPm ? 12 : 0)) * 60 + +m[4] : null;
      const b12 = B.readTime(text, B.clockFor(lang, 'h12'))?.t ?? null;
      if (hr !== want || hr !== b12) anomalies.push([lang, cycle, text, hr, want, b12]);
      newByWord[`${word}`] = (newByWord[`${word}`] ?? 0) + 1;
    }
  }
}
console.log(`TIME  head ${headDir}  base ${baseDir}  languages ${LANGS.length}`);
console.log('time texts', n, 'same', same, 'read newly under a 24-hour clock', newReads);
show('differ under a 12-hour clock (language, cycle, text, base, head)', twelveDiff);
show('read by base as one time, as another at head', readDiff);
show('read by base, refused at head', lostReads);
show('new reads that are not (the language\'s word | am pm a p) + 1..12, or differ from base under the same language\'s h12 (language, cycle, text, head, expected, base h12)', anomalies);
console.log('new reads by normalised word:', Object.entries(newByWord).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k}:${v}`).join(' ') || 'none');

// datetime
let dn = 0, dsame = 0, dNew = 0, dAltN = 0, dAltRead = 0, dAltDiff = 0;
const altTimes = new Set();
const dTwelve = [], dRead = [], dLost = [], dAnom = [];
for (const lang of LANGS) {
  let form, bform; try { form = H.dateFormFor(lang); bform = B.dateFormFor(lang); } catch { continue; }
  if (!form) continue;
  const own = H.writeDate('2026-12-08', form);
  const parts = own.match(/\d+|\D+/g) ?? [], last = parts.findLastIndex((x) => /\d/.test(x));
  const dates = [own, '2026-12-08', parts.slice(0, last).join('') + ' ', '2026/12/ ', '2026. 12. ', '8.12.', '8.12.26', ''];
  for (const cycle of ['locale', 'h12', 'h23']) {
    const c = H.clockFor(lang, cycle), b = B.clockFor(lang, cycle), j = H.joinerFor(lang);
    altTimes.clear();
    const lw = [...(perLang[lang] ?? [])];
    const ws = [...new Set(['AM', 'PM', 'a', 'p', 'pm', 'a.m.', '오후', '午後', 'x', 'Uhr', 'klo', 'ч.', 'น.', 'T', ...lw])];
    const tb = [];
    for (const h of [9, 12, 21]) { tb.push(`${h}:30`); if (c.sep !== ':') tb.push(`${h}${c.sep}30`); if (c.alt && c.alt.sep !== c.sep && c.alt.sep !== ':') { tb.push(`${h}${c.alt.sep}30`); altTimes.add(`${h}${c.alt.sep}30`); } } // the language's own 12-hour separator, as the time generator emits it (L-326: without it L-309's path was never reached)
    tb.push('1 9:30');
    const texts = new Set();
    for (const d of dates) for (const jn of new Set([j, ' ', 'T', ''])) for (const t of tb) { texts.add(d + jn + t); for (const w of ws) { texts.add(`${d}${jn}${t} ${w}`); texts.add(`${d}${jn}${t}${w}`); texts.add(`${d}${jn}${w} ${t}`); texts.add(`${d}${jn}${w}${t}`); texts.add(`${t} ${w} ${d}`); texts.add(`${d} ${w}${jn}${t}`); } }
    for (const text of texts) {
      dn++;
      const viaAlt = [...altTimes].some((t) => text.includes(t)); if (viaAlt) dAltN++;
      const hr = H.readDateTime(text, form, lang, c), br = B.readDateTime(text, bform, lang, b);
      if (viaAlt && hr !== null) dAltRead++;
      if (hr === br) { dsame++; continue; }
      if (viaAlt) dAltDiff++;
      if (c.twelve) { dTwelve.push([lang, cycle, text, br, hr]); continue; }
      if (br !== null) { (hr === null ? dLost : dRead).push([lang, cycle, text, br, hr]); continue; }
      dNew++;
      const b12 = B.readDateTime(text, bform, lang, B.clockFor(lang, 'h12'));
      if (hr !== b12) dAnom.push([lang, cycle, text, hr, b12]);
    }
  }
}
console.log(`\nDATETIME`);
console.log('datetime texts', dn, 'same', dsame, 'read newly under a 24-hour clock', dNew);
console.log('datetime texts with the language\'s own 12-hour separator', dAltN, 'read by head', dAltRead, 'read differently (the path L-309 added)', dAltDiff);
show('differ under a 12-hour clock (language, cycle, text, base, head)', dTwelve);
show('read by base as one value, as another at head', dRead);
show('read by base, refused at head', dLost);
show('new reads that differ from base under the same language\'s h12 (language, cycle, text, head, base h12)', dAnom);

const differing = twelveDiff.length + readDiff.length + lostReads.length + newReads + dTwelve.length + dRead.length + dLost.length + dNew;
console.log(differing ? `\n${differing} texts read differently: exit 1` : '\nno text reads differently: exit 0');
process.exit(differing ? 1 : 0);
