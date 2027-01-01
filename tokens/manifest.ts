/**
 * The shape of a token group's manifest. One manifest per group: tokens/<id>/<id>.manifest.ts.
 * A manifest is the group's contract: what it declares, what each value means, and the rules it must hold.
 * `npm run check` fails if a manifest and its stylesheet disagree.
 *
 * Two halves. `constants` and `derived` mirror the stylesheet line for line, and `check` compares them with it.
 * `system`, `layers`, `guidance` (and, in the type group, `roles`, `modifiers` and `faces`) say how to use what the stylesheet declares:
 * they sit in blocks of their own, after `rules`, so a token's line stays the stylesheet's mirror. Words: `docs/vocabulary.json`.
 */
/**
 * The ids of the decisions (`D165`, docs/decisions.md) and stack layers (`L-100`, docs/loops/stack/) behind what a manifest says, on every kind of manifest (D259): place → its ids.
 * An id is never written in a sentence: the site, the catalog and the packages print those, and their readers cannot open one. No build writes this field anywhere.
 * A place is a name, never an index, so it survives a reorder: a field (`use`), an entry of a list (`props.size`, `children.label`, `children.unmarked` for part "", `guidance.--color-mid`), a field of an entry where
 * the entry says more than one thing (`guidance.--color-mid.what`, `props.size.valueNotes.md`), or a sentence of a list of sentences by its opening words, three or more (`behaviour.Its ends are cells`).
 * After an id, a colon and a few words may say what is the record's and not a reader's: `L-038: a pick, not confirmed`. `npm run check` holds each place to one thing in the manifest and each id to its record (scripts/check/id-rules.mjs).
 */
export type Decisions = Record<string, string[]>;

export type TokenConstant = {
  /** The custom property, with its leading dashes. */
  name: string;
  /** The value in the stylesheet. A constant is a literal: a number, a px length, a time or an easing keyword. In the colour group also `light-dark(a, b)` of two literals or of two aliases, or a `var()` of one alias, or of one role (a fill, or a role kept as another's alias). */
  default: string;
  /** For an input (D27), the reason it has its value; otherwise a short remark. A colour's named fallback is written here as `fallback: <name>`. Not guidance: that is `what`, `use` and `avoid` in `guidance`. */
  note?: string;
};

export type TokenDerived = {
  name: string;
  /** The CSS expression, exactly as in the stylesheet. */
  formula: string;
  /** Formula on a linked scope. Absent when the same formula applies to both profiles. */
  linked?: string;
  /** The value as a line in F at the default constants, before any floor or cap. Omitted when it is not a single line. */
  line?: string;
  note?: string;
};

/** A role the kit draws on a ground role: structure, not a measure. Colour is a pass-through (D74), so `npm run check` judges no contrast; it holds each kit stylesheet to the list. */
export type ContrastPair = {
  /** The colour of the text, border, track or ring: a constant of the group. */
  fg: string;
  /** The ground it sits on: a constant of the group. */
  ground: string;
  /** What the foreground is drawn as: body text, other text, minor text, a border (a line, a rail or a fill), the focus ring. It sets no threshold. */
  kind: 'body' | 'text' | 'large' | 'border' | 'focus';
  /** Left from when pairs were measured (before D62): a question or decision that once held the pair under a threshold, and its schemes. No pair carries it and nothing reads it. */
  known?: { question: string; modes: ('light' | 'dark')[] } | { decision: string; modes: ('light' | 'dark')[] };
};

/** The four token systems. A group belongs to one: colour, typography (`type`), geometry or motion. */
export const SYSTEMS = ['color', 'type', 'geometry', 'motion'] as const;
export type TokenSystem = (typeof SYSTEMS)[number];

/** The token stack, outermost (raw values) first: primitive, semantic, implementation (a component's own properties, D25). */
export const LAYERS = ['primitive', 'semantic', 'implementation'] as const;
export type TokenLayerId = (typeof LAYERS)[number];

/**
 * One layer of a group's stack. A group lists the layers it has, in order; a token in `guidance` names one of them.
 * The implementation layer holds no token of the group: it is the components' properties that read the semantic layer, described here only.
 */
export type TokenLayer = {
  id: TokenLayerId;
  /** As a person says it: "Scales", "Aliases and roles". */
  name: string;
  /** One or two sentences: what it holds, and where it is declared. */
  what: string;
  /** Who sets its values: the kit (a stylesheet under tokens/ or kit/), a page (a rule of its own), or nobody (derived from other tokens). */
  setBy: ('kit' | 'page' | 'nobody')[];
  /** Who reads it: other tokens, component stylesheets (and patterns, blocks and shells), or pages. */
  readBy: ('tokens' | 'components' | 'pages')[];
};

/** The token kind: what sort of token it is. Colour: a scale step (primitive), an alias (a page remaps it), a role (components read it), the focus ring, a face stack, a fill (a surface's own rung and the rungs one up and one down, which a surface sets on itself, read by a lifted part under a lit material and for a page's own use, D80, D84, L-110). Type: an input, a helper line, a size, a line height. Geometry and motion: a length, a factor, a keyword (a corner shape, D87), a time or an easing. Elevation: a shadow, a whole `box-shadow` value generated from the group's constants, the one length that may be fractional (D82). */
export const TOKEN_KINDS = ['scale-step', 'alias', 'role', 'ring', 'face', 'fill', 'input', 'helper', 'size', 'line-height', 'length', 'factor', 'keyword', 'time', 'easing', 'shadow'] as const;
export type TokenKind = (typeof TOKEN_KINDS)[number];

/*
 * The six closed axes of the taxonomy (D80, D81; docs/loops/q29-theme/taxonomy.md). Each is a list here, so a manifest names a value and `check` holds it to the list.
 * Role family, surface rung, container level and elevation are used (elevation by the elevation group, L-061); relief and material are used by the materials group (L-062).
 */

/** A colour role's family: what it is drawn as. A ground (a rung of the surface ladder, a rail), text, a line, the accent and what sits on it, a status, a passing state (hover, press, the selected tint, the focus ring). Every role and the ring name one (`TokenGuide.family`). */
export const ROLE_FAMILIES = ['ground', 'text', 'line', 'accent', 'status', 'state'] as const;
export type RoleFamily = (typeof ROLE_FAMILIES)[number];

/** The surface ladder (D81): five signed rungs, under darker and over lighter than the middle in both schemes; each is a colour role `--color-<rung>` of family ground, a neutral step per scheme. */
export const SURFACE_RUNGS = ['under-2', 'under-1', 'mid', 'over-1', 'over-2'] as const;
export type SurfaceRung = (typeof SURFACE_RUNGS)[number];

/** The container levels, by spacing (`docs/model.md`, "Levels"): the word "level" means one of these and nothing else. Surface and dialog are two levels: a dialog pads by H, a surface by S. */
export const CONTAINER_LEVELS = ['part', 'control', 'field', 'group', 'surface', 'dialog', 'region', 'page'] as const;
export type ContainerLevel = (typeof CONTAINER_LEVELS)[number];

/** A container level's tie (the levels manifest's `containers`): the rung its surface paints and the role of its border, or null where the level paints no ground (it shows its host's) or draws no border. `check` holds each surface of the kit to the tie of its level. */
export type ContainerTie = {
  level: ContainerLevel;
  rung: SurfaceRung | null;
  /** A colour role of family line, or null. */
  edge: string | null;
  /** Why the level takes that rung and edge. */
  note: string;
};

/** How a part sits on its host (the materials group's relief roles, L-062; the step is said of a surface on the page; a lifted part that is no surface takes the rung above its host under a lit material, L-110, and any other part keeps its own, D84): lifted one step up, flush on the host's own fill, recessed one step down, floating on a rung of its own. Not `ground` or `field`, which other axes use. */
export const RELIEFS = ['lifted', 'flush', 'recessed', 'floating'] as const;
export type Relief = (typeof RELIEFS)[number];

/** A shadow's height, each a cast of the elevation group (`--elevation-h0` to `-h5`, L-061): h0 casts none, h1 a chip, h2 a raised part, h3 a popup, h4 an overlay, h5 a modal (D82). Named by height, never "level", which is the container level's word. A shadow is a theme's choice (D75). */
export const ELEVATIONS = ['h0', 'h1', 'h2', 'h3', 'h4', 'h5'] as const;
export type Elevation = (typeof ELEVATIONS)[number];

/** The five materials a theme picks one of (D77; each a scope of tokens/materials, L-062). A material never changes a rung or a length. */
export const MATERIALS = ['flat', 'physical', 'liquid-glass', 'frosted-glass', 'outline'] as const;
export type Material = (typeof MATERIALS)[number];

/** When not to use a token, a role or a modifier, and what instead. Optional everywhere: a token with none has no when-not-to written (the list is in docs/loops/schema-fix/result.md); `check` does not require one. `instead` is a token of the same system (a role's or modifier's: another role's or modifier's id). */
export type TokenAvoid = { when: string; instead: string; why?: string };

/**
 * How to use one token, or several that share it (`--color-neutral-1` to `-12`). `check` holds: every name is a token of the group and sits in one entry only;
 * `layer` is one of the group's `layers`; in the type and colour groups every token has an entry, and a semantic one has `what` and `use`; an `avoid.instead` names a token that exists; an `on` names a token of the group;
 * in the geometry and motion groups and the materials group every token, constants too, sits in an entry, and every entry has `what`, `use` and `scales` (L-052, L-067): `kit/catalog.md` and each token sheet print them.
 */
export type TokenGuide = {
  tokens: string[];
  layer: 'primitive' | 'semantic';
  kind?: TokenKind;
  /** One sentence: what it is. */
  what?: string;
  /** Where and how to use it: one to three sentences. */
  use?: string;
  avoid?: TokenAvoid[];
  /** What its value follows: the scope's font size, the viewport, nothing (a fixed length such as the border), or it is no length at all. */
  scales?: 'F' | 'viewport' | 'fixed' | 'none';
  /** Colour, a token drawn over a ground (text, border, track, ring): the roles it is meant to sit on. Every ground of its `pairs` is one; a ground listed and not measured is a gap the result records. */
  on?: string[];
  /** Colour: every entry of `contrast` it takes part in, as fg or as ground, each written `<fg> on <ground>`. `check` holds both directions: each listed pair exists, and each pair is listed by its fg and its ground. */
  pairs?: string[];
  /** Colour: the role's family (`ROLE_FAMILIES`). Required on every role, ring and fill; `check` holds it. */
  family?: RoleFamily;
  /** Colour: the rung of the surface ladder this ground role is (`SURFACE_RUNGS`), on the five rung roles only, each named `--color-<rung>`. */
  rung?: SurfaceRung;
  /** Colour: a role kept under its old name as another role's alias until a bump; none is kept since 0.34.0 (paper and bench went, L-066): its value is exactly `var(<aliasOf>)`, it has no pair of its own, and no kit stylesheet reads it. */
  aliasOf?: string;
  /** For an input picked and not confirmed: the open question (`Q14`) that holds it. */
  question?: string;
};

/** A value that differs with and without `tokens/fonts.css`. */
export type WithAndWithout<T> = { plain: T; fonts: T };

/**
 * A type role: a size on the scale, a weight and a face, for one job. The markup is `class="ty t-<id>"`, with `sm` or `lg` beside it for the same scale read at text 2px smaller or larger.
 * `check` holds `class` both ways against `type-roles.css`, `size` against the derived entry, and `weight` and `face` against `type-roles.css` and `fonts.css`; a browser line reads them at 10, 14 and 22px.
 */
export type TypeRole = {
  /** `display`, `heading`, `subheading`, `title`, `body`, `label`. */
  id: string;
  /** As a person says it: "Sub-heading". */
  name: string;
  /** The class beside `ty`, without the dot. */
  class: string;
  /** The md size: a derived entry of the group, and its `line`, equal to that entry's. */
  size: { token: string; line: string };
  /** The line height, in words. `check` holds it against `.ty` in `type-roles.css`: "size + leading" is what `.ty` makes unless the role's class sets its own. */
  lineHeight: string;
  /** The face id (of `faces`) it renders in, without and with `tokens/fonts.css`. */
  face: WithAndWithout<string>;
  /** The computed `font-weight`, without and with `tokens/fonts.css`. */
  weight: WithAndWithout<string>;
  /** The `letter-spacing` its class sets, when it sets one. */
  tracking?: string;
  /** True for the one role a tier multiplies. */
  tierMultiplied: boolean;
  /** The HTML elements it usually sits on. Judgement, held by no check: no stylesheet says where a class is used. The user confirms it (docs/loops/type-roles/result.md). */
  elements: string[];
  /** Its size in px at 14px text: sm, md and lg (docs/model.md, "Type"). */
  sizes: { sm: number; md: number; lg: number };
  what: string;
  use: string;
  avoid?: TokenAvoid[];
};

/** A class that changes how a role looks and not its size: the kicker, the subtitle. */
export type TypeModifier = {
  id: string;
  name: string;
  class: string;
  /** The roles (ids) it sits on. */
  on: string[];
  /** What its class sets, as `type-roles.css` and `fonts.css` write it. `face` is with `fonts.css`; without it the role's face stays. */
  sets: { size?: string; color?: string; weight?: string; tracking?: string; transform?: string; face?: string };
  /** The HTML elements it usually sits on. Judgement, like a role's: no check holds it. */
  elements: string[];
  what: string;
  use: string;
  avoid?: TokenAvoid[];
};

/** A face: its family stack, the token that holds it, where its files come from, and who renders in it. */
export type TypeFace = {
  id: string;
  name: string;
  /** The family stack exactly as declared (with `fonts.css` where that file redefines it). */
  family: string;
  /** The custom property that holds it, or null for the reset's own fallback. */
  token: string | null;
  /** The file that declares the stack: `check` reads it and requires the token (or, with none, the family) in it. */
  declaredIn: string;
  /** Where the face's files come from. */
  source: string;
  /** The weights `fonts.css` loads from Google Fonts for it ([] when it loads none). */
  weights: number[];
  /** Role and modifier ids that render in it with `fonts.css` (without it, every role renders in the body stack). */
  usedBy: string[];
  what: string;
  use: string;
};

export type TokenGroup = {
  /** The folder name and the file stem. */
  id: string;
  title: string;
  summary: string;
  /** Stylesheets in this folder, in load order. The first holds the tokens. */
  files: string[];
  /** Declared once, on the root. The only literals in the system. */
  constants: TokenConstant[];
  /** Re-declared on the root and on every scope, so they resolve against that scope's font size. */
  derived: TokenDerived[];
  /** What must stay true. Each one is checked by the jig or by `npm run check`, or says that it is not. */
  rules: string[];
  /** Colour group only: the pairs `npm run check` measures. */
  contrast?: ContrastPair[];
  /** Colour group only (D113): the contrast target of each text strength, APCA Lc, each a named input with its reason. `npm run check` measures each strength on every ground the `contrast` list pairs it with. `target` is a Lc, or `{ below }`: weaker than that strength on the same ground. */
  strengths?: { role: string; target: number | { below: string }; reason: string }[];
  /** Colour group only: a ground that redefines a strength in its own scope, as a surface sets `--color-fill`; `step` is a scale step (`--color-neutral-12`), at which the check measures the strength there. */
  strengthScopes?: { ground: string; strength: string; step: string }[];
  /** Colour group only: a miss of a target on the default palette that is left to the user, each with its reason (`over`: the rung an alpha ground lies over). It stops passing when the strength meets its target there. */
  strengthAccepted?: { strength: string; ground: string; over?: string; scheme: 'light' | 'dark'; reason: string }[];
  /** The token system the group belongs to. Required: `check` fails on a group without one. */
  system: TokenSystem;
  /** The group's layers, in stack order. Required: `check` fails on a group that declares none, or lacks one its tokens need (`implementation` always; `semantic` with derived entries, roles or a constant guided as semantic; `primitive` with a constant not guided as semantic, and in the colour system always). */
  layers: TokenLayer[];
  /** How to use its tokens. Complete in every group: each token in one entry (in geometry, motion and materials with `what`, `use` and `scales`). */
  guidance?: TokenGuide[];
  /** Type group only: the roles a page sets on text (`class="ty t-title"`). */
  roles?: TypeRole[];
  /** Type group only: the classes that sit beside a role and change its look, not its size. */
  modifiers?: TypeModifier[];
  /** Type group only: the faces, and where each comes from. */
  faces?: TypeFace[];
  /** Levels group only: each container level once, in `CONTAINER_LEVELS` order, with its rung and its edge role. */
  containers?: ContainerTie[];
  decisions?: Decisions;
};

export const defineTokens = (group: TokenGroup): TokenGroup => group;
