# L-241 result

Status: record.

Built (J2, J3 of docs/loops/jsx-core/plan.md; D125, D128), in `scripts/check.mjs` and `scripts/CLAUDE.md` only.

- J2: `tagsWritten` also counts a literal ui-, block- or shell- tag that is the first argument of `h(` or `createElement(`, or the second of `createElementNS(`, read from esbuild's printed code (`minifiedOf`). Five fixtures in one line. Red on the old function: three of them (h, createElement, createElementNS).
- J3: a static line: html.js and jsx.js call no `.setAttribute(`, `.toggleAttribute(`, `.addEventListener(`, `.moveBefore(`, `.insertBefore(` or `.removeAttribute(`, and both import `./bind.js`; six mutants (a copy of html.js with each call added) and a comment case. Red with insertBefore taken out of the pattern.

Picks:
- Plan defect, worked around: html.js's template compile calls `element.removeAttribute(attribute.name)` twice (stripping the placeholder attribute it just parsed), so the plan's "real files are green" did not hold for removeAttribute. The line allows exactly `removeAttribute(attribute.name)`; any other argument is red. Not confirmed.
- Only method calls (`.name(`) count: the helpers imported from bind.js have the same names and are called bare.
- A string that holds text like `h('ui-x')` would be counted (safe side).
