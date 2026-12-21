# L-358: the text button variant (D165) and menu group kickers (D166)

Asked: the user, 2026-12-11. They marked the composer's model and effort triggers: "can these be some other structure that is not a button shaped trigger? just text link (but also have icons/carets)?", and then answered "New button variant". On the model menu: "format using kickers", sketched as:

```
CLAUDE
• Opus 5.5 Most Capable
  Sonnet 5.5 Everyday Work
```

Read D165 and D166 in `docs/decisions.md`. They also record two choices the user has not yet confirmed: the descriptions stay in sentence case, and the effort label keeps its quieter colour.

Scope:
- `kit/components/button/` and `kit/test/button.test.js`;
- `kit/components/menu/` and `kit/test/menu.test.js`;
- `kit/blocks/composer/` and `kit/test/block-composer.test.js`;
- `demo/index.html`, `prototypes/agent-chat/index.html`.

Read first:
- `kit/CLAUDE.md` (Author; manifest, class and stylesheet change together);
- `kit/blocks/CLAUDE.md`;
- the button's and the menu's manifests;
- the kicker role in the type group's manifest, and `ui-field-group`'s heading part, which is already a kicker;
- the composer's CSS, which shows how the model and effort parts sit in its bar today.

## Contract
**`ui-button variant="text"`**
- **At rest:** the label and any icons, with no ground, no visible border, no inline padding and no radius. A text-only button's first glyph sits on its box's start.
- **Size:** the box is still the control height tall, so the target holds.
- **Colour:** at rest, the text takes `--button-text-fg` (default `--color-ink`'s muted or the button's own fg; say which and why). Under `(hover: hover)` and while pressed it turns to ink. The ground never changes, and nothing moves a box.
- **States:** focus-visible draws the kit's ring around the box. Disabled works as for the other variants. Icon-only still works: say how it looks.
- **The manifest:** add the value with a `valueNotes` entry (use: a trigger or action that should read as text in a row of text, such as a model picker or "Sort by"; avoid: navigation, where a native `a` belongs). Add the new properties with defaults, and an example.

**A `ui-menu` group label (kicker)**
- **Markup:** a `div role="group"` may start with a label element: a `[data-part="label"]` or a part name that fits the menu's existing parts; say which.
- **Look:** it is drawn in the kicker role (label size, capitals, muted, its tracking), not focusable, and skipped by roving and typeahead.
- **Naming:** the group is named by it (`aria-labelledby`, written by the element if the author did not name the group).
- **Alignment:** the label's text starts where the items' text starts, after the radio or check cell's slot, so in the sketch "CLAUDE" sits over "Opus" and not over the dot. Say which inset.
- **Spacing:** its height and the gap to the first item use existing tokens.
- **The manifest:** the part in `children` and `a11y`, and an example.

**The composer**
- The model and effort parts are `variant="text"`.
- The model menu in the manifest's example, the demo and the prototype becomes one group labelled CLAUDE, with items "Opus 5.5" / "Most capable" and "Sonnet 5.5" / "Everyday work".
- The trigger's text stays "Claude Opus 5.5".
- The effort label keeps its quieter colour through the block's own property.
- Check the composer's compact rule, which hides the model's caret, still works.

## Proof (three engines, at 10, 14 and 22px)
- **The variant:** a text button is H tall, and its text start equals its box start to 0.01px. Its ground stays transparent at rest, under hover and while pressed; its colour changes to ink under hover. Its ring is drawn on focus-visible, and the keymap rows still pass.
- **The menu:** the kicker's text start equals the first item's text start. The group's accessible name is the label's text. Down from the trigger lands on the first item, never on the label, and typeahead skips the label.
- **The composer:** existing tests pass. The model trigger's text start sits where the button's box starts.
- **Mutations:** each new rule removed in turn is red.
- **Commands:** `node scripts/stack.mjs test L-358 --only button,menu,block-composer,site,pages`, and `--static`.
- **Screenshots:** take one of the open model menu at 14px, light and dark, and one of the composer's bar, then read them.

## Rules
- Never open, read or grep the dotfiles the settings deny.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-358` copies, and remove only your own.
- Kill only your own processes. Scratch scripts go in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-358/`. Every `cd` ends `|| exit 1`.
- If a check needs a file outside the scope (`site/site.js` for an icon, a site line), stop and say which.
- Write `result.md` here, with the measurements, each mutation's red per engine, and any pick for the user.
