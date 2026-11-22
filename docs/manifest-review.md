# The component manifest schema, read for generative UI

Recorded 2026-11-22, to act on after the headless restructure (`loop/headless-kit`) is merged: that run changes every manifest and adds per-component properties. Nothing here is built, and the proposed shape is not agreed field by field.

"Generative UI" here means a model or a program that picks components, composes markup from the manifests, and has its output validated.

## What already works

- The contract is true: `npm run check` compares each manifest with its class and stylesheet on props, defaults, tokens and tag, and with the live element in three engines.
- Markup is the API, so a generator emits HTML and nothing else has to stay in step.
- A part says who writes it (`by`), so a generator knows what not to emit.
- `level` gives a coarse grammar: part, control, field, group, surface, page.

## Gaps, most important first

| Gap | What a generator hits | Evidence on 2026-11-22 |
|---|---|---|
| Composition is prose | It cannot know, and nothing can verify, what may go inside what | `children[].what` reads "One form control", "ui-option elements, at any depth". No accepted tags, no count, no "must sit inside" for `ui-option` or `ui-radio` |
| No selection guidance | It cannot choose between select, radio group, switch and checkbox | `summary` says what a thing is, never when to use it or what to use instead |
| Use and specification are mixed | The context it reads is mostly implementation timing | The select manifest is 10 KB, the 18 together about 54 KB; most of the select's notes are behaviour detail for implementers |
| Props carry no meaning | It cannot tell human text from identifiers, or required from optional | `type: "string"` covers `label`, `name` and `value`; enum values have no per-value meaning |
| The example is unchecked and single | One happy path, and nothing proves it valid | `scripts/check.mjs` never reads `example`; no state variants, no counter-examples |
| Events have no payload | It cannot wire an action to a value | `{ name, when }` only; how to read the value is in notes |
| Accessibility rules are sentences | "An icon-only button needs `aria-label`" cannot be enforced on generated markup | `a11y.name` is free text |
| States are bare strings | It cannot render every state for a preview | No meaning, and no way to reach each one |
| No run-time form | A browser-side or tool-side generator cannot load it | The registry is TypeScript importing TypeScript; no JSON catalog, schema version or stability flag |

## Proposed shape

Keep every existing field, and add structure where prose is doing a grammar's job.

```ts
type Child = {
  part: string; by: 'author' | 'element'; what: string;
  accepts?: string[];            // tags or levels: ['ui-option'], ['level:control']
  count?: 'one' | 'optional' | 'many';
};

type ComponentManifest = {
  // …existing fields…
  use: string;                   // when to choose it
  avoid?: { when: string; instead: string; why: string }[];   // see Negative examples
  within?: string[];             // ['ui-select > [data-part=list]'] for ui-option
  props: (Prop & { role?: 'content' | 'id' | 'state' | 'config'; required?: boolean;
                   valueNotes?: Record<string, string> })[];
  events: { name: string; when: string; detail?: string; value?: string }[];
  states: { name: string; means: string; reach: string }[];
  examples: { title: string; markup: string }[];
  rules: { id: string; text: string }[];                      // short and checkable
  counterExamples?: { title: string; markup: string; breaks: string; fix: string }[];
  behaviour: string[];           // today's long notes, for implementers and reviewers
  status: 'stable' | 'experimental';
};
```

## Negative examples

Added 2026-11-22. Three different things, kept in different places.

**Choosing the wrong component.** "Use link text, not a button" is a decision between several things, and one answer is not a kit component: the kit has no link element, so the answer is the page's own `<a>`. One kit-level table states each choice once, and a manifest's `avoid` points at it. `use` may name a native element, a recipe or a block.

```ts
// kit/choices.ts
{ question: 'The person clicks it. What happens?',
  options: [
    { when: 'They go somewhere: another page, a section, a file',  use: 'a native <a href>' },
    { when: 'Something happens here: submit, open, toggle, delete', use: 'ui-button' },
  ] }

// button.manifest.ts
avoid: [{ when: 'It navigates', instead: 'a native <a href>', why: 'A link can be opened in a new tab, copied and announced as a link.' }]
```

Other choices to state: one of a few visible options is `ui-radio-group`, one of many is `ui-select`; on or off applied at once is `ui-switch`, applied on submit is `ui-checkbox`; a stepped quantity is `ui-number`, an identifier made of digits is `ui-input`; a field always has a label (`layout="hidden"`, never a placeholder in its place).

**Writing invalid markup.** A counter-example is plausible markup that breaks a rule. It names the rule and carries its fix.

```ts
counterExamples: [{
  title: 'An icon button with no name',
  markup: '<ui-button><ui-icon name="trash"></ui-icon></ui-button>',
  breaks: 'icon-only-needs-name',
  fix:    '<ui-button aria-label="Delete"><ui-icon name="trash"></ui-icon></ui-button>',
}]
```

`check` then requires that the validator rejects the markup for exactly that rule and accepts the fix. Every counter-example is a negative control, and a rule that no counter-example can trip is a rule nothing enforces.

**What a model is shown.** Wrong markup in a prompt can prime a model to reproduce it. Selection negatives go in the catalog a model reads, phrased as a condition and the right answer, with no wrong markup to copy. Markup counter-examples stay out of the default catalog: they feed the validator and the tests, and when generated markup fails validation the matching counter-example, its reason and its fix are what is sent back as the correction.

## What it buys

- **A validator.** With `accepts`, `count` and `within`, `check` can parse every example and fail on a tag, attribute, enum value or nesting the manifests do not allow. The same validator checks generated markup, and the examples become tests.
- **A generated catalog.** The build can emit a JSON catalog and a compact text form without `behaviour`, `tokens`, `file` and `class`: the form a model should read.
- **One grammar for every layer.** The `regions` and `uses` decided for blocks and shells are the same idea as structured `children`, and the intrinsic elements of `kit/core/jsx.js` can be typed from the same data.

## Cautions

- The restructure adds per-component custom properties (`--button-bg`), which the schema must list. Read `kit/manifest.ts` as it is after that merge before changing it.
- A `rules` line earns its place only if the validator or a test enforces it. The no-native loop's reviews failed most often on manifest sentences that were not quite true.
