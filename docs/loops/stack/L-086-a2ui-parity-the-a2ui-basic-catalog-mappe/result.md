# L-086: result

Status: record.

Built `kit/a2ui.ts` (types `A2uiMap`, `A2uiComponent`; `a2uiBasicCatalog`, 18 entries; `materialToPhosphor`, 62 names, with the rule for the rest) and one line in `kit/CLAUDE.md`'s file tree. `npm run build` ran and passed; no check was run (the user batches testing).

Picks, not confirmed
- Names read from manifests in the tree: ui-image (`src`, `alt`, `fit`, `variant` kebab-case), ui-list (`orientation`), ui-date-picker (`mode` date, datetime, time), ui-combobox (`multiple`), ui-stack (`row`), `video.video`, `audio.audio`, `hr.separator`.
- Marked `planned`, from briefs: `ui-text` (L-081; `variant` values body, caption and the heading roles, h1 to h5 by size: guessed), `ui-checkbox-group` (L-080), `block-dialog` (L-085, `trigger` and `dialog` parts). Check them against their manifests once built.
- No counterpart: TextField `obscured`; Markdown in Text; Row, Column and List `justify` and `align` (ui-stack has no main-axis or cross-axis choice); Button `action`; Icon given as an SVG path; DateTimeInput with neither date nor time.
- ChoicePicker: mutuallyExclusive with chips goes to a toggle group without `multiple`; filterable multiple to `ui-combobox multiple`; filterable single to `ui-combobox`.
- AudioPlayer `description` to `aria-label`; TextField `validationRegexp` to `ui-input pattern`.
- Nothing reads `kit/a2ui.ts`: no check or validator ties it to the manifests, so a renamed attribute leaves it stale.
