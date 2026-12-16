// The root README read as blocks: its agent section, `llms.txt` from it and its CDN addresses.
import { packageName } from './package-paths.mjs';

export const RAW_PREFIX = 'https://raw.githubusercontent.com/kimgranlund/affine-ui/main/';
export const CDN_BASE = 'https://cdn.jsdelivr.net/npm/';
/** An example file's text with each local package address (`../../dist/packages/kit/`) made the CDN's at `version` (`https://cdn.jsdelivr.net/npm/@affine-ui/kit@0.40.0/`). */
export const toCdnText = (text, version) => text.replace(/\.\.\/\.\.\/dist\/packages\/(tokens|kit|catalog|compose)\//g, (_, f) => `${CDN_BASE}${packageName(f)}@${version}/`);
/** A package README's page served offline: each CDN address of a package at `version` made the page's own `./node_modules/@affine-ui/<package>/`, which a check serves from the built package (the CDN's stand-in). An address at another version is left, so it fails to load. */
export const fromCdnText = (text, version) => text.replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/@affine-ui\/(tokens|kit|catalog|compose)@([^/\s"']+)\//g, (m, f, v) => (v === version ? `./node_modules/@affine-ui/${f}/` : m));
const MARKER = /^<!--\s*(file|run):\s*(\S+?)(?:\s+(cdn))?\s*-->\s*$/i;
/**
 * The fenced blocks of a markdown text. A block's marker is the comment line directly before its opening fence: `<!-- file: path -->`, `<!-- file: path cdn -->` or `<!-- run: path -->` (any case, any spacing).
 * A marker not followed by a fence is an orphan; a fence that never closes is `unclosed` (its line). Lines inside a fence are never read as markers or headings.
 * @returns {{ blocks: { lang: string, body: string, line: number, marker: null | { kind: 'file' | 'run', path: string, cdn: boolean } }[], orphans: number[], unclosed: number | null, outside: { text: string, line: number }[] }}
 */
export function markdownBlocks(text) {
  const lines = text.split('\n'), blocks = [], orphans = [], outside = [];
  let open = null;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (open) {
      if (/^`{3,}\s*$/.test(l) && l.trim().length >= open.fence.length) { blocks.push({ lang: open.lang, body: open.body.join('\n'), line: open.line, marker: open.marker }); open = null; }
      else open.body.push(l);
      continue;
    }
    const m = /^(`{3,})\s*([\w-]*)\s*$/.exec(l);
    if (m) {
      const mk = MARKER.exec(lines[i - 1] ?? '');
      open = { fence: m[1], lang: m[2], body: [], line: i + 1, marker: mk ? { kind: /** @type {'file' | 'run'} */ (mk[1].toLowerCase()), path: mk[2], cdn: !!mk[3] } : null };
      continue;
    }
    if (MARKER.test(l) && !/^`{3,}/.test(lines[i + 1] ?? '')) orphans.push(i + 1);
    outside.push({ text: l, line: i + 1 });
  }
  return { blocks, orphans, unclosed: open ? open.line : null, outside };
}
/** The README's lines between `## For coding agents` and the next `## `, outside fences. */
export function agentSection(readme) {
  const lines = markdownBlocks(readme).outside, from = lines.findIndex((l) => l.text === '## For coding agents');
  if (from < 0) return [];
  const rest = lines.slice(from + 1), to = rest.findIndex((l) => /^## /.test(l.text));
  return [lines[from].text, ...(to < 0 ? rest : rest.slice(0, to)).map((l) => l.text)];
}
/** llms.txt, derived from the README: the definition, then the agent section with each relative link made an absolute raw address. */
export function llmsFromReadme(readme) {
  const one = markdownBlocks(readme).outside.find((l) => /^Affine UI is /.test(l.text))?.text ?? '';
  const body = agentSection(readme).join('\n').replace(/\]\((?!https?:|#|mailto:)([^)\s#]+)(#[^)\s]*)?\)/g, (_, p, h = '') => `](${RAW_PREFIX}${p}${h})`).replace(/\n+$/, '');
  return `# Affine UI\n\n> ${one}\n\n${body}\n`;
}
