/**
 * jig.js: BlockJig, the class of <block-jig>, the tuning jig as a block. Importing it registers nothing; jig.define.js does.
 *
 * The page writes three regions as direct children (jig/jig.src.html is the one page that does):
 *   <aside data-part="panel" data-jig="system">   the panel markup: dials, read-outs, Solve, the change-set menu (ids the script looks up)
 *   <main data-part="stage">                     holds the canvas, <div id="host" data-jig-canvas>, which the script fills
 *   <script type="application/json" data-part="homes">   which stylesheet declares each constant (the build stamps it)
 * Attributes sha256 and version are the base a change set is made against (the build stamps them too).
 *
 * connected(): with no panel or no stage it does nothing. Otherwise it registers the jig's icons, builds the canvas and the dials,
 * sets window.jig = { changeSet(), importSet(text) } and starts listening; every listener stops on disconnect (UIElement.listen).
 * A reconnect starts again from the base. The look is the page's: jig.css only makes the element display: contents.
 * The script below is the page's former inline script, moved unchanged but for its seams (base, homes, icons, listeners, reconnect).
 * It reads and prints token values, which a block may (kit/blocks/CLAUDE.md). jig/CLAUDE.md names the parts you will touch.
 */
import { UIElement } from '../../core/element.js';
import { registerIcons } from '../../components/icon/icon.js';

export class BlockJig extends UIElement {
  static props = {
    sha256: { type: String, default: '' },
    version: { type: String, default: '' },
  };

  #started = false;

  connected() {
    const part = (name) => this.querySelector(`:scope > [data-part="${name}"]`);
    if (!part('panel') || !part('stage')) return;
    let homes = {};
    try { homes = JSON.parse(part('homes')?.textContent || '{}'); } catch { homes = {}; }
    let themes = [];
    try { themes = JSON.parse(part('themes')?.textContent || '[]'); } catch { themes = []; }
    jig(this, homes, Array.isArray(themes) ? themes : [], this.#started);
    this.#started = true;
  }
}

/** The jig itself. @param {BlockJig} block @param {Record<string, string>} homes @param {{ id: string, name: string, sentence: string, attrs: Record<string, string> }[]} themes the registry's themes, Affine first @param {boolean} again true on a reconnect */
function jig(block, homes, themes, again) {
  var listen = function (target, type, handler, options) { block.listen(target, type, handler, options); };


  /* ---- what this jig is bound to ---- */
  var BASE = { system: "affine-ui", source: "affine-ui tokens/ (the group stylesheets, or that theme's file under tokens/themes/ when context.theme is not affine); each change names its file in home", sha256: block.sha256, version: block.version };
  var TOKEN_HOME = homes;
  var GROUPS = [
    { id: "slot", title: "Slot", note: "Moves every size of every component." },
    { id: "stroke", title: "Stroke", note: "A fixed length. It does not scale with the font size." },
    { id: "mg", title: "Margins & gutters", note: "The space around and between parts. One amount scales both." },
    { id: "radius", title: "Radius", note: "The control corner as its own line in F, capped at a pill. A card's corner is a share of H; a dialog adds one corner step: nested, control, card, dialog." },
    { id: "type", title: "Type", note: "Six roles, each a line in F. sm and lg are the same scale read at smaller and larger text, so roles never collide within a size." },
    { id: "tiers", title: "Space tiers", note: "A tier does two things. It sets the text larger, so everything derived from F grows. And it multiplies the space around content: in full at the page, by half inside a card." },
    { id: "spacing", tune: true, title: "Gaps", note: "Gaps inside a control and between controls in a row." },
    { id: "control", tune: true, title: "Control proportions", note: "The look inside a control, not its size or spacing." },
    { id: "roles", tune: true, title: "Type roles", note: "Where each role's line sits. Body is F." },
    { id: "small", tune: true, title: "Small controls", note: "Checkbox, radio and switch. A mark is an icon size (sm, md, lg the default), so it has no dial of its own: the corner is its one constant. A nested control needs no constants: it is the slot." },
    { id: "field", tune: true, title: "Level 1 · Field", note: "A label, a control and its help text." },
    { id: "group", tune: true, title: "Level 2 · Group", note: "Fields that belong together." },
    { id: "surface", tune: true, title: "Level 3 · Surface", note: "Cards and dialogs: their padding, and the gap between groups inside." },
    { id: "outer", tune: true, title: "Levels 4–5 · Region & page", note: "The sidebar, and the content area next to it." }
  ];
  var CONSTANTS = [
    { group: "slot", path: "/slot/slope", prop: "--slot-slope", label: "Slope", unitLabel: "×F", unit: "", min: 1, max: 3, step: 0.05 },
    { group: "slot", path: "/slot/offset", prop: "--slot-offset", label: "Offset", unitLabel: "px", unit: "px", min: -24, max: 8, step: 1 },
    { group: "stroke", path: "/border-width", prop: "--border", label: "Width", unitLabel: "px", unit: "px", min: 0, max: 4, step: 0.5 },
    { group: "mg", path: "/mg/amount", prop: "--mg", label: "Amount", hint: "× (S − F + offset)", min: 0, max: 4, step: 0.05 },
    { group: "mg", path: "/mg/margin-offset", prop: "--margin-offset", label: "Offset", unitLabel: "px", unit: "px", min: -8, max: 8, step: 0.5 },
    { group: "spacing", path: "/mg/gutter-factor", prop: "--gutter-factor", label: "Gutter ƒ", hint: "× margin · between parts inside a control", min: 0, max: 3, step: 0.25 },
    { group: "spacing", path: "/mg/row-gap-factor", prop: "--row-gap-factor", label: "Row gap ƒ", hint: "× margin · between controls side by side", min: 0, max: 6, step: 0.5 },
    { group: "spacing", path: "/mg/row-gap-floor", prop: "--row-gap-floor", label: "Row gap floor", unitLabel: "px", unit: "px", min: 0, max: 12, step: 1, hint: "side-by-side controls never sit closer" },
    { group: "control", path: "/icon-md-blend", prop: "--icon-md-blend", label: "Icon Md", hint: "0 = sm | 1 = lg", min: 0, max: 1.5, step: 0.05 },
    { group: "radius", path: "/radius/slope", prop: "--radius-slope", label: "Slope", unitLabel: "×F", unit: "", min: 0, max: 3, step: 0.05 },
    { group: "radius", path: "/radius/offset", prop: "--radius-offset", label: "Offset", unitLabel: "px", unit: "px", min: -24, max: 24, step: 1 },
    { group: "roles", path: "/type/title-step", prop: "--title-step", label: "Title", unitLabel: "+px", unit: "px", min: 0, max: 8, step: 1, hint: "card and dialog titles = F + step" },
    { group: "roles", path: "/type/label-step", prop: "--label-step", label: "Label", unitLabel: "px", unit: "px", min: -6, max: 0, step: 1, hint: "labels, help text, nested controls = F + step" },
    { group: "roles", path: "/type/subheading-offset", prop: "--subheading-offset", label: "Sub-head", unitLabel: "px", unit: "px", min: -12, max: 12, step: 1, hint: "sub-heading = S + offset" },
    { group: "roles", path: "/type/heading-offset", prop: "--heading-offset", label: "Heading", unitLabel: "px", unit: "px", min: -12, max: 12, step: 1, hint: "heading = S + offset" },
    { group: "roles", path: "/type/display-offset", prop: "--display-offset", label: "Display", unitLabel: "px", unit: "px", min: -30, max: 30, step: 1, hint: "display = 2 × S + offset" },
    { group: "type", path: "/type/size-step", prop: "--type-step", label: "Size step", unitLabel: "px", unit: "px", min: 0, max: 4, step: 1, hint: "sm = the scale at F − step, lg at F + step" },
    { group: "type", path: "/type/role-gap", prop: "--role-gap", label: "Role gap", unitLabel: "px", unit: "px", min: 0, max: 6, step: 1, hint: "least distance between neighbouring roles" },
    { group: "type", path: "/type/floor", prop: "--text-floor", label: "Floor", unitLabel: "px", unit: "px", min: 6, max: 14, step: 1, hint: "no text is set smaller" },
    { group: "tiers", path: "/tier/content", prop: "--tier-content", label: "Content", unitLabel: "×", unit: "", min: 1, max: 8, step: 0.5 },
    { group: "tiers", path: "/tier/brand", prop: "--tier-brand", label: "Brand", unitLabel: "×", unit: "", min: 1, max: 8, step: 0.5 },
    { group: "tiers", path: "/tier/content-text", prop: "--tier-content-text", label: "Content text", unitLabel: "+px", unit: "px", min: 0, max: 8, step: 1, hint: "F on a content page = product F + this" },
    { group: "tiers", path: "/tier/brand-text", prop: "--tier-brand-text", label: "Brand text", unitLabel: "+px", unit: "px", min: 0, max: 8, step: 1, hint: "F on a brand page = product F + this" },
    { group: "small", path: "/mark/corner", prop: "--mark-corner", label: "Corner ƒ", hint: "checkbox corner × mark", min: 0, max: 0.5, step: 0.05 },
    { group: "field", path: "/field/gap-factor", prop: "--field-gap-factor", label: "Gap ƒ", hint: "× margin", min: 0, max: 4, step: 0.25 },
    { group: "group", path: "/group/gap-factor", prop: "--group-gap-factor", label: "Gap ƒ", hint: "× height", min: 0, max: 2, step: 0.05 },
    { group: "surface", path: "/surface/card-factor", prop: "--surface-factor", label: "Card ƒ", hint: "× slot", min: 0, max: 3, step: 0.05 },
    { group: "surface", path: "/surface/dialog-factor", prop: "--dialog-factor", label: "Dialog ƒ", hint: "× height", min: 0, max: 3, step: 0.05 },
    { group: "control", path: "/end/cell-share", prop: "--end-cell-share", label: "Button cell ƒ", hint: "× height · a button's icon end; steps of 0.5 keep it whole", min: 0, max: 2, step: 0.5 },
    { group: "control", path: "/end/empty-share", prop: "--end-empty-share", label: "Button end ƒ", hint: "× height · a button's empty end; steps of 0.5 keep it whole", min: 0, max: 2, step: 0.5 },
    { group: "radius", path: "/surface/radius-factor", prop: "--surface-radius-factor", label: "Card corner ƒ", hint: "× height · 0.5 is H ÷ 2; share × H must be whole", min: 0, max: 1, step: 0.5 },
    { group: "radius", path: "/surface/corner-factor", prop: "--corner-factor", label: "Corner step", hint: "× margin · a dialog's corner over a card's", min: 0, max: 3, step: 0.25 },
    { group: "outer", path: "/region/padding-factor", prop: "--region-factor", label: "Region ƒ", hint: "× slot", min: 0, max: 3, step: 0.25 },
    { group: "outer", path: "/page/margin-factor", prop: "--page-factor", label: "Page ƒ", hint: "× height", min: 0, max: 3, step: 0.25 }
  ];
  /* Which line each level factor multiplies. With snapping on, a factor stops only where the level grows 1, 2 or 4px per px of text. */
  var BASES = { "/field/gap-factor": "M", "/group/gap-factor": "H", "/surface/card-factor": "S", "/surface/dialog-factor": "H", "/region/padding-factor": "S", "/page/margin-factor": "H" };
  CONSTANTS.forEach(function (k) { if (BASES[k.path]) k.base = BASES[k.path]; });
  CONSTANTS.forEach(function (k) { k.name = GROUPS.filter(function (g) { return g.id === k.group; })[0].title + ", " + k.label; });
  var DERIVED = [
    { target: "--slot", label: "Slot (S)", formula: "slot-slope × F + slot-offset" },
    { target: "--margin", label: "Margin (edge to slot)", formula: "amount × (S − F + margin offset), at least B" },
    { target: "--inset", label: "Inset (I)", formula: "margin − B" },
    { target: "--gutter", label: "Gutter", formula: "gutter factor × margin" },
    { target: "--row-gap", label: "Gap between controls", formula: "row gap ƒ × margin, at least the floor" },
    { target: "--control-height", label: "Control height (H)", formula: "S + 2 × I + 2 × B" },
    { target: "--icon-sm", label: "Icon sm", formula: "F" },
    { target: "--icon-md", label: "Icon md", formula: "F + blend × (S − F)" },
    { target: "--icon-lg", label: "Icon lg", formula: "S" },
    { target: "--text-edge", label: "Edge to text", formula: "2 × margin" },
    { target: "--text-label", label: "Label size", formula: "F + label step, at least the floor" },
    { target: "--text-title", label: "Title size", formula: "F + title step" },
    { target: "--text-subheading", label: "Sub-heading size", formula: "S + offset, at least title + role gap" },
    { target: "--text-heading", label: "Heading size", formula: "S + offset, at least sub-heading + role gap" },
    { target: "--text-display", label: "Display size", formula: "tier × (2 × S + offset), at least heading + 2 × role gap" },
    { target: "--leading", label: "Leading", formula: "S − F, added to every size for its line height" },
    { target: "--mark-sm", label: "Mark sm", formula: "icon sm: F" },
    { target: "--mark-md", label: "Mark md, the default", formula: "icon md: F + blend × (S − F)" },
    { target: "--mark-lg", label: "Mark lg", formula: "icon lg: S" },
    { target: "--switch-width-lg", label: "Switch width lg", formula: "2 × mark lg − 4 × B" },
    { target: "--nested-height", label: "Nested control height", formula: "S" },
    { target: "--nested-radius", label: "Nested control radius", formula: "radius − margin" },
    { target: "--control-radius", label: "Radius", formula: "radius slope × F + radius offset, capped at H ÷ 2" },
    { target: "--field-gap", label: "Field gap", formula: "field gap ƒ × margin" },
    { target: "--group-gap", label: "Group gap", formula: "group gap ƒ × H" },
    { target: "--surface-radius", label: "Card radius", formula: "card corner ƒ × H" },
    { target: "--dialog-radius", label: "Dialog radius", formula: "card radius + corner step × margin" },
    { target: "--dialog-padding", label: "Dialog padding", formula: "dialog ƒ × H" },
    { target: "--region-padding", label: "Sidebar padding", formula: "region ƒ × S" },
    { target: "--page-margin", label: "Page margin", formula: "page ƒ × H" },
    { target: "--surface-padding", label: "Card padding", formula: "card ƒ × S", override: true, min: 0, max: 96 }
  ];
  var SIZES = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
  /* Phosphor icons, bold weight (MIT licence), on a 256 grid, drawn at sm and by the schematic: assets/bold/<name>-bold.svg of @phosphor-icons/core 2.1.1 (bell, plus, download-simple, magnifying-glass, user, house, heart, caret-right, caret-down, sidebar-simple, check, x). */
  var BELL = "M225.29,165.93C216.61,151,212,129.57,212,104a84,84,0,0,0-168,0c0,25.58-4.59,47-13.27,61.93A20.08,20.08,0,0,0,30.66,186,19.77,19.77,0,0,0,48,196H84.18a44,44,0,0,0,87.64,0H208a19.77,19.77,0,0,0,17.31-10A20.08,20.08,0,0,0,225.29,165.93ZM128,212a20,20,0,0,1-19.6-16h39.2A20,20,0,0,1,128,212ZM54.66,172C63.51,154,68,131.14,68,104a60,60,0,0,1,120,0c0,27.13,4.48,50,13.33,68Z";
  var PLUS = "M228,128a12,12,0,0,1-12,12H140v76a12,12,0,0,1-24,0V140H40a12,12,0,0,1,0-24h76V40a12,12,0,0,1,24,0v76h76A12,12,0,0,1,228,128Z";
  var DOWN = "M228,144v64a12,12,0,0,1-12,12H40a12,12,0,0,1-12-12V144a12,12,0,0,1,24,0v52H204V144a12,12,0,0,1,24,0Zm-108.49,8.49a12,12,0,0,0,17,0l40-40a12,12,0,0,0-17-17L140,115V32a12,12,0,0,0-24,0v83L96.49,95.51a12,12,0,0,0-17,17Z";

  var SEARCH = "M232.49,215.51,185,168a92.12,92.12,0,1,0-17,17l47.53,47.54a12,12,0,0,0,17-17ZM44,112a68,68,0,1,1,68,68A68.07,68.07,0,0,1,44,112Z";
  var USER = "M234.38,210a123.36,123.36,0,0,0-60.78-53.23,76,76,0,1,0-91.2,0A123.36,123.36,0,0,0,21.62,210a12,12,0,1,0,20.77,12c18.12-31.32,50.12-50,85.61-50s67.49,18.69,85.61,50a12,12,0,0,0,20.77-12ZM76,96a52,52,0,1,1,52,52A52.06,52.06,0,0,1,76,96Z";
  var HOUSE = "M222.14,105.85l-80-80a20,20,0,0,0-28.28,0l-80,80A19.86,19.86,0,0,0,28,120v96a12,12,0,0,0,12,12h64a12,12,0,0,0,12-12V164h24v52a12,12,0,0,0,12,12h64a12,12,0,0,0,12-12V120A19.86,19.86,0,0,0,222.14,105.85ZM204,204H164V152a12,12,0,0,0-12-12H104a12,12,0,0,0-12,12v52H52V121.65l76-76,76,76Z";
  var HEART = "M178,36c-20.09,0-37.92,7.93-50,21.56C115.92,43.93,98.09,36,78,36a66.08,66.08,0,0,0-66,66c0,72.34,105.81,130.14,110.31,132.57a12,12,0,0,0,11.38,0C138.19,232.14,244,174.34,244,102A66.08,66.08,0,0,0,178,36Zm-5.49,142.36A328.69,328.69,0,0,1,128,210.16a328.69,328.69,0,0,1-44.51-31.8C61.82,159.77,36,131.42,36,102A42,42,0,0,1,78,60c17.8,0,32.7,9.4,38.89,24.54a12,12,0,0,0,22.22,0C145.3,69.4,160.2,60,178,60a42,42,0,0,1,42,42C220,131.42,194.18,159.77,172.51,178.36Z";
  var CARET_R = "M184.49,136.49l-80,80a12,12,0,0,1-17-17L159,128,87.51,56.49a12,12,0,1,1,17-17l80,80A12,12,0,0,1,184.49,136.49Z";
  var CARET_D = "M216.49,104.49l-80,80a12,12,0,0,1-17,0l-80-80a12,12,0,0,1,17-17L128,159l71.51-71.52a12,12,0,0,1,17,17Z";
  var PANEL = "M216,36H40A20,20,0,0,0,20,56V200a20,20,0,0,0,20,20H216a20,20,0,0,0,20-20V56A20,20,0,0,0,216,36ZM44,60H76V196H44ZM212,196H100V60H212Z";
  var CHECK = "M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z";
  var CLOSE = "M208.49,191.51a12,12,0,0,1-17,17L128,145,64.49,208.49a12,12,0,0,1-17-17L111,128,47.51,64.49a12,12,0,0,1,17-17L128,111l63.51-63.52a12,12,0,0,1,17,17L145,128Z";
  var $ = function (id) { return document.getElementById(id); };
  var host = $("host");
  /* A reconnect starts again from the base: clear what the last start wrote into the panel and on the host. */
  if (again) { host.removeAttribute("style"); themes.forEach(function (x) { Object.keys(x.attrs).forEach(function (k) { host.removeAttribute(k); }); }); document.documentElement.removeAttribute("data-affine-theme"); $("constants").textContent = ""; $("derived").textContent = ""; $("s-out").textContent = ""; }
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var round = function (v) { return Math.round(v * 100) / 100; };
  var r3 = function (v) { return Math.round(v * 1000) / 1000; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  /* The canvas is built from the kit's own components (the define files kit/blocks/jig/jig.define.js imports). Icons are registered from the paths the schematic also draws. */
  var ICONS = { bell: BELL, plus: PLUS, download: DOWN, search: SEARCH, user: USER, house: HOUSE, heart: HEART, "caret-right": CARET_R, "caret-down": CARET_D, sidebar: PANEL, check: CHECK, x: CLOSE };
  /* The same icons in the weights md and lg draw in (ui-icon's WEIGHTS: sm bold, md regular, lg light): assets/regular/<name>.svg and assets/light/<name>-light.svg of @phosphor-icons/core 2.1.1. ICONS, the bold set, is also what the schematic draws. */
  var REGULAR = { "bell": "M221.8,175.94C216.25,166.38,208,139.33,208,104a80,80,0,1,0-160,0c0,35.34-8.26,62.38-13.81,71.94A16,16,0,0,0,48,200H88.81a40,40,0,0,0,78.38,0H208a16,16,0,0,0,13.8-24.06ZM128,216a24,24,0,0,1-22.62-16h45.24A24,24,0,0,1,128,216ZM48,184c7.7-13.24,16-43.92,16-80a64,64,0,1,1,128,0c0,36.05,8.28,66.73,16,80Z", "plus": "M224,128a8,8,0,0,1-8,8H136v80a8,8,0,0,1-16,0V136H40a8,8,0,0,1,0-16h80V40a8,8,0,0,1,16,0v80h80A8,8,0,0,1,224,128Z", "download": "M224,144v64a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V144a8,8,0,0,1,16,0v56H208V144a8,8,0,0,1,16,0Zm-101.66,5.66a8,8,0,0,0,11.32,0l40-40a8,8,0,0,0-11.32-11.32L136,124.69V32a8,8,0,0,0-16,0v92.69L93.66,98.34a8,8,0,0,0-11.32,11.32Z", "search": "M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z", "user": "M230.92,212c-15.23-26.33-38.7-45.21-66.09-54.16a72,72,0,1,0-73.66,0C63.78,166.78,40.31,185.66,25.08,212a8,8,0,1,0,13.85,8c18.84-32.56,52.14-52,89.07-52s70.23,19.44,89.07,52a8,8,0,1,0,13.85-8ZM72,96a56,56,0,1,1,56,56A56.06,56.06,0,0,1,72,96Z", "house": "M219.31,108.68l-80-80a16,16,0,0,0-22.62,0l-80,80A15.87,15.87,0,0,0,32,120v96a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8V160h32v56a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8V120A15.87,15.87,0,0,0,219.31,108.68ZM208,208H160V152a8,8,0,0,0-8-8H104a8,8,0,0,0-8,8v56H48V120l80-80,80,80Z", "heart": "M178,40c-20.65,0-38.73,8.88-50,23.89C116.73,48.88,98.65,40,78,40a62.07,62.07,0,0,0-62,62c0,70,103.79,126.66,108.21,129a8,8,0,0,0,7.58,0C136.21,228.66,240,172,240,102A62.07,62.07,0,0,0,178,40ZM128,214.8C109.74,204.16,32,155.69,32,102A46.06,46.06,0,0,1,78,56c19.45,0,35.78,10.36,42.6,27a8,8,0,0,0,14.8,0c6.82-16.67,23.15-27,42.6-27a46.06,46.06,0,0,1,46,46C224,155.61,146.24,204.15,128,214.8Z", "caret-right": "M181.66,133.66l-80,80a8,8,0,0,1-11.32-11.32L164.69,128,90.34,53.66a8,8,0,0,1,11.32-11.32l80,80A8,8,0,0,1,181.66,133.66Z", "caret-down": "M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z", "sidebar": "M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40ZM40,56H80V200H40ZM216,200H96V56H216V200Z", "check": "M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z", "x": "M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z" };
  var LIGHT = { "bell": "M220.07,176.94C214.41,167.2,206,139.73,206,104a78,78,0,1,0-156,0c0,35.74-8.42,63.2-14.08,72.94A14,14,0,0,0,48,198H90.48a38,38,0,0,0,75,0H208a14,14,0,0,0,12.06-21.06ZM128,218a26,26,0,0,1-25.29-20h50.58A26,26,0,0,1,128,218Zm81.71-33a1.9,1.9,0,0,1-1.7,1H48a1.9,1.9,0,0,1-1.7-1,2,2,0,0,1,0-2C53.87,170,62,139.69,62,104a66,66,0,1,1,132,0c0,35.68,8.14,65.95,15.71,79A2,2,0,0,1,209.71,185Z", "plus": "M222,128a6,6,0,0,1-6,6H134v82a6,6,0,0,1-12,0V134H40a6,6,0,0,1,0-12h82V40a6,6,0,0,1,12,0v82h82A6,6,0,0,1,222,128Z", "download": "M222,144v64a6,6,0,0,1-6,6H40a6,6,0,0,1-6-6V144a6,6,0,0,1,12,0v58H210V144a6,6,0,0,1,12,0Zm-98.24,4.24a6,6,0,0,0,8.48,0l40-40a6,6,0,0,0-8.48-8.48L134,129.51V32a6,6,0,0,0-12,0v97.51L92.24,99.76a6,6,0,0,0-8.48,8.48Z", "search": "M228.24,219.76l-51.38-51.38a86.15,86.15,0,1,0-8.48,8.48l51.38,51.38a6,6,0,0,0,8.48-8.48ZM38,112a74,74,0,1,1,74,74A74.09,74.09,0,0,1,38,112Z", "user": "M229.19,213c-15.81-27.32-40.63-46.49-69.47-54.62a70,70,0,1,0-63.44,0C67.44,166.5,42.62,185.67,26.81,213a6,6,0,1,0,10.38,6C56.4,185.81,90.34,166,128,166s71.6,19.81,90.81,53a6,6,0,1,0,10.38-6ZM70,96a58,58,0,1,1,58,58A58.07,58.07,0,0,1,70,96Z", "house": "M217.9,110.1l-80-80a14,14,0,0,0-19.8,0l-80,80A13.92,13.92,0,0,0,34,120v96a6,6,0,0,0,6,6h64a6,6,0,0,0,6-6V158h36v58a6,6,0,0,0,6,6h64a6,6,0,0,0,6-6V120A13.92,13.92,0,0,0,217.9,110.1ZM210,210H158V152a6,6,0,0,0-6-6H104a6,6,0,0,0-6,6v58H46V120a2,2,0,0,1,.58-1.42l80-80a2,2,0,0,1,2.84,0l80,80A2,2,0,0,1,210,120Z", "heart": "M178,42c-21,0-39.26,9.47-50,25.34C117.26,51.47,99,42,78,42a60.07,60.07,0,0,0-60,60c0,29.2,18.2,59.59,54.1,90.31a334.68,334.68,0,0,0,53.06,37,6,6,0,0,0,5.68,0,334.68,334.68,0,0,0,53.06-37C219.8,161.59,238,131.2,238,102A60.07,60.07,0,0,0,178,42ZM128,217.11C111.59,207.64,30,157.72,30,102A48.05,48.05,0,0,1,78,54c20.28,0,37.31,10.83,44.45,28.27a6,6,0,0,0,11.1,0C140.69,64.83,157.72,54,178,54a48.05,48.05,0,0,1,48,48C226,157.72,144.41,207.64,128,217.11Z", "caret-right": "M180.24,132.24l-80,80a6,6,0,0,1-8.48-8.48L167.51,128,91.76,52.24a6,6,0,0,1,8.48-8.48l80,80A6,6,0,0,1,180.24,132.24Z", "caret-down": "M212.24,100.24l-80,80a6,6,0,0,1-8.48,0l-80-80a6,6,0,0,1,8.48-8.48L128,167.51l75.76-75.75a6,6,0,0,1,8.48,8.48Z", "sidebar": "M216,42H40A14,14,0,0,0,26,56V200a14,14,0,0,0,14,14H216a14,14,0,0,0,14-14V56A14,14,0,0,0,216,42ZM38,200V56a2,2,0,0,1,2-2H82V202H40A2,2,0,0,1,38,200Zm180,0a2,2,0,0,1-2,2H94V54H216a2,2,0,0,1,2,2Z", "check": "M228.24,76.24l-128,128a6,6,0,0,1-8.48,0l-56-56a6,6,0,0,1,8.48-8.48L96,191.51,219.76,67.76a6,6,0,0,1,8.48,8.48Z", "x": "M204.24,195.76a6,6,0,1,1-8.48,8.48L128,136.49,60.24,204.24a6,6,0,0,1-8.48-8.48L119.51,128,51.76,60.24a6,6,0,0,1,8.48-8.48L128,119.51l67.76-67.75a6,6,0,0,1,8.48,8.48L136.49,128Z" };
  registerIcons(ICONS, "bold");
  registerIcons(REGULAR, "regular");
  registerIcons(LIGHT, "light");
  function ico(path, size) {
    var name = Object.keys(ICONS).filter(function (k) { return ICONS[k] === path; })[0];
    return '<ui-icon name="' + name + '" size="' + size + '"></ui-icon>';
  }
  /* A ui-input: what comes before the text, the text part (written here only when something follows it, else the element makes it), and what comes after. */
  function field(id, type, label, attrs, start, end) {
    return '<ui-input id="' + id + '" type="' + type + '" aria-label="' + label + '"' + (attrs ? " " + attrs : "") + ">" + (start || "") + (end ? '<span data-part="text"></span>' + end : "") + "</ui-input>";
  }

  /* ---- the canvas: the host's own markup, built once ---- */
  var TABS = [["control", "Control"], ["type", "Type"], ["controls", "Controls"], ["layout", "Layout"], ["tiers", "Tiers"], ["sizes", "Sizes"]];
  var ROLES = [["display", "Display", "Aa", "display"], ["heading", "Heading", "Team settings", "heading"], ["subheading", "Sub-heading", "Members and roles", "sub"],
               ["title", "Title", "Account details", "title"], ["body", "Body", "How people find you.", "F"], ["label", "Label", "Updated today", "label"]];
  function typeRow(name, cls, sample, lineKey) {
    return '<tr><th scope="row">' + name + "</th>" + ["sm", "md", "lg"].map(function (z) {
      return '<td><span class="ty ' + cls + (z === "md" ? "" : " " + z) + '" data-ty>' + sample + '</span><span class="rd"></span></td>';
    }).join("") + '<td class="ln"' + (lineKey ? ' data-line="' + lineKey + '"' : "") + "></td></tr>";
  }
  /* The tier picked in the Type and Tiers tabs. It changes those two tabs only: the canvas text stays the Font size. */
  var TIER_PICK = '<div class="bar tool" role="group" aria-label="Tier" data-tierpick><ui-button data-v="product">Product</ui-button><ui-button data-v="content">Content</ui-button><ui-button data-v="brand">Brand</ui-button><span class="viewing" data-tiernote></span></div>';
  function tierBlock(id, name, blurb, inner) {
    return '<figure class="tier" id="tier-fig-' + id + '"><figcaption><strong>' + name + "</strong><span>" + blurb + '</span><span class="mono" id="tier-read-' + id + '"></span></figcaption>' +
      '<div class="scope tier-' + id + ' pgx" id="tier-' + id + '">' + inner + "</div></figure>";
  }
  var TIER_PRODUCT =
    '<div class="textblock"><span class="ty t-label t-kicker">Workspace</span><span class="ty t-heading">Team settings</span><span class="ty t-body t-subtitle">Manage who is on the team and how you are billed.</span></div>' +
    '<ui-card heading="Invite by link"><div data-part="head"><p data-part="description">Share one link with the whole team. It expires after seven days.</p></div>' +
      '<ui-stack class="grp">' + field("tier-product-email", "email", "Work email, Product tier", 'placeholder="Work email"', ico(USER, "md")) +
      field("tier-product-team", "search", "Team, Product tier", 'placeholder="Find a team"', ico(SEARCH, "md")) + "</ui-stack>" +
      '<div data-part="actions"><ui-button variant="primary">Create link</ui-button><ui-button>Cancel</ui-button></div></ui-card>' +
    '<ui-card heading="Billing"><div data-part="head"><p data-part="description">Invoices list each seat on its own line.</p></div><div data-part="actions"><ui-button>View invoices</ui-button></div></ui-card>';
  var TIER_CONTENT =
    '<div class="prose">' +
      '<div class="textblock"><span class="ty t-label t-kicker">Guide</span><span class="ty t-heading">Invite your team</span><span class="ty t-body t-subtitle">Two ways to bring people in, and who is allowed to use each.</span></div>' +
      '<span class="ty t-subheading">Invite by link</span>' +
      '<span class="ty t-body">Share one link with the whole team instead of adding people one by one. Anyone who opens it joins as a member. A link expires after seven days, and you can turn it off at any time.</span>' +
      '<ui-card heading="Try it"><div data-part="head"><p data-part="description">Send yourself an invite to see what a teammate gets.</p></div>' +
        "<ui-join>" + field("tier-content-email", "email", "Work email, Content tier", 'placeholder="Work email"', ico(USER, "md")) + '<ui-button variant="primary">Create link</ui-button></ui-join></ui-card>' +
      '<span class="ty t-subheading">Who can create links</span>' +
      '<span class="ty t-body">Owners and admins. Members can ask for one from the team page, and an owner approves it.</span>' +
      '<span class="ty t-body">Up to 50 people can join from one link. After that, create a new one.</span>' +
    "</div>";
  var TIER_BRAND =
    '<div class="hero"><div class="textblock" style="align-items:center"><span class="ty t-label t-kicker">New this month</span><span class="ty t-display">One link. The whole team.</span>' +
      '<span class="ty t-title t-subtitle" style="font-weight:400;max-inline-size:28em">Stop adding people one by one. Share a link and everyone is in before the meeting starts.</span></div>' +
      "<ui-join>" + field("tier-brand-email", "email", "Work email, Brand tier", 'placeholder="Work email"', ico(USER, "md")) + '<ui-button variant="primary">Get started</ui-button></ui-join></div>' +
    '<div class="feats">' + [[BELL, "Know who joined", "A note the moment someone accepts."], [USER, "Roles built in", "Everyone starts as a member."], [HEART, "Off in one click", "Links expire after seven days."]].map(function (f) {
      return '<ui-card><div class="feat">' + ico(f[0], "lg") + "<strong>" + f[1] + "</strong><p>" + f[2] + "</p></div></ui-card>"; }).join("") + "</div>";

  host.innerHTML =
    '<div class="tabs" role="tablist" aria-label="Showcases" id="tabs">' + TABS.map(function (t) {
      return '<ui-button variant="quiet" role="tab" id="tabbtn-' + t[0] + '" aria-controls="tab-' + t[0] + '" data-tab="' + t[0] + '">' + t[1] + "</ui-button>"; }).join("") + "</div>" +

    /* ---- Control ---- */
    '<div class="panel" role="tabpanel" id="tab-control" aria-labelledby="tabbtn-control">' +
    '<section><h3>Schematic</h3><div class="viewing" id="viewing" style="margin-top:2px"></div><div class="sheet" id="sheet"></div></section>' +
    "</div>" +

    /* ---- Type ---- */
    '<div class="panel" role="tabpanel" id="tab-type" aria-labelledby="tabbtn-type">' +
    '<section><h3>Tier</h3><p class="lede">A tier sets the text size for a kind of page, and every role follows. Pick one to see the scale a product screen, a content page or a brand page works with.</p>' + TIER_PICK + '</section><div id="type-tier" class="tierwrap scope tier-product">' +
    '<section><h3>Type scale</h3><p class="lede">Six roles in three sizes. sm is the whole scale at text one step smaller, lg at one step larger, so the roles keep their order in every column. From Title up, a role stays at least the role gap above the one below, which only matters under 14px text. Under each sample is its size and line height, measured from the page. Subtitle and Kicker are styles that reuse the Body and Label sizes.</p>' +
    '<div class="scroll"><table class="tyt"><thead><tr><th>Role</th><th>sm</th><th>md</th><th>lg</th><th>md as a line, from 14px</th></tr></thead><tbody id="type-rows">' +
      ROLES.map(function (r) { return typeRow(r[1], "t-" + r[0], r[2], r[3]); }).join("") +
      typeRow("Subtitle", "t-body t-subtitle", "What changed this month.", "") + typeRow("Kicker", "t-label t-kicker", "Release notes", "") +
    "</tbody></table></div></section>" +
    '<section><h3>In use</h3><div class="spec"><div class="textblock">' +
      '<span class="ty t-label t-kicker">Release notes</span><span class="ty t-display">Faster invites</span><span class="ty t-body lg t-subtitle">What changed this month, and what it means for your team.</span>' +
      '<span class="ty t-heading" style="margin-top:var(--surface-base)">Invite by link</span><span class="ty t-body">Share one link with the whole team instead of adding people one by one. A link expires after seven days, and you can turn it off at any time.</span>' +
      '<span class="ty t-subheading" style="margin-top:var(--surface-base)">Who can create links</span><span class="ty t-body">Owners and admins. Members can ask for one from the team page.</span>' +
      '<span class="ty t-title" style="margin-top:var(--surface-base)">Limits</span><span class="ty t-body">Up to 50 people can join from one link.</span><span class="ty t-label t-subtitle">Updated today</span>' +
    "</div></div></section>" +
    "</div></div>" +

    /* ---- Controls ---- */
    '<div class="panel" role="tabpanel" id="tab-controls" aria-labelledby="tabbtn-controls">' +
    '<section><h3>Buttons</h3><p class="lede">The first button follows the Leading and Trailing choices in the View.</p><div class="showrow" style="line-height:var(--line-body)">' +
      '<ui-button id="hero"></ui-button><ui-button variant="primary">Save changes</ui-button><ui-button>Cancel</ui-button><ui-button variant="quiet">Skip</ui-button>' +
      '<ui-button aria-label="Download, large icon">' + ico(DOWN, "lg") + '</ui-button><ui-button aria-label="Download, medium icon">' + ico(DOWN, "md") + '</ui-button><ui-button aria-label="Download, small icon">' + ico(DOWN, "sm") + "</ui-button>" +
      '<ui-button variant="primary">' + ico(PLUS, "md") + "New member</ui-button>" +
    "</div></section>" +
    '<section><h3>Small, nested and joined</h3><div class="pgx" style="padding:0;background:none">' +
        '<ui-card id="small-card" heading="Small, nested and joined controls"><div data-part="head"><p data-part="description">Marks sit in a slot box, at the icon sizes sm, md and lg. A nested control is the slot.</p></div>' +
          "<ui-stack>" +
            '<div class="row" style="column-gap:var(--surface-padding)">' +
              "<ui-checkbox checked>Email me updates</ui-checkbox><ui-checkbox>Weekly digest</ui-checkbox>" +
              '<ui-radio-group value="monthly" aria-label="Billing period" style="flex-direction:row;gap:var(--surface-padding)"><ui-radio value="monthly">Monthly</ui-radio><ui-radio value="yearly">Yearly</ui-radio></ui-radio-group>' +
              "<ui-switch checked>Public profile</ui-switch><ui-switch>Beta features</ui-switch>" +
            "</div>" +
            '<div class="row" id="mark-sizes" style="column-gap:var(--surface-padding)">' +
              '<ui-checkbox size="sm" checked>sm</ui-checkbox><ui-checkbox checked>md</ui-checkbox><ui-checkbox size="lg" checked>lg</ui-checkbox>' +
              '<ui-switch size="sm" checked>sm</ui-switch><ui-switch checked>md</ui-switch><ui-switch size="lg" checked>lg</ui-switch>' +
            "</div>" +
            field("n-invite", "text", "Invite link", 'value="northwind.example/join/rana" readonly', ico(USER, "md"), '<ui-button size="sm" id="nested-btn">Copy</ui-button>') +
            field("n-filter", "search", "Filter members", 'value="design"', ico(SEARCH, "md"), '<ui-button size="sm" variant="quiet" aria-label="Clear the filter">' + ico(CLOSE, "sm") + "</ui-button>") +
            field("n-notify", "text", "Notifications", 'value="Notify me about replies" readonly', ico(BELL, "md"), '<ui-switch checked aria-label="Notify me about replies"></ui-switch>') +
            "<ui-join>" + field("n-email", "email", "Email to invite", 'placeholder="name@company.com"', ico(USER, "md")) + '<ui-button variant="primary">Invite</ui-button></ui-join>' +
            '<ui-join style="align-self:flex-start"><ui-button aria-pressed="true">Day</ui-button><ui-button aria-pressed="false">Week</ui-button><ui-button aria-pressed="false">Month</ui-button></ui-join>' +
          "</ui-stack>" +
        "</ui-card>" +
    "</div></section>" +
    "</div>" +

    /* ---- Layout ---- */
    '<div class="panel" role="tabpanel" id="tab-layout" aria-labelledby="tabbtn-layout">' +
    '<section><h3>Nested levels at this view</h3>' +
    '<p class="lede">Real components, from a control out to the page edge. The dashed frame stands in for the page body; the sidebar and the content area sit flush inside it, and the content area takes the page margin. Turn on Bands in the View to highlight the margins and gutter of the sidebar.</p>' +
    '<div class="pg" id="nest">' +
      '<nav class="side" aria-label="Sample sidebar">' +
        '<div class="side-head"><span class="side-title">Massimo</span><span class="row">' + ico(SEARCH, "md") + ico(PANEL, "md") + '</span></div>' +
        '<div class="rail">' +
          '<ui-button variant="quiet" aria-pressed="true" aria-label="Home">' + ico(HOUSE, "lg") + '</ui-button><ui-button variant="quiet" aria-pressed="false" aria-label="Alerts">' + ico(BELL, "lg") + "</ui-button>" +
          '<ui-button variant="quiet" aria-pressed="false" aria-label="People">' + ico(USER, "lg") + '</ui-button><ui-button variant="quiet" aria-pressed="false" aria-label="Favourites">' + ico(HEART, "lg") + "</ui-button>" +
        '</div>' +
        '<div class="navcol">' +
          '<span class="nav">' + ico(HOUSE, "md") + '<span class="lbl">Nav group</span>' + ico(CARET_R, "sm") + '</span>' +
          '<span class="nav">' + ico(USER, "md") + '<span class="lbl">Nav group</span>' + ico(CARET_R, "sm") + '</span>' +
          '<div class="nav-rule"></div>' +
          '<span class="kicker">Group kicker</span>' +
          '<span class="nav on">' + ico(BELL, "md") + '<span class="lbl">Nav group</span>' + ico(CARET_D, "sm") + '</span>' +
          '<div class="nav-sub"><span>Nav item</span><span>Nav item</span><span>Nav item</span></div>' +
        '</div>' +
      '</nav>' +
      '<div class="rg main">' +
        '<div class="textblock"><span class="ty t-label t-kicker">Workspace</span><span class="ty t-heading">Team settings</span><span class="ty t-body t-subtitle">Manage who is on the team and how you are billed.</span></div>' +
        '<div class="row" id="nest-bar"><ui-button variant="primary">' + ico(PLUS, "md") + 'New member</ui-button><ui-button aria-label="Download">' + ico(DOWN, "lg") + "</ui-button></div>" +
        '<ui-card id="nest-card" heading="Account details"><div data-part="head"><p data-part="description">How people find you and pay you.</p></div>' +
          '<ui-stack id="nest-grp">' +
            field("f-user", "text", "Username", 'placeholder="Username"', ico(USER, "md")) +
            '<ui-field id="nest-field" help="We check that the site is reachable.">' + field("f-url-box", "text", "Website", 'placeholder="yoursite.com"', '<span class="affix">http://</span>') + "</ui-field>" +
            field("f-search", "search", "Search", 'placeholder="Search…"', ico(SEARCH, "md"), '<kbd aria-hidden="true">⌘S</kbd>') +
            field("f-amount", "text", "Amount", 'placeholder="0.00"', '<span class="affix">$</span>', '<span class="pick" style="padding-inline-end:0">USD' + ico(CARET_D, "sm") + "</span>") +
            field("f-phone", "tel", "Phone number", 'placeholder="Phone number"', '<span class="pick">US +1' + ico(CARET_D, "sm") + "</span>") +
          "</ui-stack>" +
          '<div data-part="actions"><ui-button variant="primary">Save</ui-button><ui-button>Cancel</ui-button></div>' +
        "</ui-card>" +
        '<ui-card level="dialog" id="nest-dialog" heading="Remove Rana from the team?"><div data-part="head"><p data-part="description">She loses access to every project straight away.</p></div>' +
          '<div data-part="actions"><ui-button variant="primary">Remove</ui-button><ui-button>Keep</ui-button></div></ui-card>' +
      '</div>' +
    '</div>' +
    '<div class="scroll" style="margin-top:12px"><table class="lv"><thead><tr><th>Level</th><th>Margin (edge to content)</th><th>Gutter (between children)</th><th>Radius</th><th>Grows per px of text</th></tr></thead><tbody id="levels"></tbody></table></div>' +
    '</section>' +
    "</div>" +

    /* ---- Tiers ---- */
    '<div class="panel" role="tabpanel" id="tab-tiers" aria-labelledby="tabbtn-tiers">' +
    '<section><h3>Space tiers</h3><p class="lede">Three kinds of page built from the same tokens. A tier does two things. It sets the text size: Product at F, Content 2px larger, Brand 4px larger, so 14, 16 and 18 at the default. Every control, gap and type role follows from that. Display is the one role a tier also multiplies, so a brand headline is 92px where a product one is 30. Pick a tier to see a page of that kind. A tier also multiplies the space around content, by 1.5 for Content and 2 for Brand: in full at the page edge and between sections, by half inside a card, and not at all inside a group or a control.</p></section>' +
    TIER_PICK + '<div id="tier-base" style="display:contents">' + tierBlock("product", "Product", "application screens", TIER_PRODUCT) + tierBlock("content", "Content", "reading and documentation", TIER_CONTENT) + tierBlock("brand", "Brand", "marketing and landing pages", TIER_BRAND) + "</div>" +
    "</div>" +

    /* ---- Sizes ---- */
    '<div class="panel" role="tabpanel" id="tab-sizes" aria-labelledby="tabbtn-sizes">' +
    '<section><h3>Every size</h3>' +
    '<p class="lede">Every font size as a real button, with H, S and I measured from the page. Select a row to make it the view.</p>' +
    '<div class="scroll"><table><thead><tr><th>F</th><th>Rendering</th><th>H</th><th>S</th><th>I</th><th>B</th></tr></thead><tbody id="matrix">' +
      SIZES.map(function (n) {
        return '<tr data-n="' + n + '"><th scope="row"><ui-button class="go" variant="quiet" aria-label="View ' + n + ' pixel text">' + n + "</ui-button></th>" +
               '<td><div class="scope" style="font-size:' + n + 'px"><ui-button>' + ico(BELL, "md") + "Alerts" + ico(PLUS, "sm") + "</ui-button></div></td>" +
               '<td class="num" data-k="H"></td><td class="num" data-k="S"></td><td class="num" data-k="I"></td><td class="num" data-k="B"></td></tr>';
      }).join("") + "</tbody></table></div></section>" +
    '<section><h3>Check a table</h3>' +
    '<p class="lede">Paste a table that has a font size column named F. Every other column is fitted to a line, and rows that fall off it are listed.</p>' +
    '<div class="tool"><ui-textarea mono rows="9" id="lint-in" spellcheck="false" aria-label="Table to check"></ui-textarea></div>' +
    '<div class="bar tool" style="margin-top:15px"><ui-button id="lint-go">Fit lines</ui-button></div>' +
    '<ul class="checks tool" id="lint-out" style="margin-top:15px"></ul></section>' +
    "</div>" +
    '<div class="jig-probe" id="probe"></div><span class="jig-probe" id="probe-text" style="white-space:pre;font-weight:500;line-height:1;text-transform:var(--label-case,none);letter-spacing:var(--label-tracking,0em)"></span>';
  var probe = $("probe"), probeText = $("probe-text");
  $("lint-in").value = "H  | F  | S  | I | B\n14 | 10 | 12 | 0 | 1\n18 | 11 | 14 | 1 | 1\n22 | 12 | 16 | 2 | 1\n26 | 13 | 18 | 3 | 1\n30 | 14 | 20 | 4 | 1\n34 | 15 | 22 | 5 | 1\n38 | 16 | 24 | 6 | 1";

  /* ---- measure, do not re-derive: a probe resolves the host's own calc() ---- */
  function measure(d) { probe.style.width = d.expr || "var(" + d.target + ")"; return round(parseFloat(getComputedStyle(probe).width)); }

  /* ---- state ---- */
  var base = {}, values, overrides = {}, touched = {}, note = "", showBase = false;
  var ctx = { baseSize: 14, tier: "product", fontSize: 14, leading: "md", trailing: "sm", label: "Alerts", zoom: 5, bands: false, snap: true, tab: "control", theme: "affine" };
  CONSTANTS.forEach(function (k) { base[k.path] = parseFloat(getComputedStyle(host).getPropertyValue(k.prop)); });
  values = clone(base);
  var past = [], future = [];

  /* Edits are written on the host root, where the constants are declared, so every scope picks them up. */
  function write(vals, withOverrides) {
    CONSTANTS.forEach(function (k) {
      if (vals[k.path] === base[k.path]) host.style.removeProperty(k.prop); else host.style.setProperty(k.prop, vals[k.path] + (k.unit || ""));
    });
    DERIVED.forEach(function (d) {
      if (withOverrides && overrides[d.target]) host.style.setProperty(d.target, overrides[d.target].to + "px"); else host.style.removeProperty(d.target);
    });
  }
  /* A theme as a page applies it (tokens/CLAUDE.md): data-affine-theme on the root, which carries its colour to the roles declared there, and on the host, where the built jig declares its constants, so the
     theme's file for the host beats them; its material on the host, the canvas. Affine is no attributes. */
  function themeOf(id) { return themes.filter(function (t) { return t.id === id; })[0]; }
  /* Affine is no attributes, so it is a theme whether or not the page lists any: the block always accepts its own export. */
  function knownTheme(id) { return id === "affine" || !!themeOf(id); }
  var THEME_ATTR = "data-affine-theme";
  function applyTheme(id) {
    var t = themeOf(id), root = document.documentElement;
    themes.forEach(function (x) { Object.keys(x.attrs).forEach(function (k) { host.removeAttribute(k); }); });
    root.removeAttribute(THEME_ATTR);
    if (!t || id === "affine") return;
    root.setAttribute(THEME_ATTR, id);
    Object.keys(t.attrs).forEach(function (k) { host.setAttribute(k, t.attrs[k]); });   /* the theme's own attribute and its material, as themeAttributes() gives them */
  }
  /* The constants a theme leaves the host with, read without touching the dials (the inline styles are put back). */
  function readBase(id) {
    var kept = host.style.cssText, out = {};
    CONSTANTS.forEach(function (k) { host.style.removeProperty(k.prop); });
    applyTheme(id);
    CONSTANTS.forEach(function (k) { out[k.path] = parseFloat(getComputedStyle(host).getPropertyValue(k.prop)); });
    applyTheme(ctx.theme); host.style.cssText = kept;
    return out;
  }
  function applyContext() {
    applyTheme(ctx.theme);
    ctx.fontSize = ctx.baseSize;
    host.style.fontSize = ctx.fontSize + "px";
    host.className = "host";
    var tb = document.getElementById("tier-base"); if (tb) tb.style.fontSize = ctx.baseSize + "px";
  }
  /* What the formulas give for a set of constants at the current view, overrides lifted. */
  function deriveWith(vals) {
    write(vals, false);
    var out = {}; DERIVED.forEach(function (d) { out[d.target] = measure(d); });
    return out;
  }
  /* One row per size: H, S and I as the browser laid them out. */
  function rowsMeasured(B) {
    var out = {};
    Array.prototype.forEach.call(document.querySelectorAll("#matrix tr"), function (tr) {
      var btn = tr.querySelector("td ui-button").getBoundingClientRect(), box = tr.querySelector("ui-icon").getBoundingClientRect();
      out[tr.getAttribute("data-n")] = { H: round(btn.height), S: round(box.height), I: round(box.left - btn.left - B) };
    });
    return out;
  }
  function heights() { var m = rowsMeasured(0), out = {}; Object.keys(m).forEach(function (n) { out[n] = m[n].H; }); return out; }

  /* ---- checks: the host's rules and the jig's proposals stay apart ---- */
  /* ---- every token as a line a·F + b. Checks on lines are exact: an inequality between two lines
          that holds at both ends of a range holds everywhere between. ---- */
  var LO = 10, HI = 22;
  function scale(l, k) { return { a: l.a * k, b: l.b * k }; }
  function lines(v) {
    var L = {}, ss = v["/slot/slope"], so = v["/slot/offset"], mg = v["/mg/amount"];
    L.F = { a: 1, b: 0 };
    L.S = { a: ss, b: so };
    L.M = { a: mg * (ss - 1), b: mg * (so + v["/mg/margin-offset"]) };        /* above the zero point */
    L.I = { a: L.M.a, b: L.M.b - v["/border-width"] };
    L.H = { a: L.S.a + 2 * L.M.a, b: L.S.b + 2 * L.M.b };
    L.G = scale(L.M, v["/mg/gutter-factor"]);
    L.rowGap = scale(L.M, v["/mg/row-gap-factor"]);
    L.T = scale(L.M, 2);
    L.md = { a: 1 + v["/icon-md-blend"] * (ss - 1), b: v["/icon-md-blend"] * so };
    L.title = { a: 1, b: v["/type/title-step"] };
    L.label = { a: 1, b: v["/type/label-step"] };
    L.sub = { a: ss, b: so + v["/type/subheading-offset"] };
    L.heading = { a: ss, b: so + v["/type/heading-offset"] };
    L.display = { a: 2 * ss, b: 2 * so + v["/type/display-offset"] };
    L.lead = { a: ss - 1, b: so };
    L.mark = L.S;                                                             /* a mark is an icon's drawing: sm F, md (the default), and lg S */
    L.sw = { a: 2 * L.S.a, b: 2 * L.S.b - 4 * v["/border-width"] };
    L.r = { a: v["/radius/slope"], b: v["/radius/offset"] };                   /* before the pill cap */
    L.fieldGap = scale(L.M, v["/field/gap-factor"]);
    L.groupGap = scale(L.H, v["/group/gap-factor"]);
    L.card = scale(L.S, v["/surface/card-factor"]);
    L.dialog = scale(L.H, v["/surface/dialog-factor"]);
    L.region = scale(L.S, v["/region/padding-factor"]);
    L.page = scale(L.H, v["/page/margin-factor"]);
    return L;
  }
  function val(l, F) { return l.a * F + l.b; }
  /* The six role sizes at text n, in sm, md and lg: label, body, title, sub-heading, heading, display. Mirrors the host tokens. */
  function typeScale(v, n) {
    var st = v["/type/size-step"], g = v["/type/role-gap"], fl = v["/type/floor"], out = {};
    [["sm", -1], ["md", 0], ["lg", 1]].forEach(function (z) {
      var f = n + z[1] * st, s = v["/slot/slope"] * f + v["/slot/offset"], body = Math.max(f, fl), title = Math.max(f + v["/type/title-step"], body + g),
        sub = Math.max(s + v["/type/subheading-offset"], title + g), head = Math.max(s + v["/type/heading-offset"], sub + g);
      out[z[0]] = [Math.max(f + v["/type/label-step"], fl), body, title, sub, head, Math.max(2 * s + v["/type/display-offset"], head + 2 * g)];
    });
    return out;
  }
  function whole(x) { return Math.abs(x - Math.round(x)) < 1e-6; }
  function fmtLine(l) {
    var a = r3(l.a), b = r3(l.b);
    if (a === 0) return String(b);
    return (a === 1 ? "" : a) + "F" + (b === 0 ? "" : (b < 0 ? " − " + (-b) : " + " + b));
  }
  /* Where two lines meet, or null when they are parallel. */
  function meet(p, q) { var d = p.a - q.a; return Math.abs(d) < 1e-9 ? null : (q.b - p.b) / d; }
  var LINE_OF = { "--slot": "S", "--margin": "M", "--inset": "I", "--gutter": "G", "--row-gap": "rowGap", "--control-height": "H", "--icon-sm": "F", "--icon-md": "md", "--icon-lg": "S",
    "--text-edge": "T", "--text-title": "title", "--text-label": "label", "--text-heading": "heading", "--text-subheading": "sub", "--text-display": "display", "--leading": "lead", "--mark-sm": "F", "--mark-md": "md", "--mark-lg": "mark", "--switch-width-lg": "sw", "--nested-height": "S", "--control-radius": "r", "--field-gap": "fieldGap", "--group-gap": "groupGap", "--surface-padding": "card", "--dialog-padding": "dialog",
    "--region-padding": "region", "--page-margin": "page" };
  var CHAIN = [["fieldGap", "field gap"], ["groupGap", "group gap"], ["card", "card padding"], ["region", "sidebar padding"], ["page", "page margin"]];
  var LEVELS = CHAIN.concat([["dialog", "dialog padding"]]);

  var CONTRACT = [
    { id: "R1", text: "H = S + 2 × I + 2 × B", fails: function (v, d) { var want = round(d["--slot"] + 2 * d["--inset"] + 2 * v["/border-width"]); return Math.abs(d["--control-height"] - want) > 0.02 && "H is " + d["--control-height"] + ", not " + want; } },
    { id: "R2", text: "Icon sizes ascend and icon-lg is the slot", fails: function (v, d) { return (d["--icon-sm"] > d["--icon-md"] || d["--icon-md"] > d["--icon-lg"] || d["--icon-lg"] !== d["--slot"]) && "icons are " + d["--icon-sm"] + ", " + d["--icon-md"] + ", " + d["--icon-lg"] + " with a slot of " + d["--slot"]; } },
    { id: "R3", text: "The slot is never smaller than the text, from 10px to 22px", fails: function (v) {
        var L = lines(v), bad = [LO, HI].filter(function (n) { return val(L.S, n) < n - 1e-9; });
        return bad.length && "at " + bad[0] + "px text the slot is " + round(val(L.S, bad[0])); } }
    /* No rule on the margin at 10px: the token floors it at the border (--margin), so it is never under zero (D102). */
  ];
  var PROPOSED = [
    { id: "P1", text: "The radius line stays at or under a pill, from 10px to 22px", fails: function (v) {
        var L = lines(v), bad = [LO, HI].filter(function (n) { return val(L.r, n) > val(L.H, n) / 2 + 1e-9; });
        return bad.length && "at " + bad[0] + "px the line gives " + round(val(L.r, bad[0])) + " and a pill is " + round(val(L.H, bad[0]) / 2) + ", so the cap takes over"; } },
    { id: "P2", text: "H, S and I are whole pixels at every whole font size", fails: function (v) {
        var L = lines(v), bad = [["H", L.H], ["S", L.S], ["I", L.I]].filter(function (x) { return !whole(x[1].a) || !whole(x[1].b); });
        return bad.length && bad.map(function (x) { return x[0] + " = " + fmtLine(x[1]); }).join(", ") + " has a fractional slope or offset"; } },
    { id: "P3", text: "Spacing never shrinks going outward, from 10px to 22px", fails: function (v) {
        var L = lines(v);
        for (var i = 1; i < CHAIN.length; i++) {
          var p = L[CHAIN[i - 1][0]], q = L[CHAIN[i][0]], bad = [LO, HI].filter(function (n) { return val(q, n) < val(p, n) - 1e-9; });
          if (bad.length) { var x = meet(p, q); return "at " + bad[0] + "px the " + CHAIN[i][1] + " (" + round(val(q, bad[0])) + ") is under the " + CHAIN[i - 1][1] + " (" + round(val(p, bad[0])) + ")" + (x !== null && x > LO && x < HI ? "; they cross at " + round(x) + "px" : ""); }
        }
        return ""; } },
    { id: "P4", text: "No gutter exceeds the padding of its surface, from 10px to 22px", fails: function (v) {
        var L = lines(v), bad = [LO, HI].filter(function (n) { return val(L.groupGap, n) > val(L.card, n) + 1e-9; });
        return bad.length && "at " + bad[0] + "px the group gap is " + round(val(L.groupGap, bad[0])) + " inside a card padded " + round(val(L.card, bad[0])); } },
    /* D85, D86: a text affix's content sits one margin from the outer edge; an empty start is half the height, so an input's own text starts
       H / 2 in, and the field's help starts there too, under the text of a field whose input has nothing before it. */
    { id: "P5", text: "Leading text in an input sits at its end's edge (a prefix one margin in), and help text lines up with an input's text, half a control height in", fails: function (v, d) {
        var box = $("f-url-box"), field = $("nest-field"); if (!box || !field) return "";
        var affix = box.querySelector(".affix"), help = field.querySelector(':scope > [data-part="help"]'); if (!help) return "";
        var a = affix.getBoundingClientRect().left + parseFloat(getComputedStyle(affix).paddingLeft) - box.getBoundingClientRect().left;
        var h = help.getBoundingClientRect().left + parseFloat(getComputedStyle(help).paddingLeft) - box.getBoundingClientRect().left;
        if (Math.abs(a - d["--margin"]) > 0.05) return "the prefix starts " + round(a) + "px in, and the margin is " + d["--margin"];
        return Math.abs(h - d["--control-height"] / 2) > 0.05 && "the help text starts " + round(h) + "px in, and half a control height is " + round(d["--control-height"] / 2); } },
    { id: "P7", text: "A mark never outgrows the slot, from 10px to 22px", fails: function (v) {
        var L = lines(v), bad = [LO, HI].filter(function (n) { return val(L.md, n) > val(L.S, n) + 1e-9; });
        return bad.length && "at " + bad[0] + "px the medium mark (icon md) is " + round(val(L.md, bad[0])) + " and the slot is " + round(val(L.S, bad[0])); } },
    { id: "P8", text: "A nested control sits one margin from the top, side and bottom of its host", fails: function (v, d) {
        var inner = $("nested-btn"); if (!inner) return "";
        var a = inner.getBoundingClientRect(), b = inner.parentElement.getBoundingClientRect(), gaps = [a.top - b.top, b.right - a.right, b.bottom - a.bottom].map(round);
        return gaps.some(function (g) { return Math.abs(g - d["--margin"]) > 0.05; }) && "its gaps are " + gaps.join(", ") + " and the margin is " + d["--margin"]; } },
    { id: "P9", text: "No two type roles share a size within sm, md or lg, from 12px to 22px", fails: function (v) {
        var names = ["Label", "Body", "Title", "Sub-heading", "Heading", "Display"];
        for (var n = 12; n <= HI; n++) { var t = typeScale(v, n);
          for (var z in t) for (var i = 1; i < 6; i++) if (t[z][i] <= t[z][i - 1] + 1e-9) return "at " + n + "px text, " + z + " " + names[i] + " (" + round(t[z][i]) + ") is not above " + names[i - 1] + " (" + round(t[z][i - 1]) + ")"; }
        return ""; } },
    { id: "P10", text: "Tier multipliers are whole or half numbers and ascend from 1", fails: function (v) {
        var c = v["/tier/content"], b = v["/tier/brand"];
        return (!whole(2 * c) || !whole(2 * b) || !(1 <= c && c <= b)) && "Content is ×" + c + " and Brand is ×" + b; } },
    { id: "P6", text: "Every level grows by 1, 2 or 4px per px of text", fails: function (v) {
        var L = lines(v), bad = LEVELS.filter(function (x) { var a = L[x[0]].a; return !(Math.abs(a - 1) < 1e-6 || Math.abs(a - 2) < 1e-6 || Math.abs(a - 4) < 1e-6); });
        return bad.length && bad.map(function (x) { return "the " + x[1] + " grows " + r3(L[x[0]].a); }).join(", "); } }
  ];
  /* Sizes where two lines meet. Each is one division, not a search. */
  function crossings(v) {
    var L = lines(v), out = [], B = v["/border-width"], x;
    x = meet(L.M, { a: 0, b: B }); if (x !== null) out.push("Padding reaches zero at " + round(x) + "px text");
    x = meet(L.S, L.F); if (x !== null) out.push("The slot equals the text at " + round(x) + "px text");
    x = meet(L.H, { a: 0, b: 44 }); if (x !== null) out.push("Controls reach a 44px touch target at " + round(x) + "px text, so from " + Math.ceil(x - 1e-9) + "px up");
    x = meet(L.label, { a: 0, b: 10 }); if (x !== null) out.push("Label text reaches 10px at " + round(x) + "px text; below that it is smaller");
    x = meet(L.sub, L.title); if (x !== null) out.push("Sub-heading equals Title at " + round(x) + "px text; below that the heading roles bunch up");
    x = meet(L.md, L.S); if (x !== null) out.push("A medium mark fills the slot at " + round(x) + "px text");
    x = meet(L.r, scale(L.H, 0.5)); if (x !== null) out.push("The radius equals a pill at " + round(x) + "px text; " + (L.r.a < L.H.a / 2 ? "smaller" : "larger") + " sizes are capped at a pill");
    return out;
  }
  function run(list, dv, h) { return list.map(function (c) { return { id: c.id, text: c.text, failure: c.fails(values, dv, h) || "" }; }); }
  function notes(h) {
    var under = Object.keys(h).filter(function (k) { return h[k] < 44; }).length;
    return ["N1 " + under + " of " + Object.keys(h).length + " sizes are under a 44px touch target"];
  }
  var failures = function (results) { return results.filter(function (r) { return r.failure; }).map(function (r) { return r.id + " " + r.failure; }); };

  /* ---- the change set ---- */
  /* Where a change is applied (D101): under Affine the group stylesheet that declares the constant; under another theme that theme's file. */
  function themeFile() { return "tokens/themes/" + ctx.theme + ".theme.ts"; }
  function homeOf(prop) { return (ctx.theme === "affine" ? (TOKEN_HOME[prop] || "tokens/") : themeFile()) + " " + prop; }
  function changesList() {
    return CONSTANTS.filter(function (k) { return values[k.path] !== base[k.path]; }).map(function (k) {
      return { path: k.path, label: k.label, from: base[k.path], to: values[k.path], home: homeOf(k.prop) };
    });
  }
  function overridesList(dv) {
    return DERIVED.filter(function (d) { return overrides[d.target] && overrides[d.target].to !== dv[d.target]; }).map(function (d) {
      var o = overrides[d.target], out = { target: d.target, at: o.at, formula: d.formula, from: dv[d.target], to: o.to };
      if (o.reason.trim()) out.reason = o.reason.trim();
      return out;
    });
  }
  function at() { return ctx.fontSize + "px text"; }
  function snapshot() {
    var baseDv = deriveWith(base), dv = deriveWith(values), h = heights();
    write(showBase ? base : values, !showBase);
    return { baseDv: baseDv, dv: dv, h: h };
  }
  function changeSet(snap) {
    var s = snap || snapshot(), contract = failures(run(CONTRACT, s.dv, s.h)), proposed = failures(run(PROPOSED, s.dv, s.h));
    return { $schema: "jig.changeset/1", kind: "system", base: clone(BASE), createdAt: new Date().toISOString(),
      context: { fontSize: ctx.baseSize, tier: ctx.tier, leading: ctx.leading, trailing: ctx.trailing, label: ctx.label, zoom: ctx.zoom, bands: ctx.bands, snap: ctx.snap, tab: ctx.tab, theme: ctx.theme },
      changes: changesList(), overrides: overridesList(s.dv),
      checks: { contract: { passed: contract.length === 0, failures: contract }, proposed: { passed: proposed.length === 0, failures: proposed, notes: notes(s.h) } },
      effects: DERIVED.filter(function (d) { return s.dv[d.target] !== s.baseDv[d.target]; }).map(function (d) { return { target: d.target, at: at(), from: s.baseDv[d.target], to: s.dv[d.target] }; }),
      note: note.trim() };
  }
  function promptText() {
    var theme = ctx.theme !== "affine";
    var edit = theme
      ? "2. This change set was made under the theme " + ctx.theme + ", so it applies to that theme's file, " + themeFile() + ", and to no group stylesheet or token manifest (D101). For each entry in changes, set the constant named in home in that file's constants (its elevation field for an elevation constant) from the value in from to the value in to, with the note as its reason. The value there is the theme's own entry; where the file has none, the constant is at its default, which is from. If the value there is not from, stop. If the new value is the constant's default, remove the entry instead. If home is null, propose where the constant should live and say that you did."
      : "2. For each entry in changes, edit the place named in home from the value in from to the value in to, and the default in that group's token manifest with it. If the value there is not from, stop. If home is null, propose where the constant should live and say that you did.";
    return ["Apply this jig change set to the border-aware affine design system.", "",
      "1. base.source and each change's home name where the constants live. Check base.sha256 or base.version against it. If neither matches, stop and say the base moved. Apply nothing.",
      edit,
      "3. Run the system's own rules after applying (they are listed at the top of the token file) and report every failure. checks.contract holds how they stood in the jig; a failure there needs a decision before this lands. checks.proposed holds the jig's suggestions.",
      "4. Each entry in overrides pins one derived value at one spot. Treat it as a request: propose the constant change that achieves it, or list it as a named exception. Keep the formula for everything else.",
      "5. effects lists the derived values that should move, at the view in context. Use it to verify the edit, not to edit from. note is the reason.", "",
      "```json", JSON.stringify(changeSet(), null, 2), "```"].join("\n");
  }

  /* ---- import: a refusal applies nothing ---- */
  function importSet(text) {
    var m = /```(?:json)?\s*([\s\S]*?)```/.exec(String(text)), o, errs = [], plan = [];
    try { o = JSON.parse(m ? m[1] : String(text)); } catch (e) { return ["Not JSON: " + e.message]; }
    if (!o || o.$schema !== "jig.changeset/1") return ["Not a jig change set: $schema is not jig.changeset/1."];
    var theirs = o.base || {}, c = o.context || {}, themeId = ctx.theme, nb = base;
    if (c.theme !== undefined) { if (!knownTheme(c.theme)) errs.push("context.theme: " + JSON.stringify(c.theme) + " is not a theme here"); else themeId = c.theme; }
    if (!errs.length && themeId !== ctx.theme) nb = readBase(themeId);
    if (!["sha256", "version"].some(function (id) { return typeof BASE[id] === "string" && theirs[id] === BASE[id]; })) errs.push("Made against a different base: neither the hash nor the version matches the tokens in this page.");
    (Array.isArray(o.changes) ? o.changes : []).forEach(function (c) {
      var k = CONSTANTS.filter(function (x) { return c && x.path === c.path; })[0];
      if (!k) errs.push(String(c && c.path) + ": no such constant here");
      else if (c.from !== nb[k.path]) errs.push(c.path + ": from " + c.from + ", but the base here is " + nb[k.path]);
      else if (typeof c.to !== "number" || !isFinite(c.to) || c.to < k.min || c.to > k.max) errs.push(c.path + ": to must be a number from " + k.min + " to " + k.max);
      else plan.push(function () { values[k.path] = c.to; touched[k.path] = true; });
    });
    (Array.isArray(o.overrides) ? o.overrides : []).forEach(function (r) {
      var d = DERIVED.filter(function (x) { return r && x.override && x.target === r.target; })[0];
      if (!d || typeof r.to !== "number" || !isFinite(r.to)) errs.push("override " + String(r && r.target) + ": not recognised here");
      else plan.push(function () { overrides[d.target] = { to: r.to, at: typeof r.at === "string" ? r.at : at(), reason: typeof r.reason === "string" ? r.reason : "" }; });
    });
    if (errs.length) return errs;
    remember();
    if (themeId !== ctx.theme) { ctx.theme = themeId; applyTheme(themeId); base = nb; past = []; future = []; }   /* a theme is the base: an edit made on another base is not one to step back to */
    values = clone(base); overrides = {};          /* onto the base, not onto the edits in progress */
    touched = {}; plan.forEach(function (fn) { fn(); });   /* an import touches the constants its changes name */
    if (typeof c.fontSize === "number" && c.fontSize >= 10 && c.fontSize <= 24) ctx.baseSize = Math.round(c.fontSize);
    if (["product", "content", "brand"].indexOf(c.tier) >= 0) ctx.tier = c.tier;
    if (["none", "sm", "md", "lg"].indexOf(c.leading) >= 0) ctx.leading = c.leading;
    if (["none", "sm", "md", "lg"].indexOf(c.trailing) >= 0) ctx.trailing = c.trailing;
    if (typeof c.label === "string" && c.label) ctx.label = c.label.slice(0, 24);
    if (typeof c.zoom === "number" && c.zoom >= 2 && c.zoom <= 8) ctx.zoom = c.zoom;
    if (typeof c.bands === "boolean") ctx.bands = c.bands;
    if (typeof c.snap === "boolean") ctx.snap = c.snap;
    if (typeof c.tab === "string") showTab(c.tab);
    note = typeof o.note === "string" ? o.note : "";
    update(); return [];
  }

  /* ---- undo and redo ---- */
  function stamp() { return JSON.stringify({ v: values, o: overrides, t: ctx.theme, m: touched }); }
  function remember() { past.push(stamp()); if (past.length > 100) past.shift(); future = []; }
  function travel(from, to) {
    if (!from.length) return;
    to.push(stamp());
    var s = JSON.parse(from.pop()); values = s.v; overrides = s.o; touched = s.m || {};
    if (s.t !== ctx.theme && themeOf(s.t)) { var tb = readBase(s.t); ctx.theme = s.t; applyTheme(s.t); base = tb; $("c-theme").value = s.t; }   /* a switch of theme is a step too */
    update();
  }
  function stopsFor(k, v) { var a = lines(v)[k.base].a; if (!(a > 1e-9)) return []; return [1, 2, 4].map(function (g) { return r3(g / a); }).filter(function (x) { return x >= k.min && x <= k.max; }); }
  /* dir is +1 or -1 for an arrow key; raw skips snapping (the solver and a dial's own Reset use it). */
  function setConstant(path, v, dir, raw) {
    var k = CONSTANTS.filter(function (x) { return x.path === path; })[0];
    if (ctx.snap && !raw && k && k.base) {
      var stops = stopsFor(k, values), cur = values[path];
      if (stops.length) {
        if (dir) { var c = dir > 0 ? stops.filter(function (x) { return x > cur + 1e-9; }) : stops.filter(function (x) { return x < cur - 1e-9; }).reverse(); v = c.length ? c[0] : cur; }
        else v = stops.reduce(function (best, x) { return Math.abs(x - v) < Math.abs(best - v) ? x : best; }, stops[0]);
      }
    }
    if (values[path] === v) { update(); return; }
    remember(); values[path] = v; if (v === base[path]) delete touched[path]; else touched[path] = true; update();
  }

  /* ---- rows ---- */
  function spin(r, k, get, set) {
    var clamp = function (v) { return Math.min(k.max, Math.max(k.min, r3(v))); };
    var step = function (e) { return k.step * (e.shiftKey ? 10 : e.altKey ? 0.2 : 1); };
    /* The number box proposes each arrow-key step; the jig takes it over so a level factor can snap. */
    listen(r.input, "step", function (e) { e.preventDefault(); set(clamp(e.detail.value), e.detail.direction); });
    listen(r.input, "change", function () { var v = parseFloat(r.input.value); if (isFinite(v)) set(clamp(v)); else update(); });
    if (r.range) listen(r.range, "input", function () { set(clamp(parseFloat(r.range.value))); });
    var drag = null, end = function () { drag = null; };
    listen(r.label, "pointerdown", function (e) { drag = { x: e.clientX, v: get() }; r.label.setPointerCapture(e.pointerId); });
    listen(r.label, "pointermove", function (e) { if (drag) set(clamp(drag.v + Math.round((e.clientX - drag.x) / 6) * step(e))); });
    listen(r.label, "pointerup", end); listen(r.label, "pointercancel", end);
  }
  function row(parent, id, k, withRange) {
    var el = document.createElement("div"); el.className = "k" + (withRange ? "" : " norange");
    var name = k.name || k.label;
    el.innerHTML = '<label for="' + id + '" title="Drag to scrub">' + k.label + "</label>" +
      (withRange ? '<ui-slider id="' + id + '-range" min="' + k.min + '" max="' + k.max + '" step="' + k.step + '" aria-label="' + name + ' slider"></ui-slider>' : "") +
      /* The number is the element itself: its id is what the label points at, and its text part is the spinbutton. */
      '<ui-number class="num" id="' + id + '" min="' + k.min + '" max="' + k.max + '" step="' + k.step + '" unit="' + (k.unitLabel || "") + '" aria-label="' + name + '"></ui-number>' +
      (k.hint ? '<div class="hint">' + k.hint + "</div>" : "") +
      '<div class="was" hidden><span></span><ui-button aria-label="Reset ' + name + '">Reset</ui-button></div>';
    parent.appendChild(el);
    return { el: el, label: el.querySelector("label"), input: el.querySelector(".num"), range: el.querySelector("ui-slider"), was: el.querySelector(".was"), text: el.querySelector(".was span"), reset: el.querySelector(".was ui-button") };
  }
  /* input is a ui-number: its value property is the text it shows. While the user types in it, a value that already means v is left as typed. */
  function show(input, v) { var s = String(v); if (input.value !== s && !input.contains(document.activeElement)) input.value = s; else if (input.value !== s && parseFloat(input.value) !== v) input.value = s; }

  var rows = {}, reads = {}, lineEls = {}, orow, reason, groupEl = {};
  GROUPS.forEach(function (g) {
    var el = document.createElement("div"); el.className = "kgroup";
    el.innerHTML = '<div class="kg-title">' + g.title + '</div><p class="kg-note">' + g.note + "</p>";
    var into = $("constants");
    if (g.tune) { into = $("tune"); if (!into) { into = document.createElement("details"); into.id = "tune"; into.className = "tune";
      into.innerHTML = "<summary>Fine tuning<span>" + CONSTANTS.filter(function (k) { return GROUPS.some(function (x) { return x.tune && x.id === k.group; }); }).length + " dials that adjust the system without defining it</span></summary>"; $("constants").appendChild(into); } }
    into.appendChild(el); groupEl[g.id] = el;
  });
  CONSTANTS.forEach(function (k) {
    var r = rows[k.path] = row(groupEl[k.group], "k" + k.path.replace(/\//g, "-"), k, true);
    r.input.setAttribute("data-jig-constant", k.path);
    spin(r, k, function () { return values[k.path]; }, function (v, dir) { setConstant(k.path, v, dir); });
    listen(r.reset, "click", function () { setConstant(k.path, base[k.path], 0, true); r.input.focus(); });   /* raw: the base is the target, whatever the snap stops */
  });
  DERIVED.forEach(function (d) {
    if (!d.override) {
      var line = document.createElement("div"); line.className = "read";
      line.innerHTML = "<span>" + d.label + '<span class="f">' + d.formula + '</span><span class="f ln"></span></span><output></output>';
      lineEls[d.target] = line.querySelector(".ln");
      $("derived").appendChild(line); reads[d.target] = line.querySelector("output"); return;
    }
    /* The override row edits one derived value: no data-jig-constant, and it never exports under changes. */
    var k = { label: d.label, hint: d.formula + " · pin to override", min: d.min, max: d.max, step: 1 };
    orow = row($("derived"), "o" + d.target.replace(/^--/, "-"), k, false);
    reason = document.createElement("ui-input"); reason.className = "reason"; reason.hidden = true;
    reason.setAttribute("placeholder", "Why this one differs"); reason.setAttribute("aria-label", "Reason for the " + d.label + " override");
    orow.el.appendChild(reason);
    spin(orow, k, function () { return overrides[d.target] ? overrides[d.target].to : deriveWith(values)[d.target]; },
      function (v) { remember(); overrides[d.target] = { to: v, at: at(), reason: overrides[d.target] ? overrides[d.target].reason : "" }; update(); });
    listen(orow.reset, "click", function () { remember(); delete overrides[d.target]; update(); orow.input.focus(); });
    listen(reason, "input", function () { if (overrides[d.target]) { overrides[d.target].reason = reason.value; refreshJson(); } });
    orow.target = d.target;
  });

  /* ---- the schematic, drawn from measured values ---- */
  /* A length the host resolves from its own tokens, unrounded. */
  function probeLength(expr) { probe.style.width = expr; return parseFloat(getComputedStyle(probe).width); }
  function rowFor(taken, left, right) {
    for (var i = 0; i < taken.length; i++) { if (left >= taken[i] + 6) { taken[i] = right; return i; } }
    taken.push(right); return taken.length - 1;
  }
  function draw(d) {
    var Z = ctx.zoom, n = ctx.fontSize, B = values["/border-width"], slot = d["--slot"], inset = d["--inset"], height = d["--control-height"], radius = Math.min(d["--control-radius"], height / 2);
    if (showBase) B = base["/border-width"];
    var sizes = { sm: d["--icon-sm"], md: d["--icon-md"], lg: d["--icon-lg"] };
    /* The label as the button sets it (D94): in the theme's case and tracking, measured from a DOM span that reads the same tokens. A tracked label starts indented by its tracking (the button's text-indent). */
    var cs = getComputedStyle(probeText), track = parseFloat(cs.letterSpacing) || 0, upper = cs.textTransform === "uppercase";
    probeText.textContent = ctx.label;
    var lr = document.createRange(); lr.selectNodeContents(probeText);
    var labelW = lr.getBoundingClientRect().width + track;
    /* The end-cell box model (D85, D86, D94): no padding. An end with an icon is a cell, --end-cell-share x H less two borders wide and the inside height tall, its glyph centred both ways;
       an empty end is --end-empty-share x H less one border. Both widths are probed from the host's own tokens, as the button computes them. */
    var inside = height - 2 * B;
    var cellW = Math.max(0, probeLength("calc(var(--end-cell-share) * " + height + "px - " + 2 * B + "px)")), endW = Math.max(0, probeLength("calc(var(--end-empty-share) * " + height + "px - " + B + "px)"));
    function endPart(pick, dim) { return pick === "none" ? { name: "end", w: endW, dim: dim, kind: "end" } : { name: "cell", w: cellW, dim: dim, kind: "cell", pick: pick }; }
    var parts = [{ name: "border", w: B }, endPart(ctx.leading, "lead"), { name: "label", w: labelW, dim: "label" }, endPart(ctx.trailing, "trail"), { name: "border", w: B }];
    var W = parts.reduce(function (a, p) { return a + p.w; }, 0);
    var mL = 104, mR = 170, mT = 78, mB = 112, bw = W * Z, bh = height * Z, x0 = mL, y0 = mT, o = [];
    var ix = x0 + B * Z, iy = y0 + B * Z, iw = bw - 2 * B * Z, ih = bh - 2 * B * Z, ir = Math.max(0, radius - B) * Z;
    o.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + round(mL + bw + mR) + '" height="' + round(mT + bh + mB) + '" viewBox="0 0 ' + round(mL + bw + mR) + " " + round(mT + bh + mB) + '" role="img" aria-label="Dimensioned drawing of the button">');
    o.push('<defs><clipPath id="clip"><rect x="' + round(ix) + '" y="' + round(iy) + '" width="' + round(iw) + '" height="' + round(ih) + '" rx="' + round(ir) + '"/></clipPath></defs>');
    /* The border at its true thickness: an outer shape in ink, then the inside. */
    if (B > 0) o.push('<rect class="edge" x="' + x0 + '" y="' + y0 + '" width="' + round(bw) + '" height="' + round(bh) + '" rx="' + round(radius * Z) + '"/>');
    else o.push('<rect class="guide" x="' + x0 + '" y="' + y0 + '" width="' + round(bw) + '" height="' + round(bh) + '" rx="' + round(radius * Z) + '"/>');
    o.push('<rect class="body" x="' + round(ix) + '" y="' + round(iy) + '" width="' + round(iw) + '" height="' + round(ih) + '" rx="' + round(ir) + '"/>');
    /* Where each part starts: the bands describe the label's line, so they run the label's span and no further. */
    var xs = [x0]; parts.forEach(function (p) { xs.push(xs[xs.length - 1] + p.w * Z); });
    var lx = xs[2], lw = labelW * Z;
    if (inset > 0) o.push('<g clip-path="url(#clip)"><rect class="band" x="' + round(lx) + '" y="' + round(iy) + '" width="' + round(lw) + '" height="' + round(inset * Z) + '"/><rect class="band" x="' + round(lx) + '" y="' + round(iy + (inset + slot) * Z) + '" width="' + round(lw) + '" height="' + round(inset * Z) + '"/></g>');
    var tops = [], marks = [x0];
    parts.forEach(function (p, i) {
      var x = xs[i], w = p.w * Z;
      if (p.kind === "cell" || p.kind === "end") {
        o.push('<rect class="guide" data-end="' + p.kind + '" x="' + round(x) + '" y="' + round(iy) + '" width="' + round(w) + '" height="' + round(ih) + '"' + (p.kind === "end" ? ' style="opacity:.55"' : "") + "/>");
      }
      if (p.kind === "cell") {
        var lead = (i === 1), size = Math.min(sizes[p.pick], p.w), offx = (p.w - size) / 2 * Z, offy = (inside - size) / 2 * Z;
        o.push('<svg class="glyph" x="' + round(x + offx) + '" y="' + round(iy + offy) + '" width="' + round(size * Z) + '" height="' + round(size * Z) + '" viewBox="0 0 256 256"><path d="' + (lead ? BELL : PLUS) + '"/></svg>');
        tops.push({ a: x + offx, b: x + offx + size * Z, text: "icon-" + p.pick + " " + round(size) });
      }
      if (p.dim === "label") {
        var cy = y0 + bh / 2;
        o.push('<rect class="em" x="' + round(x) + '" y="' + round(cy - n * Z / 2) + '" width="' + round(w) + '" height="' + round(n * Z) + '"/>');
        o.push('<text class="label" x="' + round(x + track * Z) + '" y="' + round(cy) + '" dominant-baseline="central" style="font-size:' + round(n * Z) + "px;letter-spacing:" + round(track * Z) + "px" + (upper ? ";text-transform:uppercase" : "") + '">' + esc(ctx.label) + "</text>");
        tops.push({ a: x, b: x + w, text: "label · " + n + "px text" + (upper || track ? " · " + (upper ? "caps " : "") + round(track) + " tracking" : "") });
      }
      marks.push(x + w);
    });
    var yt = y0 - 14, topRows = [];
    tops.forEach(function (t) {
      var half = t.text.length * 6.7 / 2, c = (t.a + t.b) / 2, r = rowFor(topRows, c - half, c + half);
      o.push('<path class="dim" d="M' + round(t.a) + " " + (yt - 4) + "V" + (yt + 4) + "M" + round(t.a) + " " + yt + "H" + round(t.b) + "M" + round(t.b) + " " + (yt - 4) + "V" + (yt + 4) + '"/>');
      o.push('<text x="' + round(c) + '" y="' + (yt - 10 - r * 14) + '" text-anchor="middle">' + esc(t.text) + "</text>");
    });
    var yb = y0 + bh + 20, botRows = [];
    o.push('<path class="dim" d="M' + x0 + " " + round(yb) + "H" + round(x0 + bw) + '"/>');
    marks.forEach(function (mx) {
      o.push('<path class="ext" d="M' + round(mx) + " " + round(y0 + bh + 3) + "V" + round(yb - 6) + '"/><path class="dim" d="M' + round(mx) + " " + round(yb - 5) + "V" + round(yb + 5) + '"/>');
    });
    parts.forEach(function (p, i) {
      var a = marks[i], b = marks[i + 1]; if (b - a < 0.5) return;
      var full = p.name + " " + round(p.w), text = (full.length * 6.7 <= b - a - 4) ? full : String(round(p.w));
      var half = text.length * 6.7 / 2, c = (a + b) / 2, r = rowFor(botRows, c - half, c + half);
      o.push('<text' + (p.dim ? ' data-dim="' + p.dim + '"' + (p.kind ? ' data-kind="' + p.kind + '"' : "") : "") + ' x="' + round(c) + '" y="' + round(yb + 18 + r * 14) + '" text-anchor="middle">' + esc(text) + "</text>");
    });
    /* The whole button's width, one line under the parts. */
    var yw = yb + 18 + Math.max(1, botRows.length) * 14 + 8;
    o.push('<path class="ext" d="M' + x0 + " " + round(yb + 5) + "V" + round(yw + 5) + "M" + round(x0 + bw) + " " + round(yb + 5) + "V" + round(yw + 5) + '"/>');
    o.push('<path class="dim" d="M' + x0 + " " + round(yw) + "H" + round(x0 + bw) + "M" + x0 + " " + round(yw - 5) + "V" + round(yw + 5) + "M" + round(x0 + bw) + " " + round(yw - 5) + "V" + round(yw + 5) + '"/>');
    o.push('<text class="strong" data-dim="total" x="' + round(x0 + bw / 2) + '" y="' + round(yw + 18) + '" text-anchor="middle">width ' + round(W) + "</text>");
    /* Left chain: the cell is the inside height, a square of it, with a border above and below. Labels keep 13px apart. */
    var cellWord = parts[1].kind === "cell" || parts[3].kind === "cell" ? "cell" : "inside";
    var xl = x0 - 20, stack = [["border", B], [cellWord, inside], ["border", B]], ym = [y0], mids = [];
    stack.forEach(function (v) { ym.push(ym[ym.length - 1] + v[1] * Z); });
    o.push('<path class="dim" d="M' + xl + " " + y0 + "V" + round(y0 + bh) + '"/>');
    ym.forEach(function (my) { o.push('<path class="dim" d="M' + (xl - 5) + " " + round(my) + "H" + (xl + 5) + '"/>'); });
    stack.forEach(function (v, i) { mids[i] = (ym[i] + ym[i + 1]) / 2; });
    mids[0] = Math.min(mids[0], mids[1] - 13); mids[2] = Math.max(mids[2], mids[1] + 13);
    stack.forEach(function (v, i) {
      if (v[1] <= 0) return;
      o.push('<text' + (i === 1 ? ' data-dim="inside"' : "") + ' x="' + (xl - 10) + '" y="' + round(mids[i]) + '" text-anchor="end" dominant-baseline="central">' + v[0] + " " + round(v[1]) + "</text>");
    });
    /* Right: where the label's line sits (inset, slot, inset, over the label's span), then the height of the whole box. */
    var xr = x0 + bw + 20, sb = [["inset", inset], ["slot", slot], ["inset", inset]], yy = [iy], sm = [];
    sb.forEach(function (v) { yy.push(yy[yy.length - 1] + v[1] * Z); });
    o.push('<path class="dim" d="M' + round(xr) + " " + round(yy[0]) + "V" + round(yy[3]) + '"/>');
    yy.forEach(function (my) { o.push('<path class="ext" d="M' + round(lx + lw) + " " + round(my) + "H" + round(xr - 6) + '"/><path class="dim" d="M' + round(xr - 5) + " " + round(my) + "H" + round(xr + 5) + '"/>'); });
    sb.forEach(function (v, i) { sm[i] = (yy[i] + yy[i + 1]) / 2; });
    sm[0] = Math.min(sm[0], sm[1] - 13); sm[2] = Math.max(sm[2], sm[1] + 13);
    sb.forEach(function (v, i) { if (v[1] > 0) o.push('<text x="' + (xr + 10) + '" y="' + round(sm[i]) + '" dominant-baseline="central">' + v[0] + " " + round(v[1]) + "</text>"); });
    var xh = xr + 76;
    o.push('<path class="dim" d="M' + round(xh) + " " + y0 + "V" + round(y0 + bh) + "M" + round(xh - 5) + " " + y0 + "H" + round(xh + 5) + "M" + round(xh - 5) + " " + round(y0 + bh) + "H" + round(xh + 5) + '"/>');
    o.push('<text class="strong" data-dim="H" x="' + round(xh + 10) + '" y="' + round(y0 + bh / 2) + '" dominant-baseline="central">H ' + round(height) + "</text></svg>");
    $("sheet").innerHTML = o.join("");
  }

  /* ---- update everything from state ---- */
  function checkList(el, results, extra) {
    el.textContent = "";
    results.forEach(function (r) {
      var li = document.createElement("li"); li.setAttribute("data-state", r.failure ? "fail" : "pass");
      li.textContent = (r.failure ? "Fails: " : "Holds: ") + r.id + " " + r.text + (r.failure ? ". Now " + r.failure + "." : "");
      el.appendChild(li);
    });
    extra.forEach(function (n) { var li = document.createElement("li"); li.setAttribute("data-state", "note"); li.textContent = "Note: " + n; el.appendChild(li); });
  }
  var plural = function (n, word) { return n + " " + word + (n === 1 ? "" : "s"); };
  function pressed(groupId, v) { Array.prototype.forEach.call($(groupId).querySelectorAll("ui-button"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-v") === v)); }); }
  function refreshJson() { $("json").textContent = JSON.stringify(changeSet(), null, 2); }
  function update() {
    applyContext();
    var snap = snapshot(), set = changeSet(snap), pinned = {}, shown = showBase ? snap.baseDv : snap.dv;
    set.overrides.forEach(function (o) { pinned[o.target] = o; });

    $("c-f").value = ctx.baseSize; $("o-f").textContent = ctx.baseSize + "px";
    var tierText = ctx.baseSize + ({ product: 0, content: values["/tier/content-text"], brand: values["/tier/brand-text"] })[ctx.tier];
    Array.prototype.forEach.call(document.querySelectorAll("[data-tierpick]"), function (g) {
      Array.prototype.forEach.call(g.querySelectorAll("ui-button"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-v") === ctx.tier)); });
      g.querySelector("[data-tiernote]").textContent = tierText + "px text";
    });
    $("type-tier").className = "tierwrap scope tier-" + ctx.tier;
    ["product", "content", "brand"].forEach(function (id) { $("tier-fig-" + id).hidden = id !== ctx.tier; });
    $("c-zoom").value = ctx.zoom; $("o-zoom").textContent = ctx.zoom + "×";
    if ($("c-label").value !== ctx.label && !$("c-label").contains(document.activeElement)) $("c-label").value = ctx.label;
    pressed("c-lead", ctx.leading); pressed("c-trail", ctx.trailing);
    if ($("c-theme").value !== ctx.theme) $("c-theme").value = ctx.theme;
    $("theme-note").textContent = themeOf(ctx.theme) ? themeOf(ctx.theme).sentence : "";
    var LL = lines(showBase ? base : values);
    $("show-base").setAttribute("aria-pressed", String(showBase));
    $("snap").setAttribute("aria-pressed", String(ctx.snap));
    $("c-bands").setAttribute("aria-pressed", String(ctx.bands)); $("nest").classList.toggle("bands", ctx.bands);
    $("undo").disabled = !past.length; $("redo").disabled = !future.length;

    CONSTANTS.forEach(function (k) {
      var r = rows[k.path], changed = values[k.path] !== base[k.path];
      show(r.input, values[k.path]); r.range.value = values[k.path];
      r.was.hidden = !changed; r.text.textContent = "was " + base[k.path] + ", now " + values[k.path];
    });
    DERIVED.forEach(function (d) {
      var moved = snap.dv[d.target] !== snap.baseDv[d.target];
      var u = d.unit || " px"; if (lineEls[d.target] && LINE_OF[d.target]) lineEls[d.target].textContent = "= " + fmtLine(LL[LINE_OF[d.target]]) + (d.target === "--control-radius" || d.target === "--margin" || d.target === "--inset" ? " (before its floor or cap)" : "");
      if (!d.override) { reads[d.target].innerHTML = snap.dv[d.target] + u + (moved ? "<i>was " + snap.baseDv[d.target] + u + "</i>" : ""); return; }
      var o = pinned[d.target];
      show(orow.input, o ? o.to : snap.dv[d.target]); orow.was.hidden = !o; reason.hidden = !o;
      orow.text.textContent = o ? "formula " + o.from + ", pinned " + o.to : "";
      var why = o ? overrides[d.target].reason : ""; if (reason.value !== why) reason.value = why;
    });

    /* canvas */
    $("viewing").textContent = "Viewing " + at() + (showBase ? " · showing the base, not your edits" : "");
    $("hero").innerHTML = (ctx.leading === "none" ? "" : ico(BELL, ctx.leading)) + esc(ctx.label) + (ctx.trailing === "none" ? "" : ico(PLUS, ctx.trailing));
    var live = {}; DERIVED.forEach(function (d) { live[d.target] = measure(d); });
    draw(live);
    var px = function (t) { return live[t] + " px"; };
    var gr = function (key) { return r3(LL[key].a) + " px"; };
    $("levels").innerHTML = [
      ["0 · Control", px("--margin"), px("--gutter") + " inside, " + px("--row-gap") + " between controls", px("--control-radius"), "margin " + gr("M") + ", height " + gr("H")],
      ["1 · Field", "none", px("--field-gap"), "none", gr("fieldGap")],
      ["2 · Group", "none", px("--group-gap"), "none", gr("groupGap")],
      ["3 · Card", px("--surface-padding"), px("--surface-padding"), px("--surface-radius"), gr("card")],
      ["3 · Dialog", px("--dialog-padding"), px("--surface-padding"), px("--dialog-radius"), gr("dialog")],
      ["4 · Sidebar", px("--region-padding"), px("--region-padding") + " rail to list", "none", gr("region")],
      ["5 · Page (content area)", px("--page-margin"), px("--page-margin") + " between surfaces", "none", gr("page")]
    ].map(function (r) { return '<tr><th scope="row">' + r[0] + "</th><td>" + r[1] + "</td><td>" + r[2] + "</td><td>" + r[3] + "</td><td>" + r[4] + "</td></tr>"; }).join("");
    /* Type showcase: size and line height as the browser computed them. */
    Array.prototype.forEach.call(document.querySelectorAll("#type-rows [data-ty]"), function (el) {
      var cs = getComputedStyle(el); el.nextElementSibling.textContent = round(parseFloat(cs.fontSize)) + " on " + round(parseFloat(cs.lineHeight));
    });
    Array.prototype.forEach.call(document.querySelectorAll("#type-rows [data-line]"), function (td) { td.textContent = fmtLine(LL[td.getAttribute("data-line")]); });
    /* Tier showcase: the spacing each tier ends up with. */
    ["product", "content", "brand"].forEach(function (id) {
      if (id !== ctx.tier) return;
      var box = $("tier-" + id), card = box.querySelector("ui-card"), cs = getComputedStyle(card), t = parseFloat(getComputedStyle(box).getPropertyValue("--tier")), gg = parseFloat(getComputedStyle($("tier-product").querySelector(".grp")).rowGap);
      $("tier-read-" + id).textContent = "text " + round(parseFloat(getComputedStyle(box).fontSize)) + " · ×" + round(t) + " · page margin and section gap " + round(parseFloat(getComputedStyle(box).paddingTop)) + " · card padding " + round(parseFloat(cs.paddingTop) + parseFloat(cs.borderTopWidth)) +
        " · control " + round(box.querySelector("ui-input").getBoundingClientRect().height);
    });
    var B = showBase ? base["/border-width"] : values["/border-width"], measured = rowsMeasured(B);
    Array.prototype.forEach.call(document.querySelectorAll("#matrix tr"), function (tr) {
      var n = tr.getAttribute("data-n"), m = measured[n];
      tr.querySelector('[data-k="H"]').textContent = m.H; tr.querySelector('[data-k="S"]').textContent = m.S;
      tr.querySelector('[data-k="I"]').textContent = m.I; tr.querySelector('[data-k="B"]').textContent = B;
      tr.classList.toggle("here", Number(n) === ctx.fontSize);
    });

    checkList($("contract"), run(CONTRACT, snap.dv, snap.h), []);
    checkList($("proposed"), run(PROPOSED, snap.dv, snap.h), set.checks.proposed.notes);
    checkList($("cross"), [], crossings(values));
    solve();
    if ($("note").value !== note) $("note").value = note;
    var failing = set.checks.contract.failures.length + set.checks.proposed.failures.length;
    $("summary").textContent = plural(set.changes.length, "change") + ", " + plural(set.overrides.length, "override") + ". " + (failing ? plural(failing, "check") + " failing." : "All checks hold.");
    $("json").textContent = JSON.stringify(set, null, 2);
  }

  /* ---- context ---- */
  listen($("c-f"), "input", function () { ctx.baseSize = Number($("c-f").value); update(); });
  listen($("c-zoom"), "input", function () { ctx.zoom = Number($("c-zoom").value); update(); });
  listen($("c-bands"), "click", function () { ctx.bands = !ctx.bands; update(); });
  listen($("c-label"), "input", function () { ctx.label = $("c-label").value || " "; update(); });
  listen(host, "click", function (e) { var b = e.target.closest("[data-tierpick] ui-button[data-v]"); if (b) { ctx.tier = b.getAttribute("data-v"); update(); } });
  [["c-lead", "leading"], ["c-trail", "trailing"]].forEach(function (g) {
    /* An end may be empty (D94): the group offers none beside the icon sizes, added here when the panel's markup has no such button. */
    if (!$(g[0]).querySelector('ui-button[data-v="none"]')) { var nb = document.createElement("ui-button"); nb.setAttribute("data-v", "none"); nb.textContent = "none"; $(g[0]).appendChild(nb); }
    listen($(g[0]), "click", function (e) { var b = e.target.closest("ui-button[data-v]"); if (b) { ctx[g[1]] = b.getAttribute("data-v"); update(); } });
  });
  listen($("matrix"), "click", function (e) {
    var tr = e.target.closest("tr[data-n]"); if (!tr) return;
    ctx.baseSize = Number(tr.getAttribute("data-n")); update();
  });
  listen($("note"), "input", function () { note = $("note").value; refreshJson(); });
  listen($("undo"), "click", function () { travel(past, future); });
  listen($("redo"), "click", function () { travel(future, past); });
  listen($("show-base"), "click", function () { showBase = !showBase; update(); });
  listen(document, "keydown", function (e) {
    if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z") return;
    var t = e.target, typing = t && t.closest && t.closest('ui-input > [data-part="text"], ui-textarea > [data-part="text"]');
    if (typing) return;
    e.preventDefault(); if (e.shiftKey) travel(future, past); else travel(past, future);
  });

  /* ---- one actions menu ---- */
  var menu = $("menu"), more = $("more");
  var say = function (text) { $("status").textContent = text; };
  var items = function () { return Array.prototype.slice.call(menu.querySelectorAll('[role="menuitem"]')); };
  function menuOpen(open) { menu.hidden = !open; more.setAttribute("aria-expanded", String(open)); if (open) items()[0].focus(); }
  listen(more, "click", function (e) { e.stopPropagation(); menuOpen(menu.hidden); });
  listen(menu, "click", function () { menuOpen(false); });
  listen(document, "click", function () { if (!menu.hidden) menuOpen(false); });
  listen(menu, "keydown", function (e) {
    var it = items(), i = it.indexOf(document.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); it[(i + 1) % it.length].focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); it[(i - 1 + it.length) % it.length].focus(); }
    else if (e.key === "Escape") { e.preventDefault(); menuOpen(false); more.focus(); }
  });
  /* Copying never waits on a check: a failing check is information, not a lock. */
  function copy(text, what) {
    var fail = function () { say("Copy was blocked. Open “Current change set” below and copy it by hand."); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { say("Copied " + what + "."); }, fail); else fail();
  }
  listen($("copy-json"), "click", function () { copy(JSON.stringify(changeSet(), null, 2), "the change set as JSON"); });
  listen($("copy-prompt"), "click", function () { copy(promptText(), "the change set as a prompt"); });
  listen($("reset-all"), "click", function () { remember(); values = clone(base); overrides = {}; touched = {}; update(); say("Reset every constant and override."); });
  function importOpen(open) { $("imp").hidden = !open; $("imp-errs").textContent = ""; if (open) $("imp-text").focus(); }
  listen($("import-open"), "click", function () { importOpen(true); });
  listen($("imp-cancel"), "click", function () { importOpen(false); more.focus(); });
  listen($("imp-apply"), "click", function () {
    var errs = importSet($("imp-text").value);
    if (!errs.length) { importOpen(false); say("Imported the change set onto the base."); more.focus(); return; }
    $("imp-errs").textContent = ""; errs.forEach(function (x) { var li = document.createElement("li"); li.textContent = x; $("imp-errs").appendChild(li); });
    say("Import refused. Nothing was applied.");
  });

  /* ---- tabs: one showcase at a time; the others stay laid out off screen ---- */
  function showTab(id) {
    if (!TABS.some(function (t) { return t[0] === id; })) id = "control";
    TABS.forEach(function (t) {
      var on = t[0] === id, panel = $("tab-" + t[0]), btn = $("tabbtn-" + t[0]);
      panel.classList.toggle("off", !on); panel.setAttribute("aria-hidden", String(!on));
      if (on) panel.removeAttribute("inert"); else panel.setAttribute("inert", "");
      btn.setAttribute("aria-selected", String(on)); btn.tabIndex = on ? 0 : -1;
    });
    ctx.tab = id;
  }
  function gotoTab(id) { showTab(id); try { if (location.hash !== "#" + ctx.tab) location.hash = ctx.tab; } catch (e) {} refreshJson(); }
  listen($("tabs"), "click", function (e) { var b = e.target.closest("ui-button[data-tab]"); if (b) gotoTab(b.getAttribute("data-tab")); });
  listen($("tabs"), "keydown", function (e) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    var i = TABS.map(function (t) { return t[0]; }).indexOf(ctx.tab), n = (i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length;
    e.preventDefault(); gotoTab(TABS[n][0]); $("tabbtn-" + TABS[n][0]).focus();
  });
  listen(window, "hashchange", function () { showTab(location.hash.replace(/^#/, "")); });
  showTab((location.hash || "").replace(/^#/, "") || "control");
  try { if (localStorage.getItem("jig-collapsed") === "1") { document.body.classList.add("jig-off"); } } catch (e) {}

  /* ---- the panel collapses to a rail ---- */
  function setCollapsed(off) {
    document.body.classList.toggle("jig-off", off);
    var b = $("jig-collapse"); b.textContent = off ? "Show" : "Hide"; b.setAttribute("aria-expanded", String(!off)); b.setAttribute("aria-label", off ? "Show the panel" : "Hide the panel");
    try { localStorage.setItem("jig-collapsed", off ? "1" : "0"); } catch (e) {}
  }
  listen($("jig-collapse"), "click", function () { setCollapsed(!document.body.classList.contains("jig-off")); update(); });

  /* ---- the theme picker: the registry's themes, Affine first; the choice is the base the dials start from ---- */
  $("c-theme").querySelector('[data-part="list"]').innerHTML = themes.map(function (t) { return '<ui-option value="' + esc(t.id) + '">' + esc(t.name) + "</ui-option>"; }).join("");
  $("c-theme").value = ctx.theme;
  listen($("c-theme"), "change", function () {
    var id = $("c-theme").value; if (id === ctx.theme || !themeOf(id)) return;
    /* The theme is the base the dials start from: a dial the user touched keeps its value (even one equal to the new base), one not touched takes the new base; overrides and history stay, and the switch is one step. */
    var nb = readBase(id); remember(); ctx.theme = id; applyTheme(id);
    var kept = {}; CONSTANTS.forEach(function (k) { kept[k.path] = touched[k.path] ? values[k.path] : nb[k.path]; });
    base = nb; values = kept; update();
  });

  /* ---- solve: each value is linear in each constant, so one step of measurement gives the exact answer ---- */
  var solveTargets = DERIVED.filter(function (d) { return !d.expr; });
  $("s-target").querySelector('[data-part="list"]').innerHTML = solveTargets.map(function (d) { return '<ui-option value="' + d.target + '">' + esc(d.label) + "</ui-option>"; }).join("");
  $("s-target").value = "--control-height";
  function solve() {
    var target = $("s-target").value, raw = $("s-value").value.trim(), goal = parseFloat(raw), wants = raw !== "" && isFinite(goal);
    /* Where a value has a line, its sensitivity is exact arithmetic on the line. Otherwise it is measured. */
    var key = LINE_OF[target], F = ctx.fontSize;
    var f = function (vals) { return key ? val(lines(vals)[key], F) : deriveWith(vals)[target]; };
    var cur = f(values), out = [];
    CONSTANTS.forEach(function (k) {
      var step = values[k.path] + k.step <= k.max ? k.step : -k.step, trial = clone(values); trial[k.path] = values[k.path] + step;
      var slope = (f(trial) - cur) / step;
      if (Math.abs(slope) < 1e-6) return;
      var item = { k: k, slope: slope };
      if (wants) {
        var need = r3(values[k.path] + (goal - cur) / slope);
        if (need < k.min || need > k.max) { item.msg = "needs " + need + ", outside its range"; item.bad = true; }
        else { var check = clone(values); check[k.path] = need; var got = deriveWith(check)[target];
          item.need = need; item.bad = Math.abs(got - goal) > 0.05; item.msg = values[k.path] + " → " + need + (item.bad ? ", but that gives " + got + ": a floor or cap is in the way" : ""); }
      }
      out.push(item);
    });
    write(showBase ? base : values, !showBase);
    var list = $("s-out"); list.textContent = "";
    if (!out.length) { var none = document.createElement("li"); none.textContent = "No constant moves this value at this view."; list.appendChild(none); return; }
    out.forEach(function (it) {
      var li = document.createElement("li"), text = document.createElement("span");
      text.innerHTML = esc(it.k.name) + '<span class="m' + (it.bad ? " warn" : "") + '">' + esc(wants ? it.msg : (it.slope > 0 ? "+" : "") + r3(it.slope) + " px per 1" + (it.k.unit || "")) + "</span>";
      li.appendChild(text);
      if (wants && it.need !== undefined && it.need !== values[it.k.path]) {
        var b = document.createElement("button"); b.className = "b"; b.type = "button"; b.textContent = "Apply"; b.setAttribute("aria-label", "Set " + it.k.name + " to " + it.need);
        b.applyNeed = function () { setConstant(it.k.path, it.need, 0, true); };
        li.appendChild(b);
      }
      list.appendChild(li);
    });
  }
  listen($("s-out"), "click", function (e) { var b = e.target.closest("button"); if (b && b.applyNeed) b.applyNeed(); });
  listen($("s-target"), "change", solve);
  listen($("s-value"), "input", solve);
  listen($("snap"), "click", function () { ctx.snap = !ctx.snap; update(); });

  /* ---- lint a pasted table: fit each column to a line in F and list the rows that fall off it ---- */
  function lint() {
    var rowsIn = $("lint-in").value.split(/\n/).map(function (r) { return r.trim(); }).filter(Boolean).map(function (r) { return r.split(/\s*[|,;\t]\s*|\s{2,}|\s+/).filter(function (c) { return c !== ""; }); });
    var out = $("lint-out"), say = function (text, state) { var li = document.createElement("li"); li.setAttribute("data-state", state); li.textContent = text; out.appendChild(li); };
    out.textContent = "";
    if (rowsIn.length < 3) return say("Paste a header row and at least two rows of numbers.", "fail");
    var head = rowsIn[0], fi = head.map(function (h) { return h.toLowerCase(); }).indexOf("f");
    if (fi < 0) return say("No column named F. Name the font size column F in the header row.", "fail");
    var data = rowsIn.slice(1).map(function (r) { return r.map(parseFloat); }).filter(function (r) { return isFinite(r[fi]); });
    var L = lines(values), known = { H: L.H, S: L.S, I: L.I, M: L.M };
    head.forEach(function (name, ci) {
      if (ci === fi) return;
      var pts = data.filter(function (r) { return isFinite(r[ci]); }).map(function (r) { return { F: r[fi], y: r[ci] }; }), best = null;
      if (pts.length < 2) return say(name + ": not enough numbers to fit.", "note");
      for (var i = 0; i < pts.length; i++) for (var j = i + 1; j < pts.length; j++) {
        if (pts[i].F === pts[j].F) continue;
        var a = (pts[j].y - pts[i].y) / (pts[j].F - pts[i].F), b = pts[i].y - a * pts[i].F;
        var on = pts.filter(function (q) { return Math.abs(a * q.F + b - q.y) < 0.011; }).length;
        if (!best || on > best.on) best = { a: a, b: b, on: on };
      }
      if (!best) return say(name + ": every row has the same F.", "note");
      var off = pts.filter(function (q) { return Math.abs(best.a * q.F + best.b - q.y) >= 0.011; });
      var jig = known[name.toUpperCase()], same = jig && Math.abs(jig.a - best.a) < 1e-6 && Math.abs(jig.b - best.b) < 1e-6;
      var text = name + " = " + fmtLine(best) + ". " + best.on + " of " + pts.length + " rows are on the line" +
        (off.length ? "; off it: " + off.map(function (q) { return "F " + q.F + " has " + q.y + ", the line gives " + round(best.a * q.F + best.b); }).join("; ") : "") + "." +
        (jig ? (same ? " Same as the jig." : " The jig has " + fmtLine(jig) + ".") : "") +
        (!whole(best.a) || !whole(best.b) ? " Fractional slope or offset: not whole at every size." : "");
      say(text, off.length ? "fail" : "pass");
    });
  }
  listen($("lint-go"), "click", lint);

  window.jig = { changeSet: function () { return changeSet(); }, importSet: importSet };
  setCollapsed(document.body.classList.contains("jig-off"));
  update(); lint();
  /* The label is measured with the page font, so redraw once it has loaded. */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (block.isConnected) update(); });
}
