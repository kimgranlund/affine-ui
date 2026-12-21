# L-286 result

Status: record.

## What changed

Seven folders under `examples/`, each held equal to a README block (or named in prose) and built or run under the check, in a scratch project whose `node_modules` links the repo's tools and copies the three built packages (as an installed copy has them). No build output lands in the tree.

| Example | Tool | Build or run time | Shown the right way |
|---|---|---|---|
| `react` | `vite build` | 0.2 to 0.3s | React 19 writes a property where the element has one (`value`), `onChange` hears `change` |
| `vue` | `vite build` + `@vitejs/plugin-vue` | 0.2 to 0.5s | `isCustomElement` for `ui-` tags, `:value.prop` |
| `svelte` | `vite build` + `@sveltejs/vite-plugin-svelte` | 0.5 to 0.9s | no `bind:value` on a custom element (a compile error): `value` and `onchange`; two a11y warnings ignored by a comment |
| `astro` | `astro build` | 0.6 to 1.2s | markup in the server HTML, stylesheet linked, define files a client script |
| `vite` | `vite build` | 0.2 to 0.6s | replaces L-277's sentence; `main.js` is the bundler's |
| `rollup` | `rollup -c` | 0.1 to 0.3s | Rollup over webpack: ES modules and an `exports` map need one resolver plugin and one CSS plugin; webpack needs a loader pair |
| `vitest` | `vitest run` browser mode | 0.9 to 2.9s an engine | the test runs in chromium, firefox and webkit |

## The lines (scripts/check/examples.mjs, section 8; each has its break inside it)

- Per example: the build ends 0 with no warning and its script calls `define("ui-x", ...)` for each tag; a second build without one define import registers the others and not it.
- One line: each of the 60 `@affine-ui` specifiers in the seven folders is a file of the built package (four misspelt fixtures).
- Per engine, five lines (equal in three engines): the plain-HTML page defines `ui-button`, 30px at 14px text, no error, no failed request, and a copy without its define import does not; Vite and Rollup pages likewise; React, Vue and Svelte start at the state, take typed text with Enter into the state, and the button writes the state back; Astro with scripts blocked is 30px, and no box moves at the upgrade, while a build without the input stylesheet is not 30px; Vitest passes, and with `.toBe(31)` fails.
- The browser lines run from this module (not `browser.mjs`), only without `--static`, and under `--only` only with `pages`. On a locked screen they skip WebKit without a line; `browser.mjs` prints the owed line.
- Mutation by hand: `onChange` removed from `App.jsx` leaves the output at "Hello, Ada" after typing "Grace" (the flow line fails on it).

## Dev dependencies (exact, each published 2026-11-26 or earlier, `--before=2026-11-28`)

vite 8.4.0, vitest 5.1.2, @vitest/browser-playwright 5.1.2, react and react-dom 19.3.1, vue 3.5.46, @vitejs/plugin-vue 6.0.11, svelte 5.59.2, @sveltejs/vite-plugin-svelte 7.3.2, astro 7.4.13, rollup 4.68.9, @rollup/plugin-node-resolve 16.0.3, rollup-plugin-import-css 4.2.1. esbuild moved from `^0.25.0` to exactly 0.27.7, because vite 8's optional peer is `^0.27 || ^0.28` and npm refused the tree otherwise. Installed with `--ignore-scripts`.

## README

389 lines. The bound in `scripts/lib.mjs` (`readmeShapeProblems`) is 350, in a file L-285 holds: the one FAIL left is that line. It needs `n > 350` raised to 400 (and "250 to 350" in its message); the fixtures here already read `250 to \d+`. To make room the README lost the five "Check it:" paragraphs and the JSX example's `tsconfig.json` and `styles.css` blocks, which are now named in prose (their files are still held to the check by the JSX lines).
