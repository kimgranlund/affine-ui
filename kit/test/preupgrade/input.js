// <ui-input> before and after its script (kit/test/preupgrade.js says what each list holds).
export const EXTRA = [
  { title: "A value", markup: '<ui-input value="kim@example.com" placeholder="Work email" aria-label="Email"></ui-input>' },
  { title: "Nothing in it", markup: '<ui-input aria-label="Name"></ui-input>' },
  { title: "A scheme before the text", markup: '<ui-input value="affine.dev" aria-label="Site"><span>https://</span></ui-input>' },
  { title: "An icon and a scheme", markup: '<ui-input placeholder="Site" aria-label="Site"><ui-icon name="globe"></ui-icon><span>//</span></ui-input>' },
  { title: "Two icons", markup: '<ui-input placeholder="Site" aria-label="Site"><ui-icon name="globe"></ui-icon><ui-icon name="lock"></ui-icon></ui-input>' },
  { title: "A key before the text", markup: '<ui-input placeholder="Find" aria-label="Find"><kbd>K</kbd></ui-input>' },
  { title: "A unit after its own text", markup: '<ui-input aria-label="Amount"><ui-icon name="tag"></ui-icon><span data-part="text"></span><span>EUR</span></ui-input>' },
  { title: "An icon button after its own text, named by aria-label", markup: '<ui-input aria-label="Amount"><span data-part="text"></span><ui-button size="sm" aria-label="Clear"><ui-icon name="x"></ui-icon></ui-button></ui-input>' },
  { title: "An icon button, then a key", markup: '<ui-input aria-label="Amount"><span data-part="text"></span><ui-button size="sm" aria-label="Clear"><ui-icon name="x"></ui-icon></ui-button><kbd>K</kbd></ui-input>' },
  { title: "A hidden icon", markup: '<ui-input value="12" aria-label="Amount"><ui-icon name="tag" hidden></ui-icon></ui-input>' },
  { title: "A long value in a narrow box", markup: '<ui-input style="width: 8em" value="kim.granlund.with.a.long.name@example.com" aria-label="Email"></ui-input>' },
];
