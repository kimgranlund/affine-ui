/** Every recipe of the kit (kit/recipes/CLAUDE.md). Add a recipe here when you add its folder; `npm run check` fails on a folder that is missing. */
import type { RecipeManifest } from '../manifest.ts';
import dialog from './dialog/dialog.manifest.ts';

export const recipes: RecipeManifest[] = [
  dialog,
];

export default recipes;
