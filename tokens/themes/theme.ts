import type { Material } from '../manifest.ts';

/**
 * The shape of a theme (D75, D76, D77, D81): a named set of values for the system's inputs, and nothing else. One file per theme, tokens/themes/<id>.theme.ts, listed in registry.ts.
 * A theme never adds a token, changes a formula or points a role at another step: those are the system's. It sets only what it changes from the defaults, each override with its reason (D27).
 * Built into tokens/tokens.theme-<id>.css (generated, not in git, D63), under `:root[data-affine-theme="<id>"]`: on the root only, since the colour roles resolve where they are declared.
 * The scheme stays `data-theme` and `light-dark()`, so every theme has both (D76). `themeAttributes()` in scripts/theme.mjs gives the attributes a page sets on its root, the material's among them.
 * `npm run check` holds each theme to this shape and to the inputs that exist (`themeProblems` in scripts/token-schema.mjs).
 */

/** The six role scales of the colour group, each of which takes one source family per scheme. */
export const COLOUR_SCALES = ['neutral', 'accent', 'critical', 'warning', 'success', 'information'] as const;
export type ColourScale = (typeof COLOUR_SCALES)[number];

/** Which source family a scale takes (a file of tokens/color/source/radix/), in light and in dark, and why. */
export type FamilyChoice = { light: string; dark: string; reason: string };

/** A constant's value in this theme, a literal of the default's kind (a number, a px length, a time, a keyword), and why. */
export type InputOverride = { value: string; reason: string };

/** The theme's faces: a stylesheet under tokens/ that loads its faces and wires them, as tokens/fonts.css does (D76), and why. Flat, its `@import`s absolute; the build copies it into the theme's file, each rule under the theme's root, so it applies under that theme alone and a page that inlines the file carries it (L-067). */
export type ThemeFaces = { stylesheet: string; reason: string };

export type Theme = {
  /** Lower-case words joined by hyphens; the file is `<id>.theme.ts` and the attribute value `data-affine-theme="<id>"`. */
  id: string;
  name: string;
  /** One sentence: what the theme is for. */
  sentence: string;
  status: 'experimental' | 'stable';
  /** The scales whose family changes; a scale not named keeps the colour group's. */
  colour: Partial<Record<ColourScale, FamilyChoice>>;
  // D77 (the site prints the comment below, so it holds no id)
  /** The material its surfaces are drawn in. Flat is today's and needs no reason. */
  material: Material;
  /** Why the material is not Flat; required when it is not. */
  materialReason?: string;
  /** Elevation constants (tokens/elevation) it changes; the casts are generated again from them. */
  elevation?: Record<string, InputOverride>;
  // D76
  /** Its own faces; none keeps the page's (tokens/fonts.css when linked). */
  faces?: ThemeFaces;
  // D81
  /** Any other group's constant it changes (geometry, type, tiers, motion), by name. */
  constants?: Record<string, InputOverride>;
};

export const defineTheme = (theme: Theme): Theme => theme;
