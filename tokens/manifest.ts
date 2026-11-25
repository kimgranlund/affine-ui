/**
 * The shape of a token group's manifest. One manifest per group: tokens/<id>/<id>.manifest.ts.
 * A manifest is the group's contract: what it declares, what each value means, and the rules it must hold.
 * `npm run check` fails if a manifest and its stylesheet disagree.
 *
 * Two halves. `constants` and `derived` mirror the stylesheet line for line, and `check` compares them with it.
 * `system`, `layers`, `guidance` (and, in the type group, `roles`, `modifiers` and `faces`) say how to use what the stylesheet declares:
 * they sit in blocks of their own, after `rules`, so a token's line stays the stylesheet's mirror. Words: `docs/vocabulary.json`.
 */
export type TokenConstant = {
  /** The custom property, with its leading dashes. */
  name: string;
  /** The value in the stylesheet. A constant is a literal: a number, a px length, a time or an easing keyword. In the colour group also `light-dark(a, b)` of two literals or of two aliases, or a `var()` of one alias. */
  default: string;
  /** For an input (D27), the reason it has its value; otherwise a short remark. A colour's named fallback is written here as `fallback: <name>`. Not guidance: that is `what`, `use` and `avoid` in `guidance`. */
  note?: string;
};

export type TokenDerived = {
  name: string;
  /** The CSS expression, exactly as in the stylesheet. */
  formula: string;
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

/** The token kind: what sort of token it is. Colour: a scale step (primitive), an alias (a page remaps it), a role (components read it), the focus ring, a face stack. Type: an input, a helper line, a size, a line height. Geometry and motion: a length, a factor, a time or an easing. */
export const TOKEN_KINDS = ['scale-step', 'alias', 'role', 'ring', 'face', 'input', 'helper', 'size', 'line-height', 'length', 'factor', 'time', 'easing'] as const;
export type TokenKind = (typeof TOKEN_KINDS)[number];

/** When not to use a token, a role or a modifier, and what instead. Optional everywhere: a token with none has no when-not-to written (the list is in docs/loops/schema-fix/result.md); `check` does not require one. `instead` is a token of the same system (a role's or modifier's: another role's or modifier's id). */
export type TokenAvoid = { when: string; instead: string; why?: string };

/**
 * How to use one token, or several that share it (`--neutral-1` to `-12`). `check` holds: every name is a token of the group and sits in one entry only;
 * `layer` is one of the group's `layers`; in the type and colour groups every token has an entry, and a semantic one has `what` and `use`; an `avoid.instead` names a token that exists; an `on` names a token of the group;
 * in the geometry and motion groups every token, constants too, sits in an entry, and every entry has `what`, `use` and `scales` (L-052): `kit/catalog.md` and each token sheet print them.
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
  /** For an input: the decision (`D35`) that set it, when one did. Its reason stays in `note`. */
  decision?: string;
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
  sets: { color?: string; weight?: string; tracking?: string; transform?: string; face?: string };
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
  /** The token system the group belongs to. Required: `check` fails on a group without one. */
  system: TokenSystem;
  /** The group's layers, in stack order. Required: `check` fails on a group that declares none, or lacks one its tokens need (`implementation` always; `semantic` with derived entries, roles or a constant guided as semantic; `primitive` with a constant not guided as semantic, and in the colour system always). */
  layers: TokenLayer[];
  /** How to use its tokens. Complete in every group: each token in one entry (in geometry and motion with `what`, `use` and `scales`). */
  guidance?: TokenGuide[];
  /** Type group only: the roles a page sets on text (`class="ty t-title"`). */
  roles?: TypeRole[];
  /** Type group only: the classes that sit beside a role and change its look, not its size. */
  modifiers?: TypeModifier[];
  /** Type group only: the faces, and where each comes from. */
  faces?: TypeFace[];
};

export const defineTokens = (group: TokenGroup): TokenGroup => group;
