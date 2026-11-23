/**
 * The shape of a token group's manifest. One manifest per group: tokens/<id>/<id>.manifest.ts.
 * A manifest is the group's contract: what it declares, what each value means, and the rules it must hold.
 * `npm run check` fails if a manifest and its stylesheet disagree.
 */
export type TokenConstant = {
  /** The custom property, with its leading dashes. */
  name: string;
  /** The value in the stylesheet. A constant is a literal: a number, a px length, a time or an easing keyword. In the colour group also `light-dark(a, b)` of two literals or of two aliases, or a `var()` of one alias. */
  default: string;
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

/** A pair of colours that meet in the kit, measured by `npm run check` (scripts/contrast.mjs) in both schemes. */
export type ContrastPair = {
  /** The colour of the text, border, track or ring: a constant of the group. */
  fg: string;
  /** The ground it sits on: a constant of the group. */
  ground: string;
  /** What it must reach, as APCA Lc: body 75, text 60, large 45, border 30, focus 30. */
  kind: 'body' | 'text' | 'large' | 'border' | 'focus';
  /** A question of the user's that holds this pair under its threshold, or the decision by which the user accepted it there, and the schemes in which it measures under. `check` fails if one of those no longer does. */
  known?: { question: string; modes: ('light' | 'dark')[] } | { decision: string; modes: ('light' | 'dark')[] };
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
};

export const defineTokens = (group: TokenGroup): TokenGroup => group;
