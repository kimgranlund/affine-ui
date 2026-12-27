/** Every component of the kit. Add a component here when you add its folder; `npm run check` fails on a folder that is missing. */
import iconManifest from './icon/icon.manifest.ts';
import buttonManifest from './button/button.manifest.ts';
import fieldManifest from './field/field.manifest.ts';
import fieldGroupManifest from './field-group/field-group.manifest.ts';
import inputManifest from './input/input.manifest.ts';
import selectManifest from './select/select.manifest.ts';
import optionManifest from './option/option.manifest.ts';
import numberManifest from './number/number.manifest.ts';
import textareaManifest from './textarea/textarea.manifest.ts';
import sliderManifest from './slider/slider.manifest.ts';
import checkboxManifest from './checkbox/checkbox.manifest.ts';
import switchManifest from './switch/switch.manifest.ts';
import radioGroupManifest from './radio-group/radio-group.manifest.ts';
import radioManifest from './radio/radio.manifest.ts';
import stackManifest from './stack/stack.manifest.ts';
import cardManifest from './card/card.manifest.ts';
import joinManifest from './join/join.manifest.ts';
import tierManifest from './tier/tier.manifest.ts';

// overlays: imports begin
import popoverManifest from './popover/popover.manifest.ts';
import tooltipManifest from './tooltip/tooltip.manifest.ts';
import hoverCardManifest from './hover-card/hover-card.manifest.ts';
// overlays: imports end

// menus: imports begin
import menuManifest from './menu/menu.manifest.ts';
import menuItemManifest from './menu-item/menu-item.manifest.ts';
import contextMenuManifest from './context-menu/context-menu.manifest.ts';
import menubarManifest from './menubar/menubar.manifest.ts';
// menus: imports end

// disclosure-views: imports begin
import disclosureManifest from './disclosure/disclosure.manifest.ts';
import accordionManifest from './accordion/accordion.manifest.ts';
import tabsManifest from './tabs/tabs.manifest.ts';
import tabManifest from './tab/tab.manifest.ts';
import tabPanelManifest from './tab-panel/tab-panel.manifest.ts';
import carouselManifest from './carousel/carousel.manifest.ts';
// disclosure-views: imports end

// lists-pickers: imports begin
import listboxManifest from './listbox/listbox.manifest.ts';
import comboboxManifest from './combobox/combobox.manifest.ts';
import toggleGroupManifest from './toggle-group/toggle-group.manifest.ts';
import toolbarManifest from './toolbar/toolbar.manifest.ts';
import calendarManifest from './calendar/calendar.manifest.ts';
import otpManifest from './otp/otp.manifest.ts';
import datePickerManifest from './date-picker/date-picker.manifest.ts';
// lists-pickers: imports end

// structures: imports begin
import treeManifest from './tree/tree.manifest.ts';
import treeItemManifest from './tree-item/tree-item.manifest.ts';
import gridManifest from './grid/grid.manifest.ts';
import treegridManifest from './treegrid/treegrid.manifest.ts';
// structures: imports end

// displays: imports begin
import avatarManifest from './avatar/avatar.manifest.ts';
import progressManifest from './progress/progress.manifest.ts';
import splitterManifest from './splitter/splitter.manifest.ts';
// displays: imports end

// parity-rest: imports begin
import spinnerManifest from './spinner/spinner.manifest.ts';
import uploadManifest from './upload/upload.manifest.ts';
// parity-rest: imports end

// a2ui: imports begin
import listManifest from './list/list.manifest.ts';
import imageManifest from './image/image.manifest.ts';
import checkboxGroupManifest from './checkbox-group/checkbox-group.manifest.ts';
import textManifest from './text/text.manifest.ts';
// a2ui: imports end

// locale: imports begin
import localeManifest from './locale/locale.manifest.ts';
// locale: imports end

export const components = [
  iconManifest,
  buttonManifest,
  fieldManifest,
  fieldGroupManifest,
  inputManifest,
  selectManifest,
  optionManifest,
  numberManifest,
  textareaManifest,
  sliderManifest,
  checkboxManifest,
  switchManifest,
  radioGroupManifest,
  radioManifest,
  stackManifest,
  cardManifest,
  joinManifest,
  tierManifest,

  // One section per lane of the parity goal (docs/loops/parity/plan.md): a lane writes only between its own two lines, so lanes never touch.
  // overlays: begin
  popoverManifest,
  tooltipManifest,
  hoverCardManifest,
  // overlays: end

  // menus: begin
  menuManifest,
  menuItemManifest,
  contextMenuManifest,
  menubarManifest,
  // menus: end

  // disclosure-views: begin
  disclosureManifest,
  accordionManifest,
  tabsManifest,
  tabManifest,
  tabPanelManifest,
  carouselManifest,
  // disclosure-views: end

  // lists-pickers: begin
  listboxManifest,
  comboboxManifest,
  toggleGroupManifest,
  toolbarManifest,
  calendarManifest,
  otpManifest,
  datePickerManifest,
  // lists-pickers: end

  // structures: begin
  treeManifest,
  treeItemManifest,
  gridManifest,
  treegridManifest,
  // structures: end

  // displays: begin
  avatarManifest,
  progressManifest,
  splitterManifest,
  // displays: end

  // parity-rest: begin
  spinnerManifest,
  uploadManifest,
  // parity-rest: end

  // a2ui: begin
  listManifest,
  imageManifest,
  checkboxGroupManifest,
  textManifest,
  // a2ui: end

  // locale: begin
  localeManifest,
  // locale: end

];

export default components;
