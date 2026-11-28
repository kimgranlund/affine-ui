# L-086: The A2UI basic catalog mapped to Affine markup

Status: record.

Why: on 2026-11-28 the orchestrator compared the A2UI v1.0 basic catalog with the kit (https://a2ui.org/specification/v1.0-basic-catalog-implementation-guide/). It proposed renaming nothing and writing a mapping instead, so that an agent which emits A2UI gets Affine markup. The user then said "complete all the mentioned tasks save all the testing until the end and do it as one batch".

## What to build

`kit/a2ui.ts`: one typed table, plain data and no runtime code beyond types. For each of A2UI's 18 basic components, give:
- its Affine element or pattern;
- how each A2UI property and variant maps to an Affine attribute or part;
- what has no counterpart, and why: TextField `obscured`, which D22 left out; Markdown in Text.

The mappings to cover:
- Divider to `hr.separator`;
- Button `borderless` to `quiet`;
- TextField by variant to `ui-input`, `ui-textarea` or `ui-number`;
- ChoicePicker to `ui-radio-group`, `ui-checkbox-group`, `ui-toggle-group` or `ui-combobox` (`multiple` when filterable with multipleSelection);
- List to `ui-list` (`orientation`);
- Image to `ui-image`;
- Video and AudioPlayer to the patterns;
- Modal to `block-dialog`;
- DateTimeInput to `ui-date-picker mode`;
- Text to the new text element;
- Row and Column to `ui-stack` (row or not; justify and align noted as missing if they are);
- Card, Tabs, CheckBox, Slider and Icon to theirs.

Icon also needs a short Material-to-Phosphor table for the commonest names, with the rule for the rest written down.

Read the element and attribute names from the manifests in the tree: the L-079, L-080, L-081, L-084 and L-085 builders are writing theirs now. Where one is not yet written, use the name its brief gives and mark it so.

`kit/CLAUDE.md`: one line in its file tree naming `a2ui.ts`, within the budget.

Scope: `kit/a2ui.ts`, `kit/CLAUDE.md`.

## How to finish

Run no checks: the user batches all testing at the end. Run `npm run build` once.

## Rules

Never open, read or grep `.env` or `.env.example`. Do not commit. Write `result.md` beside this brief.
