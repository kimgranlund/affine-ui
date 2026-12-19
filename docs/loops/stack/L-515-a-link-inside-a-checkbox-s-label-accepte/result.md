# L-515: result

Status: record.

**What changed.** `ui-checkbox`'s label accepts `a` (manifest `children`, so the validator takes "I agree to the <a href>terms</a>"), with an example; the mark's hover and press grounds are not drawn while the pointer is on, or holds, an interactive element in the label (`:has(:is(<toggle.js's OWN_CLICK>):hover|:active)`), so the box no longer looks as if the link's click would toggle it. The click filter itself is L-025's, unchanged.

**Red first** (`node scripts/check.mjs --only checkbox`, before the fix, three engines): `ui-checkbox examples run` failed on `accepts` for the new example, and the schema lines with it; the look test failed in Chromium, Firefox and WebKit (on the link the unchecked mark took the hover ground, oklch 0.8386, and the press ground, 0.7948, over rest 0.9113; the checked one its accent hover). The CSS change is the mutation: without it the look test fails.

**Already green before the fix, now held by a test:** a tab stop for the link after the box; a trusted Enter and a trusted click on the link really navigate (the hash changes; L-025 left "a real navigation" not verified) and leave the box unchecked; Space on the link does not toggle; Space on the box still does.

**Accessibility, probed outside the suite** (a Playwright page, `<ui-checkbox>I agree to the <a href>terms</a></ui-checkbox>`): Chromium's real tree (CDP `Accessibility.getFullAXTree`) holds `checkbox "I agree to the terms"` and, inside it, `link "terms"`, not ignored, as for a `div role=checkbox` with a link. Firefox's and WebKit's trees are out of a page driver's reach; screen readers not tried. The suite's pages have no CDP, so the probe is not a check line.

**Code review** (`/code-review` medium, on the diff): one finding, fixed. A disabled box takes no pointer (`toggle.css`, inherited), so a link in its label could be reached by Tab and Enter but not clicked. `ui-checkbox:state(disabled) :is(a[href], area[href]) { pointer-events: auto }`; the test's disabled step failed without it in three engines (the hash stayed empty), green with it.

**Left:** `ui-switch` still refuses a link in the validator and lights its track under a pointer on one (not asked here; the same change would carry over). A label with several links is several tab stops inside one control: the manifest says to prefer one.
