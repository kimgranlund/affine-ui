# The picks review: the user's answers

Status: record.

On 2026-11-24 the user judged, on the published page "Affine UI Picks Review", the 148 choices made while building that change what a person sees or what a control does and had never been confirmed (collected from the register's entries Q4 to Q28 and the records they point at). The answers came back as JSON, pasted in chat at 22:05 UTC. The user's words are quoted as written. The 49 picks that are names, internal mechanisms or test details were not on the page and stand as built.

Counts: 93 keep (4 of them with a note that asks for something), 54 change, 1 unsure. `hash-routes` was withdrawn the same day, so D69 counts it as kept: 94 kept, 53 changed.

## To change (54)

| Pick | What is built | The user's words |
|---|---|---|
| `icons-bold` | Icons: Every icon loaded by name is drawn in the bold weight, not only the tick. | "icon-sm: bold; icon-md: regular; icon-lg: light" (no verdict set; the note is the answer) |
| `mark-default-largest` | Check box, radio, switch and range sizes: There are three sizes, small, medium and large, and a control with no size set is large. | "medium is default (same height as icon-md in a button)" |
| `small-controls-in-input` | Switch or check box inside a text box: A switch or check box inside a text box must be set to small, and the validator rejects one that is not, although an unsized one still fits. | "Medium (default is respected)" |
| `fallback-colours` | Components without the token files: Without the token files, each component falls back to the named colour closest to its role: light grey edges, gainsboro tracks, sky-blue accent, black on the accent, pale turquoise tint, crimson for errors, and a deep-sky-blue focus ring. | "use named options in Medium Chroma from https://claude.ai/artifact/QDAaAdvqfwyWWo6qDDtxFc#artboard-ca61d806177f" |
| `srgb-only` | Colour gamut: Colours are plain sRGB, with no wider-gamut (display-p3) versions, although the source has them. | "use wider-gamut as default, provide a companion file with srgb variants" |
| `shell-no-roles` | App shell: The shell and its sidebar add no landmark roles of their own. | "bring this up to standards" |
| `join-undrawn` | Joined row: A hidden child is skipped when deciding which children get the rounded end corners, using the same list as the surfaces. | "this should be solved with native CSS only". It already is: selectors only, no script (D71). Stays as built. |
| `combobox-filter` | Combo box: The list shows options whose text or value starts with what was typed, ignoring case, so after a choice it shows only matching ones. | "Match anywhere in the text" |
| `combobox-open-typing` | Combo box: Typing opens the list only when an option matches, nothing becomes active by itself, and a hover moves nothing. | "Make the first match active" |
| `combobox-enter-submits` | Combo box: Enter with no active option closes the list and submits the form. | "Enter only closes the list" |
| `combobox-escape-clears` | Combo box: Escape on a closed list clears the text. | "Escape does nothing when closed" |
| `combobox-readonly` | Combo box, read-only: A read-only combo box opens and moves through the list but choosing only closes it. | "A read-only box does not open" |
| `combobox-no-chevron` | Combo box: There is no chevron button, no multi-select and no inline completion. | "A chevron button to open the list" |
| `otp-any-char` | One-time code: It accepts any character, with no digit filter, no jump to the next box and no auto-submit. | "add auto-advance" |
| `otp-ltr` | One-time code: It always runs left to right and shows the placeholder in empty boxes. | "Follow the page's direction" |
| `otp-ring` | One-time code: Its focus ring reaches past the last box to take in the caret room, which may cause a sideways scroll at a right edge. | "Ring tight to the boxes" |
| `calendar-other-month` | Calendar: Days of other months are blank, hidden cells. | "Show them dimmed" |
| `date-picker-readonly` | Date picker, read-only: A read-only picker opens a disabled calendar, and invalid text is kept and flagged. | "It does not open" |
| `tooltip-side` | Tooltip: By default the tooltip opens below, styled as the popover, at the surrounding text size. | "Above, smaller text" |
| `hover-card-no-scroll` | Hover card: The hover card has no height cap and never scrolls. | "Cap its height and scroll, as the popover does" |
| `toast-tones` | Toast: A toast is neutral or an error (read out urgently), with no other tones. | "Success, warning and information tones too" |
| `command-enter` | Command palette: Typing then Enter with no command active runs nothing; Down then Enter runs the first. | "Run the first match" |
| `command-escape` | Command palette: Escape with the list closed closes the palette, and typed text is kept until the next open. | "Escape first clears the text" |
| `command-readonly` | Command palette: A read-only palette still runs commands. | "Read-only runs nothing" |
| `nav-menu-no-arrows` | Navigation menu: There are no arrow keys, only Tab and the buttons' own keys. | "Arrow keys between items" |
| `nav-menu-resize` | Navigation menu: An open panel does not move on a window resize, and an ancestor's overflow can clip it. | "Reposition on resize. Keep this as CSS native as possible" |
| `trigger-modal` | Floating trigger panel: A modal dialog opened from the panel closes the panel, and focus returns to the handle. | "Keep the panel open beneath" |
| `trigger-rtl` | Floating trigger panel: Its sides are fixed for left to right and are not mirrored for right to left. | "Mirror for right to left" |
| `dialog-backdrop` | Dialog: A click on the backdrop does not close a dialog; focus returns to the opener. | "Backdrop click closes" |
| `webkit-dialog-ring` | Dialogs in Safari: Safari's own ring after a click into a dialog is left as is. | "Suppress it" |
| `tabs-selection-moves` | Tabs: Removing, hiding or disabling the selected tab moves the selection silently, and a value with no matching tab waits until one appears. | "Fire a change when the selection moves" |
| `treegrid-cells` | Tree grid: Only cells take focus, never whole rows, Enter on a parent's first cell does not open or close it, and indenting stops at level 8. | "Rows focusable, with Enter toggling. individual cells can also focus" |
| `treegrid-close-focus` | Tree grid: When a parent closes while focus is inside it, focus moves to the parent's first cell, and a script's click toggles nothing. | "Focus moves to the parent row" |
| `avatar-circle` | Avatar: Avatars are circles in two sizes, small and medium (default), with initials in the text colour on the track grey. | "circles, and can also be large" |
| `progress-indeterminate` | Progress bar: A progress bar with no value is indeterminate and shows no motion; the percentage is read aloud as a whole number. | "An animated indeterminate bar" |
| `spinner-reduced-motion` | Spinner: With reduced motion on, the spinner holds still. | "A slower turn" |
| `site-width-frame` | Site: narrowed page: Around a narrowed page the window shows the bench colour, and the page has a hairline edge. | "The area around the page stays the page's own colour, with no edge" |
| `site-zoom-removed` | Site: Zoom control: The site's Zoom control was removed because it broke sizes in Firefox and select lists everywhere, and nothing replaces it. | "Keep a zoom setting that works another way, such as the text size"; then, asked: "Text size is the zoom". Met as built (D71). |
| `site-links-ink` | Site links: Links on the site are the text colour and underlined, not blue. | "Links in the accent colour" |
| `unregistered-icon-blank` | Site icons: With the online icon source switched off, an icon the site has not registered shows blank. | "Load missing icons from the online source"; then: "Load where allowed, check built pages" (D71). |
| `settings-no-gear` | Site top bar: Settings is the word 'Settings', with no gear icon. | "A gear icon" |
| `row-preview-hover-beside` | Index row preview: Hovering a row opens its preview only where the preview fits beside the row; where it folds under the row, only focus or the Preview button opens it. | "Hover opens it in both layouts" |
| `row-preview-in-flow` | Index row preview, narrow: On a narrow page the preview opens in the page flow under its row, pushing rows down, rather than floating over them. | "Float over the rows" |
| `row-preview-keys` | Index row preview: Focus from a key opens the preview at once, a press opens nothing, and a resting mouse opens it after a delay. | "A press also opens it" |
| `row-preview-escape` | Index row preview: After Escape, the same row does not reopen until the pointer leaves it or focus moves. | "It reopens on the next hover" |
| `index-preview-folds-1280` | Site index at 1200 to 1280px: At 1200 to 1280px with 14px text the preview folds under its row, so hovering opens nothing there. | "Make room for the preview beside the rows at that width. us anchor techniques to auto position" |
| `settings-table-spans` | Site Settings table, folded: The folded Settings table splits its columns 3 + 2 + 2 + 5 of twelve, which leaves the Note column narrow. | "A wider Note column" |
| `folded-specimens` | Site specimens, folded: Folded specimens sit 4 + 4 + 4 of twelve, as long as a column holds a figure's least width; some wide specimens get a wider span, and the first row has no rule above it. | "One specimen per row when folded" |
| `specimens-as-code` | Site sheets for the jig and trigger: The jig and trigger sheets show their example as code, not live. | "Render them live in a frame" |
| `group-heading-no-tab` | Site group heading links: A group heading's link is skipped by Tab. | "Leave it in the Tab order" |
| `copy-button` | Site Copy button: Copy is a text button with no icon, sits in the code's top end corner and copies the formatted markup. | "An icon button that copies the raw source" |
| `hash-routes` | Site addresses: Site addresses use # routes (/#/components/select), and the demo and jig keep their old addresses. | "Plain paths such as /components/select"; withdrawn the same day, when told the published single-file page takes only a plain `#name`: "Keep hash routes". Stays as built. |
| `bar-380-wrap` | Site bar at 380px: At 380px the bar wraps its tabs onto lines with no sideways scroll. | "A menu button" |
| `jig-own-palette` | Jig: The jig keeps its own colours rather than the kit's palette. | "The jig uses the kit's palette" |

## Kept, with a request (4)

| Pick | What is built | The user's words |
|---|---|---|
| `command-place` | Command palette: The palette hangs one page margin from the top, its list capped by the room below. | "use a set height on command palette" |
| `table-spans` | Site tables: Each kind of table has fixed column spans, side by side and folded, with every folded column at least two wide, and a column that is empty on every row is dropped. | "have a few column sizes/modeds that can be used, like "hug" , "fill" , "wide" , "wider" , "widest" etc." |
| `read-by-part` | Site token sheets: 'Read by' is a part of its own after Constants, and tokens that nothing reads are left out of the table. | "have a tab or some other way of showing the raw primitives tokens sheets as well" |
| `matrix-rows` | Site 'Size by state' story: A state gets a row only when an attribute sets it; size and variant values are not rows, and the base row drops the example's states (the check box shows unchecked). | "Also show hover, press and focus, or one row per variant" |

## Unsure (1)

- `row-follows-mark-small-text`: Check box, radio and switch below 10px text: Below 10px text the mark is bigger than its slot, so the row grows to fit the mark. This was not measured.

## Kept as built (89)

- `on-accent-white`: Text on accent-coloured buttons and marks: Text and ticks on the accent colour are white in both light and dark mode.
- `switch-knob-white`: Switch knob: The switch knob is always plain white, not a colour that follows the theme.
- `range-track-uneven`: Slider and range track: The track's thickness comes out to a whole pixel only at 14px text and lands on fractions at 12, 16 and 18px.
- `range-handle-width`: Slider handle: The handle is one inset wide, and never less than 2px, which is what it is at 10px text.
- `radio-dot-knob-proportions`: Radio dot and switch knob: At each size, the radio's dot and the switch's knob keep the proportions they had before the new sizes.
- `row-follows-switch-track`: Switch row: A switch's row lines up with the switch's track, the way a check box's row lines up with its box.
- `palette-sets-scheme`: Light and dark mode: The palette file itself switches the browser's light or dark scheme, so scrollbars and native parts follow it.
- `own-click`: Check box and switch labels: A link, button, field or other focusable thing inside the label keeps its own click instead of toggling, while a label inside does not.
- `select-grows-join`: Joined row with a select: A select grows to fill space in a joined row.
- `refused-change`: A change a page script refuses: In text the caret jumps to the end and undo may be lost, a select closes, and a radio leaves focus where it moved.
- `agent-marks-invalid`: An agent's actions: An agent's change counts as a person's, so it can show a field's error.
- `engine-floor`: Supported browsers: The kit needs Chrome 129, Firefox 147 and Safari 26 or newer for anchored popups.
- `combobox-writes-value`: Combo box: Choosing an option writes the option's stored value into the box, or its text when it has none, as a native suggestion list does.
- `toggle-group-release`: Toggle group, single: Pressing the pressed button releases it, so none can be pressed.
- `toggle-group-hidden`: Toggle group, multiple: A press keeps the values of hidden buttons.
- `otp-paste`: One-time code: A paste drops all spaces, so '123 456' fills it.
- `calendar-month-buttons`: Calendar: The month buttons are named in English ('Previous month', 'Next month') and are disabled when the month holds no allowed day.
- `calendar-no-form`: Calendar: A calendar on its own submits no form value.
- `calendar-limits`: Calendar limits: Keys stop at the nearest allowed day, and a value set by script outside the range is kept and shown chosen but disabled.
- `date-picker-no-button`: Date picker: There is no calendar button or icon: Down or Alt+Down opens it, and a press in the box opens it with focus staying in the text.
- `date-picker-keys`: Date picker: Enter closes an open calendar before it commits, Tab enters the open calendar as three stops, and Escape on a closed picker does nothing.
- `date-picker-name`: Date picker: The popup is named 'Choose date' in English.
- `date-picker-ring`: Date picker focus ring: The ring follows focus in the text part.
- `tooltip-zone`: Tooltip and hover card: They stay open while the pointer is over the trigger or near the popup, and close once it leaves, unless focus holds them.
- `hover-card-role`: Hover card: It has no role and is announced as the trigger's details.
- `toast-into-modal`: Toast: Toasts move into the topmost open modal and back when it closes.
- `toast-pause`: Toast: A timed toast pauses while the pointer is over it or focus is in it, and Escape dismisses the focused one.
- `toast-focus-order`: Toast: The newest toast is last, and focus in a removed toast returns to where it was before.
- `context-menu-wait`: Context menu: On a Mac the menu opens after the button is released, so the release does not close it.
- `menubar-click`: Menu bar: Menus open by click only, with no switching on hover between open menus, and the bar has no box.
- `command-held-enter`: Command palette: A held Enter that ran a command is swallowed until released, so the button focus returns to is not pressed.
- `nav-menu-close`: Navigation menu: A link click, a modifier click too, closes the panel and the panels around it, and so does focus moving to another item.
- `trigger-panel`: Floating trigger panel: The panel is optional, closes when clicking outside, sits on the bench colour, is capped at twelve control heights across, and gets focus on open.
- `accordion-closes-others`: Accordion: Opening one section closes the others silently, with no event for the ones it closed.
- `tabs-name`: Tabs: Tabs carry the author's label onto the tab list for screen readers, and the tabs element has no role of its own, unlike the disclosure, which became a named group.
- `tab-panel-stop`: Tabs: A tab panel is a Tab stop.
- `grid-headers-navigable`: Data grid and tree grid: Header cells take keyboard focus, and there is no spanning, selection or sorting.
- `treegrid-caret-rtl`: Tree grid caret: The caret's click area follows the cell's own reading direction.
- `css-hide-unseen`: Keyboard lists (grid, carousel): An item hidden only by a style rule stays reachable by keys until the next key, focus or other change.
- `roving-resize`: Keyboard lists: When the list is resized and the current stop can no longer take focus, it picks a new Tab stop; when no item can take focus, the first enabled one keeps it.
- `splitter-no-collapse`: Splitter: There is no Enter to collapse a pane, and panes do not scroll their own overflow.
- `splitter-keys`: Splitter: Arrows across the splitter's direction do nothing, Home and End go to the limits, and a press alone moves nothing.
- `carousel-stops`: Carousel: It stops at the first and last slides, with Previous and Next disabled there.
- `carousel-labels`: Carousel: Unlabelled slides are announced as 'Slide N' in English, and slide changes are read politely.
- `carousel-no-snap-stop`: Carousel: A fast swipe can skip past slides.
- `spinner-speed`: Spinner: The spinner turns once a second at an even speed, a placeholder value.
- `spinner-ring`: Spinner: The ring is as thick as the slider's track at each size, in three sizes with large as the default.
- `spinner-announce`: Spinner: Screen readers hear it as a progress bar with no value, and it is not allowed inside a button.
- `spinner-forced-colours`: Spinner: In high-contrast (forced colours) mode the spinner keeps the kit's colours.
- `site-width-setting`: Site Settings: page width: Settings has a Width choice with Full (listed first), 1280px, 768px and 380px; the page is centred and the choice is remembered between visits.
- `site-width-wider-than-window`: Site: page width: A chosen width wider than the window quietly shows at the window's width, with no message.
- `site-width-overlays`: Site: dialogs and popovers on a narrowed page: Dialogs and popovers keep the window's width, not the narrowed page's.
- `system-theme-follows`: Site theme 'system': The site's 'system' theme follows the computer's light or dark setting live.
- `site-default-text-14`: Site text size: The site's text size defaults to 14px.
- `heading-ring-key-only`: Site page heading after navigation: After moving to a new page, the heading shows a focus ring only if the last input was a key; after a click, or Back and Forward, it shows none.
- `settings-popover-place`: Site Settings popover: The Settings popover lines up with the right edge of the Settings button and is ten control heights wide.
- `settings-popover-folded`: Site Settings popover in a folded bar: The popover moves below the bar's last line only while the bar is folded; otherwise it stays under Settings.
- `bar-fold`: Site top bar: The bar folds its tabs onto lines of their own once the wordmark, tabs and Settings no longer fit on one line; folded tab rows are one control tall, and the wordmark and version never break.
- `bar-current-weight`: Site top bar: The current tab is bold (600), which makes it wider, so near the threshold the bar can fold on one page and not on another.
- `wordmark-current`: Site wordmark on Home: On Home the wordmark tells screen readers it is the current page, with no visible mark.
- `version-only-in-bar`: Site version number: The version shows only in the bar, plus News's table of versions.
- `head-left-edge`: Site page head: A page head's words start on the sheet's left text edge, not lined up with the bodies beside the labels.
- `row-preview-room`: Index row preview, wide: Beside the rows the preview takes the last three of twelve columns and needs at least nine control heights; Home's index on ten columns keeps no such room.
- `row-preview-close`: Index row preview: A second click on Preview closes it, the preview closes when its row scrolls out of view, and it never covers its own row when there is room above or below.
- `row-preview-touch`: Index row preview on touch: A touch never opens the preview by hover, and the Preview button is drawn only on screens without hover.
- `index-up-to-search`: Index table keys: Up on the first row moves focus back to the search field, and the filter's count is read aloud.
- `components-index-table`: Site Components page: The Components page lists components as an index table in registry order, not as a grid of cards.
- `table-scroll-not-stack`: Site tables, narrow: A table narrower than two sidebars scrolls sideways inside its body, and its rows are never stacked.
- `sheet-fold-72em`: Site sheet layout: Labels fold above their bodies below a fixed 72em, which tracks the label's settings only at their defaults; at 22px text a label folds even at 1280px.
- `compact-padding`: Site page padding, narrow: Below 72em the page padding steps down to one gutter, floored at half a slot (6px at 10px text), and the header has no top or bottom padding.
- `grid-inset-half`: Site grid: The inset inside each column is half the gutter, and a figure's side padding is the inset but never less than 4px.
- `show-grid-lines`: Site 'Show grid': Show grid draws thirteen hairlines in the edge colour.
- `text-roles-quiet-faint`: Site secondary text: Secondary text uses two new greys, quiet (neutral step 10) and faint (step 9), with fixed rules for which text takes which.
- `rule-levels`: Site rules: Rows are ruled in the line colour, and a part's or a head's rule in the edge colour.
- `order-and-home`: Site order and Home: Blocks come before shells in a group, and Home lists the stories.
- `markup-wrap`: Site markup blocks: Markup is formatted at 80 columns and long lines wrap.
- `counts-layer-index`: Site counts: Counts show only beside a layer page's index, and an empty cell is left blank.
- `note-cell-format`: Site property tables: In the Note column each allowed value sits on its own line with 'Required.' first, and a default value breaks only after a space.
- `specimens-markup-one-part`: Site sheet: Specimens and Markup are one part, and a pair's halves sit 5 + 5 of ten (6 + 6 folded), stacked under a sidebar's width.
- `keys-wording`: Site key tables: Keys are written as the prose writes them ('Down', 'Page Up', 'Ctrl', 'a letter'), and a rule that a counter-example shows is not listed.
- `stories-14px`: Site stories: Story specimens are always at 14px, not at the text size chosen in Settings.
- `demo-links-accent`: Demo page links: Links on the demo page use the accent's dark step (step 11), so they differ from the site's text-coloured links.
- `jig-mark-dial-gone`: Jig: The jig's Mark dial is gone; it shows small, medium and large read-outs and a row of the three sizes instead.
- `demo-scheme-select`: Demo page: The demo page has a select for light, dark or system.
- `demo-toast-8s`: Demo toast: The demo's toast disappears after 8 seconds.
- `demo-splitter-horizontal`: Demo splitter: The demo's splitter is side by side.
- `demo-ctrl-k`: Demo page: Ctrl+K or Cmd+K opens the command palette.
- `demo-scroll-removed`: Demo page on a phone: Wide parts (calendar, tabs, tables, code field) overflow the page at 22px text on a 380px screen instead of scrolling in their own box.
- `demo-forms`: Demo page: Date, code and list fields sit in their own forms with read-outs, and the navigation links to the page's sections.

## Not on the page: stand as built (48)

- hold() re-throws a rejected hold
- each read of a pending settled adds a round
- layer check membership rules for .ts/.mjs, manifest.ts, type imports
- select padding/border/max-height property wiring; number padding reads --border
- built demo target es2022, refuses </script and </style
- /* tokens */ marker, private --_ prefix, naming grammar, 170 old names kept
- stack gap names, one token per role, which properties became tokens
- derived defaults, base files without var(), small button styles icons directly
- eleven channels, ui-tier has no block, rule (h) list, block order, version 0.29.0
- reach lines timing 20 s, 7px sentinel, 17px host, six extra markups
- generated pages tracked by source hash; status on the third line; Q<n> numbering
- alpha steps as color(srgb); light-dark() for modes; on-accent and error as literals; colours checked against the source
- dialog helper in kit/core/dialog.js; --pattern-/--<tag>- stems; define files import what they use; block class may read tokens
- jig look stays on its page, jig.html path kept; demo/shell.html not published; nested guides count against the line budget
- each component's kinds; error vs advice for wrong content
- accepts/within meanings, seven named rules, counter-example per manifest
- example beside examples; notes renamed behaviour; no agent field
- event named beforechange; payload uses UI SDK names
- property writes, reset and restore fire nothing; select open not a change
- bridge redacts every non-boolean secret state; static agent descriptor; UI SDK kind names; commit removed from shared.js
- size names sm/md/lg; the button's default has no name
- combobox option selected-state meaning; toggle-group pattern Button and --row-gap
- grid name mirrored to the table, explicit roles; treegrid expanded as row keys, data-folded, data-level
- roving marks items data-tabindex=roving
- toast buttons native with tabindex 0
- splitter kind group, aria-label, imperative reason; progress value is a string
- block-index file name, preview padding, focus-offset property
- calendar's own key listener, a UIElement, reveal() public
- command event not cancelable; weights 500/600 and z-index 1 as literals
- carousel slide value, drag reason, CAP 1500 ms and QUIET 120 ms
- gridNav parts default; suite bounds 20/60/300 s
- input use/avoid wording; number choice wording; needs-name passes aria-hidden
- carousel 2px tolerance; a script nudge counts as a hand scroll
- menu items have setChecked and press(); context menu target a named group
- spinner keyframes name, mask, conic start, snapshot at time 0, reduced-motion check line
- new kinds overlay/status
- lede, layer sentences, Stories sentence, news entries, story and matrix sentences, label 'No row of its own'
- grid line tolerance 1/16px; specimen fit by script
- names --grid-inset, --grid-margin-regular/compact, --site-left/right aliases, site-bar-settings id
- part rule as ::before; fold measured in site.js
- button icon side by class and padding properties; join drops end borders, --join-overlap gone
- treegrid caret drawn by clipped outline; submenu placed by anchor(); --ui-menu-slide
- reads/readBy names; one description per surface
- demo's unlayered link rule; heading ring via focus({focusVisible})
- --radius-start/--radius-end mean left/right corners
- L-029 names WIDTHS, data-width, --site-width, storage key width
- the six avoid sentences and their manifests; UNNAMED_CHOICES empty
- test durations 250 ms and 60 ms
