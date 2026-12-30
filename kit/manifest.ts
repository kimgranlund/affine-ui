/**
 * The shape of a manifest: a component's (kit/components/<id>/<id>.manifest.ts, and a block's or shell's private one), a pattern's, a block's and a shell's.
 * A manifest is the component's contract with its users: read it instead of the source to use a component.
 * A component is a light-DOM custom element: the element is the control, its children are the author's, and its
 * look is the CSS file beside it.
 * `npm run check` fails if a manifest disagrees with its class or its stylesheet on props, defaults, tokens, properties or the tag.
 */
import type { ContainerLevel, Decisions } from '../tokens/manifest.ts';
/**
 * The schema (docs/decisions.md D30, docs/loops/manifest-schema/plan.md). Every component manifest holds `kinds`, `use`, `status`, `behaviour`, `effects`, `rules`, `examples`,
 * at least one counter-example, a `purpose` on every prop and object `states`; `level`, `notes` and any key not in this file fail `npm run check`.
 * `npm run validate` checks markup against these fields; `npm run build` writes them, without `behaviour`, `decisions`, `tokens`, `properties`, `file`, `class` or `view`, to kit/catalog.json and kit/catalog.md.
 */
/** What a component can be. Adding one is asked of the user. */
export const KINDS = ['form-control', 'action', 'icon', 'option', 'field', 'group', 'surface', 'part', 'control', 'page'] as const;
export type Kind = (typeof KINDS)[number];
/**
 * The envelope: the fields every layer's manifest may share. Wherever a manifest of any layer (component, pattern, block, shell, private component) carries one of these, it has the component's shape.
 * No field moves between the types below; `npm run check` holds each pattern, block, shell and private manifest to its type's keys and these shapes (layerSchemaProblems in scripts/check/schema.mjs).
 */
export const ENVELOPE = ['id', 'summary', 'status', 'use', 'avoid', 'a11y', 'example', 'examples', 'rules', 'counterExamples'] as const;

/** The types a prop may have. `files` is a list of File (a frozen array, as `ui-upload`'s `value`): it exists only as a property, so `attribute` is false (`npm run check` holds it), and the generated types read it as `readonly File[]`. */
export const PROP_TYPES = ['boolean', 'string', 'number', 'enum', 'files'] as const;

export type Prop = {
  /** The property name. The attribute is the same name in kebab case. */
  name: string;
  type: (typeof PROP_TYPES)[number];
  default: boolean | string | number;
  /** For an enum: the values it accepts. Anything else reads as the default. */
  values?: string[];
  /** The attribute that carries it, when not the kebab-case name: a string for another name, false for a property only. */
  attribute?: string | false;
  note?: string;
  /** What its value is: text a person reads (content), a key or identifier (id), a state the person or the page changes (state), or a setting of the look or behaviour (config). Required on the schema. */
  purpose?: 'content' | 'id' | 'state' | 'config';
  /** Markup without it is an error (`missing-prop`). Set only where the element cannot work without it. */
  required?: boolean;
  /** For an enum, on the schema: what each value means, keyed by every value in `values` and no other. */
  valueNotes?: Record<string, string>;
};

/**
 * One part of what is inside. part "" is the unmarked children; any other is a child marked data-part="<part>".
 * `accepts` (on the schema): what may sit directly inside it (inside the element for part "", inside the part element for a named part): kinds, `text`
 * (text, and the phrasing tags abbr b bdi bdo br cite code data dfn em i kbd mark q s samp small span strong sub sup time u var wbr), or native tags; never a ui- tag. Left out, anything is accepted.
 * Content it does not accept is an error when interactive, advice otherwise. `count` counts what `accepts` matches (default many); `order` puts it first or last among the significant children.
 * `repeats: true`: an element may hold several of this named part (a field's message, one a rule); without it a second is an error (part-twice).
 */
export type Child = {
  part: string;
  by: 'author' | 'element';
  what: string;
  accepts?: string[];
  count?: 'one' | 'optional' | 'many';
  order?: 'first' | 'last' | 'any';
  repeats?: true;
  /** The element a page writes for it, where its stylesheet reads the tag and no data-part: `header` (shell-app). A shell's or block's; the site and the Markdown files name the element, not an attribute. */
  tag?: string;
};

/**
 * A custom state: style with ui-<id>:state(name). On the schema each is an object; every :state() a kit stylesheet puts on the tag must be one.
 * `drive`: how the reach lines (kit/test/cases.js) put the root in it when cases.js has no driver of its own: `keys`, pressed after a Tab into
 * the case (or after focusing `start`, a selector in the case), or `attrs`, set on the root. The claim is `:state(<name>)` on the root.
 */
export type State = { name: string; means: string; reach: string; drive?: { keys: string[]; start?: string } | { attrs: Record<string, string> } };

/**
 * One row of a keymap, run by `npm run check` in three engines (kit/test/conformance.js) on a fresh mount with trusted keys.
 * `says`: one line of `a11y.keys`, word for word, that the row proves. `markup`: what to mount (default the manifest's `example`).
 * `start`: a selector in the mount to focus, or 'tab' (Tab into the mount from a stop before it). `before`: keys pressed first, not judged.
 * `keys`: the keys under test, each a Playwright key name (`ArrowDown`, `Shift+Tab`, `a`). Then `expect`, judged after the keys:
 *   focus    a selector the focused element matches, or 'next' (focus left the mount forwards);
 *   active   a selector: exactly the elements in the mount that match :state(active);
 *   attrs    { selector: { attribute: value, or null for absent } }: every element that matches;
 *   states   { name: bool } for :state(name) on the root, or { selector: bool }, a selector with a colon, matched in the mount;
 *   changes  how many `change` events the root and what is inside it fired during `keys`.
 * A row whose whole `expect` already holds before `keys` fails: it proves nothing. Every row runs again with `disabled` on the root
 * (when the component has that prop): then nothing may change, open or fire.
 */
export type KeyRow = {
  says: string;
  markup?: string;
  start: string;
  before?: string[];
  keys: string[];
  expect: { focus?: string; active?: string; attrs?: Record<string, Record<string, string | null>>; states?: Record<string, boolean>; changes?: number };
};

/**
 * What assistive technology meets. `apgPattern`, `tabStops` and `keymap` are required on a component whose role is interactive, except the 18
 * of FROZEN in kit/test/cases.js (a list that may only shrink): the APG pattern page it follows, the Tab stops inside its `example`, and
 * a row for every line of `keys`.
 */
export type A11y = {
  role: string | null;
  name: string;
  keys: string[];
  /** The WAI-ARIA APG pattern page, https://www.w3.org/WAI/ARIA/apg/patterns/<name>/, or null for a role no pattern covers. */
  apgPattern?: { name: string; url: string } | null;
  tabStops?: number;
  keymap?: KeyRow[];
};

/** A rule the validator implements (scripts/validate.mjs, RULES), by id, and its sentence. Each must be tripped by one of the manifest's counter-examples, on a component and on a layer that lists it. */
export type Rule = { id: string; text: string };

/** Plausible markup that breaks one rule (a named rule's id or a built-in error id), and its fix. As documents: the markup fails with exactly [breaks], the fix with nothing. */
export type CounterExample = { title: string; markup: string; breaks: string; fix: string };

export type ComponentManifest = {
  /** The folder name and the file stem. */
  id: string;
  /** The custom element name: ui-<id>; a block's or shell's private component is <block|shell>-<owner>-<id> (shell-app-sidebar). */
  tag: string;
  class: string;
  /** What it grows from. UIToggleElement is kit/components/toggle, UITextElement is kit/components/text-field. */
  base: 'UIElement' | 'UIFormElement' | 'UIToggleElement' | 'UITextElement';
  /** The class. Importing it registers nothing; `<id>.define.js` beside it registers the tag. */
  file: string;
  /** Its stylesheet, beside the class. A page links it, after its base's file. */
  css: string;
  /**
   * What it can be. What it can be: `form-control` exactly when the base is UIFormElement, UITextElement or UIToggleElement.
   * Layout-only (a page's own native control may sit in it): `field`, `group`, `surface` or `page`, and none of `control`, `form-control`, `part` or `option`.
   */
  kinds: Kind[];
  summary: string;
  /** When to choose it. It may name a native element, a pattern or a block. */
  use: string;
  /** When to choose something else: `instead` is, word for word, the `use` of an option of a choice in kit/choices.ts that also has an option for this tag. */
  avoid?: { when: string; instead: string; why: string }[];
  status: 'stable' | 'experimental';
  /**
   * What it needs at run time beyond its own files (D217): each external host a shipped file of its folder fetches from, and what for. `npm run check` holds the hosts to the `https://` addresses
   * those files name (comments stripped), both ways. The index and the catalog carry it, so an agent knows before it uses the part that a strict CSP or no network breaks it. Optional.
   */
  requires?: { network: { host: string; what: string }[] };
  /** The kit elements its script makes at run time, by tag (ui-calendar), so a page loads their files too: the loader's `with`. `npm run check` holds them to the scripts, both ways; a block's or shell's are in its `uses`. Optional. */
  creates?: string[];
  /** Every prop an author can set, inherited ones included. */
  props: Prop[];
  /**
   * What is inside the element. A part is a child marked data-part="<part>"; part "" is the unmarked children.
   * by "author": the page writes it. by "element": the component creates it when the author wrote none.
   */
  children: Child[];
  /** Only when it cannot work elsewhere: an ancestor must match one, `<tag>` or `<tag> > [data-part=<part>]`. */
  within?: string[];
  /** What it does to what is inside it, by kind (or `*`, everything). */
  effects: { on: Kind | '*'; does: string }[];
  /** `detail`: the shape of event.detail; `value`: where a listener reads the value. */
  events: { name: string; when: string; detail?: string; value?: string }[];
  /** Custom states: style with ui-<id>:state(name). Every :state() a kit stylesheet puts on the tag is one. */
  states: State[];
  /** Contexts it provides to what is below it, and consumes from what is above. */
  provides: string[];
  consumes: string[];
  /** The words it says (`static phrases`, kit/core/locale.js): each a key and its English default. Needs `LocaleContext` in `consumes`. Optional (L-228). */
  phrases?: Phrase[];
  /** The tokens its stylesheet reads, other than colour, fonts and the focus ring. Checked against the stylesheet. */
  tokens: string[];
  colors: string[];
  /**
   * Its own custom properties, public names `--<id>-<role>`. In a stylesheet with a token block (marked by a comment, tokens) the kit never declares one: the block reads each, with this default, into `--_<id>-<role>`, so a page sets it on the element or any ancestor.
   * A default mostly reads a token with a fallback (`var(--levels-field-gap, 0.4375em)`): a length in em at F = 16, a colour a named colour. Exceptions: `--control-border` falls back to `1px`, motion to seconds and `ease`, a focus ring to `2px solid steelblue`, and some read no token.
   * `npm run check` compares the names and defaults with the stylesheet. An empty list means the stylesheet reads no token.
   */
  properties: { name: string; default: string; note?: string }[];
  a11y: A11y;
  /** One example, read by the headless and reach lines and kit/test/cases.js. Validated as a fragment. */
  example: string;
  /** More examples (state variants), validated as fragments and mounted in every engine. */
  examples: { title: string; markup: string }[];
  rules: Rule[];
  /** At least one. */
  counterExamples: CounterExample[];
  /** For implementers and reviewers: how it behaves. */
  behaviour: string[];
  /** The ids behind its sentences, by place (`Decisions`, tokens/manifest.ts); never written in a sentence. */
  decisions?: Decisions;
};

/** A block's or shell's private component (shell-app-sidebar) keeps a level and notes, like its owner; the validator knows its tag and parts (not its props, which the catalog does not carry). */
export type PrivateManifest = Omit<LayerManifest, 'regions' | 'uses' | 'private' | 'view'>;

export const defineComponent = <T extends ComponentManifest>(manifest: T): T => manifest;
export const definePrivateComponent = <T extends PrivateManifest>(manifest: T): T => manifest;

/**
 * A pattern: markup and CSS with no element of its own, in kit/patterns/<id>/ as <id>.css and <id>.manifest.ts, listed in kit/patterns/registry.ts.
 * Its CSS is in @layer kit and every selector starts at `selector`. Its token block sits on `selector`: public names --pattern-<id>-<role>, private --_pattern-<id>-<role>.
 */
export type PatternManifest = {
  id: string;
  summary: string;
  /** When to choose it, as a component's `use` (D53). Required. */
  use: string;
  /** When to choose something else, as a layer's (LayerAvoid). */
  avoid?: LayerAvoid[];
  /** `experimental` until the user promotes it (D52). Required. */
  status: 'stable' | 'experimental';
  /** The native element it styles (dialog, table). */
  element: string;
  /** Where every rule starts: element and class, `dialog.dialog`. */
  selector: string;
  /** Its stylesheet, beside the manifest. */
  css: string;
  /** The module a page imports with it, from the repo root (kit/core/dialog.js), or null for CSS only. */
  script: string | null;
  /** What `script` exports. `npm run check` fails on a name it does not export. */
  exports: { name: string; signature: string; what?: string }[];
  /** The kit elements `script` makes, as a component's `creates`. Optional. */
  creates?: string[];
  /** As a component's: part "" is the unmarked children. A pattern creates nothing, so every child is by "author". */
  children: { part: string; by: 'author'; what: string }[];
  /** The components its stylesheet styles, by id, as a block's (code rubric L4): `check` holds it equal to the ui- tags its selectors name. Optional: absent, it styles none. */
  uses?: { components: string[] };
  tokens: string[];
  colors: string[];
  properties: { name: string; default: string; note?: string }[];
  /** The words its script says (kit/core/locale.js `phraseAt`), as a component's. A pattern has no `consumes`, so no context is checked. Optional (L-228). */
  phrases?: Phrase[];
  a11y: { role: string | null; name: string; keys: string[] };
  example: string;
  /** More examples: each variant or state a property belongs to. The reach lines mount each as a case and drive it into `state`, so a property no example shows fails `npm run check`. */
  examples?: { title: string; markup: string; state?: 'hover' | 'focus-visible' }[];
  /**
   * The validator knows a pattern by its element and class (`selector`), as a component by its tag (D55): a data-part directly in it must be one of `children`, and it holds the rules listed here.
   * Optional (D55): a pattern with rules has a counter-example for each, which fails as a document with exactly its rule; one with none needs none.
   */
  rules?: Rule[];
  counterExamples?: CounterExample[];
  notes: string[];
  /** As a component's. */
  decisions?: Decisions;
};

/**
 * A layer's `avoid` (pattern, block, shell, private component): kit/choices.ts has no option for a layer, so `instead` names, word for word, what exists instead:
 * the `use` of an option of kit/choices.ts, a component's, block's or shell's tag, or a pattern's selector; never the manifest's own name.
 */
export type LayerAvoid = { when: string; instead: string; why: string };

/**
 * A block (kit/blocks/<id>/, tag block-<id>, listed in kit/blocks/registry.ts) or a shell (kit/shells/<id>/, tag shell-<id>, in kit/shells/registry.ts):
 * a light-DOM element with a component's fields, the regions a page fills, what it uses, and its own private components.
 * Its define file imports the define file of each component in `uses` and of each private component, then registers its own tag.
 * Its properties are named --<tag>-<role> (--shell-app-bg), private --_<tag>-<role>.
 */
export type LayerManifest = Omit<ComponentManifest, 'tag' | 'kinds' | 'avoid' | 'effects' | 'rules' | 'counterExamples' | 'behaviour' | 'states' | 'examples'> & Partial<Pick<ComponentManifest, 'kinds' | 'effects' | 'rules' | 'counterExamples' | 'behaviour'>> & {
  /** block-<id> or shell-<id>. */
  tag: string;
  /** When to choose something else (LayerAvoid). `use` and `status` are required, as a component's: `experimental` until the user promotes it (D52); a private component carries its own. */
  avoid?: LayerAvoid[];
  /** More examples, as a pattern's: the reach lines mount each as a case and drive it into `state`. */
  examples: { title: string; markup: string; state?: 'hover' | 'focus-visible' }[];
  /** Custom states, as names or as a component's. */
  states: (string | State)[];
  /** A layer manifest keeps its container level (`CONTAINER_LEVELS` of tokens/manifest.ts, `check` holds it) and its notes. The validator looks inside a block or a shell (D55): its props as a component's, a data-part directly in it one of `children`, its `rules`, each with a counter-example; none is required. */
  notes: string[];
  level: ContainerLevel;
  /** The data-part children a page fills. */
  regions: { part: string; required: boolean; what: string }[];
  /** The components (by id, kit/components) and patterns (by id, kit/patterns) inside it. `npm run check` compares them with what its define file bundles. */
  uses: { components: string[]; patterns: string[] };
  /** The ids of its own components in <id>/components/, listed in <id>/components/registry.ts. Nothing outside the folder may import them. */
  private: string[];
  /**
   * A block only (D128, J6): the file beside the manifest, `<name>.view.js`, holding what the block draws, written with h() (kit/core/jsx.js) and touching no DOM.
   * It imports only core/jsx.js, core/signals.js and core/bind.js, and exports `examples`: a non-empty list of `{ title, build: () => description }`.
   * `npm run check` turns each example into markup and passes it through the validator, and refuses innerHTML, outerHTML=, insertAdjacentHTML, createContextualFragment and DOMParser in the class and the view.
   * Like `file` and `class`, it never reaches kit/catalog.json.
   */
  view?: string;
};

export const definePattern = (manifest: PatternManifest): PatternManifest => manifest;
export const defineBlock = (manifest: LayerManifest): LayerManifest => manifest;
export const defineShell = (manifest: LayerManifest): LayerManifest => manifest;

/**
 * One phrase an element says (D127): the key a page's table is written under, and its English default, which is what a page that provides nothing reads.
 * `default` is a string, or an object of plural categories (`zero`, `one`, `two`, `few`, `many`, `other`). `{name}` in it is a param, and `params` lists exactly those the text holds,
 * the plural param too. A key means one phrase across the kit, since a page's table is keyed by key alone. `plural` names the param that picks the category (`count` when absent).
 */
export type Phrase = { key: string; default: string | Record<string, string>; params?: string[]; plural?: string; note?: string };

/** A context that needs no provider above it: a page that provides none reads the defaults (kit/core/locale.js). The catalog skips these in `needs` and in its "Sits under" lines, and the validator asks for no provider. */
export const OPTIONAL_CONTEXTS = ['LocaleContext'] as const;
