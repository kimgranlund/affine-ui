// <ui-avatar> before and after its script (kit/test/preupgrade.js says what each list holds).
export const EXTRA = [
  { title: 'A hidden fallback', markup: '<ui-avatar aria-label="Kim"><span data-part="fallback" hidden>K</span></ui-avatar>' },
  { title: 'A picture and a fallback', markup: '<ui-avatar aria-label="Kim"><img data-part="image" alt="" src="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%278%27 height=%278%27/%3E"><span data-part="fallback">KB</span></ui-avatar>' },
];
