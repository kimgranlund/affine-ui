// <ui-number> before and after its script (kit/test/preupgrade.js says what each list holds).
export const EXTRA = [
  { title: "A placeholder, and a unit with its own text", markup: '<ui-number unit="px" placeholder="0" aria-label="Width"></ui-number>' },
  { title: "An icon and a value", markup: '<ui-number value="12" aria-label="Size"><ui-icon name="ruler"></ui-icon></ui-number>' },
  { title: "A placeholder, with no unit", markup: '<ui-number placeholder="Any" aria-label="Width"></ui-number>' },
  { title: "Its own unit part", markup: '<ui-number value="12" unit="px" aria-label="Width"><span data-part="unit">px</span></ui-number>' },
];
