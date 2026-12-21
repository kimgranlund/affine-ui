# L-277 result

Status: record.

## What changed

- `README.md` (264 lines, 250 to 350 held): the one-line definition, who writes the markup, a clone-and-build snippet, "For coding agents" (first line: it is for using the kit, `CLAUDE.md` for changing it; the five-step route; seven rules, each tied to a validator rule or called a judgement; the raw prefix and which files are generated), "Getting started" with five use cases, Theming, Reference, Browser support, Changelog, Credits, License.
- `examples/<use-case>/`: `plain-html/index.html`, `bundler/{main.js,index.html}`, `agent/{page.html,broken.html}`, `theming/{index.html,theme.html}`, `jsx/{tsconfig.json,app.tsx}`. The two import-map pages address the built package (`../../dist/packages/affine-ui/`), so they run from the repo after `npm run build` and `npm run serve`; the README shows the CDN form, the same file with that one address replaced by `https://cdn.jsdelivr.net/npm/affine-ui@<version>/`.
- `llms.txt`: the README's agent section with each relative link made a raw address; derived by `llmsFromReadme`.
- `package.json`: `description` is the one-liner.
- `scripts/lib.mjs`: `markdownBlocks`, `agentSection`, `llmsFromReadme`, `exampleProblems`, `readmeShapeProblems`, `readmeLinkProblems`, `cdnProblems`, `themingProblems` (pure, so each has fixtures).
- `scripts/check.mjs`: a new `examples` section of nine lines; `scripts/CLAUDE.md` item 5 sharpened (still 60 of 60 lines, under 70 words).
- GitHub (`gh repo edit`): description, eight topics; homepage left empty.

## The lines (each with fixtures in the line itself; the mutations below were run in a snapshot)

README blocks equal files (marker `<!-- file: path [cdn] -->` or `<!-- run: path -->` before a fence; ten fixtures); README shape (length, one H1, H2 order, no hand count, the CLAUDE.md line, the raw prefix, the description; six); relative links name a committed file (four); each CDN address and `affine-ui/...` specifier is a file or export of the built package at package.json's version (four); `llms.txt` equals the derivation (four drifted copies); each page validates and its local addresses land in the built package; theming overrides are declared tokens and the theme page names a registered theme and its file (four); the bundler (esbuild, four fixtures) and the JSX example (tsc strict, plus esbuild automatic JSX, three fixtures).

## Picks, not confirmed

- The README's install snippet is clone, `npm ci`, `npm run build`, `npm run serve`, since `npm install affine-ui` does not work until the first release; npm and the CDN are labelled "after the first npm release".
- "For coding agents" sits before "Getting started" ("high up").
- The theming use case is two files: `index.html` (three `:root` overrides and a `.scope`) and `theme.html` (a theme), because a theme wins over a page's own step overrides and goes on the root only. The README shows the first in full and names the second in prose, which the check holds.
- Overrides shown: `--accent-9`, `--radius-offset`, `--border`.
- The Vite form is a sentence (the same `main.js`, one script tag), not a file; no Vite ran.
- The README's version in CDN addresses is a literal, held equal to package.json's by the check, not generated.
- `llms.txt` carries the agent section whole, absolute raw links for committed files only; the generated catalog is named, not linked.
- No homepage: the only published site in `docs/registry.ts` is a claude.ai artifact that needs sign-in.
- Credits name the signals kernel, Phosphor and the Radix scales in HCT only (no claim beyond the records).

## Left

- No check line renders the plain-HTML page in a browser (the check is static): one headless Chromium run at 500px, served on port 8123, showed the button 61.75 by 30px at 14px text, defined, no failed request (`shots/plain-html-500-chromium.png`, `theming-500-chromium.png`, `theme-500-chromium.png`). Firefox and WebKit not run.
- The CDN addresses cannot be fetched until the packages are published.
- `examples/*` are not in either package and `package.json` stays private; `examples/bundler/index.html` is not run by any line (its two `dist/` tags are the esbuild output names).
