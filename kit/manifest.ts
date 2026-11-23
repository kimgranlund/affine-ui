/**
 * The shape of a manifest: a component's (kit/components/<id>/<id>.manifest.ts, and a block's or shell's private one), a recipe's, a block's and a shell's.
 * A manifest is the component's contract with its users: read it instead of the source to use a component.
 * A component is a light-DOM custom element: the element is the control, its children are the author's, and its
 * look is the CSS file beside it.
 * `npm run check` fails if a manifest disagrees with its class or its stylesheet on props, defaults, tokens, properties or the tag.
 */
export type Prop = {
  /** The property name. The attribute is the same name in kebab case. */
  name: string;
  type: 'boolean' | 'string' | 'number' | 'enum';
  default: boolean | string | number;
  /** For an enum: the values it accepts. Anything else reads as the default. */
  values?: string[];
  /** The attribute that carries it, when not the kebab-case name: a string for another name, false for a property only. */
  attribute?: string | false;
  note?: string;
};

export type ComponentManifest = {
  /** The folder name and the file stem. */
  id: string;
  /** The custom element name: ui-<id>; a block's or shell's private component is <block|shell>-<owner>-<id> (shell-app-sidebar). */
  tag: string;
  class: string;
  /** What it grows from. UIToggleElement is kit/components/toggle, UITextElement is kit/components/text. */
  base: 'UIElement' | 'UIFormElement' | 'UIToggleElement' | 'UITextElement';
  /** The class. Importing it registers nothing; `<id>.define.js` beside it registers the tag. */
  file: string;
  /** Its stylesheet, beside the class. A page links it, after its base's file. */
  css: string;
  /** Where it sits in the system's levels. A part lives inside a control. */
  level: 'part' | 'control' | 'field' | 'group' | 'surface' | 'region' | 'page';
  summary: string;
  /** Every prop an author can set, inherited ones included. */
  props: Prop[];
  /**
   * What is inside the element. A part is a child marked data-part="<part>"; part "" is the unmarked children.
   * by "author": the page writes it. by "element": the component creates it when the author wrote none.
   */
  children: { part: string; by: 'author' | 'element'; what: string }[];
  events: { name: string; when: string }[];
  /** Custom states: style with ui-<id>:state(name). */
  states: string[];
  /** Contexts it provides to what is below it, and consumes from what is above. */
  provides: string[];
  consumes: string[];
  /** The tokens its stylesheet reads, other than colour, fonts and the focus ring. Checked against the stylesheet. */
  tokens: string[];
  colors: string[];
  /**
   * Its own custom properties, public names `--<id>-<role>`. In a stylesheet with a token block (marked by a comment, tokens) the kit never declares one: the block reads each, with this default, into `--_<id>-<role>`, so a page sets it on the element or any ancestor.
   * A default mostly reads a token with a fallback (`var(--field-gap, 0.4375em)`): a length in em at F = 16, a colour a named colour. Exceptions: `--border` falls back to `1px`, motion to seconds and `ease`, a focus ring to `2px solid deepskyblue`, and some read no token.
   * `npm run check` compares the names and defaults with the stylesheet. An empty list means the stylesheet reads no token.
   */
  properties: { name: string; default: string; note?: string }[];
  a11y: { role: string | null; name: string; keys: string[] };
  example: string;
  notes: string[];
};

export const defineComponent = (manifest: ComponentManifest): ComponentManifest => manifest;

/**
 * A recipe: markup and CSS with no element of its own, in kit/recipes/<id>/ as <id>.css and <id>.manifest.ts, listed in kit/recipes/registry.ts.
 * Its CSS is in @layer kit and every selector starts at `selector`. Its token block sits on `selector`: public names --recipe-<id>-<role>, private --_recipe-<id>-<role>.
 */
export type RecipeManifest = {
  id: string;
  summary: string;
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
  /** As a component's: part "" is the unmarked children. A recipe creates nothing, so every child is by "author". */
  children: { part: string; by: 'author'; what: string }[];
  tokens: string[];
  colors: string[];
  properties: { name: string; default: string; note?: string }[];
  a11y: { role: string | null; name: string; keys: string[] };
  example: string;
  notes: string[];
};

/**
 * A block (kit/blocks/<id>/, tag block-<id>, listed in kit/blocks/registry.ts) or a shell (kit/shells/<id>/, tag shell-<id>, in kit/shells/registry.ts):
 * a light-DOM element with a component's fields, the regions a page fills, what it uses, and its own private components.
 * Its define file imports the define file of each component in `uses` and of each private component, then registers its own tag.
 * Its properties are named --<tag>-<role> (--shell-app-bg), private --_<tag>-<role>.
 */
export type LayerManifest = Omit<ComponentManifest, 'tag'> & {
  /** block-<id> or shell-<id>. */
  tag: string;
  /** The data-part children a page fills. */
  regions: { part: string; required: boolean; what: string }[];
  /** The components (by id, kit/components) and recipes (by id, kit/recipes) inside it. `npm run check` compares them with what its define file bundles. */
  uses: { components: string[]; recipes: string[] };
  /** The ids of its own components in <id>/components/, listed in <id>/components/registry.ts. Nothing outside the folder may import them. */
  private: string[];
};

export const defineRecipe = (manifest: RecipeManifest): RecipeManifest => manifest;
export const defineBlock = (manifest: LayerManifest): LayerManifest => manifest;
export const defineShell = (manifest: LayerManifest): LayerManifest => manifest;
