/**
 * The shape of a token group's manifest. One manifest per group: tokens/<id>/<id>.manifest.ts.
 * A manifest is the group's contract: what it declares, what each value means, and the rules it must hold.
 * `npm run check` fails if a manifest and its stylesheet disagree.
 */
export type TokenConstant = {
  /** The custom property, with its leading dashes. */
  name: string;
  /** The value in the stylesheet. A constant is a literal: a number, a px length, a time or an easing keyword. In the colour group also a hex pair `light-dark(a, b)`, or `light-dark()` or `var()` of two aliases. */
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
};

export const defineTokens = (group: TokenGroup): TokenGroup => group;
