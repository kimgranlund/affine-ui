// <ui-listbox> before and after its script (kit/test/preupgrade.js says what each list holds).
export const MOVES = [
  { title: 'example', shape: 'block', fonts: true, reason: "ui-listbox: the weight of the chosen row is read from the list's value, which a selector cannot compare (a font with no bolder face, as a Linux machine's, draws it as wide)" },
  { title: 'example', shape: 'hug', fonts: true, reason: "ui-listbox: the weight of the chosen row is read from the list's value, which a selector cannot compare (a font with no bolder face, as a Linux machine's, draws it as wide)" },
  { title: "Many may be selected, with a disabled option", shape: 'block', fonts: true, reason: "ui-listbox: its width is its widest row's at the selected weight, which the element measures (no selector can): before its script it is its rows' max-content, a few pixels narrower" },
  { title: "Many may be selected, with a disabled option", shape: 'hug', fonts: true, reason: "ui-listbox: its width is its widest row's at the selected weight, which the element measures (no selector can): before its script it is its rows' max-content, a few pixels narrower" },
  { title: "Options in groups, each named by a visible label", shape: 'block', fonts: true, reason: "ui-listbox: its width is its widest row's at the selected weight, which the element measures (no selector can): before its script it is its rows' max-content, a few pixels narrower" },
  { title: "Options in groups, each named by a visible label", shape: 'hug', fonts: true, reason: "ui-listbox: its width is its widest row's at the selected weight, which the element measures (no selector can): before its script it is its rows' max-content, a few pixels narrower" },
];
