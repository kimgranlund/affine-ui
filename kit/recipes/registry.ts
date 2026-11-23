/** Every recipe of the kit (kit/recipes/CLAUDE.md). Add a recipe here when you add its folder; `npm run check` fails on a folder that is missing. */
import type { RecipeManifest } from '../manifest.ts';
import dialog from './dialog/dialog.manifest.ts';

// recipes-pages: imports begin
import table from './table/table.manifest.ts';
import badge from './badge/badge.manifest.ts';
import kbd from './kbd/kbd.manifest.ts';
import separator from './separator/separator.manifest.ts';
// recipes-pages: imports end

// recipes-rest: imports begin
// recipes-rest: imports end

// overlays: imports begin
// overlays: imports end

// pages: imports begin
import sheet from './sheet/sheet.manifest.ts';
// pages: imports end

export const recipes: RecipeManifest[] = [
  dialog,

  // One section per lane of the parity goal (docs/loops/parity/plan.md): a lane writes only between its own two lines, so lanes never touch.
  // recipes-pages: begin
  table,
  badge,
  kbd,
  separator,
  // recipes-pages: end

  // recipes-rest: begin
  // recipes-rest: end

  // overlays: begin
  // overlays: end

  // pages: begin
  sheet,
  // pages: end

];

export default recipes;
