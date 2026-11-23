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
// overlays: imports end

// menus: imports begin
import menuManifest from './menu/menu.manifest.ts';
import menuItemManifest from './menu-item/menu-item.manifest.ts';
// menus: imports end

// disclosure-views: imports begin
// disclosure-views: imports end

// lists-pickers: imports begin
// lists-pickers: imports end

// structures: imports begin
// structures: imports end

// displays: imports begin
// displays: imports end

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
  // overlays: end

  // menus: begin
  menuManifest,
  menuItemManifest,
  // menus: end

  // disclosure-views: begin
  // disclosure-views: end

  // lists-pickers: begin
  // lists-pickers: end

  // structures: begin
  // structures: end

  // displays: begin
  // displays: end

];

export default components;
