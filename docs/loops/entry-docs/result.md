# entry-docs: result

Every entry file checked against the tree at 83c9507 (version 0.32.0). Only docs changed; no git.

- **CLAUDE.md (root):** "three parts" becomes four, with the site. New rows for `site/` and the three layer folders, and the layer registries added. `site/dist/**` is added to the generated list; `tokens/tokens.*.css` already covered the palettes. The command comments now name the catalog, site and engines.
- **kit/CLAUDE.md:** the map now names all 15 core files, `option/context.js`, `icon/marks.js` and the test folder. Consume adds `size` (D35), bold icons, `ui-listbox`, and the define files a container needs (menu, tree, listbox). Author adds the conformance fields, the CSS link in `test/index.html`, a test's own define import, the geometry test name, `beforechange/<id>.js`, the sandboxed-frame note and `--only`. The rules for `[hidden]`, variants, lists (undrawn items, reveal) and popups (`escape: false` with `popover="auto"` only) are sharpened or added. "`icon.js` uses a timer" was false and is gone. The Parts lines are merged. 59 lines.
- **scripts/CLAUDE.md:** the map has `site-check.mjs`, `contrast.mjs`, `validate.mjs` and the loop commands. Also added: `--only` with `site` and the conformance lines, the `gate`/`sync`/`finish` rules, sections in printed order (conformance and site added), `site` in the barrel and layer lists, bold icons, drive's keydown/keyup and all four bounds. Deleted: "a normal run takes 7 to 9s" (unverified). 52 lines.
- **.claude/CLAUDE.md:** describes the loop as `scripts/loop.mjs` runs it: lanes from `loop/next`, gate, finish, land, sync, checkpoint, review, fix lanes and republishing. Deleted as false: "needs a green check on main", lanes keeping "In progress" in STATE, and "generated files denied".
- **kit/recipes, kit/blocks:** sheet-fix's hidden, bleed and frame rules and the sheet's pinned label size; trigger's `storage-key=""` rule; the real blocks are named.
- **jig, demo, site:** the define file's path and that `check` holds it; the jig now has `ui-menu` and `ui-disclosure` available and uses neither; `shell.html`'s rules; the site's 120 s bound and 1/64 px figure tolerance.
- **docs/loops/README.md:** adds `result.md`, the log as `loop.mjs` writes it, fix lanes, and a warning about probes that run `git checkout -- .`.
- **docs/STATE.md:** Works is rewritten as what is true now: version, counts from the registries (9 groups, 25 components, 21 recipes, 2 blocks, 1 shell), the core, the gate, the site, the check figure taken from the listbox-fix gate log, and reviews from the lanes' logs. Not verified keeps every open item and adds RTL, touch on popups and the conformance timing.
  - Deleted as built or moved: "Decided on 2026-11-22, not built", the headless-kit "not on main" block, the old check count, "Layers … nothing built", the per-run histories, and Next items that are done.
  - Known gaps closed by check-upkeep are removed: nested rules, `em` forms, the channel message, the jig's bundle line. Also removed: the option manifest's "exactly one". Added: pilot gaps and the page recipes' colour pairs.
  - The register (Q1 to Q14) is byte for byte unchanged. In "Settled", the links to the deleted `docs/manifest-review.md` now point to D30.
- **tokens/CLAUDE.md, kit/shells/CLAUDE.md:** found true; unchanged.

**Known gaps was pruned, not re-verified line by line:** the `roving.js`, `popup.js` and `dismiss.js` lines may be closed by `lists-fix` and `popup-fix`. A false line about the join's manifest was fixed.

**Could not verify:** whether the reviews of `ui-menu`, `ui-disclosure`, the sizes and the jig block were read (`reported` writes no log row); the run board's rows; whether the planner was sent for check-upkeep or site-gate, the two lanes red at the gate more than once. Nothing was looked at on screen.

**Contradicts a decision, or left for others:**
- `kit/components/menu-item/menu-item.js` draws `CARET_RIGHT` with Phosphor's regular path. D35 says every glyph is bold.
- `.claude/skills/build-loop/SKILL.md` step 5 says the next lane merges `main` first; `scripts/loop.mjs` syncs from `loop/next`.
- `.claude/settings.json` denies two paths that are gone and none of the generated files except `jig/dist`.
- Several picks are not in the register: the pilots' (menus, structures, lists-pickers, listbox-fix, overlays), conformance's, shell-lengths', the recipes' (each element, the drawer's edge, weight 600, `--recipe-badge-line-box`, `--recipe-table-line-height`), and the parity plan's "For the register" list. Q5 says 0.29.0 and Q9 the old devDependency; both texts were kept as they are.
- `menu` and `menu-item` keep the kinds `surface` and `part`, which the menus lane picked only because the gate's tables lacked the menu roles. The tables now have them.
