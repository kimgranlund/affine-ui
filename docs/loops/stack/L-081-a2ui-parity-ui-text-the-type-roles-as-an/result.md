# L-081: result

Status: record.

`ui-text-role`, A2UI's Text (v1.0 basic catalog: displayed text with a `variant`, body by default, or caption). Built on the user's word "save all the testing until the end, as one batch": **no check, mutation or screenshot was run**. Only `npm run build` ran, and it exited 0. Not run: `check:static`, `check --only text-role,pages,site`, the new test file, any screenshot, any engine.

## Changed

- `kit/components/text-role/`: `text-role.js`, `text-role.define.js`, `text-role.css`, `text-role.manifest.ts`, all new.
- `kit/components/registry.ts`: `textRoleManifest` in the `a2ui` section. `kit/test/suite.js` lists `text-role`; `kit/test/index.html` and `demo/index.html` link its CSS; `demo/demo.js` imports its define file.
- `kit/choices.ts`: a new choice `words` with the options `ui-text-role` and `a native <h2 class="ty t-heading">`; the manifest's one `avoid` points to the second.
- `demo/index.html`: a Text card (before Images) showing the seven variants.
- `kit/test/text-role.test.js`: three tests (geometry at 10, 14 and 22px; colour and weight; text as written, a property, hidden). Written, never run, so none is shown to fail.
- `kit/test/cases.js`, `demo/icons.js` and `site/` unchanged (no states or events; the sheet comes from the manifest).

## Picks, not confirmed, with the A2UI property each answers

| Pick | A2UI |
|---|---|
| Id and tag `text-role` and `ui-text-role`, class `UITextRole`. `check` demands tag = `ui-<id>`, so the folder id cannot differ from the tag. `ui-text` would need the id `text`, the text-control base's folder. `ui-text-role` also keeps the public properties `--text-role-*` clear of the tokens `--text-*`. | Text |
| Prop `variant`: `body` (default), `caption`, `label`, `title`, `subheading`, `heading`, `display` | `variant` (body, caption); the rest are the kit's roles |
| `caption` = the label size and line in `--color-muted` | caption |
| Kind `part`, no role, name or tab stop. A heading variant is not a heading: an `avoid` sends a page heading to a native `h1` to `h6` with `ty t-<role>`. | not in A2UI |
| Block display, margin 0; weight 600 from title up, display tracking -0.01em, as `type-roles.css` | not in A2UI |
| No `size` (sm, lg) prop, unlike the `.sm` and `.lg` role classes | not in A2UI |
| No Markdown: stated in `behaviour` and the class header; text and inline children are never moved or parsed | the guide's Markdown note |
| Line height of subheading, heading and display is size + `--leading`; the fallback is written over the element's own em (exact at 16px) | not in A2UI |
| Properties `--text-role-<variant>-size`, `-line-height`, `-weight`, display `-tracking`, caption `-color` | not in A2UI |

Sentences of `use`, `avoid`, `behaviour` and the choice are the builder's drafts (D53).

## Risks the unrun check may find

- The token block's long fallbacks (`calc(var(--text-heading, 1em) + var(--leading, calc(1em / 3)))`) may meet the block-line shape or the `em` rule.
- `a11y` has `keys: []` and no `keymap`, `tabStops: 0`.
- The `avoid` whose `instead` is a native string rests on the `words` choice, as `ui-grid`'s does.
- The demo card's description and the site's walks are unread.
