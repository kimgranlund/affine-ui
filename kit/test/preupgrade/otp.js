// <ui-otp> before and after its script (kit/test/preupgrade.js says what each list holds).
export const EXTRA = [
  { title: 'Alone in a row of text', markup: 'Code <ui-otp aria-label="Code"></ui-otp>' },
  { title: 'Four slots', markup: '<ui-otp length="4" aria-label="Code"></ui-otp>' },
  // --pn is a channel other components write on themselves (ui-splitter, ui-slider) and it inherits: an undefined code under one must not read it.
  { title: 'Under an ancestor that writes --pn', markup: '<div style="--pn: 0.5">Code <ui-otp aria-label="Code"></ui-otp></div>' },
  { title: 'Under an ancestor that writes --pn, zoomed', markup: '<div style="--pn: 0.5; zoom: 1.5">Code <ui-otp aria-label="Code"></ui-otp></div>' },
  // Narrower than six slots: before the script as after, the code is as wide as its container (PR 58).
  { title: 'In a container narrower than its slots', markup: '<div style="width: 120px"><ui-otp aria-label="Code"></ui-otp></div>' },
];
