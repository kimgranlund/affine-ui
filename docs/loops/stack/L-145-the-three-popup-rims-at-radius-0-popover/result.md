# L-145: result

Status: record.

Popover, select list and combobox list rims take L-141's blend (stand-in radius H / 2 at radius 0), in css and manifest (popover's manifest tokens gain `--control-height`). Test added in `kit/test/materials.test.js`: red without the css (Chromium, WebKit), green with it; Firefox returns early (no border-area). L-141's result.md corrected.
