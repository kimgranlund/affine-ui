# kit/patterns/

Markup and CSS patterns with no element of their own: a native element and a class (`<dialog class="dialog">`), styled by one stylesheet, sometimes with a script that drives it. Blocks, shells and pages use them; a component never does.

```
registry.ts             every pattern
<id>/<id>.css           its look: plain CSS in the cascade layer `kit`, every selector starting at its selector
<id>/<id>.manifest.ts   its contract, typed by PatternManifest (kit/manifest.ts)
```

A pattern's script, if it has one, lives in `kit/core/` (the dialog's is `kit/core/dialog.js`): the manifest's `script` names it from the root.
