// @ts-check
// The marks the kit's own controls draw: Phosphor paths (bold weight, MIT licence, phosphoricons.com), from
// @phosphor-icons/core 2.1.1 assets/bold/<name>-bold.svg, on a 256 grid. They live in the kit because a checkbox's
// tick and a select's chevron must not wait on the network.
export const CHECK = 'M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z';
/** Phosphor minus, bold (the path of minus-bold.svg): a checkbox's mark while it is indeterminate. */
export const MINUS = 'M228,128a12,12,0,0,1-12,12H40a12,12,0,0,1,0-24H216A12,12,0,0,1,228,128Z';
export const CARET_UP_DOWN = 'M184.49,167.51a12,12,0,0,1,0,17l-48,48a12,12,0,0,1-17,0l-48-48a12,12,0,0,1,17-17L128,207l39.51-39.52A12,12,0,0,1,184.49,167.51Zm-96-79L128,49l39.51,39.52a12,12,0,0,0,17-17l-48-48a12,12,0,0,0-17,0l-48,48a12,12,0,0,0,17,17Z';
/** Phosphor caret-right, bold (the path of caret-right-bold.svg, as ui-menu-item holds it). A carousel's previous control draws it mirrored, so one path serves both directions and right-to-left. */
export const CARET_RIGHT = 'M184.49,136.49l-80,80a12,12,0,0,1-17-17L159,128,87.51,56.49a12,12,0,1,1,17-17l80,80A12,12,0,0,1,184.49,136.49Z';
/** Phosphor caret-up, caret-down and dots-six-vertical, bold (the paths of their -bold.svg files). The table pattern holds them as CSS masks, a stylesheet having no import; a test holds the two copies equal. */
export const CARET_UP = 'M216.49,168.49a12,12,0,0,1-17,0L128,97,56.49,168.49a12,12,0,0,1-17-17l80-80a12,12,0,0,1,17,0l80,80A12,12,0,0,1,216.49,168.49Z';
export const CARET_DOWN = 'M216.49,104.49l-80,80a12,12,0,0,1-17,0l-80-80a12,12,0,0,1,17-17L128,159l71.51-71.52a12,12,0,0,1,17,17Z';
export const DOTS_SIX_VERTICAL = 'M108,60A16,16,0,1,1,92,44,16,16,0,0,1,108,60Zm56,16a16,16,0,1,0-16-16A16,16,0,0,0,164,76ZM92,112a16,16,0,1,0,16,16A16,16,0,0,0,92,112Zm72,0a16,16,0,1,0,16,16A16,16,0,0,0,164,112ZM92,180a16,16,0,1,0,16,16A16,16,0,0,0,92,180Zm72,0a16,16,0,1,0,16,16A16,16,0,0,0,164,180Z';
/** Phosphor x, bold (the path of x-bold.svg): the remove glyph on a multiple ui-combobox's chips. */
export const X = 'M208.49,191.51a12,12,0,0,1-17,17L128,145,64.49,208.49a12,12,0,0,1-17-17L111,128,47.51,64.49a12,12,0,0,1,17-17L128,111l63.51-63.52a12,12,0,0,1,17,17L145,128Z';
/** Phosphor calendar-blank, bold (the path of calendar-blank-bold.svg): the date picker's button. */
export const CALENDAR = 'M208,28H188V24a12,12,0,0,0-24,0v4H92V24a12,12,0,0,0-24,0v4H48A20,20,0,0,0,28,48V208a20,20,0,0,0,20,20H208a20,20,0,0,0,20-20V48A20,20,0,0,0,208,28ZM68,52a12,12,0,0,0,24,0h72a12,12,0,0,0,24,0h16V76H52V52ZM52,204V100H204V204Z';
