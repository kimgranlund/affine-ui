// <ui-splitter> before and after its script (kit/test/preupgrade.js says what each list holds).
export const EXTRA = [
  { title: "A share past its limits", markup: '<ui-splitter value="90" max="60" aria-label="Sidebar"><div data-part="start">Navigation</div><div data-part="end">Content</div></ui-splitter>' },
  { title: "Stacked, a narrower start", markup: '<ui-splitter orientation="vertical" value="30" aria-label="List" style="height: 20em"><div data-part="start">Navigation</div><div data-part="end">Content</div></ui-splitter>' },
];
