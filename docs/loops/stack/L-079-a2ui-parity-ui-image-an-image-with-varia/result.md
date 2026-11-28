# L-079: result

Status: record.

`ui-image` is A2UI's Image (v1.0 basic catalog): a picture from a URL that is checked before it is fetched. It sits in a box of one of six sizes, each a line in F, and `fit` scales the picture into the box. `kit/core/media.js` holds the guide's "Media URLs" check, which this element and later media elements share. A validator rule, `needs-alt`, refuses an image with no `alt`.

By the user's word (relayed by the orchestrator mid-build: "save all the testing until the end and do it as one batch"), the testing was stopped. **The tests are written but have not run, and no test was shown to fail first.** See "Not run".

## Changed

- `kit/core/media.js`: new, `mediaUrl(value) → string | null`.
- `kit/components/image/`: new, with `image.js`, `image.define.js`, `image.css` and `image.manifest.ts`.
- `kit/components/registry.ts`: `imageManifest` is in the `a2ui` section, after `listManifest`.
- `kit/choices.ts`: a new choice, `picture`, with the options `ui-image`, `ui-avatar` and `ui-icon`. `ui-image` names the other two in two `avoid` entries. The manifests of `ui-avatar` and `ui-icon` are untouched.
- `scripts/validate.mjs`: the rule `needs-alt` is added to `RULES`, and the header comment names it.
- `scripts/check.mjs`: a fixture component `ui-image`, and seven validator cases:
  - no alt fails, in a document and in a fragment;
  - `alt=""` passes, written either way;
  - text passes;
  - an `aria-label` is not an alt;
  - an element with `aria-hidden="true"` passes;
  - `ALT` in upper case passes.
- `kit/test/media.test.js` and `kit/test/image.test.js` are new. `kit/test/suite.js` lists `media` and `image`, and `kit/test/index.html` links `image.css`.
- `demo/demo.js` imports the define file, and `demo/index.html` links the CSS.
  - "Recent builds" gains an Image card at the front, with a header image. The oldest card, "Sizes and weights", is removed, as `demo/CLAUDE.md` says.
  - Displays gains an "Images" card: an icon, an avatar and a small feature in a line, then a medium feature with `fit="contain"`.
  - Every picture is a short `data:` SVG, so nothing is fetched.
- These are unchanged: `kit/test/cases.js` (the one state, `refused`, needs no driver), `demo/icons.js` (no new icon) and `site/` (the sheet comes from the manifest).

## Picks, not confirmed, with the A2UI property each answers

| Pick | A2UI |
|---|---|
| Tag `ui-image`, class `UIImage`, base `UIElement`, kinds `part`, no role, status `experimental` | Image |
| **The element takes `src` and `alt` and creates its own `<img data-part="image" data-created>`.** It does not size an author's `<img>`. The reason: the browser fetches a parsed `<img src>` before any script runs, so only an element that holds the URL itself can refuse one before it is requested. It also lets the validator read `alt` on the element. | `url`, `description` |
| `src` goes through `mediaUrl`. A refused URL leaves the image with no `src`, hides it, and puts the element in `:state(refused)`. The element keeps its box, empty and with no ground. | Media URLs: "rendering nothing" |
| `alt` is copied as written. `alt=""` (decorative) stays an empty alt. With no `alt` attribute, the image gets no alt, and the validator refuses that (`needs-alt`). Presence is read from the attribute through an `attributeChangedCallback` override, because a property write of `""`, the prop's default, removes the attribute. | `description` |
| `fit`: `auto` (the default), `fill`, `contain`, `cover`, `none`, `scale-down` (CSS's spelling of A2UI's `scaleDown`). `auto` means fill, A2UI's default, except cover for an avatar and a header. A written `fit` wins over the variant. `auto` exists because `_write` removes an attribute that equals its default, so CSS could not tell "unset" from "set to fill". | `fit` |
| `variant` values in kebab-case, default `medium-feature`. The feature unit U = 2H + S = 10F − 60 (40, 80, 100 and 160px at 10, 14, 16 and 22px). | `variant` |
| `icon`: the large icon size, S (24px at 16px). Square corners, inline. | `icon` (about 24) |
| `avatar`: H, as `ui-avatar`'s md size (38px at 16px). A circle, inline, cover. | `avatar` (about 40) |
| `small-feature`: 1U square (100px at 16px). Control radius, inline. | `smallFeature` (about 100) |
| `medium-feature`: the container's width up to 3U (300px at 16px), 2U tall (200px). Control radius. | `mediumFeature` |
| `large-feature`: the container's width, a fixed height of 4U (400px). A2UI gives 400 as a maximum height. A fixed box is picked so that no box depends on the picture's natural size and the layout does not move as it loads. | `largeFeature` |
| `header`: the container's width, 2U tall (200px), square corners, cover. | `header` |
| URL check details that the guide does not spell out, all picked to fail closed. These are refused: a tab, newline or carriage return inside a scheme or its slashes (so `https:\t//host` is refused); `:x`, a colon with no scheme before it; a one-letter scheme such as `a:b.png`. These are accepted: `https:\\host`, because the browser reads it as `https://host`; upper-case schemes. | Media URLs |
| The `picture` choice, and the sentences of `use`, `avoid`, `behaviour` and the notes, are the builder's drafts (D53). | not in A2UI |

A2UI's leaf margin (8dp) is not built: the kit spaces with gaps.

## Not run

By the user's word, all testing waits for the batch.

- `npm run build`: run once on the final tree, exit 0.
- An earlier, partial `node scripts/check.mjs --only image,media` was stopped by the orchestrator's message before its browser part started. Its static lines up to that point printed no FAIL and 376 `pass` lines, among them:
  - "kit/image: the manifest matches image.js and image.css";
  - the token-block line;
  - "the manifest holds to the schema";
  - "its examples pass the validator and each counter-example fails for its rule alone".
- `npm run validate -- --fresh` on `<ui-image src="a.png"></ui-image>` printed `error needs-alt` (exit 1).
- A Node run of `mediaUrl` over the guide's cases gave the expected results for all of them.
- Never run:
  - `npm run check:static` to its end;
  - any browser line: `kit/test/image.test.js`, `kit/test/media.test.js`, the headless, reach, examples and conformance lines for `ui-image`;
  - `pages` and `site`;
  - the fail-first proof of each test;
  - the screenshots.

## Found

- The guide says `ht\ttps://host` is refused because the scheme is checked with tabs dropped. But dropping the tab gives `https://host`, which is allowed. So the literal rule would accept it. `mediaUrl` refuses any dropped character inside a scheme. That refuses the guide's example and keeps the rule that the scheme you can see is the scheme that is checked.
- A refused relative path that the browser resolves to this very server (`//<host>/…`, `/\t/<host>/…`) is how `image.test.js` proves that no request is made: through resource timing, beside a kept path that is requested.
- `kit/test/media.test.js` has a timing line. Each check of a 4 MB `data:` URL must take under 0.5 ms. It has not run, so it is not yet known whether this is stable in three engines.
