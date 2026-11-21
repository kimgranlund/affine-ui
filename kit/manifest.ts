/**
 * The shape of a component's manifest. One manifest per element: kit/components/<id>/<id>.manifest.ts.
 * A manifest is the component's contract with its users: read it instead of the source to use a component.
 * `npm run check` fails if a manifest and its class disagree on props, defaults, tokens or the tag.
 */
export type Prop = {
  /** The property name. The attribute is the same name in kebab case. */
  name: string;
  type: 'boolean' | 'string' | 'number' | 'enum';
  default: boolean | string | number;
  /** For an enum: the values it accepts. Anything else reads as the default. */
  values?: string[];
  note?: string;
};

export type ComponentManifest = {
  /** The folder name and the file stem. */
  id: string;
  /** The custom element name: always ui-<id>. */
  tag: string;
  class: string;
  /** What it grows from. UIToggleElement is kit/components/toggle. */
  base: 'UIElement' | 'UIFormElement' | 'UIToggleElement';
  file: string;
  /** Where it sits in the system's levels. A part lives inside a control. */
  level: 'part' | 'control' | 'field' | 'group' | 'surface' | 'page';
  summary: string;
  /** Every prop an author can set, inherited ones included. */
  props: Prop[];
  /** name "" is the default slot. */
  slots: { name: string; accepts: string }[];
  events: { name: string; when: string }[];
  /** Custom states: style with ui-<id>:state(name). */
  states: string[];
  /** Shadow parts: style with ui-<id>::part(name). */
  parts: string[];
  /** Contexts it provides to what is below it, and consumes from what is above. */
  provides: string[];
  consumes: string[];
  /** The geometry tokens its stylesheet reads. Checked against the source. */
  tokens: string[];
  colors: string[];
  a11y: { role: string | null; name: string; keys: string[] };
  example: string;
  notes: string[];
};

export const defineComponent = (manifest: ComponentManifest): ComponentManifest => manifest;
