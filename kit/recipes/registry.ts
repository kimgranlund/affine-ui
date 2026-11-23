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
import skeleton from './skeleton/skeleton.manifest.ts';
import alert from './alert/alert.manifest.ts';
import breadcrumb from './breadcrumb/breadcrumb.manifest.ts';
import pagination from './pagination/pagination.manifest.ts';
import item from './item/item.manifest.ts';
import empty from './empty/empty.manifest.ts';
import form from './form/form.manifest.ts';
import drawer from './drawer/drawer.manifest.ts';
// recipes-rest: imports end

// overlays: imports begin
import toast from './toast/toast.manifest.ts';
// overlays: imports end

// pages: imports begin
import sheet from './sheet/sheet.manifest.ts';
import indexRecipe from './index/index.manifest.ts';
import tag from './tag/tag.manifest.ts';
import status from './status/status.manifest.ts';
import count from './count/count.manifest.ts';
import grid from './grid/grid.manifest.ts';
import story from './story/story.manifest.ts';
import specimens from './specimens/specimens.manifest.ts';
import preview from './preview/preview.manifest.ts';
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
  skeleton,
  alert,
  breadcrumb,
  pagination,
  item,
  empty,
  form,
  drawer,
  // recipes-rest: end

  // overlays: begin
  toast,
  // overlays: end

  // pages: begin
  sheet,
  indexRecipe,
  tag,
  status,
  count,
  grid,
  story,
  specimens,
  preview,
  // pages: end

];

export default recipes;
