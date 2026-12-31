// The site's pages as Markdown (D258): one small file per component, pattern, block and shell, for an agent or a script to fetch, and the llms.txt that lists them. Pure: data in, string out; the rows are site/pages.mjs's own.
//   entryMarkdown({ kind, entry, manifest, load, choices, pages, version, base }) → the text of one entry's file
//     entry     its catalog entry, any load as `@affine-ui/…` specifiers; manifest its manifest: the properties and counter-examples the entry leaves out
//     own       the manifests of its private components: their style properties are a page's to set
//     load      { css: [specifier], define: [specifier], online: [{ tag, host }] }, online the elements in its samples or its files that fetch at run time; an import line of a pattern's functions coming from the entry: every file its example and its items need (scripts/build/entry-pages.mjs)
//     pages     every entry, { kind, key, name, path, summary }: a name another entry's sentence gives is linked to its file
//   llmsServed({ llms, pages, base }) → the repo's llms.txt and, after it, a line per entry
import { formatMarkup } from './format.mjs';
import { PICKERS } from './pickers.mjs';
import { printed, startOf, waysOf } from './ways.mjs';
import { eventRow, pageNamed, partRow, propertyRow, settingRow, stateRow } from './pages.mjs';

/** Rows as the manifest says them: nothing is left out as said before, since a row is read alone here. */
const ALL = { take: (_, text) => String(text ?? '') };
const flat = (text) => String(text ?? '').replace(/\s+/g, ' ').trim();
const longestRun = (text) => Math.max(0, ...(String(text).match(/`+/g) ?? []).map((r) => r.length));
/** Text as code: its fence one backtick longer than any run inside it. */
export const codeSpan = (text) => { const t = flat(text), f = '`'.repeat(longestRun(t) + 1); return /^`|`$/.test(t) ? `${f} ${t} ${f}` : `${f}${t}${f}`; };
/** A manifest's sentence: its `code` stays code, and outside it a character Markdown would act on is escaped. */
export const prose = (text) => flat(text).split(/(`[^`]+`)/).map((s, i) => (i % 2 ? s : s.replace(/[<*`~\\]/g, '\\$&').replace(/(?<!\w)_|_(?!\w)/g, '\\_'))).join('');
const cell = (text) => text.replaceAll('|', '\\|');
const table = (heads, rows) => [`| ${heads.join(' | ')} |`, `|${heads.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.map(cell).join(' | ')} |`)].join('\n');
/** A block of code, its fence longer than any run of backticks inside it. */
export const fence = (lang, text) => { const f = '`'.repeat(Math.max(3, longestRun(text) + 1)); return `${f}${lang}\n${text}\n${f}`; };
const markup = (text) => fence('html', formatMarkup(text, { exact: true }));
const list = (items) => items.map((t) => `- ${t}`).join('\n');
const either = (names) => names.join(', ').replace(/, (?=[^,]*$)/, ' or ');
const sentence = (text) => (/[.!?:]$/.test(text) ? text : `${text}.`);

const COUNT = { many: ' Any number.', one: ' Exactly one.', optional: ' At most one.' }, ORDER = { first: ' It comes first.', last: ' It comes last.' };
const named = (use) => (/^a native </.test(use) ? `a native ${codeSpan(use.slice('a native '.length))}` : codeSpan(use));

function loadPart({ css, define, online = [] }, { exports = [], load, requires, tag, creates = [] }, version, link) {
  const cdn = (spec) => spec.replace(/^(@affine-ui\/[\w-]+)\//, (_, name) => `https://cdn.jsdelivr.net/npm/${name}@${version}/`);
  const styles = [...['reset', 'geometry', 'color'].map((f) => `@affine-ui/tokens/${f}.css`), ...css];
  // a pattern's functions are imported by name: a page calls them, the file does nothing by itself
  const imports = [...define.map((f) => `import '${f}';`), ...(exports.length ? [`import { ${exports.map((x) => x.name).join(', ')} } from '${load.script}';`] : [])];
  const page = [
    ...(imports.length ? [`<script type="importmap">{ "imports": { "@affine-ui/kit/": "${cdn('@affine-ui/kit/')}" } }</script>`] : []),
    ...styles.map((f) => `<link rel="stylesheet" href="${cdn(f)}">`),
    ...(imports.length ? ['<script type="module">', ...imports.map((l) => `  ${l}`), '</script>'] : []),
  ].join('\n');
  return ['## Load it', 'These are the files the example above needs. For another element inside it, load its files too: its page lists them.', ...(creates.length ? [`${tag ? codeSpan(tag) : 'Its function'} makes ${creates.map(link).join(' and ')} at run time, so ${creates.length === 1 ? 'its' : 'their'} files are here too.`] : []), 'From the CDN:', fence('html', page), 'With a bundler, after `npm install @affine-ui/kit`:', fence('js', [...styles.map((f) => `import '${f}';`), ...imports].join('\n')),
    ...(requires?.network ?? []).map((n) => `Needs the network at run time: ${codeSpan(n.host)}. ${prose(n.what)}`), ...online.filter((x) => x.tag !== tag).map((x) => `${link(x.tag)} fetches from ${codeSpan(x.host)} at run time: its page says how to do without.`)];
}

/** What the example holds only to be drawn on a sheet, so a copy leaves it out: read from the markup, by what it is. */
const shownOnly = (e, m) => {
  const html = e.examples[0].markup, styles = [...html.matchAll(/\sstyle="([^"]*)"/g)].map((x) => x[1]).join(';'), opens = (e.exports ?? []).find((x) => x.name.startsWith('open'));
  return [
    ...(m.properties ?? []).flatMap((p) => { const set = new RegExp(`(?:^|;)\\s*(${p.name}:[^;]*)`).exec(styles)?.[1]; return set ? [`${codeSpan(set)} is there to fit the example. Leave it out for the default, ${codeSpan(p.default)}.`] : []; }),
    ...(opens && /<dialog\b[^>]*\sopen[\s>]/.test(html) ? [`${codeSpan('open')} is there to draw the example in place. Leave it out, and open the dialog with ${codeSpan(`${opens.name}()`)}.`] : []),
    ...(/="…"/.test(html) ? [`${codeSpan('…')} stands for a value the example leaves out.`] : []),
  ];
};
export function entryMarkdown({ kind, entry: e, manifest: m, own = [], load, choices, pages, version, base }) {
  const me = pages.find((p) => p.kind === kind && p.key === (e.tag ?? `pattern-${e.id}`)), cdn = `https://cdn.jsdelivr.net/npm/@affine-ui/catalog@${version}/`;
  const link = (use) => { const p = pageNamed(use, pages); return p && p !== me ? `[${named(use)}](${base}${p.path})` : named(use); };
  const out = [`# ${me.name}`, `> ${prose(e.summary)}`, `Affine UI ${version} · ${e.status} · ${kind}`, list([
    `Catalog entry (JSON, the full contract, ${e.examples.length === 1 ? 'one example' : `${e.examples.length} examples`}): ${cdn}entries/${me.key}.json`,
    `Every element, with a page that loads any of them: ${cdn}index.json`,
    `Drawn live: ${base}${me.path.replace(/\.md$/, '.html')}`,
    `Check your markup: \`npx -p @affine-ui/catalog@${version} affine-ui-validate --fragment page.html\``,
  ]), '## Example', markup(e.examples[0].markup), ...shownOnly(e, m), ...loadPart(load, e, version, link)];
  const add = (title, ...parts) => { const have = parts.flat().filter(Boolean); if (have.length) out.push(`## ${title}`, ...have); };

  const picker = PICKERS[`/${me.path.replace(/\.md$/, '')}`];
  add('Other ways to write it', picker && ['The example again, for a page built another way.', ...waysOf(picker, startOf(picker.picks)).filter((w) => w.id !== 'html' && w.text).flatMap((w) => [`**${w.label}** ${prose(w.note)}`, fence(w.lang, printed(w.text, { exact: true }))])]);

  const props = (e.props ?? []).map((p) => { const row = settingRow(p, ALL); return { p, name: row[0].replace(/ \(property only\)$/, ''), only: p.attribute === false, fallback: row[2], note: row.note, values: row.lines, explained: row.lines.some(([, n]) => n) }; });
  add('Values', props.filter((x) => x.explained).map((x) => table([codeSpan(x.name), 'What it is for'], x.values.map(([v, n]) => [`${codeSpan(v)}${v === x.fallback ? ' (default)' : ''}`, prose(n)]))));

  const rules = new Map((e.rules ?? []).map((r) => [r.id, r.text])), shown = m.counterExamples ?? [], broken = new Set(shown.map((x) => x.breaks));
  add('Use', list([...(e.use ? [`Use: ${prose(e.use)}`] : []), ...(e.avoid ?? []).map((a) => `Not when: ${prose(sentence(flat(a.when)))} Use ${link(a.instead)}. ${prose(a.why)}`), ...[...rules].filter(([id]) => !broken.has(id)).map(([, text]) => `Rule: ${prose(text)}`)]),
    shown.flatMap((x) => [`**${prose(sentence(flat(x.title)))}** ${rules.has(x.breaks) ? `${prose(rules.get(x.breaks))} ` : ''}Do not:`, markup(x.markup), 'Do:', markup(x.fix)]));

  add('Settings', props.length && table(['Attribute', 'Type', 'Default', 'What it does'], props.map((x) => [
    `${codeSpan(x.name)}${x.only ? ' (property only)' : ''}`, x.values.length ? x.values.map(([v]) => codeSpan(v)).join(', ') : x.p.type, x.fallback === '' ? '' : codeSpan(x.fallback), [prose(x.note), x.explained ? 'See Values.' : ''].filter(Boolean).join(' ')])));

  if (e.exports?.length) add('Functions', list(e.exports.map((x) => `${codeSpan(x.signature)}: ${prose(x.what)}`)));

  add('States and events', list([
    ...(e.events ?? []).map((ev) => { const [name, text, detail] = eventRow(ev, ALL); return `${codeSpan(name)} (event): ${prose(detail && text.endsWith(detail) ? text.slice(0, -detail.length) : text)}${detail ? ` Detail: ${codeSpan(detail)}` : ''}`; }),
    ...(e.states ?? []).map((s) => { const [name, means, reach] = stateRow(s, ALL); return `${codeSpan(name)} (state)${means || reach ? `: ${[means, reach && `How: ${reach}`].filter(Boolean).map((t) => prose(sentence(flat(t)))).join(' ')}` : ''}`; }),
  ]));

  const a = e.a11y;
  add('Keyboard and accessibility', list([...a.keys.map((k) => prose(sentence(flat(k)))), `**Role:** ${prose(a.role ?? 'none')}`, `**Name:** ${prose(a.name)}`, ...(a.apgPattern ? [`**ARIA pattern:** [${prose(a.apgPattern.name)}](${a.apgPattern.url})`] : [])]));

  const part = (c) => { const [name, by, accepts, count, order, what] = partRow(c, ALL); return `${c.tag ? codeSpan(`<${c.tag}>`) : c.part ? codeSpan(`data-part="${name}"`) : `**${name}**`} (written by the ${by === 'element' ? 'element' : 'page'}): ${prose(what)}${c.accepts && by !== 'element' ? ` Takes: ${c.accepts.length ? c.accepts.map(codeSpan).join(', ') : prose(accepts)}.` : ''}${COUNT[count] ?? ''}${ORDER[order] ?? ''}`; };
  add('Parts', e.within?.length ? `Sits only inside ${either(e.within.map(codeSpan))}.` : e.needs?.length && e.needs.map((n) => `Works only inside ${either(n.from.map(link))}.`).join(' '), e.children.length && list(e.children.map(part)),
    ...(e.private ?? []).flatMap((x) => [`Inside ${codeSpan(x.tag)}: ${prose(x.summary)}`, list(x.children.map(part))]));

  add('Related', choices.filter((c) => c.options.some((o) => pageNamed(o.use, pages) === me)).flatMap((c) => [`**${prose(c.question)}**`, list(c.options.map((o) => `${prose(sentence(flat(o.when)))} Use ${link(o.use)}${pageNamed(o.use, pages) === me ? ' (this page)' : ''}.`))]));

  const properties = [m, ...own].flatMap((x) => x.properties ?? []);
  add('Style properties', properties.length && list(properties.map((p) => { const [name, value, note] = propertyRow(p, ALL); return `${codeSpan(name)}: ${codeSpan(value)}${note ? `. ${prose(note)}` : ''}`; })));
  return `${out.join('\n\n')}\n`;
}

const HEADS = [['component', 'Components'], ['pattern', 'Patterns'], ['block', 'Blocks'], ['shell', 'Shells']];
export const llmsServed = ({ llms, pages, base }) => `${llms.trimEnd()}

## A page for each element

One small Markdown file each: an example, the files to load, when to use it, its settings, events, keyboard, parts and style properties.

${HEADS.map(([kind, title]) => `### ${title}\n\n${list(pages.filter((p) => p.kind === kind).map((p) => `[${p.name}](${base}${p.path}): ${prose(p.summary)}`))}`).join('\n\n')}
`;
