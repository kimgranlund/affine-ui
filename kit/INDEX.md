# kit/

Light-DOM web components that read the tokens. The element is the control, its children are the page's own, and its look is one CSS file. No shadow root, no dependency, no build step for the modules.

```
core/                 one file per concern; each opens with a comment that documents its whole surface: read that, not the body; what to drive before a fix to stateful behaviour is done is in `.claude/rules/`, loaded when a file under `kit/components/`, `kit/blocks/`, `kit/core/` or `kit/test/` is read (each rule's `paths:` says which)
  signals.js html.js jsx.js context.js      state and scopes; templates (jsx.js: h, For, mount, written to the DOM only through bind.js; JSX needs a compile step, which jsx-runtime.js serves a page's, D128); provide and consume
  element.js form.js change.js agent.js     UIElement and define; UIFormElement; beforechange, withSource; the agent bridge (D31)
  popup.js dismiss.js modal.js roving.js fit.js typeahead.js disclosure.js live.js   shared behaviour (D32); dialog.js, toast.js, password.js: the dialog's, the toast's and the password's pattern scripts; loader.js: `startLoader(table)` (the package's core/loader.data.js) links and imports each tag's files as it first appears, a container's items too, and, started with `{ patterns: true }` (L-461), links each pattern's stylesheet when its selector first matches (D218); a2ui.js: A2UI JSON to markup
components/registry.ts            every component; patterns/, blocks/, shells/: the layers above, each with its INDEX.md and CONTEXT.md
components/<id>/<id>.js           the class: importing it registers nothing; <id>.define.js registers its tag
components/<id>/<id>.css          its look: plain CSS on the tag, in the cascade layer kit
components/<id>/<id>.manifest.ts  its contract, typed by kit/manifest.ts
components/toggle/, text-field/   bases, not elements: UIToggleElement (checkbox, switch), UITextElement (input, number, textarea), each with a CSS file; text/ is ui-text
components/shared.js              press, tabStop; option/context.js: SelectContext (select, listbox); icon/marks.js: the kit's glyphs
choices.ts, a2ui.ts, catalog.json, catalog.md   which to use when; A2UI's 18 components mapped to Affine markup; the catalog is generated, not in git (npm run build)
test/                 suite.js (FILES) runs each <name>.test.js over harness.js; cases.js (reach cases, FROZEN); conformance.js; beforechange/
```
