// <ui-combobox> before and after its script (kit/test/preupgrade.js says what each list holds).
export const EXTRA = [
  { title: "A value", markup: '<ui-combobox aria-label="City" value="Amsterdam" placeholder="Type a city"><div data-part="list"><ui-option>Amsterdam</ui-option></div></ui-combobox>' },
  { title: "Its own text part", markup: '<ui-combobox aria-label="City"><span data-part="text"></span><div data-part="list"><ui-option>Bern</ui-option></div></ui-combobox>' },
  { title: "Embedded", markup: '<ui-combobox embedded aria-label="City" placeholder="Type a city"><div data-part="list"><ui-option>Bern</ui-option></div></ui-combobox>' },
];
