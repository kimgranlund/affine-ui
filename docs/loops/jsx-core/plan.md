# jsx.js built out: the plan

Status: record.

The planner's plan of 2026-12-08, as returned; the user's answers are in docs/decisions.md (D126 to D128). Layer ids in it are the planner's; the queue assigns the real ones.

I'm returning both questions and layers, as asked. Four questions are the user's. J1 to J4 stand under any answer. J5 needs a "yes" on Q3. J6 to J9 assume my recommended answers to Q1 and Q2.

**The main tension:** D125's consequence column says "the build gains a step for JSX in blocks". I recommend the opposite: blocks call `h()` directly and the kit keeps no build step. Blocks also barely make markup today. Only `kit/blocks/jig/jig.js` (about 25 `innerHTML` and `createElement` sites) and `block-index`'s caption create DOM. The composer, command, dialog, nav-menu and trigger only wire parts the author wrote.

```
GOAL      Make kit/core/jsx.js a real way to write blocks (D125): one binding core shared with html.js, JSX element
          types generated from the manifests, and the jig's drawn regions written in it.

QUESTIONS (the user's; my recommendation first)
 Q1 How a JSX block ships.
    (a) Blocks are plain .js that call h('ui-select', {...}) directly. JSX syntax is for pages that have their own
        build, through a new affine-ui/jsx-runtime export. The kit keeps no build step; serve, packagePlan and the
        manifest's `file` are unchanged.
    (b) Blocks are written as .jsx and esbuild compiles them into generated .js. This changes the root rule "no build
        step for the kit itself" and touches serve.mjs (compile on request), the test page, packagePlan's \.(js|css)
        pick, the manifest's `file`, and the layer line (which does not read .jsx today, a known gap).
        D125's consequence assumed (b).
 Q2 Which blocks are written in it.
    (a) The jig's string-built regions (dial rows, groups, readouts, hero, levels, sheet, the lint, solve and import
        lists, the theme and target options) and every new block that draws markup.
    (b) As (a), plus block-index's caption. It clones the author's nodes, so h() adds little there.
    (c) Also make the blocks that wire the author's parts (composer, command, dialog, nav-menu, trigger) draw those
        parts themselves. That breaks their contract (a page no longer writes the parts). Each would also need a
        pre-script stand-in under D91, or new MOVES entries, because it would add boxes at define.
    (d) New blocks only. Then "blocks written in it" waits for a new block, and the user should name it.
 Q3 How the types are checked, and where they live.
    (a) Add `typescript` as a devDependency (not a runtime one). The generated jsx.d.ts is build output, like the
        catalog. A check line runs it over fixtures.
    (b) No TypeScript. Then the types layer has no runnable proof and is not a step: drop J5. In the kit, props and
        children are then held only by the validator over the views (J6).
    Where they live:
    (i)  affine-ui-catalog/jsx.d.ts. The runtime package refuses any .ts (packageSetProblems, scripts/lib.mjs ~1205),
         and the manifests are in the catalog.
    (ii) Next to core/jsx.js in the runtime, through a `types` condition. That means changing that rule.
 Q4 Where html.js and jsx.js bind differently, which wins.
    Accept the J1 table below as a whole, or go row by row. Two rows change html.js for a page and go in the next news
    entry:
    - `aria-pressed=${false}` will write "false" where it now removes the attribute.
    - A keyed `repeat` will move rows with moveBefore where it now moves them by Range.

STEPS (ids come from `stack.mjs add`; here J1..J9)

 J1  One binding core
     Folder:  kit/
     Files:   kit/core/bind.js (new), kit/core/html.js, kit/core/jsx.js, kit/test/templates.test.js, kit/test/jsx.test.js
     Contract: no manifest. The contract is bind.js's header, which documents its whole surface (DOM-free helpers marked):
       attributeText(name, v) -> string | null (DOM-free): null for null, undefined or false, "" for true;
         an aria-* boolean is written as "true" or "false"
       setAttribute / setBoolean / setProperty(el, name, v): each writes only when the value differs
       listen(el, type, handler) -> stop: handler is a fn, a {handleEvent} or [fn|obj, options]; called with this = el
       bindRef(el, fn) -> cleanup | undefined: fn(el) once; a function it returns runs when the node is removed
       isLive(v, kind), read(v): a signal is live everywhere; a function is live in a text, attribute or boolean hole,
         and is a plain value in a property hole
       Region(start, end, buildHook): text node kept, a Node, any non-string iterable, nothing for null/undefined/boolean
       placeKeyed(parent, nodes, before): moveBefore where the browser has it, else insertBefore
     html.js and jsx.js write the DOM only through bind.js. Their headers say "imports signals.js and bind.js".
     The resolution table (Q4), with what changes:
       aria booleans as text            html changes (breaking for a page)
       write only when the value differs html changes (fewer mutation records; no value changes)
       repeat's mover is placeKeyed     html changes (a moved row keeps focus where moveBefore exists)
       function in a property hole      jsx changes (no users)
       ref cleanup                      jsx gains
       handleEvent and `this`           jsx gains
       non-string iterables             jsx gains
       bool:name={x}                    jsx gains (the counterpart of ?name)
       repeat and For keep their models (re-render vs build once; numeric vs signal index)
     Pick, not confirmed: no mixing (an html hole does not build a description, and the reverse).
     The idiom in a UIElement is `this.use((el) => mount(view, el))`. Checked in signals.js: a scope made inside another
     is not owned by it, so a bare mount() in connected() would not stop on disconnect. The idiom goes in jsx.js's header.
     Proof:   a matrix test "html and jsx bind alike" in templates.test.js. Each row runs through html`` + render and
              through h() + mount, and compares outerHTML and a log of listener, ref and mutation calls. Red before on the
              rows for aria, a function in a property hole, ref cleanup, handleEvent, iterables, and the mutation count
              of a re-render with nothing changed. The focus-through-reorder row of `repeat` is red in the engines that
              have moveBefore and skipped where it is missing. Existing templates and jsx tests stay green.
     Depends on: none.

 J2  The check sees the tags h() and createElement write
     Folder:  scripts/
     Files:   scripts/check.mjs (tagsWritten, ~975), scripts/CLAUDE.md
     Contract: none. tagsWritten also counts a literal first argument of h(, createElement( or createElementNS( that is a
              ui-, block- or shell- tag. Today it sees only "<ui-x" inside strings, so the jig's
              createElement("ui-input") is already unseen. Both of the jig's existing calls are in its uses, so nothing
              goes red.
     Proof:   fixtures, each red: h('ui-select') not in uses; createElement("ui-input") not in uses; a querySelector
              string is not counted (no false positive).
     Depends on: L-208 (same file), J1.

 J3  The check holds "one core"
     Folder:  scripts/
     Files:   scripts/check.mjs, scripts/CLAUDE.md
     Contract: none. A static line: the esbuild-minified code of kit/core/html.js and kit/core/jsx.js holds none of
              setAttribute( removeAttribute( toggleAttribute( addEventListener( moveBefore( insertBefore(.
     Proof:   a fixture copy that adds one is red; the real files are green.
     Depends on: J1, J2 (same file). The orchestrator may merge J2 and J3 into one layer.

 J4  JSX for pages: an automatic runtime and a package export
     Folder:  kit/
     Files:   kit/core/jsx-runtime.js (new: jsx, jsxs, Fragment over h), kit/core/jsx.js (header), kit/test/jsx.test.js,
              packages/affine-ui/package.json (exports "./jsx-runtime": "./core/jsx-runtime.js"),
              scripts/check.mjs (CORE_PUBLIC: add jsx-runtime.js with its reason; jsx.js's reason drops "no kit file does",
              which J7 would make false), kit/CLAUDE.md (edit the core listing line in place; the file is at its budget)
     Contract: the runtime package's exports gain ./jsx-runtime. jsx(tag, {children, ...p}) equals
              h(tag, p, ...[children].flat()). The `key` argument is ignored, since For takes its own key.
     Proof:   a jsx.test.js row comparing jsx() with h() (red before: the module is missing). A packages line: esbuild
              bundles one .jsx fixture through the built runtime's package.json, in classic mode (jsxFactory h) and in
              automatic mode (jsxImportSource affine-ui), with no error and core/jsx.js in the output. Red before:
              affine-ui/jsx-runtime does not resolve. Checked in the scratchpad: esbuild keeps "prop:value" and
              "on:my-event" as string keys in both modes.
     Depends on: J1, L-208 (packages/, check.mjs), J3.

 J5  Element types from the manifests        [only if Q3 = (a)]
     Folder:  scripts/
     Files:   scripts/lib.mjs (jsxTypes(); a generated row dist/packages/affine-ui-catalog/jsx.d.ts in outputs();
              it reuses L-208's prop-to-schema mapping), packages/affine-ui-catalog/package.json (exports "./jsx", files),
              package.json (devDependency typescript), scripts/check.mjs (expected set, a tsc line), scripts/CLAUDE.md
     Contract (the generated file): `declare global { namespace JSX }`, plus ambient modules affine-ui/core/jsx.js
              (h<K>(tag: K, props: Elements[K] | null, ...)) and affine-ui/jsx-runtime. One entry per tag of the
              components, blocks and shells registries; no private tags; patterns are native tags.
       - Attribute key: Prop.attribute, else the name in kebab case; none when attribute: false.
         The value attribute is the default value; the live value is prop:value.
       - Value types: boolean -> boolean, number -> number | `${number}`, string -> string, enum -> a union of its values.
         Each is wrapped as Live<T> = T | Signal<T> | (() => T).
       - prop:<name>: T | Signal<T>.
       - on:<event> for each event in the manifest's `events`, plus on:<HTMLElementEventMap key> and on<Name>.
       - Global attributes: id, class, style, hidden, title, lang, dir, role, tabindex, data-part, aria-${string},
         data-${string}, ref, children.
       - Every prop is optional (the validator's missing-prop holds `required`).
       - An unknown ui-, block- or shell- tag is an error. Native tags come from HTMLElementTagNameMap and
         SVGElementTagNameMap with an open attribute bag.
       Children are not typed by tag: TypeScript JSX cannot constrain them. The validator holds them (J6).
     Proof:   tsc --noEmit over fixtures in both JSX modes. One good file has 0 errors. Each bad file has exactly its
              error: an unknown prop on ui-select, variant="loud" on ui-button, <ui-selct>, prop:value={() => 'x'},
              on:submti on block-composer. Red before: no file.
     Depends on: L-208, J4.

 J6  A block's view: what it draws passes the validator
     Folder:  kit/blocks/
     Files:   kit/manifest.ts (LayerManifest gains `view?: string`), scripts/check.mjs (schema key, the line),
              scripts/lib.mjs (toMarkup(description), built on bind.js's attributeText), kit/blocks/CLAUDE.md
              (author step: a block that draws markup puts it in <id>.view.js), scripts/CLAUDE.md
     Contract:
       - `view`: the block's DOM-free module of what it draws. It imports only core/jsx.js, core/signals.js and
         core/bind.js. It exports examples: { title, build: () => Description }[] (not empty).
       - The view is not in catalog.json (as with `file` and `class`).
       - A block with a view has no innerHTML, outerHTML=, insertAdjacentHTML, createContextualFragment or DOMParser
         in its class or its view.
       - In Node, each example goes through toMarkup (live values read once, For built, prop: and on* skipped) and
         validate(..., {fragment: true}) with no error.
     Proof:   fixtures, each red: a view that imports element.js; an example with a wrong enum; one with an unknown part;
              a class with `view` that keeps innerHTML. No block has a view yet, so the fixtures are the proof.
     Depends on: J5 if it is built, else J4.

 J7  The jig's dial rows and groups in h()      [Q1 = (a), Q2 = (a) or (b)]
     Folder:  kit/blocks/
     Files:   kit/blocks/jig/jig.js (~640-680), kit/blocks/jig/jig.view.js (new), kit/test/block-jig.test.js
     Contract: the manifest is unchanged (no `view` yet). Rows, groups, the "Fine tuning" disclosure and the readout
              lines are built by view functions. Same DOM, attribute for attribute.
     Proof:   the existing block-jig tests stay green. A new test diffs outerHTML of the constants panel before and after
              with a pinned snapshot (red if any attribute moves). A readout's <output> text node keeps its identity
              across a dial move; red before, because the old code sets innerHTML at ~836.
     Depends on: J6.

 J8  The jig's hero, levels and sheet in h()
     Files:   jig.js (~788-900), jig.view.js, block-jig.test.js
     Proof:   the same pattern: the hero's label node keeps its identity across a label edit (red before: innerHTML at ~845);
              the schematic tests stay green.
     Depends on: J7 (same files).

 J9  The jig's lists and options in h(); the jig declares its view
     Files:   jig.js (~943-1035, 978, 990), jig.view.js, kit/blocks/jig/jig.manifest.ts (view: "jig.view.js"),
              block-jig.test.js
     Contract: the manifest gains `view`. J6's line then refuses any innerHTML left. Red before: with `view` set and
              one innerHTML left, the line fails.
     Proof:   J6's line green on the jig's examples (one per region); the theme and target options keep their
              ui-option nodes when the list is rebuilt with the same ids.
     Depends on: J8.

 If Q1 = (b), J4 becomes "serve.mjs, the test page and the build compile .jsx" and J6's `view` is a .jsx file. The layer
 line must learn .jsx first: one more layer before J6, in scripts/.
 If Q2 = (c), each wiring block is its own layer after L-216, with preupgrade stand-ins. I would re-plan those after the answer.

PARALLEL  Only J1 can run beside others: beside L-208 and the active L-216 (L-216 covers
          kit/components/button, kit/blocks/composer and their tests; J1 shares no path with either).
          J2 to J6 all touch scripts/check.mjs and run one after another, after L-208. J7 to J9 run one after another
          (same files).

RISKS
- J1 changes html.js under UIElement.render and demo/demo.js. A missed difference shows on the demo, not in jsx tests. Run
  the full suite and agent-demo. moveBefore is missing in some engines, so the focus row cannot be red there.
- `toMarkup` in J6 must follow bind.js's rules (it imports attributeText), or the validator checks a string the DOM
  never holds.
- J5: whether ambient `declare module 'affine-ui/jsx-runtime'` in a second package types automatic mode is untested
  until the tsc fixture runs both modes. TypeScript's size in devDependencies; the root rule "No TypeScript outside the
  manifests" (Q3).
- The jig (1,068 lines, ES5, many schematic and theme check lines) is the riskiest user. Its innerHTML sites are kept
  byte for byte by snapshot. Touches the STATE known gap "a read in a script is not seen: block-jig reads three tokens
  in inline styles".
- STATE's paragraph "kit/core/jsx.js is a file and its tests" and the CORE_PUBLIC reason become false in stages: J4 for
  the reason, J7 for "no page or block uses it". The orchestrator updates STATE at each.
- The working tree is dirty with L-216 (composer, button). No layer here touches those paths. Anything in Q2 (c) waits
  for it.
```

Files the plan rests on:
- /Users/kimba/Projects/affine-ui/kit/core/jsx.js
- /Users/kimba/Projects/affine-ui/kit/core/html.js
- /Users/kimba/Projects/affine-ui/kit/core/signals.js (`scope()`, line 233)
- /Users/kimba/Projects/affine-ui/kit/core/element.js (`render`, `use`)
- /Users/kimba/Projects/affine-ui/scripts/lib.mjs (`packagePlan` ~1137, `packageSetProblems` ~1198)
- /Users/kimba/Projects/affine-ui/scripts/check.mjs (`tagsWritten` ~975, `CORE_PUBLIC` ~2105)
- /Users/kimba/Projects/affine-ui/docs/loops/stack/L-208-agent-facing-packages-a-prompt-sized-ind/brief.md
- /Users/kimba/Projects/affine-ui/kit/blocks/jig/jig.js
