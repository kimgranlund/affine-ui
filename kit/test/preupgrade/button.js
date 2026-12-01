// <ui-button> before and after its script (kit/test/preupgrade.js says what each list holds).
export const EXTRA = [
  { title: "Text, then an icon", markup: "<ui-button>Next<ui-icon name=\"arrow-right\"></ui-icon></ui-button>" },
  { title: "An icon and text, spaced", markup: "<ui-button>\n  <ui-icon name=\"plus\"></ui-icon>\n  Add a row\n</ui-button>" },
  { title: "An icon at each end", markup: "<ui-button><ui-icon name=\"plus\"></ui-icon>Add<ui-icon name=\"caret-down\"></ui-icon></ui-button>" },
  { title: "An icon, then a label element", markup: "<ui-button><ui-icon name=\"plus\"></ui-icon> <span>Add <b>one</b></span></ui-button>" },
  { title: "A label element, then an icon", markup: "<ui-button><span>Sort by</span> <ui-icon name=\"caret-down\"></ui-icon></ui-button>" },
  { title: "An icon before a label element, in a set width", markup: "<ui-button style=\"width: 12em\"><ui-icon name=\"plus\"></ui-icon><span>Add</span></ui-button>" },
  { title: "An icon button, named by aria-labelledby", markup: "<ui-button aria-labelledby=\"pre-name\"><ui-icon name=\"plus\"></ui-icon></ui-button>" },
  { title: "An icon hidden", markup: "<ui-button><ui-icon name=\"plus\" hidden></ui-icon>Add</ui-button>" },
  { title: "An icon between two words", markup: "<ui-button>From <ui-icon name=\"plus\"></ui-icon> to</ui-button>" },
  { title: "A tracked label and an icon", markup: "<ui-button style=\"--button-letter-spacing: 1px\"><ui-icon name=\"plus\"></ui-icon>Add</ui-button>" },
  { title: "Small: text, then an icon", markup: "<ui-button size=\"sm\">Next<ui-icon name=\"arrow-right\"></ui-icon></ui-button>" },
  { title: "Small: an icon and text, spaced", markup: "<ui-button size=\"sm\">\n  <ui-icon name=\"plus\"></ui-icon>\n  Add a row\n</ui-button>" },
  { title: "Small: an icon at each end", markup: "<ui-button size=\"sm\"><ui-icon name=\"plus\"></ui-icon>Add<ui-icon name=\"caret-down\"></ui-icon></ui-button>" },
  { title: "Small: an icon, then a label element", markup: "<ui-button size=\"sm\"><ui-icon name=\"plus\"></ui-icon> <span>Add <b>one</b></span></ui-button>" },
  { title: "Small: a label element, then an icon", markup: "<ui-button size=\"sm\"><span>Sort by</span> <ui-icon name=\"caret-down\"></ui-icon></ui-button>" },
  { title: "Small: an icon before a label element, in a set width", markup: "<ui-button size=\"sm\" style=\"width: 12em\"><ui-icon name=\"plus\"></ui-icon><span>Add</span></ui-button>" },
  { title: "Small: an icon button, named by aria-labelledby", markup: "<ui-button size=\"sm\" aria-labelledby=\"pre-name\"><ui-icon name=\"plus\"></ui-icon></ui-button>" },
];
const SIDE = "ui-button: which side of its one icon the text is on no selector sees: the icon and the text are centred in the box they will have until the script runs";
const MID = "ui-button: an icon between two texts is taken for one at an end, since no selector sees text: the box is the space of a wider icon cell and a narrower end until the script runs";
export const MOVES = [
  { title: "An icon between two words", shape: 'block', reason: MID },
  { title: "An icon between two words", shape: 'hug', reason: MID },
  { title: "example", shape: 'block', inside: 'ui-button', reason: SIDE },
  { title: "example", shape: 'hug', inside: 'ui-button', reason: SIDE },
  { title: "Text, then an icon", shape: 'block', inside: 'ui-button', reason: SIDE },
  { title: "Text, then an icon", shape: 'hug', inside: 'ui-button', reason: SIDE },
  { title: "An icon and text, spaced", shape: 'block', inside: 'ui-button', reason: SIDE },
  { title: "An icon and text, spaced", shape: 'hug', inside: 'ui-button', reason: SIDE },
  { title: "A tracked label and an icon", shape: 'block', inside: 'ui-button', reason: SIDE },
  { title: "A tracked label and an icon", shape: 'hug', inside: 'ui-button', reason: SIDE },
  { title: "Small: text, then an icon", shape: 'block', inside: 'ui-button', reason: SIDE },
  { title: "Small: text, then an icon", shape: 'hug', inside: 'ui-button', reason: SIDE },
  { title: "Small: an icon and text, spaced", shape: 'block', inside: 'ui-button', reason: SIDE },
  { title: "Small: an icon and text, spaced", shape: 'hug', inside: 'ui-button', reason: SIDE },
];
