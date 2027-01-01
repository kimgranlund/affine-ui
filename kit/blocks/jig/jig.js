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
 * It reads and prints token values, which a block may (kit/blocks/CONTEXT.md). jig/CONTEXT.md names the parts you will touch.
 */
import { UIElement } from '../../core/element.js';
import { registerIcons } from '../../components/icon/icon.js';
import { h, mount } from '../../core/jsx.js';
import { signal } from '../../core/signals.js';
import { Row, Group, Tune, ReadLine, Hero, Levels, buttonDrawing, Canvas, TABS, Options, StateLines, PlainLines, SolveRows, NoneButton } from './jig.view.js';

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
    { group: "slot", path: "/slot/slope", prop: "--control-slot-slope", label: "Slope", unitLabel: "×F", unit: "", min: 1, max: 3, step: 0.05 },
    { group: "slot", path: "/slot/offset", prop: "--control-slot-offset", label: "Offset", unitLabel: "px", unit: "px", min: -24, max: 8, step: 1 },
    { group: "stroke", path: "/border-width", prop: "--control-border", label: "Width", unitLabel: "px", unit: "px", min: 0, max: 4, step: 0.5 },
    { group: "mg", path: "/mg/amount", prop: "--control-mg", label: "Amount", hint: "× (S − F + offset)", min: 0, max: 4, step: 0.05 },
    { group: "mg", path: "/mg/margin-offset", prop: "--control-margin-offset", label: "Offset", unitLabel: "px", unit: "px", min: -8, max: 8, step: 0.5 },
    { group: "spacing", path: "/mg/gutter-factor", prop: "--control-gutter-factor", label: "Gutter ƒ", hint: "× margin · between parts inside a control", min: 0, max: 3, step: 0.25 },
    { group: "spacing", path: "/mg/row-gap-factor", prop: "--control-row-gap-factor", label: "Row gap ƒ", hint: "× margin · between controls side by side", min: 0, max: 6, step: 0.5 },
    { group: "spacing", path: "/mg/row-gap-floor", prop: "--control-row-gap-floor", label: "Row gap floor", unitLabel: "px", unit: "px", min: 0, max: 12, step: 1, hint: "side-by-side controls never sit closer" },
    { group: "control", path: "/icon-md-blend", prop: "--control-icon-md-blend", label: "Icon Md", hint: "0 = sm | 1 = lg", min: 0, max: 1.5, step: 0.05 },
    { group: "radius", path: "/radius/slope", prop: "--radius-slope", label: "Slope", unitLabel: "×F", unit: "", min: 0, max: 3, step: 0.05 },
    { group: "radius", path: "/radius/offset", prop: "--radius-offset", label: "Offset", unitLabel: "px", unit: "px", min: -24, max: 24, step: 1 },
    { group: "roles", path: "/type/title-step", prop: "--type-title-step", label: "Title", unitLabel: "+px", unit: "px", min: 0, max: 8, step: 1, hint: "card and dialog titles = F + step" },
    { group: "roles", path: "/type/label-step", prop: "--type-label-step", label: "Label", unitLabel: "px", unit: "px", min: -6, max: 0, step: 1, hint: "labels, help text, nested controls = F + step" },
    { group: "roles", path: "/type/subheading-offset", prop: "--type-subheading-offset", label: "Sub-head", unitLabel: "px", unit: "px", min: -12, max: 12, step: 1, hint: "sub-heading = S + offset" },
    { group: "roles", path: "/type/heading-offset", prop: "--type-heading-offset", label: "Heading", unitLabel: "px", unit: "px", min: -12, max: 12, step: 1, hint: "heading = S + offset" },
    { group: "roles", path: "/type/display-offset", prop: "--type-display-offset", label: "Display", unitLabel: "px", unit: "px", min: -30, max: 30, step: 1, hint: "display = 2 × S + offset" },
    { group: "type", path: "/type/size-step", prop: "--type-step", label: "Size step", unitLabel: "px", unit: "px", min: 0, max: 4, step: 1, hint: "sm = the scale at F − step, lg at F + step" },
    { group: "type", path: "/type/role-gap", prop: "--type-role-gap", label: "Role gap", unitLabel: "px", unit: "px", min: 0, max: 6, step: 1, hint: "least distance between neighbouring roles" },
    { group: "type", path: "/type/floor", prop: "--type-floor", label: "Floor", unitLabel: "px", unit: "px", min: 6, max: 14, step: 1, hint: "no text is set smaller" },
    { group: "tiers", path: "/tier/content", prop: "--tiers-content", label: "Content", unitLabel: "×", unit: "", min: 1, max: 8, step: 0.5 },
    { group: "tiers", path: "/tier/brand", prop: "--tiers-brand", label: "Brand", unitLabel: "×", unit: "", min: 1, max: 8, step: 0.5 },
    { group: "tiers", path: "/tier/content-text", prop: "--tiers-content-text", label: "Content text", unitLabel: "+px", unit: "px", min: 0, max: 8, step: 1, hint: "F on a content page = product F + this" },
    { group: "tiers", path: "/tier/brand-text", prop: "--tiers-brand-text", label: "Brand text", unitLabel: "+px", unit: "px", min: 0, max: 8, step: 1, hint: "F on a brand page = product F + this" },
    { group: "small", path: "/mark/corner", prop: "--small-mark-corner", label: "Corner ƒ", hint: "checkbox corner × mark", min: 0, max: 0.5, step: 0.05 },
    { group: "field", path: "/field/gap-factor", prop: "--levels-field-gap-factor", label: "Gap ƒ", hint: "× margin", min: 0, max: 4, step: 0.25 },
    { group: "group", path: "/group/gap-factor", prop: "--levels-group-gap-factor", label: "Gap ƒ", hint: "× height", min: 0, max: 2, step: 0.05 },
    { group: "surface", path: "/surface/card-factor", prop: "--levels-surface-factor", label: "Card ƒ", hint: "× slot", min: 0, max: 3, step: 0.05 },
    { group: "surface", path: "/surface/dialog-factor", prop: "--levels-dialog-factor", label: "Dialog ƒ", hint: "× height", min: 0, max: 3, step: 0.05 },
    { group: "control", path: "/end/cell-share", prop: "--control-end-cell-share", label: "Button cell ƒ", hint: "× height · a button's icon end; steps of 0.5 keep it whole", min: 0, max: 2, step: 0.5 },
    { group: "control", path: "/end/empty-share", prop: "--control-end-empty-share", label: "Button end ƒ", hint: "× height · a button's empty end, two margins at the least; steps of 0.5 keep it whole", min: 0, max: 2, step: 0.5 },
    { group: "radius", path: "/surface/radius-factor", prop: "--radius-surface-factor", label: "Card corner ƒ", hint: "× height · 0.5 is H ÷ 2; share × H must be whole", min: 0, max: 1, step: 0.5 },
    { group: "radius", path: "/surface/corner-factor", prop: "--radius-corner-factor", label: "Corner step", hint: "× margin · a dialog's corner over a card's", min: 0, max: 3, step: 0.25 },
    { group: "outer", path: "/region/padding-factor", prop: "--levels-region-factor", label: "Region ƒ", hint: "× slot", min: 0, max: 3, step: 0.25 },
    { group: "outer", path: "/page/margin-factor", prop: "--page-factor", label: "Page ƒ", hint: "× height", min: 0, max: 3, step: 0.25 }
  ];
  /* Which line each level factor multiplies. With snapping on, a factor stops only where the level grows 1, 2 or 4px per px of text. */
  var BASES = { "/field/gap-factor": "M", "/group/gap-factor": "H", "/surface/card-factor": "S", "/surface/dialog-factor": "H", "/region/padding-factor": "S", "/page/margin-factor": "H" };
  CONSTANTS.forEach(function (k) { if (BASES[k.path]) k.base = BASES[k.path]; });
  CONSTANTS.forEach(function (k) { k.name = GROUPS.filter(function (g) { return g.id === k.group; })[0].title + ", " + k.label; });
  var DERIVED = [
    { target: "--control-slot", label: "Slot (S)", formula: "slot-slope × F + slot-offset" },
    { target: "--control-margin", label: "Margin (edge to slot)", formula: "amount × (S − F + margin offset), at least B" },
    { target: "--control-inset", label: "Inset (I)", formula: "margin − B" },
    { target: "--control-gutter", label: "Gutter", formula: "gutter factor × margin" },
    { target: "--control-row-gap", label: "Gap between controls", formula: "row gap ƒ × margin, at least the floor" },
    { target: "--control-height", label: "Control height (H)", formula: "S + 2 × I + 2 × B" },
    { target: "--control-icon-sm", label: "Icon sm", formula: "F" },
    { target: "--control-icon-md", label: "Icon md", formula: "F + blend × (S − F)" },
    { target: "--control-icon-lg", label: "Icon lg", formula: "S" },
    { target: "--control-text-edge", label: "Edge to text", formula: "2 × margin" },
    { target: "--type-label", label: "Label size", formula: "F + label step, at least the floor" },
    { target: "--type-title", label: "Title size", formula: "F + title step" },
    { target: "--type-subheading", label: "Sub-heading size", formula: "S + offset, at least title + role gap" },
    { target: "--type-heading", label: "Heading size", formula: "S + offset, at least sub-heading + role gap" },
    { target: "--type-display", label: "Display size", formula: "tier × (2 × S + offset), at least heading + 2 × role gap" },
    { target: "--type-leading", label: "Leading", formula: "S − F, added to every size for its line height" },
    { target: "--small-mark-sm", label: "Mark sm", formula: "icon sm: F" },
    { target: "--small-mark-md", label: "Mark md, the default", formula: "icon md: F + blend × (S − F)" },
    { target: "--small-mark-lg", label: "Mark lg", formula: "icon lg: S" },
    { target: "--small-switch-width-lg", label: "Switch width lg", formula: "2 × mark lg − 4 × B" },
    { target: "--small-nested-height", label: "Nested control height", formula: "S" },
    { target: "--radius-nested", label: "Nested control radius", formula: "radius − margin, at least margin and radius ÷ 2 (0 at no margin)" },
    { target: "--radius-control", label: "Radius", formula: "radius slope × F + radius offset, capped at H ÷ 2" },
    { target: "--levels-field-gap", label: "Field gap", formula: "field gap ƒ × margin" },
    { target: "--levels-group-gap", label: "Group gap", formula: "group gap ƒ × H" },
    { target: "--radius-surface", label: "Card radius", formula: "card corner ƒ × H" },
    { target: "--radius-dialog", label: "Dialog radius", formula: "card radius + corner step × margin" },
    { target: "--levels-dialog-padding", label: "Dialog padding", formula: "dialog ƒ × H" },
    { target: "--levels-region-padding", label: "Sidebar padding", formula: "region ƒ × S" },
    { target: "--page-margin", label: "Page margin", formula: "page ƒ × H" },
    { target: "--levels-surface-padding", label: "Card padding", formula: "card ƒ × S", override: true, min: 0, max: 96 }
  ];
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
  /* The canvas is built from the kit's own components (the define files kit/blocks/jig/jig.define.js imports). Icons are registered from the paths the schematic also draws. */
  var ICONS = { bell: BELL, plus: PLUS, download: DOWN, search: SEARCH, user: USER, house: HOUSE, heart: HEART, "caret-right": CARET_R, "caret-down": CARET_D, sidebar: PANEL, check: CHECK, x: CLOSE };
  /* The same icons in the weights md and lg draw in (ui-icon's WEIGHTS: sm bold, md regular, lg light): assets/regular/<name>.svg and assets/light/<name>-light.svg of @phosphor-icons/core 2.1.1. ICONS, the bold set, is also what the schematic draws. */
  var REGULAR = { "bell": "M221.8,175.94C216.25,166.38,208,139.33,208,104a80,80,0,1,0-160,0c0,35.34-8.26,62.38-13.81,71.94A16,16,0,0,0,48,200H88.81a40,40,0,0,0,78.38,0H208a16,16,0,0,0,13.8-24.06ZM128,216a24,24,0,0,1-22.62-16h45.24A24,24,0,0,1,128,216ZM48,184c7.7-13.24,16-43.92,16-80a64,64,0,1,1,128,0c0,36.05,8.28,66.73,16,80Z", "plus": "M224,128a8,8,0,0,1-8,8H136v80a8,8,0,0,1-16,0V136H40a8,8,0,0,1,0-16h80V40a8,8,0,0,1,16,0v80h80A8,8,0,0,1,224,128Z", "download": "M224,144v64a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V144a8,8,0,0,1,16,0v56H208V144a8,8,0,0,1,16,0Zm-101.66,5.66a8,8,0,0,0,11.32,0l40-40a8,8,0,0,0-11.32-11.32L136,124.69V32a8,8,0,0,0-16,0v92.69L93.66,98.34a8,8,0,0,0-11.32,11.32Z", "search": "M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z", "user": "M230.92,212c-15.23-26.33-38.7-45.21-66.09-54.16a72,72,0,1,0-73.66,0C63.78,166.78,40.31,185.66,25.08,212a8,8,0,1,0,13.85,8c18.84-32.56,52.14-52,89.07-52s70.23,19.44,89.07,52a8,8,0,1,0,13.85-8ZM72,96a56,56,0,1,1,56,56A56.06,56.06,0,0,1,72,96Z", "house": "M219.31,108.68l-80-80a16,16,0,0,0-22.62,0l-80,80A15.87,15.87,0,0,0,32,120v96a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8V160h32v56a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8V120A15.87,15.87,0,0,0,219.31,108.68ZM208,208H160V152a8,8,0,0,0-8-8H104a8,8,0,0,0-8,8v56H48V120l80-80,80,80Z", "heart": "M178,40c-20.65,0-38.73,8.88-50,23.89C116.73,48.88,98.65,40,78,40a62.07,62.07,0,0,0-62,62c0,70,103.79,126.66,108.21,129a8,8,0,0,0,7.58,0C136.21,228.66,240,172,240,102A62.07,62.07,0,0,0,178,40ZM128,214.8C109.74,204.16,32,155.69,32,102A46.06,46.06,0,0,1,78,56c19.45,0,35.78,10.36,42.6,27a8,8,0,0,0,14.8,0c6.82-16.67,23.15-27,42.6-27a46.06,46.06,0,0,1,46,46C224,155.61,146.24,204.15,128,214.8Z", "caret-right": "M181.66,133.66l-80,80a8,8,0,0,1-11.32-11.32L164.69,128,90.34,53.66a8,8,0,0,1,11.32-11.32l80,80A8,8,0,0,1,181.66,133.66Z", "caret-down": "M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z", "sidebar": "M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40ZM40,56H80V200H40ZM216,200H96V56H216V200Z", "check": "M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z", "x": "M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z" };
  var LIGHT = { "bell": "M220.07,176.94C214.41,167.2,206,139.73,206,104a78,78,0,1,0-156,0c0,35.74-8.42,63.2-14.08,72.94A14,14,0,0,0,48,198H90.48a38,38,0,0,0,75,0H208a14,14,0,0,0,12.06-21.06ZM128,218a26,26,0,0,1-25.29-20h50.58A26,26,0,0,1,128,218Zm81.71-33a1.9,1.9,0,0,1-1.7,1H48a1.9,1.9,0,0,1-1.7-1,2,2,0,0,1,0-2C53.87,170,62,139.69,62,104a66,66,0,1,1,132,0c0,35.68,8.14,65.95,15.71,79A2,2,0,0,1,209.71,185Z", "plus": "M222,128a6,6,0,0,1-6,6H134v82a6,6,0,0,1-12,0V134H40a6,6,0,0,1,0-12h82V40a6,6,0,0,1,12,0v82h82A6,6,0,0,1,222,128Z", "download": "M222,144v64a6,6,0,0,1-6,6H40a6,6,0,0,1-6-6V144a6,6,0,0,1,12,0v58H210V144a6,6,0,0,1,12,0Zm-98.24,4.24a6,6,0,0,0,8.48,0l40-40a6,6,0,0,0-8.48-8.48L134,129.51V32a6,6,0,0,0-12,0v97.51L92.24,99.76a6,6,0,0,0-8.48,8.48Z", "search": "M228.24,219.76l-51.38-51.38a86.15,86.15,0,1,0-8.48,8.48l51.38,51.38a6,6,0,0,0,8.48-8.48ZM38,112a74,74,0,1,1,74,74A74.09,74.09,0,0,1,38,112Z", "user": "M229.19,213c-15.81-27.32-40.63-46.49-69.47-54.62a70,70,0,1,0-63.44,0C67.44,166.5,42.62,185.67,26.81,213a6,6,0,1,0,10.38,6C56.4,185.81,90.34,166,128,166s71.6,19.81,90.81,53a6,6,0,1,0,10.38-6ZM70,96a58,58,0,1,1,58,58A58.07,58.07,0,0,1,70,96Z", "house": "M217.9,110.1l-80-80a14,14,0,0,0-19.8,0l-80,80A13.92,13.92,0,0,0,34,120v96a6,6,0,0,0,6,6h64a6,6,0,0,0,6-6V158h36v58a6,6,0,0,0,6,6h64a6,6,0,0,0,6-6V120A13.92,13.92,0,0,0,217.9,110.1ZM210,210H158V152a6,6,0,0,0-6-6H104a6,6,0,0,0-6,6v58H46V120a2,2,0,0,1,.58-1.42l80-80a2,2,0,0,1,2.84,0l80,80A2,2,0,0,1,210,120Z", "heart": "M178,42c-21,0-39.26,9.47-50,25.34C117.26,51.47,99,42,78,42a60.07,60.07,0,0,0-60,60c0,29.2,18.2,59.59,54.1,90.31a334.68,334.68,0,0,0,53.06,37,6,6,0,0,0,5.68,0,334.68,334.68,0,0,0,53.06-37C219.8,161.59,238,131.2,238,102A60.07,60.07,0,0,0,178,42ZM128,217.11C111.59,207.64,30,157.72,30,102A48.05,48.05,0,0,1,78,54c20.28,0,37.31,10.83,44.45,28.27a6,6,0,0,0,11.1,0C140.69,64.83,157.72,54,178,54a48.05,48.05,0,0,1,48,48C226,157.72,144.41,207.64,128,217.11Z", "caret-right": "M180.24,132.24l-80,80a6,6,0,0,1-8.48-8.48L167.51,128,91.76,52.24a6,6,0,0,1,8.48-8.48l80,80A6,6,0,0,1,180.24,132.24Z", "caret-down": "M212.24,100.24l-80,80a6,6,0,0,1-8.48,0l-80-80a6,6,0,0,1,8.48-8.48L128,167.51l75.76-75.75a6,6,0,0,1,8.48,8.48Z", "sidebar": "M216,42H40A14,14,0,0,0,26,56V200a14,14,0,0,0,14,14H216a14,14,0,0,0,14-14V56A14,14,0,0,0,216,42ZM38,200V56a2,2,0,0,1,2-2H82V202H40A2,2,0,0,1,38,200Zm180,0a2,2,0,0,1-2,2H94V54H216a2,2,0,0,1,2,2Z", "check": "M228.24,76.24l-128,128a6,6,0,0,1-8.48,0l-56-56a6,6,0,0,1,8.48-8.48L96,191.51,219.76,67.76a6,6,0,0,1,8.48,8.48Z", "x": "M204.24,195.76a6,6,0,1,1-8.48,8.48L128,136.49,60.24,204.24a6,6,0,0,1-8.48-8.48L119.51,128,51.76,60.24a6,6,0,0,1,8.48-8.48L128,119.51l67.76-67.75a6,6,0,0,1,8.48,8.48L136.49,128Z" };
  registerIcons(ICONS, "bold");
  registerIcons(REGULAR, "regular");
  registerIcons(LIGHT, "light");
  /* The canvas: the stage's markup is described by jig.view.js and built once, detached, then put in the host. */
  var canvas = document.createDocumentFragment();
  block.use(function () { return mount(h(Canvas, null), canvas); });
  host.replaceChildren(canvas);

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
  // The jig opens on the installed Affine theme. A new linked design is a single undoable choice.
  const heightsInSteps = [7, 8, 9, 10, 12];
  const byKey = { heightSteps: "--control-height-steps", layoutFactor: "--layout-factor", sidePaddingUnits: "--control-side-padding-units",
    iconPaddingUnits: "--control-icon-padding-units", partGapUnits: "--control-part-gap-units", radiusUnits: "--control-radius-units", thirds: "--control-thirds" };
  const linkedDefaults = Object.fromEntries(Object.entries(byKey).map(([key, prop]) => [key, Number(getComputedStyle(host).getPropertyValue(prop))]));
  let profile = "classic", spacing = clone(linkedDefaults);
  const linked = () => profile === "linked";
  const presets = signal([]);
  block.use(() => mount(h(Options, { items: presets }), $("heightSteps").querySelector('[data-part="list"]')));
  let presetFont = 0;
  function validRatio(key, value) {
    if (key === "heightSteps") return heightsInSteps.includes(value);
    if (key === "layoutFactor") return [0.75, 1, 1.25].includes(value);
    if (key === "thirds") return [0, 1].includes(value);
    return ["partGapUnits", "sidePaddingUnits", "iconPaddingUnits", "radiusUnits", "toolbarGapUnits"].includes(key) && Number.isFinite(value) && value >= 0 && value <= 6;
  }
  function editSpacing(key, value) {
    if (!validRatio(key, value) || spacing[key] === value) return;
    remember();
    spacing[key] = value;
    update();
  }
  listen($("profile"), "click", (e) => {
    const choice = e.target.closest("[data-v]")?.dataset.v;
    if (choice && profile !== choice) { remember(); profile = choice; update(); }
  });
  for (const key of [...Object.keys(byKey), "toolbarGapUnits"]) {
    if (key === "thirds") continue;
    listen($(key), "change", () => editSpacing(key, Number($(key).value)));
  }
  listen($("thirds"), "click", () => editSpacing("thirds", 1 - spacing.thirds));
  listen($("reset-toolbar"), "click", () => { remember(); delete spacing.toolbarGapUnits; update(); });
  listen($("reset-linked"), "click", () => { remember(); spacing = clone(linkedDefaults); update(); });

  function writeProfile(useBase) {
    if (linked()) host.dataset.profile = "linked"; else host.removeAttribute("data-profile");
    const values = useBase ? linkedDefaults : spacing;
    for (const [key, prop] of Object.entries(byKey)) {
      if (linked()) host.style.setProperty(prop, values[key]); else host.style.removeProperty(prop);
    }
    const toolbar = $("linked-toolbar");
    if (linked() && values.toolbarGapUnits !== undefined) toolbar.style.setProperty(byKey.partGapUnits, values.toolbarGapUnits);
    else toolbar.style.removeProperty(byKey.partGapUnits);
  }
  function showProfile() {
    pressed("profile", profile);
    $("linked-settings").hidden = $("linked-preview").hidden = !linked();
    $("profile-help").textContent = linked() ? "Applies to the canvas. Classic slot, margin and level dials remain available below when you switch back." : "Classic follows slot and margin. Choose Linked for a new design.";
    if (!linked()) return;
    const F = ctx.fontSize, step = F / 4;
    if (presetFont !== F) {
      presets.value = heightsInSteps.map((n) => ({ id: String(n), label: n + " steps · " + n * step + "px" }));
      presetFont = F;
    }
    for (const key of Object.keys(byKey)) if (key !== "thirds") show($(key), spacing[key]);
    $("thirds").setAttribute("aria-pressed", String(!!spacing.thirds));
    $("sidePaddingUnits").disabled = !!spacing.thirds;
    const local = spacing.toolbarGapUnits !== undefined;
    show($("toolbarGapUnits"), local ? spacing.toolbarGapUnits : spacing.partGapUnits);
    $("reset-toolbar").disabled = !local;
    $("toolbar-source").textContent = local ? "Override on this toolbar only." : "Inherited from the canvas part gap.";
    const v = showBase ? linkedDefaults : spacing, H = step * v.heightSteps, unit = H / 8;
    const radius = Math.min(unit * v.radiusUnits, H / 2), padding = v.thirds ? (H + radius) / 3 : unit * v.sidePaddingUnits;
    $("linked-path").textContent = F + "px text ÷ 4 = " + step + "px step × " + v.heightSteps + " = " + H + "px height ÷ 8 = " + unit + "px unit. " +
      (v.thirds ? "Thirds (height + " + radius + "px radius) ÷ 3" : v.sidePaddingUnits + " units") + " = " + r3(padding) + "px text padding.";
    for (const [button, output] of [[$("linked-button"), "linked-measured"], [$("linked-toolbar").firstElementChild, "toolbar-measured"]]) {
      const [icon, label] = button.children, rect = button.getBoundingClientRect(), cs = getComputedStyle(button);
      const gap = label.getBoundingClientRect().left - icon.getBoundingClientRect().right;
      const pad = rect.right - label.getBoundingClientRect().right - parseFloat(cs.borderRightWidth);
      $(output).textContent = "Measured " + round(rect.height) + "px high · " + round(pad) + "px text padding · " + round(gap) + "px part gap · " + round(parseFloat(getComputedStyle(button.parentElement).columnGap)) + "px between controls";
    }
  }

  /* Edits are written on the host root, where the constants are declared, so every scope picks them up. */
  function write(vals, withOverrides) {
    writeProfile(vals === base);
    CONSTANTS.forEach(function (k) {
      if (vals[k.path] === base[k.path]) host.style.removeProperty(k.prop); else host.style.setProperty(k.prop, vals[k.path] + (k.unit || ""));
    });
    DERIVED.forEach(function (d) {
      if (withOverrides && overrides[d.target]) host.style.setProperty(d.target, overrides[d.target].to + "px"); else host.style.removeProperty(d.target);
    });
  }
  /* A theme as a page applies it (tokens/CONTEXT.md): data-affine-theme on the root, which carries its colour to the roles declared there, and on the host, where the built jig declares its constants, so the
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
    if (linked()) {
      const cfg = v === base ? linkedDefaults : spacing;
      const h = cfg.heightSteps / 4, unit = h / 8, layout = cfg.layoutFactor / 4, r = Math.min(h / 2, unit * cfg.radiusUnits);
      const edge = cfg.thirds ? (h + r) / 3 : unit * cfg.sidePaddingUnits;
      const line = (a, b = 0) => ({ a, b });
      Object.assign(L, { S: line(1.5), H: line(h), M: line((h - 1.5) / 2), I: line((h - 1.5) / 2, -v["/border-width"]),
        G: line(cfg.partGapUnits * unit), rowGap: line(2 * layout), T: line(edge, v["/border-width"]), md: line(1.25),
        lead: line(0.5), mark: line(1.5), sw: line(3, -4 * v["/border-width"]), r: line(r), fieldGap: line(0.25),
        groupGap: line(4 * layout), card: line(6 * layout), dialog: line(8 * layout), region: line(6 * layout), page: line(8 * layout) });
    }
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
  var LINE_OF = { "--control-slot": "S", "--control-margin": "M", "--control-inset": "I", "--control-gutter": "G", "--control-row-gap": "rowGap", "--control-height": "H", "--control-icon-sm": "F", "--control-icon-md": "md", "--control-icon-lg": "S",
    "--control-text-edge": "T", "--type-title": "title", "--type-label": "label", "--type-heading": "heading", "--type-subheading": "sub", "--type-display": "display", "--type-leading": "lead", "--small-mark-sm": "F", "--small-mark-md": "md", "--small-mark-lg": "mark", "--small-switch-width-lg": "sw", "--small-nested-height": "S", "--radius-control": "r", "--levels-field-gap": "fieldGap", "--levels-group-gap": "groupGap", "--levels-surface-padding": "card", "--levels-dialog-padding": "dialog",
    "--levels-region-padding": "region", "--page-margin": "page" };

  var CONTRACT = [
    { id: "R1", text: "H = S + 2 × I + 2 × B", fails: function (v, d) { var want = round(d["--control-slot"] + 2 * d["--control-inset"] + 2 * v["/border-width"]); return Math.abs(d["--control-height"] - want) > 0.02 && "H is " + d["--control-height"] + ", not " + want; } },
    { id: "R2", text: "Icon sizes ascend and icon-lg is the slot", fails: function (v, d) { return (d["--control-icon-sm"] > d["--control-icon-md"] || d["--control-icon-md"] > d["--control-icon-lg"] || d["--control-icon-lg"] !== d["--control-slot"]) && "icons are " + d["--control-icon-sm"] + ", " + d["--control-icon-md"] + ", " + d["--control-icon-lg"] + " with a slot of " + d["--control-slot"]; } },
    { id: "R3", text: "The slot is never smaller than the text, from 10px to 22px", fails: function (v) {
        var L = lines(v), bad = [LO, HI].filter(function (n) { return val(L.S, n) < n - 1e-9; });
        return bad.length && "at " + bad[0] + "px text the slot is " + round(val(L.S, bad[0])); } }
    /* No rule on the margin at 10px: the token floors it at the border (--control-margin), so it is never under zero (D102). */
  ];
  var PROPOSED = [
    { id: "P2", text: "H, S and I are whole pixels at every whole font size", fails: function (v) {
        var L = lines(v), bad = [["H", L.H], ["S", L.S], ["I", L.I]].filter(function (x) { return !whole(x[1].a) || !whole(x[1].b); });
        return bad.length && bad.map(function (x) { return x[0] + " = " + fmtLine(x[1]); }).join(", ") + " has a fractional slope or offset"; } },
    /* D85, D86: a text affix's content sits one margin from the outer edge; the field's help starts at the box's outer edge (D256). */
    { id: "P5", text: "Leading text in an input sits at its end's edge (a prefix one margin in), and help text lines up with the input's outer edge", fails: function (v, d) {
        var box = $("f-url-box"), field = $("nest-field"); if (!box || !field) return "";
        var affix = box.querySelector(".affix"), help = field.querySelector(':scope > [data-part="help"]'); if (!help) return "";
        var a = affix.getBoundingClientRect().left + parseFloat(getComputedStyle(affix).paddingLeft) - box.getBoundingClientRect().left;
        var h = help.getBoundingClientRect().left + parseFloat(getComputedStyle(help).paddingLeft) - box.getBoundingClientRect().left;
        if (Math.abs(a - d["--control-margin"]) > 0.05) return "the prefix starts " + round(a) + "px in, and the margin is " + d["--control-margin"];
        return Math.abs(h) > 0.05 && "the help text starts " + round(h) + "px in from the input's edge"; } },
    { id: "P7", text: "A mark never outgrows the slot, from 10px to 22px", fails: function (v) {
        var L = lines(v), bad = [LO, HI].filter(function (n) { return val(L.md, n) > val(L.S, n) + 1e-9; });
        return bad.length && "at " + bad[0] + "px the medium mark (icon md) is " + round(val(L.md, bad[0])) + " and the slot is " + round(val(L.S, bad[0])); } },
    { id: "P8", text: "A nested control sits one margin from the top, side and bottom of its host", fails: function (v, d) {
        var inner = $("nested-btn"); if (!inner) return "";
        var a = inner.getBoundingClientRect(), b = inner.parentElement.getBoundingClientRect(), gaps = [a.top - b.top, b.right - a.right, b.bottom - a.bottom].map(round);
        return gaps.some(function (g) { return Math.abs(g - d["--control-margin"]) > 0.05; }) && "its gaps are " + gaps.join(", ") + " and the margin is " + d["--control-margin"]; } },
    { id: "P9", text: "No two type roles share a size within sm, md or lg, from 12px to 22px", fails: function (v) {
        var names = ["Label", "Body", "Title", "Sub-heading", "Heading", "Display"];
        for (var n = 12; n <= HI; n++) { var t = typeScale(v, n);
          for (var z in t) for (var i = 1; i < 6; i++) if (t[z][i] <= t[z][i - 1] + 1e-9) return "at " + n + "px text, " + z + " " + names[i] + " (" + round(t[z][i]) + ") is not above " + names[i - 1] + " (" + round(t[z][i - 1]) + ")"; }
        return ""; } },
    { id: "P10", text: "Tier multipliers are whole or half numbers and ascend from 1", fails: function (v) {
        var c = v["/tier/content"], b = v["/tier/brand"];
        return (!whole(2 * c) || !whole(2 * b) || !(1 <= c && c <= b)) && "Content is ×" + c + " and Brand is ×" + b; } }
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
  function run(list, dv, h) {
    if (linked()) {
      if (list === CONTRACT) return [
        { id: "H", text: "Height follows the selected count of text steps", failure: Math.abs(dv["--control-height"] - ctx.fontSize * spacing.heightSteps / 4) > 0.02 ? "Height differs" : "" },
        { id: "G", text: "The part gap follows height and the row gap follows layout", failure:
          Math.abs(dv["--control-gutter"] - spacing.partGapUnits * dv["--control-height"] / 8) > 0.02 ||
          Math.abs(dv["--control-row-gap"] - ctx.fontSize * spacing.layoutFactor / 2) > 0.02 ? "Gap differs" : "" },
      ];
      // Whole-pixel slopes, two margins and square end cells are classic constraints only.
      list = list.filter((rule) => !["P2", "P5", "P8"].includes(rule.id));
    }
    return list.map(function (c) { return { id: c.id, text: c.text, failure: c.fails(values, dv, h) || "" }; }); }
  function notes(h) {
    var under = Object.keys(h).filter(function (k) { return h[k] < 44; }).length;
    return ["N1 " + under + " of " + Object.keys(h).length + " sizes are under a 44px touch target"];
  }
  var failures = function (results) { return results.filter(function (r) { return r.failure; }).map(function (r) { return r.id + " " + r.failure; }); };

  /* ---- the change set ---- */
  /* Where a change is applied (D101): under Affine the group stylesheet that declares the constant; under another theme that theme's file. */
  function themeFile() { return "tokens/themes/" + ctx.theme + ".theme.ts"; }
  function homeOf(prop) { return (ctx.theme === "affine" ? (TOKEN_HOME[prop] || "tokens/") : themeFile()) + " " + prop; }
  /* A dial is a change when it differs from the base or the user set it (D103): one set to the theme's own value is still shown, listed and exported, until its own Reset or Reset all. */
  function isChange(path) { return values[path] !== base[path] || !!touched[path]; }
  function changesList() {
    return CONSTANTS.filter(function (k) { return isChange(k.path); }).map(function (k) {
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
      context: { profile, ...(linked() ? { spacing: clone(spacing) } : {}), fontSize: ctx.baseSize, tier: ctx.tier, leading: ctx.leading, trailing: ctx.trailing, label: ctx.label, zoom: ctx.zoom, bands: ctx.bands, snap: ctx.snap, tab: ctx.tab, theme: ctx.theme },
      changes: changesList(), overrides: overridesList(s.dv),
      checks: { contract: { passed: contract.length === 0, failures: contract }, proposed: { passed: proposed.length === 0, failures: proposed, notes: notes(s.h) } },
      effects: DERIVED.filter(function (d) { return s.dv[d.target] !== s.baseDv[d.target]; }).map(function (d) { return { target: d.target, at: at(), from: s.baseDv[d.target], to: s.dv[d.target] }; }),
      note: note.trim() };
  }
  function promptText() {
    var theme = ctx.theme !== "affine";
    var edit = theme
      ? "2. This change set was made under the theme " + ctx.theme + ", so it applies to that theme's file, " + themeFile() + ", and to no group stylesheet or token manifest. For each entry in changes whose from differs from its to (skip one whose from equals its to: it moved nothing, and the theme keeps its own value and reason), set the constant named in home in that file's constants (its elevation field for an elevation constant) from the value in from to the value in to, with the note as its reason. The value there is the theme's own entry; where the file has none, the constant is at its default, which is from. If the value there is not from, stop. If the new value is the constant's default, remove the entry instead. If home is null, propose where the constant should live and say that you did."
      : "2. For each entry in changes whose from differs from its to (skip one whose from equals its to: it moved nothing), edit the place named in home from the value in from to the value in to, and the default in that group's token manifest with it. If the value there is not from, stop. If home is null, propose where the constant should live and say that you did.";
    if (linked()) edit = "2. Use the linked profile in context. Apply context.spacing in the theme, with toolbarGapUnits only on the toolbar scope. Apply any numeric changes over the named theme and keep the installed classic defaults.";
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
    const next = c.profile === undefined ? "classic" : c.profile;
    if (!["classic", "linked"].includes(next)) errs.push("context.profile must be classic or linked");
    if ((next === "linked") !== (c.spacing !== undefined)) errs.push("context.spacing belongs to the linked profile");
    if (c.spacing !== undefined && (!c.spacing || typeof c.spacing !== "object" || Array.isArray(c.spacing) ||
        Object.entries(c.spacing).some(([k, v]) => !validRatio(k, v)))) errs.push("context.spacing must hold valid linked choices");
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
    profile = next;
    spacing = { ...linkedDefaults, ...c.spacing };
    if (themeId !== ctx.theme) { ctx.theme = themeId; applyTheme(themeId); base = nb; }   /* a theme is the base; the history stays, and remember() above makes the import one step that restores the theme (D104) */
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
  function stamp() { return JSON.stringify({ v: values, o: overrides, t: ctx.theme, m: touched, profile, spacing, font: ctx.baseSize }); }
  function remember() { past.push(stamp()); if (past.length > 100) past.shift(); future = []; }
  function travel(from, to) {
    if (!from.length) return;
    to.push(stamp());
    var s = JSON.parse(from.pop()); values = s.v; overrides = s.o; touched = s.m || {}; profile = s.profile; spacing = s.spacing; ctx.baseSize = s.font;
    if (s.t !== ctx.theme && themeOf(s.t)) { var tb = readBase(s.t); ctx.theme = s.t; applyTheme(s.t); base = tb; $("c-theme").value = s.t; }   /* a switch of theme is a step too */
    update();
  }
  function stopsFor(k, v) { var a = lines(v)[k.base].a; if (!(a > 1e-9)) return []; return [1, 2, 4].map(function (g) { return r3(g / a); }).filter(function (x) { return x >= k.min && x <= k.max; }); }
  /* dir is +1 or -1 for an arrow key; raw skips snapping (the solver uses it). */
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
    remember(); values[path] = v; touched[path] = true; update();   /* typing the base value is a set: only a Reset untouches (D103) */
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
  /* A view's description, built in a scope the block owns (it stops on disconnect) and placed in its parent, with no marker left beside it. */
  function place(parent, description) {
    var from = document.createDocumentFragment(), stop = mount(description, from);
    block.use(function () { return stop; });
    var el = from.firstElementChild; parent.appendChild(el); return el;
  }
  /* A list's lines, built in a scope of their own and put in its element; the last lines' scope stops first, and every one stops with the block. */
  var fills = new Map();
  block.use(function () { return function () { fills.forEach(function (stop) { stop(); }); fills.clear(); }; });
  function fill(el, description) {
    var stop = fills.get(el); if (stop) stop();
    var from = document.createDocumentFragment(); fills.set(el, mount(description, from)); el.replaceChildren(from);
  }
  function row(parent, id, k, withRange, reasonName) {
    var name = k.name || k.label;
    var el = place(parent, Row({ id: id, label: k.label, name: name, min: k.min, max: k.max, step: k.step, unit: k.unitLabel || "", hint: k.hint || "", range: withRange, reason: reasonName || "" }));
    return { el: el, label: el.querySelector("label"), input: el.querySelector(".num"), range: el.querySelector("ui-slider"), was: el.querySelector(".was"), text: el.querySelector(".was span"), reset: el.querySelector(".was ui-button"), reason: el.querySelector(".reason") };
  }
  /* input is a ui-number: its value property is the text it shows. While the user types in it, a value that already means v is left as typed. */
  function show(input, v) { var s = String(v); if (input.value !== s && !input.contains(document.activeElement)) input.value = s; else if (input.value !== s && parseFloat(input.value) !== v) input.value = s; }

  var rows = {}, reads = {}, lineEls = {}, orow, reason, groupEl = {}, sheetStop = null;
  block.use(function () { return function () { if (sheetStop) sheetStop(); sheetStop = null; }; });
  /* The canvas button's content and the levels table are written through signals: the label is one text node, and a cell is a text node written in place. */
  var heroState = { leading: signal(ctx.leading), trailing: signal(ctx.trailing), label: signal(ctx.label) };
  block.use(function () { return mount(h(Hero, heroState), $("hero")); });
  var levelCells = [0, 1, 2, 3, 4, 5, 6].map(function () { return [signal(""), signal(""), signal(""), signal("")]; });
  block.use(function () { return mount(h(Levels, { cells: levelCells }), $("levels")); });
  GROUPS.forEach(function (g) {
    var into = $("constants");
    if (g.tune) { into = $("tune"); if (!into) into = place($("constants"), Tune({ count: CONSTANTS.filter(function (k) { return GROUPS.some(function (x) { return x.tune && x.id === k.group; }); }).length })); }
    groupEl[g.id] = place(into, Group({ title: g.title, note: g.note }));
  });
  CONSTANTS.forEach(function (k) {
    var r = rows[k.path] = row(groupEl[k.group], "k" + k.path.replace(/\//g, "-"), k, true);
    r.input.setAttribute("data-jig-constant", k.path);
    spin(r, k, function () { return values[k.path]; }, function (v, dir) { setConstant(k.path, v, dir); });
    listen(r.reset, "click", function () { remember(); values[k.path] = base[k.path]; delete touched[k.path]; update(); r.input.focus(); });   /* the base is the target, whatever the snap stops; the dial is untouched */
  });
  DERIVED.forEach(function (d) {
    if (!d.override) {
      var rd = { text: signal(""), was: signal("") }, line = place($("derived"), ReadLine({ label: d.label, formula: d.formula, text: rd.text, was: rd.was }));
      lineEls[d.target] = line.querySelector(".ln"); reads[d.target] = rd; return;
    }
    /* The override row edits one derived value: no data-jig-constant, and it never exports under changes. */
    var k = { label: d.label, hint: d.formula + " · pin to override", min: d.min, max: d.max, step: 1 };
    orow = row($("derived"), "o" + d.target.replace(/^--/, "-"), k, false, "Reason for the " + d.label + " override");
    reason = orow.reason;
    spin(orow, k, function () { return overrides[d.target] ? overrides[d.target].to : deriveWith(values)[d.target]; },
      function (v) { remember(); overrides[d.target] = { to: v, at: at(), reason: overrides[d.target] ? overrides[d.target].reason : "" }; update(); });
    listen(orow.reset, "click", function () { remember(); delete overrides[d.target]; update(); orow.input.focus(); });
    listen(reason, "input", function () { if (overrides[d.target]) { overrides[d.target].reason = reason.value; refreshJson(); } });
    orow.target = d.target;
  });

  /* ---- the schematic: its lengths, from the host's tokens; buttonDrawing (jig.view.js) draws them ---- */
  /* A length the host resolves from its own tokens, unrounded. */
  function probeLength(expr) { probe.style.width = expr; return parseFloat(getComputedStyle(probe).width); }
  function draw(d) {
    var Z = ctx.zoom, n = ctx.fontSize, B = values["/border-width"], slot = d["--control-slot"], inset = d["--control-inset"], height = d["--control-height"], radius = Math.min(d["--radius-control"], height / 2);
    if (showBase) B = base["/border-width"];
    var sizes = { sm: d["--control-icon-sm"], md: d["--control-icon-md"], lg: d["--control-icon-lg"] };
    /* The label as the button sets it (D94): in the theme's case and tracking, measured from a DOM span that reads the same tokens. A tracked label starts indented by its tracking (the button's text-indent). */
    var cs = getComputedStyle(probeText), track = parseFloat(cs.letterSpacing) || 0, upper = cs.textTransform === "uppercase";
    probeText.textContent = ctx.label;
    var lr = document.createRange(); lr.selectNodeContents(probeText);
    var labelW = lr.getBoundingClientRect().width + track;
    /* The end-cell box model (D85, D86, D94): no padding. An end with an icon is a cell, --control-end-cell-share x H less two borders wide and the inside height tall, its glyph centred both ways;
       an empty end is two margins, or --control-end-empty-share x H when that is more, less one border (D256). Both widths are probed from the host's own tokens, as the button computes them. */
    var cellW = Math.max(0, probeLength("calc(var(--control-end-cell-share) * " + height + "px - " + 2 * B + "px)")), endW = Math.max(0, probeLength("calc(max(var(--control-end-empty-share) * " + height + "px, var(--control-text-edge)) - " + B + "px)"));
    if (linked()) endW = probeLength("var(--control-side-padding)");
    function endPart(pick, path) {
      if (linked() && pick !== "none") {
        const pad = probeLength("var(--control-icon-padding)"), gap = probeLength("var(--control-part-gap)");
        return { kind: "cell", width: pad + sizes[pick] + gap, icon: { name: "icon-" + pick, size: sizes[pick], path, offset: path === BELL ? pad : gap } };
      }
      return pick === "none" ? { kind: "end", width: endW } : { kind: "cell", width: cellW, icon: { name: "icon-" + pick, size: Math.min(sizes[pick], cellW), path: path } }; }
    /* A button is never narrower than it is tall (D256): between two empty ends a short label is centred, so each end takes half of what is left. */
    if (ctx.leading === "none" && ctx.trailing === "none") endW = Math.max(endW, (height - 2 * B - labelW) / 2);
    /* Built in a fragment and swapped in whole: the last drawing's effects stop first. */
    if (sheetStop) sheetStop();
    var from = document.createDocumentFragment();
    sheetStop = mount(buttonDrawing({ zoom: Z, text: n, label: ctx.label, labelWidth: labelW, track: track, upper: upper, height: height, radius: radius, border: B, inset: inset, slot: slot,
      ends: [endPart(ctx.leading, BELL), endPart(ctx.trailing, PLUS)] }), from);
    $("sheet").replaceChildren(from.firstElementChild);
  }

  /* ---- update everything from state ---- */
  function checkList(el, results, extra) {
    fill(el, h(StateLines, { lines: results.map(function (r) {
      return { state: r.failure ? "fail" : "pass", text: (r.failure ? "Fails: " : "Holds: ") + r.id + " " + r.text + (r.failure ? ". Now " + r.failure + "." : "") };
    }).concat(extra.map(function (n) { return { state: "note", text: "Note: " + n }; })) }));
  }
  var plural = function (n, word) { return n + " " + word + (n === 1 ? "" : "s"); };
  function pressed(groupId, v) { Array.prototype.forEach.call($(groupId).querySelectorAll("ui-button"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-v") === v)); }); }
  function refreshJson() { $("json").textContent = JSON.stringify(changeSet(), null, 2); }
  function update() {
    applyContext();
    var snap = snapshot(), set = changeSet(snap), pinned = {};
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
      var r = rows[k.path], changed = isChange(k.path);
      show(r.input, values[k.path]); r.range.value = values[k.path];
      r.was.hidden = !changed; r.text.textContent = "was " + base[k.path] + ", now " + values[k.path];
    });
    DERIVED.forEach(function (d) {
      var moved = snap.dv[d.target] !== snap.baseDv[d.target];
      var u = d.unit || " px"; if (lineEls[d.target] && LINE_OF[d.target]) lineEls[d.target].textContent = "= " + fmtLine(LL[LINE_OF[d.target]]) + (d.target === "--radius-control" || d.target === "--control-margin" || d.target === "--control-inset" ? " (before its floor or cap)" : "");
      if (!d.override) {
        const formula = lineEls[d.target].previousElementSibling;
        formula.textContent = linked() ? "Linked · " + d.target : d.formula;
        reads[d.target].text.value = snap.dv[d.target] + u; reads[d.target].was.value = moved ? snap.baseDv[d.target] + u : ""; return; }
      var o = pinned[d.target];
      show(orow.input, o ? o.to : snap.dv[d.target]); orow.was.hidden = !o; reason.hidden = !o;
      orow.text.textContent = o ? "formula " + o.from + ", pinned " + o.to : "";
      var why = o ? overrides[d.target].reason : ""; if (reason.value !== why) reason.value = why;
    });

    /* canvas */
    $("viewing").textContent = "Viewing " + at() + (showBase ? " · showing the base, not your edits" : "");
    heroState.leading.value = ctx.leading; heroState.trailing.value = ctx.trailing; heroState.label.value = ctx.label;
    var live = {}; DERIVED.forEach(function (d) { live[d.target] = measure(d); });
    showProfile();
    draw(live);
    var px = function (t) { return live[t] + " px"; };
    var gr = function (key) { return r3(LL[key].a) + " px"; };
    [
      ["0 · Control", px("--control-margin"), px("--control-gutter") + " inside, " + px("--control-row-gap") + " between controls", px("--radius-control"), "margin " + gr("M") + ", height " + gr("H")],
      ["1 · Field", "none", px("--levels-field-gap"), "none", gr("fieldGap")],
      ["2 · Group", "none", px("--levels-group-gap"), "none", gr("groupGap")],
      ["3 · Card", px("--levels-surface-padding"), px("--levels-surface-padding"), px("--radius-surface"), gr("card")],
      ["3 · Dialog", px("--levels-dialog-padding"), px("--levels-surface-padding"), px("--radius-dialog"), gr("dialog")],
      ["4 · Sidebar", px("--levels-region-padding"), px("--levels-region-padding") + " rail to list", "none", gr("region")],
      ["5 · Page (content area)", px("--page-margin"), px("--page-margin") + " between surfaces", "none", gr("page")]
    ].forEach(function (r, i) { for (var c = 0; c < 4; c++) levelCells[i][c].value = r[c + 1]; });
    /* Type showcase: size and line height as the browser computed them. */
    Array.prototype.forEach.call(document.querySelectorAll("#type-rows [data-ty]"), function (el) {
      var cs = getComputedStyle(el); el.nextElementSibling.textContent = round(parseFloat(cs.fontSize)) + " on " + round(parseFloat(cs.lineHeight));
    });
    Array.prototype.forEach.call(document.querySelectorAll("#type-rows [data-line]"), function (td) { td.textContent = fmtLine(LL[td.getAttribute("data-line")]); });
    /* Tier showcase: the spacing each tier ends up with. */
    ["product", "content", "brand"].forEach(function (id) {
      if (id !== ctx.tier) return;
      var box = $("tier-" + id), card = box.querySelector("ui-card"), cs = getComputedStyle(card), t = parseFloat(getComputedStyle(box).getPropertyValue("--tiers-base"));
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
    checkList($("cross"), [], linked() ? ["Linked lengths are proportional to local text. Fractions are preserved."] : crossings(values));
    solve();
    if ($("note").value !== note) $("note").value = note;
    var failing = set.checks.contract.failures.length + set.checks.proposed.failures.length;
    $("summary").textContent = (linked() ? "Linked · " : "") + plural(set.changes.length, "change") + ", " + plural(set.overrides.length, "override") + ". " + (failing ? plural(failing, "check") + " failing." : "All checks hold.");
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
    if (!$(g[0]).querySelector('ui-button[data-v="none"]')) { mount(h(NoneButton, null), $(g[0])); }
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
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { say("Copied " + what + "."); block.emit("copied"); }, fail); else fail();
  }
  listen($("copy-json"), "click", function () { copy(JSON.stringify(changeSet(), null, 2), "the change set as JSON"); });
  listen($("copy-prompt"), "click", function () { copy(promptText(), "the change set as a prompt"); });
  listen($("reset-all"), "click", function () { remember(); values = clone(base); overrides = {}; touched = {}; profile = "classic"; spacing = clone(linkedDefaults); update(); say("Reset every constant and override."); });
  function importOpen(open) { $("imp").hidden = !open; $("imp-errs").textContent = ""; if (open) $("imp-text").focus(); }
  listen($("import-open"), "click", function () { importOpen(true); });
  listen($("imp-cancel"), "click", function () { importOpen(false); more.focus(); });
  listen($("imp-apply"), "click", function () {
    var errs = importSet($("imp-text").value);
    if (!errs.length) { importOpen(false); say("Imported the change set onto the base."); more.focus(); return; }
    fill($("imp-errs"), h(PlainLines, { lines: errs }));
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
  function gotoTab(id) { showTab(id); try { if (location.hash !== "#" + ctx.tab) history.replaceState(history.state, "", location.href.split("#")[0] + "#" + ctx.tab); } catch {}   /* the whole address: in a srcdoc frame a bare "#tab" resolves against the parent page and is refused */ refreshJson(); }
  listen($("tabs"), "click", function (e) { var b = e.target.closest("ui-button[data-tab]"); if (b) gotoTab(b.getAttribute("data-tab")); });
  listen($("tabs"), "keydown", function (e) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    var i = TABS.map(function (t) { return t[0]; }).indexOf(ctx.tab), n = (i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length;
    e.preventDefault(); gotoTab(TABS[n][0]); $("tabbtn-" + TABS[n][0]).focus();
  });
  listen(window, "hashchange", function () { showTab(location.hash.replace(/^#/, "")); });
  showTab((location.hash || "").replace(/^#/, "") || "control");
  try { if (localStorage.getItem("jig-collapsed") === "1") { document.body.classList.add("jig-off"); } } catch {}

  /* ---- the panel collapses to a rail ---- */
  function showCollapsed(off) {
    document.body.classList.toggle("jig-off", off);
    var b = $("jig-collapse"); b.textContent = off ? "Show" : "Hide"; b.setAttribute("aria-expanded", String(!off)); b.setAttribute("aria-label", off ? "Show the panel" : "Hide the panel");
  }
  listen($("jig-collapse"), "click", function () {
    var off = !document.body.classList.contains("jig-off");
    showCollapsed(off);
    try { localStorage.setItem("jig-collapsed", off ? "1" : "0"); } catch {}   /* only a press writes: opening leaves storage as it was */
    update();
  });

  /* ---- the theme picker: the registry's themes, Affine first; the choice is the base the dials start from ---- */
  block.use(function () { return mount(h(Options, { items: signal(themes.map(function (t) { return { id: t.id, label: t.name }; })) }), $("c-theme").querySelector('[data-part="list"]')); });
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
  block.use(function () { return mount(h(Options, { items: signal(solveTargets.map(function (d) { return { id: d.target, label: d.label }; })) }), $("s-target").querySelector('[data-part="list"]')); });
  $("s-target").value = "--control-height";
  function solve() {
    var target = $("s-target").value, raw = $("s-value").value.trim(), goal = parseFloat(raw), wants = raw !== "" && isFinite(goal);
    if (linked()) {
      const step = ctx.fontSize / 4, H = spacing.heightSteps * step;
      const rows = [];
      function offer(name, key, need, got) {
        const residual = got - goal;
        const row = { name, bad: Math.abs(residual) > 1e-9,
          msg: "Closest " + r3(need) + " → " + r3(got) + "px · residual " + (residual > 0 ? "+" : "") + r3(residual) + "px" };
        if (spacing[key] !== need) row.apply = { label: "Apply " + name + " " + r3(need), run: () => editSpacing(key, need) };
        rows.push(row);
      }
      const nearest = (choices, unit) => choices.reduce((a, b) => Math.abs(a * unit - goal) <= Math.abs(b * unit - goal) ? a : b);
      if (wants && target === "--control-height") {
        const n = nearest(heightsInSteps, step);
        offer("Height steps", "heightSteps", n, n * step);
      } else if (wants && target === "--radius-control") {
        const units = Math.max(0, Math.min(4, goal * 8 / H));
        offer("Corner units", "radiusUnits", units, units * H / 8);
      } else if (wants && target === "--control-gutter") {
        const units = Math.max(0, Math.min(6, goal * 8 / H));
        offer("Part gap units", "partGapUnits", units, units * H / 8);
      } else if (wants && target === "--control-row-gap") {
        const ratio = nearest([0.75, 1, 1.25], 2 * step);
        offer("Layout", "layoutFactor", ratio, ratio * 2 * step);
      } else rows.push({ name: "Linked", msg: "Enter a target for height, radius, gutter or gap between controls." });
      fill($("s-out"), h(SolveRows, { rows }));
      return;
    }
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
    fill($("s-out"), h(SolveRows, { rows: out.map(function (it) {
      var row = { name: it.k.name, msg: wants ? it.msg : (it.slope > 0 ? "+" : "") + r3(it.slope) + " px per 1" + (it.k.unit || ""), bad: !!it.bad };
      if (wants && it.need !== undefined && it.need !== values[it.k.path]) row.apply = { label: "Set " + it.k.name + " to " + it.need, run: function () { setConstant(it.k.path, it.need, 0, true); } };
      return row;
    }) }));
  }
  listen($("s-out"), "click", function (e) { var b = e.target.closest("button"); if (b && b.applyNeed) b.applyNeed(); });
  listen($("s-target"), "change", solve);
  listen($("s-value"), "input", solve);
  listen($("snap"), "click", function () { ctx.snap = !ctx.snap; update(); });

  /* ---- lint a pasted table: fit each column to a line in F and list the rows that fall off it ---- */
  function lint() {
    var rowsIn = $("lint-in").value.split(/\n/).map(function (r) { return r.trim(); }).filter(Boolean).map(function (r) { return r.split(/\s*[|,;\t]\s*|\s{2,}|\s+/).filter(function (c) { return c !== ""; }); });
    var lines = [], say = function (text, state) { lines.push({ text: text, state: state }); };
    try { lintLines(rowsIn, say); } finally { fill($("lint-out"), h(StateLines, { lines: lines })); }
  }
  function lintLines(rowsIn, say) {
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
  showCollapsed(document.body.classList.contains("jig-off"));
  update(); lint();
  /* The label is measured with the page font, so redraw once it has loaded. */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (block.isConnected) update(); });
}
